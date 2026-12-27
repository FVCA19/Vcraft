// Kiểm thử tin tức: trang công khai (chỉ tin đã đăng, ghim lên đầu, lọc, chi tiết) và Admin tạo, sửa, đăng, ẩn, xóa tin.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'VcraftDemo123';

test('Tin tức: công khai và Admin quản lý', async (t) => {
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
   * Gọi API công khai, kiểm tra mã HTTP và trả body JSON.
   * @param {string} path Đường dẫn sau /api.
   * @param {number} [expected=200]
   * @returns {Promise<any>}
   */
  async function get(path, expected = 200) {
    return call('GET', path, { expected });
  }

  /**
   * Gọi API, kiểm tra mã HTTP và trả body JSON (rỗng khi 204).
   * @param {string} method
   * @param {string} path Đường dẫn sau /api.
   * @param {{ body?: object, cookie?: string, expected?: number }} [options]
   * @returns {Promise<any>}
   */
  async function call(method, path, { body, cookie, expected = 200 } = {}) {
    const res = await fetch(root + '/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
      body: body && JSON.stringify(body),
    });
    const json = res.status === 204 ? {} : await res.json();
    assert.equal(res.status, expected, `${method} ${path} → ${JSON.stringify(json.error)}`);
    return json;
  }
  const login = async (email) => {
    const res = await fetch(root + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: DEMO_PASSWORD }),
    });
    assert.equal(res.status, 200);
    return res.headers.get('set-cookie').split(';')[0];
  };

  // Seed chưa có tin; Admin đăng tin ở API admin (việc sau), nên tạo thẳng bằng Prisma
  await prisma.news.deleteMany();
  const { id: authorId } = await prisma.user.findFirstOrThrow({ where: { role: 'ADMIN' } });
  const cover = await prisma.image.findFirstOrThrow();
  const day = (d) => new Date(`2026-12-${String(d).padStart(2, '0')}T08:00:00Z`);
  const base = { authorId, content: '# Nội dung\n\nChi tiết tin.', status: 'PUBLISHED' };
  await prisma.news.createMany({
    data: [
      { ...base, slug: 'gia-to-thang-12', title: 'Giá tơ tháng 12', type: 'GIA_NGUYEN_LIEU', publishedAt: day(10), summary: 'Tơ tằm tăng nhẹ', coverImageId: cover.id },
      { ...base, slug: 'hoi-cho-lang-nghe', title: 'Hội chợ làng nghề', type: 'SU_KIEN', publishedAt: day(20) },
      { ...base, slug: 'lich-cat-dien-tuan-nay', title: 'Lịch cắt điện tuần này', type: 'LICH_CAT_DIEN', publishedAt: day(5), isPinned: true },
      { ...base, slug: 'ban-nhap', title: 'Bản nháp', type: 'CHINH_SACH', status: 'DRAFT' },
      { ...base, slug: 'tin-da-an', title: 'Tin đã ẩn', type: 'CHINH_SACH', status: 'HIDDEN', publishedAt: day(25), isPinned: true },
    ],
  });

  await t.test('Chỉ tin đã đăng; tin ghim lên đầu rồi mới nhất trước', async () => {
    const { data, meta } = await get('/news');
    assert.deepEqual(meta, { page: 1, limit: 20, total: 3 });
    assert.deepEqual(data.map((n) => n.slug), ['lich-cat-dien-tuan-nay', 'hoi-cho-lang-nghe', 'gia-to-thang-12']);
    assert.deepEqual(Object.keys(data[0]).sort(),
      ['coverUrl', 'id', 'isPinned', 'publishedAt', 'slug', 'summary', 'title', 'type']);
    assert.equal(data[2].coverUrl, cover.mediumPath);
    assert.equal(data[0].coverUrl, null);
  });

  await t.test('Lọc loại tin và phân trang', async () => {
    const { data } = await get('/news?type=SU_KIEN');
    assert.deepEqual(data.map((n) => n.slug), ['hoi-cho-lang-nghe']);
    const page2 = await get('/news?limit=2&page=2');
    assert.deepEqual(page2.data.map((n) => n.slug), ['gia-to-thang-12']);
    assert.equal(page2.meta.total, 3);
  });

  await t.test('Tham số sai → 400 đúng ô', async () => {
    for (const [query, field] of [['type=KHAC', 'type'], ['limit=0', 'limit'], ['page=abc', 'page']]) {
      const { error } = await get('/news?' + query, 400);
      assert.equal(error.details[0].field, field);
    }
  });

  await t.test('Chi tiết có nội dung; tin nháp, đã ẩn, không có → 404', async () => {
    const { data } = await get('/news/gia-to-thang-12');
    assert.equal(data.content, base.content);
    assert.equal(data.status, 'PUBLISHED');
    assert.equal(data.summary, 'Tơ tằm tăng nhẹ');
    for (const slug of ['ban-nhap', 'tin-da-an', 'khong-co']) {
      assert.equal((await get('/news/' + slug, 404)).error.code, 'NOT_FOUND');
    }
  });

  // ===================== Admin quản lý tin =====================
  const admin = await login('admin.demo@vcraft.test');
  const buyer = await login('buyer.demo@vcraft.test');
  // Ảnh bìa phải do chính Admin tải lên: chép bản ghi ảnh có sẵn sang tên Admin (không cần file thật)
  const fields = ['originalPath', 'largePath', 'mediumPath', 'thumbPath', 'width', 'height', 'mimeType', 'sizeBytes'];
  const adminImage = await prisma.image.create({
    data: { ...Object.fromEntries(fields.map((f) => [f, cover[f]])), uploaderId: authorId },
  });

  await t.test('Chỉ Admin gọi được /api/admin/news', async () => {
    await call('GET', '/admin/news', { expected: 401 });
    await call('GET', '/admin/news', { cookie: buyer, expected: 403 });
    await call('POST', '/admin/news', { cookie: buyer, body: {}, expected: 403 });
  });

  await t.test('Danh sách Admin có mọi trạng thái, lọc status, kèm nội dung', async () => {
    const all = await call('GET', '/admin/news', { cookie: admin });
    assert.equal(all.meta.total, 5);
    assert.ok(all.data.every((n) => typeof n.content === 'string' && n.status));
    const drafts = await call('GET', '/admin/news?status=DRAFT', { cookie: admin });
    assert.deepEqual(drafts.data.map((n) => n.slug), ['ban-nhap']);
    await call('GET', '/admin/news?status=XOA', { cookie: admin, expected: 400 });
  });

  await t.test('Tạo tin: mặc định nháp, slug từ tiêu đề, trùng thì thêm số', async () => {
    const body = { title: 'Giá tơ tháng 12', type: 'GIA_NGUYEN_LIEU', content: 'Tơ tằm 1,2 triệu/kg' };
    const { data } = await call('POST', '/admin/news', { cookie: admin, body, expected: 201 });
    assert.equal(data.slug, 'gia-to-thang-12-2');
    assert.equal(data.status, 'DRAFT');
    assert.equal(data.publishedAt, null);
    assert.equal(data.isPinned, false);
    assert.equal((await prisma.news.findUnique({ where: { id: data.id } })).authorId, authorId);

    const now = await call('POST', '/admin/news', {
      cookie: admin, expected: 201,
      body: { ...body, title: 'Đăng ngay', status: 'PUBLISHED', coverImageId: adminImage.id, summary: '' },
    });
    assert.equal(now.data.slug, 'dang-ngay');
    assert.ok(now.data.publishedAt);
    assert.equal(now.data.summary, null);
    assert.equal(now.data.coverUrl, adminImage.mediumPath);
    await get('/news/dang-ngay');
  });

  await t.test('Tạo tin sai → 400 đúng ô', async () => {
    const cases = [
      [{ type: 'SU_KIEN', content: 'x' }, 'title'],
      [{ title: 'Tin', type: 'KHAC', content: 'x' }, 'type'],
      [{ title: 'Tin', type: 'SU_KIEN', content: '  ' }, 'content'],
      // Ảnh của người khác (ảnh seed do nghệ nhân tải lên)
      [{ title: 'Tin', type: 'SU_KIEN', content: 'x', coverImageId: cover.id }, 'coverImageId'],
    ];
    for (const [body, field] of cases) {
      const { error } = await call('POST', '/admin/news', { cookie: admin, body, expected: 400 });
      assert.equal(error.details[0].field, field);
    }
  });

  await t.test('Sửa: đăng ghi ngày, ẩn rồi đăng lại giữ ngày cũ, slug không đổi, không về nháp', async () => {
    const { id } = await prisma.news.findUniqueOrThrow({ where: { slug: 'ban-nhap' } });
    const published = (await call('PATCH', `/admin/news/${id}`, {
      cookie: admin, body: { status: 'PUBLISHED', title: 'Chính sách mới', isPinned: true },
    })).data;
    assert.equal(published.slug, 'ban-nhap');
    assert.equal(published.title, 'Chính sách mới');
    assert.ok(published.publishedAt);
    assert.equal((await get('/news')).data[0].slug, 'ban-nhap'); // ghim, đăng mới nhất

    await call('PATCH', `/admin/news/${id}`, { cookie: admin, body: { status: 'HIDDEN' } });
    await get('/news/ban-nhap', 404);
    const again = (await call('PATCH', `/admin/news/${id}`, { cookie: admin, body: { status: 'PUBLISHED' } })).data;
    assert.equal(again.publishedAt, published.publishedAt);

    const { error } = await call('PATCH', `/admin/news/${id}`, { cookie: admin, body: { status: 'DRAFT' }, expected: 400 });
    assert.equal(error.details[0].field, 'status');
    await call('PATCH', '/admin/news/999999', { cookie: admin, body: { title: 'Không có' }, expected: 404 });
  });

  await t.test('Xóa: chỉ tin nháp; tin đã đăng → 409 NEWS_NOT_DRAFT', async () => {
    const draft = await prisma.news.findUniqueOrThrow({ where: { slug: 'gia-to-thang-12-2' } });
    await call('DELETE', `/admin/news/${draft.id}`, { cookie: admin, expected: 204 });
    assert.equal(await prisma.news.count({ where: { id: draft.id } }), 0);

    const published = await prisma.news.findUniqueOrThrow({ where: { slug: 'dang-ngay' } });
    const { error } = await call('DELETE', `/admin/news/${published.id}`, { cookie: admin, expected: 409 });
    assert.equal(error.code, 'NEWS_NOT_DRAFT');
    await call('DELETE', `/admin/news/${draft.id}`, { cookie: admin, expected: 404 });
  });
});
