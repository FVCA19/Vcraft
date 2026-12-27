// Kiểm thử tin tức công khai: chỉ tin đã đăng, tin ghim lên đầu, lọc loại, phân trang, chi tiết theo slug.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

test('Tin tức công khai', async (t) => {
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
    const res = await fetch(root + '/api' + path);
    const json = await res.json();
    assert.equal(res.status, expected, `GET ${path} → ${JSON.stringify(json.error)}`);
    return json;
  }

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
});
