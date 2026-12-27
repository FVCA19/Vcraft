// Kiểm thử Admin quản lý người dùng: danh sách có lọc, khóa/mở khóa (đăng xuất ngay), cấp lại mật khẩu tạm.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'VcraftDemo123';

test('Admin quản lý người dùng', async (t) => {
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
  /**
   * Đăng nhập và trả cookie phiên.
   * @param {string} email
   * @param {string} [password]
   * @returns {Promise<string>}
   */
  async function login(email, password = DEMO_PASSWORD) {
    const res = await fetch(root + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    assert.equal(res.status, 200, 'Đăng nhập ' + email);
    return res.headers.get('set-cookie').split(';')[0];
  }
  const idOf = async (email) => (await prisma.user.findUniqueOrThrow({ where: { email } })).id;

  const admin = await login('admin.demo@vcraft.test');
  const buyer = await login('buyer.demo@vcraft.test');
  const adminId = await idOf('admin.demo@vcraft.test');
  const buyerId = await idOf('buyer.demo@vcraft.test');
  const artisanId = await idOf('artisan.demo@vcraft.test');

  await t.test('Khách gọi API /api/admin/ → 403, chưa đăng nhập → 401', async () => {
    await call('GET', '/admin/users', { expected: 401 });
    for (const [method, path] of [
      ['GET', '/admin/users'],
      ['PATCH', `/admin/users/${artisanId}/status`],
      ['POST', `/admin/users/${artisanId}/reset-password`],
      ['GET', '/admin/news'],
      ['POST', '/admin/artisans'],
    ]) {
      const body = method === 'GET' ? undefined : {};
      const { error } = await call(method, path, { cookie: buyer, body, expected: 403 });
      assert.equal(error.code, 'FORBIDDEN');
    }
  });

  await t.test('Danh sách lọc role, status, q; có createdAt, lastLoginAt; không lộ mật khẩu', async () => {
    const all = await call('GET', '/admin/users', { cookie: admin });
    assert.equal(all.meta.total, await prisma.user.count());
    const user = all.data.find((u) => u.id === buyerId);
    assert.ok(user.createdAt && user.lastLoginAt);
    assert.equal(user.passwordHash, undefined);

    const artisans = await call('GET', '/admin/users?role=ARTISAN', { cookie: admin });
    assert.ok(artisans.data.length > 0 && artisans.data.every((u) => u.role === 'ARTISAN' && u.workshop));

    const found = await call('GET', '/admin/users?q=BUYER.DEMO', { cookie: admin });
    assert.deepEqual(found.data.map((u) => u.id), [buyerId]);

    assert.equal((await call('GET', '/admin/users?status=LOCKED', { cookie: admin })).meta.total, 0);
    for (const [query, field] of [['role=KHACH', 'role'], ['status=X', 'status'], ['limit=51', 'limit']]) {
      const { error } = await call('GET', '/admin/users?' + query, { cookie: admin, expected: 400 });
      assert.equal(error.details[0].field, field);
    }
  });

  await t.test('Khóa: tab đang đăng nhập → 401, không đăng nhập lại được; mở khóa thì vào lại được', async () => {
    const artisan = await login('artisan.demo@vcraft.test');
    const otherDevice = await login('artisan.demo@vcraft.test');
    await call('GET', '/notifications', { cookie: artisan });

    const { data } = await call('PATCH', `/admin/users/${artisanId}/status`, { cookie: admin, body: { status: 'LOCKED' } });
    assert.equal(data.status, 'LOCKED');
    for (const cookie of [artisan, otherDevice]) {
      assert.equal((await call('GET', '/notifications', { cookie, expected: 401 })).error.code, 'UNAUTHENTICATED');
    }
    const locked = await call('POST', '/auth/login', {
      body: { email: 'artisan.demo@vcraft.test', password: DEMO_PASSWORD }, expected: 403,
    });
    assert.equal(locked.error.code, 'ACCOUNT_LOCKED');
    assert.equal((await call('GET', '/admin/users?status=LOCKED', { cookie: admin })).meta.total, 1);

    await call('PATCH', `/admin/users/${artisanId}/status`, { cookie: admin, body: { status: 'ACTIVE' } });
    await call('GET', '/notifications', { cookie: await login('artisan.demo@vcraft.test') });
  });

  await t.test('Không tự khóa mình; tài khoản không có → 404; trạng thái sai → 400', async () => {
    const self = await call('PATCH', `/admin/users/${adminId}/status`, { cookie: admin, body: { status: 'LOCKED' }, expected: 409 });
    assert.equal(self.error.code, 'CANNOT_LOCK_SELF');
    await call('PATCH', '/admin/users/999999/status', { cookie: admin, body: { status: 'LOCKED' }, expected: 404 });
    const bad = await call('PATCH', `/admin/users/${buyerId}/status`, { cookie: admin, body: { status: 'PENDING' }, expected: 400 });
    assert.equal(bad.error.details[0].field, 'status');
  });

  await t.test('Cấp lại mật khẩu: tab cũ → 401, mật khẩu cũ hết dùng, mật khẩu mới phải đổi trước', async () => {
    const artisan = await login('artisan.demo@vcraft.test');
    const { data } = await call('POST', `/admin/users/${artisanId}/reset-password`, { cookie: admin });
    assert.match(data.temporaryPassword, /^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);

    await call('GET', '/notifications', { cookie: artisan, expected: 401 });
    await call('POST', '/auth/login', { body: { email: 'artisan.demo@vcraft.test', password: DEMO_PASSWORD }, expected: 401 });

    const fresh = await login('artisan.demo@vcraft.test', data.temporaryPassword);
    const blocked = await call('GET', '/notifications', { cookie: fresh, expected: 403 });
    assert.equal(blocked.error.code, 'PASSWORD_CHANGE_REQUIRED');
    await call('POST', '/me/password', {
      cookie: fresh, expected: 204,
      body: { currentPassword: data.temporaryPassword, newPassword: 'MatKhauMoi123' },
    });
    await call('GET', '/notifications', { cookie: fresh });
  });

  await t.test('Không cấp lại mật khẩu cho Admin hoặc tài khoản không có → 404', async () => {
    const before = (await prisma.user.findUniqueOrThrow({ where: { id: adminId } })).passwordHash;
    await call('POST', `/admin/users/${adminId}/reset-password`, { cookie: admin, expected: 404 });
    await call('POST', '/admin/users/999999/reset-password', { cookie: admin, expected: 404 });
    assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: adminId } })).passwordHash, before);
  });
});
