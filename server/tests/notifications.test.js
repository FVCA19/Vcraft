// Kiểm thử thông báo: danh sách của mình, lọc chưa đọc, đếm, đánh dấu đã đọc, không đụng thông báo người khác.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'VcraftDemo123';

test('Thông báo: xem, đếm, đánh dấu đã đọc', async (t) => {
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
  const { notify } = await import('../src/utils/notify.js');
  t.mock.method(PrismaSessionStore.prototype, 'startInterval', () => {});
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;

  /**
   * Gọi API, kiểm tra mã HTTP và trả cả body JSON.
   * @param {string} method
   * @param {string} path Đường dẫn sau /api.
   * @param {{ cookie?: string, expected?: number }} [options]
   * @returns {Promise<{ json: any, cookie: string | undefined }>}
   */
  async function call(method, path, { body, cookie, expected = 200 } = {}) {
    const res = await fetch(root + '/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
      body: body && JSON.stringify(body),
    });
    const json = res.status === 204 ? {} : await res.json();
    assert.equal(res.status, expected, `${method} ${path} → ${JSON.stringify(json.error)}`);
    return { json, cookie: res.headers.get('set-cookie')?.split(';')[0] };
  }
  const login = async (email) =>
    (await call('POST', '/auth/login', { body: { email, password: DEMO_PASSWORD } })).cookie;

  const buyer = await login('buyer.demo@vcraft.test');
  const artisan = await login('artisan.demo@vcraft.test');
  const buyerId = (await call('GET', '/auth/me', { cookie: buyer })).json.data.id;
  const artisanId = (await call('GET', '/auth/me', { cookie: artisan })).json.data.id;

  // Bắt đầu từ số 0 để đếm cho chắc, không phụ thuộc seed có sẵn thông báo hay không
  await prisma.notification.deleteMany({ where: { userId: { in: [buyerId, artisanId] } } });
  const first = await notify(buyerId, 'BID_RECEIVED', 'Có giá chào mới', '/bao-gia/BG-2026-0001');
  await notify(buyerId, 'BID_RECEIVED', 'Có giá chào thứ hai', '/bao-gia/BG-2026-0001');
  const third = await notify(buyerId, 'QUOTE_CANCELLED', 'Yêu cầu đã hủy');
  const others = await notify(artisanId, 'QUOTE_NEW', 'Có yêu cầu mới', '/bao-gia/BG-2026-0001');

  await t.test('Chưa đăng nhập → 401', async () => {
    await call('GET', '/notifications', { expected: 401 });
    await call('GET', '/notifications/unread-count', { expected: 401 });
    await call('POST', '/notifications/read-all', { expected: 401 });
  });

  await t.test('Danh sách chỉ có thông báo của mình, mới nhất trước, có phân trang', async () => {
    const { json } = await call('GET', '/notifications', { cookie: buyer });
    assert.deepEqual(json.meta, { page: 1, limit: 20, total: 3 });
    assert.deepEqual(json.data.map((n) => n.id), [third.id, third.id - 1, first.id]);
    assert.deepEqual(Object.keys(json.data[0]).sort(), ['createdAt', 'id', 'link', 'readAt', 'title', 'type']);
    assert.equal(json.data[0].link, null);
    assert.equal(json.data[0].readAt, null);

    const page2 = (await call('GET', '/notifications?limit=2&page=2', { cookie: buyer })).json;
    assert.deepEqual(page2.data.map((n) => n.id), [first.id]);
    assert.equal(page2.meta.total, 3);
  });

  await t.test('Tham số sai → 400 đúng ô', async () => {
    for (const [query, field] of [['unreadOnly=1', 'unreadOnly'], ['limit=51', 'limit'], ['page=0', 'page']]) {
      const { json } = await call('GET', '/notifications?' + query, { cookie: buyer, expected: 400 });
      assert.equal(json.error.details[0].field, field);
    }
    await call('POST', '/notifications/abc/read', { cookie: buyer, expected: 400 });
  });

  await t.test('Đánh dấu một thông báo: số chưa đọc giảm, lọc unreadOnly bỏ nó ra', async () => {
    assert.equal((await call('GET', '/notifications/unread-count', { cookie: buyer })).json.data.count, 3);
    await call('POST', `/notifications/${first.id}/read`, { cookie: buyer, expected: 204 });
    const { readAt } = await prisma.notification.findUnique({ where: { id: first.id } });
    assert.ok(readAt);

    // Đọc lại lần nữa vẫn 204 và giữ thời điểm đọc lần đầu
    await call('POST', `/notifications/${first.id}/read`, { cookie: buyer, expected: 204 });
    const again = await prisma.notification.findUnique({ where: { id: first.id } });
    assert.equal(again.readAt.getTime(), readAt.getTime());

    assert.deepEqual((await call('GET', '/notifications/unread-count', { cookie: buyer })).json.data, { count: 2 });
    const unread = (await call('GET', '/notifications?unreadOnly=true', { cookie: buyer })).json;
    assert.equal(unread.meta.total, 2);
    assert.ok(unread.data.every((n) => n.readAt === null));
    assert.equal((await call('GET', '/notifications?unreadOnly=false', { cookie: buyer })).json.meta.total, 3);
  });

  await t.test('Thông báo của người khác hoặc không tồn tại → 404', async () => {
    const { json } = await call('POST', `/notifications/${others.id}/read`, { cookie: buyer, expected: 404 });
    assert.equal(json.error.code, 'NOT_FOUND');
    await call('POST', '/notifications/999999/read', { cookie: buyer, expected: 404 });
    const row = await prisma.notification.findUnique({ where: { id: others.id } });
    assert.equal(row.readAt, null);
  });

  await t.test('Đánh dấu tất cả chỉ đụng thông báo của mình', async () => {
    const before = await prisma.notification.findUnique({ where: { id: first.id } });
    await call('POST', '/notifications/read-all', { cookie: buyer, expected: 204 });
    assert.equal((await call('GET', '/notifications/unread-count', { cookie: buyer })).json.data.count, 0);
    const after = await prisma.notification.findUnique({ where: { id: first.id } });
    assert.equal(after.readAt.getTime(), before.readAt.getTime());
    assert.equal((await call('GET', '/notifications/unread-count', { cookie: artisan })).json.data.count, 1);
  });
});
