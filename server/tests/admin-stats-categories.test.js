// Kiểm thử số liệu tổng quan của Admin và Admin thêm, sửa danh mục.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'VcraftDemo123';

test('Admin: số liệu tổng quan và danh mục', async (t) => {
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
   * Gọi API, kiểm tra mã HTTP và trả body JSON.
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
  /**
   * Đăng nhập tài khoản demo và trả cookie phiên.
   * @param {string} email
   * @returns {Promise<string>}
   */
  async function login(email) {
    const res = await fetch(root + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: DEMO_PASSWORD }),
    });
    assert.equal(res.status, 200);
    return res.headers.get('set-cookie').split(';')[0];
  }
  const admin = await login('admin.demo@vcraft.test');
  const artisan = await login('artisan.demo@vcraft.test');

  await t.test('Chỉ Admin xem số liệu và sửa danh mục', async () => {
    await call('GET', '/admin/stats', { expected: 401 });
    await call('GET', '/admin/stats', { cookie: artisan, expected: 403 });
    await call('POST', '/admin/categories', { cookie: artisan, body: {}, expected: 403 });
    await call('PATCH', '/admin/categories/1', { cookie: artisan, body: {}, expected: 403 });
  });

  await t.test('Số liệu khớp CSDL, đủ mọi vai trò và trạng thái (chưa có thì 0)', async () => {
    const { data } = await call('GET', '/admin/stats', { cookie: admin });
    assert.equal(data.workshops, await prisma.workshop.count());
    assert.equal(data.products, await prisma.product.count());
    assert.deepEqual(Object.keys(data.usersByRole).sort(), ['ADMIN', 'ARTISAN', 'BUYER']);
    assert.deepEqual(Object.keys(data.quotesByStatus).sort(),
      ['ACCEPTED', 'BIDDING', 'CANCELLED', 'DELIVERED', 'DRAFT', 'IN_PRODUCTION', 'SENT']);
    for (const role of ['ADMIN', 'ARTISAN', 'BUYER']) {
      assert.equal(data.usersByRole[role], await prisma.user.count({ where: { role } }));
    }
    // So từng trạng thái với CSDL, kể cả trạng thái chưa có yêu cầu nào (phải là 0, không thiếu khóa)
    for (const [status, n] of Object.entries(data.quotesByStatus)) {
      assert.equal(n, await prisma.quoteRequest.count({ where: { status } }));
    }
  });

  await t.test('Thêm danh mục: slug từ tên, trùng thì thêm số, hiện ở danh sách công khai', async () => {
    const { data } = await call('POST', '/admin/categories', {
      cookie: admin, expected: 201, body: { name: 'Khăn lụa', defaultUnit: 'CHIEC', sortOrder: 99 },
    });
    assert.equal(data.slug, 'khan-lua-2'); // seed đã có "Khăn lụa"
    assert.deepEqual(Object.keys(data).sort(), ['defaultUnit', 'id', 'name', 'slug', 'sortOrder']);

    const plain = await call('POST', '/admin/categories', {
      cookie: admin, expected: 201, body: { name: 'Tranh thêu', defaultUnit: 'BO' },
    });
    assert.equal(plain.data.slug, 'tranh-theu');
    assert.equal(plain.data.sortOrder, 0);

    const list = (await call('GET', '/categories')).data;
    assert.equal(list.at(-1).id, data.id); // sortOrder 99 đứng cuối
  });

  await t.test('Thêm danh mục sai → 400 đúng ô', async () => {
    const cases = [
      [{ defaultUnit: 'MET' }, 'name'],
      [{ name: 'Lụa', defaultUnit: 'KG' }, 'defaultUnit'],
      [{ name: 'Lụa', defaultUnit: 'MET', sortOrder: -1 }, 'sortOrder'],
      [{ name: 'Lụa', defaultUnit: 'MET', sortOrder: 1.5 }, 'sortOrder'],
    ];
    for (const [body, field] of cases) {
      const { error } = await call('POST', '/admin/categories', { cookie: admin, body, expected: 400 });
      assert.equal(error.details[0].field, field);
    }
  });

  await t.test('Sửa danh mục: slug giữ nguyên, chỉ đổi trường gửi lên; không có → 404', async () => {
    const category = await prisma.category.findFirstOrThrow({ orderBy: { id: 'asc' } });
    const { data } = await call('PATCH', `/admin/categories/${category.id}`, {
      cookie: admin, body: { name: 'Tên mới hoàn toàn', sortOrder: 5 },
    });
    assert.equal(data.name, 'Tên mới hoàn toàn');
    assert.equal(data.slug, category.slug);
    assert.equal(data.defaultUnit, category.defaultUnit);
    assert.equal(data.sortOrder, 5);
    await call('PATCH', '/admin/categories/999999', { cookie: admin, body: { name: 'Không có' }, expected: 404 });
    await call('PATCH', '/admin/categories/abc', { cookie: admin, body: {}, expected: 400 });
  });
});
