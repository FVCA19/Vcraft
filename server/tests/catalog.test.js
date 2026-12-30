// Kiểm thử sản phẩm công khai, nghệ nhân sửa xưởng, giấy chứng nhận và quản lý sản phẩm (Backend 1 tuần 2).
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa; ảnh tải lên trong lúc test cũng bị xóa.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'VcraftDemo123';

test('Sản phẩm, xưởng của nghệ nhân, chứng nhận', async (t) => {
  const schema = 'be1_test_' + randomBytes(8).toString('hex');
  const dbUrl = new URL(process.env.DATABASE_URL);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(dbUrl.hostname));
  dbUrl.searchParams.set('schema', schema);
  process.env.DATABASE_URL = dbUrl.href;
  process.env.NODE_ENV = 'test';
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { stdio: 'pipe' });
  const { prisma } = await import('../src/utils/prisma.js');
  const { config } = await import('../src/config/index.js');
  execFileSync(process.execPath, ['prisma/seed.js'], { stdio: 'pipe' });
  // Ảnh do seed tạo nằm ở uploads/demo, dùng chung với dữ liệu thật; chỉ xóa ảnh test tự tải lên
  const seededImageIds = (await prisma.image.findMany({ select: { id: true } })).map((i) => i.id);
  t.after(async () => {
    const uploaded = await prisma.image.findMany({ where: { id: { notIn: seededImageIds } } });
    for (const image of uploaded) {
      for (const p of [image.originalPath, image.thumbPath, image.mediumPath, image.largePath]) {
        await fs.rm(path.join(config.paths.uploads, p.replace(/^\/uploads\//, '')), { force: true });
      }
    }
    await prisma.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    await prisma.$disconnect();
  });

  const { createApp } = await import('../src/app.js');
  t.mock.method(PrismaSessionStore.prototype, 'startInterval', () => {});
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;

  /**
   * Gọi API, kiểm tra mã HTTP và trả cả JSON.
   * @param {string} method
   * @param {string} url Đường dẫn sau /api.
   * @param {{ body?: any, cookie?: string, expected?: number }} [options]
   * @returns {Promise<{ data?: any, meta?: object, error?: object, cookie?: string }>}
   */
  async function call(method, url, { body, cookie, expected = 200 } = {}) {
    const res = await fetch(root + '/api' + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = res.status === 204 ? {} : await res.json();
    assert.equal(res.status, expected, `${method} ${url} → ${JSON.stringify(json.error)}`);
    return { ...json, cookie: res.headers.get('set-cookie')?.split(';')[0] };
  }
  const get = (url, expected = 200) => call('GET', url, { expected });
  const login = async (email) => (await call('POST', '/auth/login', { body: { email, password: DEMO_PASSWORD } })).cookie;

  /**
   * Tải một ảnh PNG nhỏ do sharp vẽ ra, trả id ảnh.
   * @param {string} cookie
   * @returns {Promise<number>}
   */
  async function upload(cookie) {
    const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#b22222' } }).png().toBuffer();
    const form = new FormData();
    form.append('files', new Blob([png], { type: 'image/png' }), 'anh.png');
    const res = await fetch(root + '/api/images', { method: 'POST', headers: { cookie }, body: form });
    assert.equal(res.status, 201);
    return (await res.json()).data[0].id;
  }

  const artisan = await login('artisan.demo@vcraft.test'); // chủ xuong-van-tho
  const other = await login('artisan2.demo@vcraft.test'); // chủ xuong-moc-mien
  const buyer = await login('buyer.demo@vcraft.test');
  const categories = (await get('/categories')).data;
  const scarf = categories.find((c) => c.slug === 'khan-lua');
  const published = await prisma.product.findMany({
    where: { status: 'PUBLISHED' }, orderBy: { price: 'asc' },
    include: { category: true, batch: { include: { milestones: true } } },
  });
  for (const product of published) {
    assert.equal(product.batch.workshopId, product.workshopId);
    assert.ok(product.batch.milestones.length);
  }
  const publishedCount = published.length;
  const batchId = async (code) => (await prisma.batch.findUnique({ where: { code } })).id;

  await t.test('Sản phẩm công khai: lọc, sắp xếp, phân trang', async () => {
    const all = await get('/products');
    assert.equal(all.meta.total, published.length);
    assert.deepEqual(
      Object.keys(all.data[0]).sort(),
      ['category', 'id', 'isUnique', 'name', 'price', 'slug', 'thumbUrl', 'unit', 'workshop'],
    );
    assert.equal(typeof all.data[0].price, 'number');

    const slugs = async (query) => (await get('/products?' + (query.includes('limit=') ? '' : 'limit=50&') + query)).data.map((p) => p.slug);
    const ascending = published.map(p => p.slug);
    assert.deepEqual(await slugs('sort=price_asc'), ascending);
    assert.deepEqual(await slugs('sort=price_desc'), ascending.toReversed());
    assert.deepEqual(await slugs('minPrice=400000&maxPrice=500000'), ['vp-van01']);
    assert.deepEqual(await slugs('category=khan-lua&sort=price_asc'), published.filter(p => p.category.id === scarf.id).map(p => p.slug));
    assert.deepEqual(await slugs('workshop=xuong-moc-mien'), ['vp-cham02']);
    assert.deepEqual(await slugs('q=' + encodeURIComponent('hoa sen')), ['vp-cham02']);
    assert.equal((await slugs('material=' + encodeURIComponent('tơ tằm'))).length, published.filter(p => p.material === 'Tơ tằm').length);
    assert.deepEqual(await slugs('limit=2&page=2&sort=price_asc'), ascending.slice(2, 4));

    const { error } = await get('/products?minPrice=500000&maxPrice=100000', 400);
    assert.equal(error.details[0].field, 'maxPrice');
    assert.equal((await get('/products?sort=gia', 400)).error.details[0].field, 'sort');
    assert.equal((await get('/products?minPrice=-1', 400)).error.details[0].field, 'minPrice');
  });

  await t.test('Giá trị bộ lọc và chi tiết sản phẩm', async () => {
    const { data: facets } = await get('/products/facets');
    for (const key of ['color', 'material', 'pattern']) {
      assert.deepEqual(facets[key + 's'].sort(), [...new Set(published.map(p => p[key]))].sort());
    }
    assert.deepEqual(facets.priceRange, { min: Number(published[0].price), max: Number(published.at(-1).price) });

    const { data } = await get('/products/vp-van01');
    assert.equal(data.batch.code, 'VP-VAN01');
    assert.equal(data.workshop.slug, 'xuong-van-tho');
    assert.equal(data.images.length, 1);
    assert.equal(typeof data.stockQty, 'number');
    assert.deepEqual(data.sameBatch, []);
    assert.equal((await get('/products/khong-co', 404)).error.code, 'NOT_FOUND');
  });

  let imageA;
  let imageB;
  let otherImage;
  await t.test('Nghệ nhân sửa hồ sơ xưởng mình; slug không đổi', async () => {
    assert.equal((await call('GET', '/artisan/workshop', { expected: 401 })).error.code, 'UNAUTHENTICATED');
    assert.equal((await call('GET', '/artisan/workshop', { cookie: buyer, expected: 403 })).error.code, 'FORBIDDEN');
    assert.equal((await call('GET', '/artisan/workshop', { cookie: artisan })).data.slug, 'xuong-van-tho');

    imageA = await upload(artisan);
    imageB = await upload(artisan);
    otherImage = await upload(other);

    const { data } = await call('PATCH', '/artisan/workshop', {
      cookie: artisan,
      body: {
        name: 'Xưởng Vân Thọ Mới', tagline: 'Ba đời dệt lụa', lat: 20.9812, lng: 105.7741,
        isOpenForVisit: false, categoryIds: [scarf.id, scarf.id], coverImageId: imageA,
      },
    });
    assert.equal(data.slug, 'xuong-van-tho');
    assert.equal(data.name, 'Xưởng Vân Thọ Mới');
    assert.deepEqual(data.categories.map((c) => c.slug), ['khan-lua']);
    assert.equal(data.coverImage.id, imageA);
    const pin = (await get('/workshops/map')).data.find((p) => p.slug === 'xuong-van-tho');
    assert.deepEqual([pin.lat, pin.lng, pin.isOpenForVisit], [20.9812, 105.7741, false]);

    // Chuỗi rỗng = xóa nội dung ô
    assert.equal((await call('PATCH', '/artisan/workshop', { cookie: artisan, body: { tagline: '' } })).data.tagline, null);

    for (const [body, field] of [
      [{ lat: 21 }, 'lng'],
      [{ coverImageId: otherImage }, 'coverImageId'],
      [{ categoryIds: [9999] }, 'categoryIds'],
      [{ phone: '123' }, 'phone'],
      [{ name: '' }, 'name'],
    ]) {
      const { error } = await call('PATCH', '/artisan/workshop', { cookie: artisan, body, expected: 400 });
      assert.equal(error.details[0].field, field, JSON.stringify(body));
    }
  });

  await t.test('Thay thư viện ảnh xưởng theo đúng thứ tự', async () => {
    const { data } = await call('PUT', '/artisan/workshop/images', {
      cookie: artisan,
      body: [{ imageId: imageB, caption: 'Khung cửi' }, { imageId: imageA }],
    });
    assert.deepEqual(data.images.map((i) => [i.image.id, i.caption]), [[imageB, 'Khung cửi'], [imageA, null]]);
    const pub = (await get('/workshops/xuong-van-tho')).data;
    assert.deepEqual(pub.images.map((i) => i.image.id), [imageB, imageA]);

    await call('PUT', '/artisan/workshop/images', { cookie: artisan, body: [{ imageId: otherImage }], expected: 400 });
    await call('PUT', '/artisan/workshop/images', { cookie: artisan, body: [{ imageId: imageA }, { imageId: imageA }], expected: 400 });

    // Ảnh đang dùng không xóa được; ảnh chưa dùng thì xóa được
    assert.equal((await call('DELETE', '/images/' + imageA, { cookie: artisan, expected: 409 })).error.code, 'IMAGE_IN_USE');
    await call('DELETE', '/images/' + (await upload(artisan)), { cookie: artisan, expected: 204 });
  });

  await t.test('Giấy chứng nhận: thêm, sửa, xóa đúng xưởng', async () => {
    const { data: cert } = await call('POST', '/artisan/certificates', {
      cookie: artisan,
      expected: 201,
      body: { name: 'Nghệ nhân làng nghề', issuer: 'UBND Hà Đông', issuedDate: '2020-05-01', imageId: imageA },
    });
    assert.deepEqual(
      { name: cert.name, issuer: cert.issuer, issuedDate: cert.issuedDate, imageId: cert.image.id },
      { name: 'Nghệ nhân làng nghề', issuer: 'UBND Hà Đông', issuedDate: '2020-05-01', imageId: imageA },
    );

    for (const [body, field] of [
      [{ name: 'Chứng nhận', issuedDate: '2999-01-01' }, 'issuedDate'],
      [{ name: 'Chứng nhận', issuedDate: '01/05/2020' }, 'issuedDate'],
      [{ name: 'Chứng nhận', imageId: otherImage }, 'imageId'],
      [{ issuer: 'Thiếu tên' }, 'name'],
    ]) {
      const { error } = await call('POST', '/artisan/certificates', { cookie: artisan, body, expected: 400 });
      assert.equal(error.details[0].field, field, JSON.stringify(body));
    }

    // Xưởng khác sửa, xóa chứng nhận này → 404, không phải 403
    await call('PATCH', '/artisan/certificates/' + cert.id, { cookie: other, body: { name: 'Sửa trộm' }, expected: 404 });
    await call('DELETE', '/artisan/certificates/' + cert.id, { cookie: other, expected: 404 });

    const { data: edited } = await call('PATCH', '/artisan/certificates/' + cert.id, {
      cookie: artisan, body: { issuer: null, issuedDate: null },
    });
    assert.deepEqual([edited.name, edited.issuer, edited.issuedDate], ['Nghệ nhân làng nghề', null, null]);
    assert.ok((await get('/workshops/xuong-van-tho')).data.certificates.some((c) => c.id === cert.id));

    await call('DELETE', '/artisan/certificates/' + cert.id, { cookie: artisan, expected: 204 });
    await call('DELETE', '/artisan/certificates/' + cert.id, { cookie: artisan, expected: 404 });
    await call('PATCH', '/artisan/certificates/abc', { cookie: artisan, body: {}, expected: 400 });
  });

  await t.test('Nghệ nhân quản lý sản phẩm: nháp, đăng cần lô, ẩn, xóa nháp', async () => {
    const base = { name: 'Khăn lụa thử', categoryId: scarf.id, price: 300000, unit: 'CHIEC', stockQty: 5 };

    const { data: draft } = await call('POST', '/artisan/products', { cookie: artisan, body: base, expected: 201 });
    assert.deepEqual(
      [draft.status, draft.slug, draft.coverImageId, draft.imageIds, draft.isUnique],
      ['DRAFT', 'khan-lua-thu', null, [], false],
    );
    // Trùng tên thì slug thêm số
    const { data: twin } = await call('POST', '/artisan/products', {
      cookie: artisan, expected: 201, body: { ...base, imageIds: [imageA, imageB] },
    });
    assert.equal(twin.slug, 'khan-lua-thu-2');
    assert.equal(twin.coverImageId, imageA); // không chọn thì lấy ảnh đầu tiên
    assert.deepEqual(twin.images.map((i) => i.id), [imageA, imageB]);

    for (const [body, field] of [
      [{ ...base, price: -1 }, 'price'],
      [{ ...base, stockQty: 1.234 }, 'stockQty'],
      [{ ...base, unit: 'CAI' }, 'unit'],
      [{ ...base, categoryId: 9999 }, 'categoryId'],
      [{ ...base, imageIds: [otherImage] }, 'imageIds'],
      [{ ...base, imageIds: [imageA], coverImageId: imageB }, 'coverImageId'],
      [{ ...base, batchId: await batchId('VP-CHAM02') }, 'batchId'],
      [{ name: 'Thiếu giá', categoryId: scarf.id, unit: 'CHIEC', stockQty: 1 }, 'price'],
    ]) {
      const { error } = await call('POST', '/artisan/products', { cookie: artisan, body, expected: 400 });
      assert.equal(error.details[0].field, field, JSON.stringify(body));
    }

    // Đăng khi chưa có lô, hoặc lô chưa có mốc nhật ký nào → PRODUCT_NEEDS_BATCH
    const url = '/artisan/products/' + twin.id;
    assert.equal(
      (await call('POST', '/artisan/products', { cookie: artisan, body: { ...base, status: 'PUBLISHED' }, expected: 409 }))
        .error.code,
      'PRODUCT_NEEDS_BATCH',
    );
    await call('PATCH', url, { cookie: artisan, body: { status: 'PUBLISHED' }, expected: 409 });
    const { data: emptyBatch } = await call('POST', '/artisan/batches', {
      cookie: artisan, expected: 201, body: { name: 'Lô chưa ghi nhật ký', startedOn: '2026-12-01' },
    });
    await call('PATCH', url, { cookie: artisan, body: { batchId: emptyBatch.id, status: 'PUBLISHED' }, expected: 409 });

    const { data: published } = await call('PATCH', url, {
      cookie: artisan,
      body: { batchId: await batchId('VP-VAN01'), status: 'PUBLISHED', color: 'Ngà', imageIds: [imageB] },
    });
    assert.equal(published.status, 'PUBLISHED');
    assert.equal(published.coverImageId, imageB); // ảnh đại diện cũ bị gỡ thì lấy ảnh đầu tiên còn lại
    assert.equal((await get('/products')).meta.total, publishedCount + 1);
    assert.deepEqual((await get('/products?color=' + encodeURIComponent('ngà'))).data.map((p) => p.slug), ['khan-lua-thu-2']);
    assert.ok((await get('/products/facets')).data.colors.includes('Ngà'));
    assert.deepEqual((await get('/products/vp-van01')).data.sameBatch.map((p) => p.slug), ['khan-lua-thu-2']);
    // Gỡ lô của sản phẩm đang đăng cũng bị chặn
    await call('PATCH', url, { cookie: artisan, body: { batchId: null }, expected: 409 });

    // Đã đăng: không về nháp, không xóa cứng, chỉ ẩn
    assert.equal(
      (await call('PATCH', url, { cookie: artisan, body: { status: 'DRAFT' }, expected: 400 })).error.details[0].field,
      'status',
    );
    assert.equal((await call('DELETE', url, { cookie: artisan, expected: 409 })).error.code, 'PRODUCT_NOT_DRAFT');
    await call('PATCH', url, { cookie: artisan, body: { status: 'HIDDEN' } });
    await get('/products/khan-lua-thu-2', 404);
    assert.equal((await get('/products')).meta.total, publishedCount);

    // Xưởng khác không thấy, không sửa, không xóa được
    await call('GET', url, { cookie: other, expected: 404 });
    await call('PATCH', url, { cookie: other, body: { price: 1 }, expected: 404 });
    await call('DELETE', url, { cookie: other, expected: 404 });
    await call('GET', '/artisan/products', { cookie: buyer, expected: 403 });

    const hidden = await call('GET', '/artisan/products?status=HIDDEN', { cookie: artisan });
    assert.deepEqual(hidden.data.map((p) => p.id), [twin.id]);
    assert.deepEqual(hidden.data[0].imageIds, [imageB]);
    assert.equal((await call('GET', '/artisan/products', { cookie: artisan })).meta.total, 3); // 1 mẫu + 2 vừa tạo
    assert.equal((await call('GET', '/artisan/products?status=XOA', { cookie: artisan, expected: 400 })).error.code, 'VALIDATION_FAILED');

    await call('DELETE', '/artisan/products/' + draft.id, { cookie: artisan, expected: 204 });
    await call('GET', '/artisan/products/' + draft.id, { cookie: artisan, expected: 404 });
  });
});
