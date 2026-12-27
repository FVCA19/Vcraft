// Kiểm thử API công khai của danh mục và xưởng: lọc, phân trang, bản đồ, hồ sơ, ẩn xưởng bị khóa.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

test('Danh mục và xưởng: phần khách xem được', async (t) => {
  const schema = 'be1_test_' + randomBytes(8).toString('hex');
  const dbUrl = new URL(process.env.DATABASE_URL);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(dbUrl.hostname));
  dbUrl.searchParams.set('schema', schema);
  process.env.DATABASE_URL = dbUrl.href;
  process.env.NODE_ENV = 'test';
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { stdio: 'pipe' });
  const { prisma } = await import('../src/utils/prisma.js');
  t.after(async () => {
    await prisma.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    await prisma.$disconnect();
  });
  execFileSync(process.execPath, ['prisma/seed.js'], { stdio: 'pipe' });

  const { createApp } = await import('../src/app.js');
  t.mock.method(PrismaSessionStore.prototype, 'startInterval', () => {});
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;

  /**
   * Gọi API GET công khai, kiểm tra mã HTTP và trả cả JSON.
   * @param {string} path Đường dẫn sau /api, có thể kèm query.
   * @param {number} [expected=200]
   * @returns {Promise<{ data?: any, meta?: object, error?: object }>}
   */
  async function get(path, expected = 200) {
    const res = await fetch(root + '/api' + path);
    const json = await res.json();
    assert.equal(res.status, expected, `GET ${path} → ${JSON.stringify(json.error)}`);
    return json;
  }

  // Seed tạo 10 xưởng demo + 1 xưởng "mới cấp" (chưa mở cửa, chưa có danh mục)
  const TOTAL = 11;

  await t.test('Danh mục sắp theo sortOrder', async () => {
    const { data } = await get('/categories');
    assert.deepEqual(data.map((c) => c.slug), ['khan-lua', 'vai-lua-van', 'ao-dai-lua', 'ca-vat-lua']);
    assert.deepEqual(Object.keys(data[0]).sort(), ['defaultUnit', 'id', 'name', 'slug', 'sortOrder']);
  });

  await t.test('Danh sách xưởng: phân trang, tìm kiếm, lọc', async () => {
    const all = await get('/workshops');
    assert.deepEqual(all.meta, { page: 1, limit: 20, total: TOTAL });
    const card = all.data[0];
    assert.deepEqual(
      Object.keys(card).sort(),
      ['address', 'categories', 'isOpenForVisit', 'name', 'slug', 'tagline', 'thumbUrl'],
    );

    const page2 = await get('/workshops?limit=4&page=2');
    assert.equal(page2.data.length, 4);
    assert.equal(page2.data[0].slug, all.data[4].slug);
    assert.equal((await get('/workshops?limit=4&page=9')).data.length, 0);

    // Không phân biệt hoa thường
    const found = await get('/workshops?q=' + encodeURIComponent('VÂN THỌ'));
    assert.deepEqual(found.data.map((w) => w.slug), ['xuong-demo-vcraft']);
    assert.equal((await get('/workshops?q=' + encodeURIComponent('ngõ 8 '))).meta.total, 1);

    // Xưởng i có danh mục i và i+1 (vòng 4), nên khan-lua thuộc các xưởng 0, 3, 4, 7, 8
    const scarves = await get('/workshops?category=khan-lua');
    assert.equal(scarves.meta.total, 5);
    assert.ok(scarves.data.every((w) => w.categories.some((c) => c.slug === 'khan-lua')));
    assert.equal((await get('/workshops?category=khong-co')).meta.total, 0);

    assert.equal((await get('/workshops?openForVisit=true')).meta.total, TOTAL - 1);
    assert.deepEqual((await get('/workshops?openForVisit=false')).data.map((w) => w.slug), ['xuong-moi-cap']);
  });

  await t.test('Tham số sai báo 400 đúng ô', async () => {
    for (const [query, field] of [['openForVisit=co', 'openForVisit'], ['limit=0', 'limit'], ['limit=51', 'limit'], ['page=-1', 'page']]) {
      const { error } = await get('/workshops?' + query, 400);
      assert.equal(error.code, 'VALIDATION_FAILED');
      assert.equal(error.details[0].field, field);
    }
  });

  await t.test('Ghim bản đồ: đủ xưởng, tọa độ là số', async () => {
    const { data, meta } = await get('/workshops/map');
    assert.equal(meta, undefined);
    assert.equal(data.length, TOTAL);
    const pin = data.find((p) => p.slug === 'xuong-demo-vcraft');
    assert.deepEqual(
      { lat: pin.lat, lng: pin.lng, isOpenForVisit: pin.isOpenForVisit },
      { lat: 20.979191, lng: 105.773575, isOpenForVisit: true },
    );
    assert.ok(!('latitude' in pin));
  });

  await t.test('Hồ sơ xưởng theo slug', async () => {
    const { data } = await get('/workshops/xuong-demo-vcraft');
    assert.equal(data.name, 'Xưởng Vân Thọ');
    assert.equal(typeof data.lat, 'number');
    assert.deepEqual(data.categories.map((c) => c.slug), ['khan-lua', 'vai-lua-van']);
    assert.ok(Array.isArray(data.images) && Array.isArray(data.certificates));

    const { error } = await get('/workshops/khong-ton-tai', 404);
    assert.equal(error.code, 'NOT_FOUND');
  });

  await t.test('Xưởng của nghệ nhân bị khóa bị ẩn khỏi mọi API công khai', async () => {
    const workshop = await prisma.workshop.findUnique({ where: { slug: 'xuong-demo-2' } });
    await prisma.user.update({ where: { id: workshop.ownerId }, data: { status: 'LOCKED' } });

    assert.equal((await get('/workshops')).meta.total, TOTAL - 1);
    assert.ok(!(await get('/workshops/map')).data.some((p) => p.slug === 'xuong-demo-2'));
    await get('/workshops/xuong-demo-2', 404);
  });
});
