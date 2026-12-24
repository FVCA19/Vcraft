// Kiểm thử luồng tài khoản: khách tự đăng ký, Admin cấp tài khoản nghệ nhân, bắt đổi mật khẩu tạm.
// Chạy trên một schema ngẫu nhiên (migrate + seed riêng) rồi xóa, không đụng dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'VcraftDemo123';

test('Tài khoản: Admin cấp nghệ nhân và bắt đổi mật khẩu tạm', async (t) => {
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
   * Gọi API, kiểm tra mã HTTP và trả `data` (hoặc `error` khi lỗi).
   * @param {string} method
   * @param {string} path Đường dẫn sau /api.
   * @param {{ body?: object, cookie?: string, expected?: number }} [options]
   * @returns {Promise<{ value: any, cookie: string | undefined }>}
   */
  async function call(method, path, { body, cookie, expected = 200 } = {}) {
    const res = await fetch(root + '/api' + path, {
      method,
      headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }) },
      body: body && JSON.stringify(body),
    });
    const json = res.status === 204 ? {} : await res.json();
    assert.equal(res.status, expected, `${method} ${path} → ${JSON.stringify(json.error)}`);
    return { value: json.data ?? json.error, cookie: res.headers.get('set-cookie')?.split(';')[0] };
  }
  const login = async (email, password, expected = 200) =>
    call('POST', '/auth/login', { body: { email, password }, expected });

  const admin = (await login('admin.demo@vcraft.test', DEMO_PASSWORD)).cookie;
  const buyer = (await login('buyer.demo@vcraft.test', DEMO_PASSWORD)).cookie;

  await t.test('Đăng ký trên web chỉ tạo tài khoản khách', async () => {
    const base = { password: 'Matkhau123', fullName: 'Khách Thử' };
    const err = (await call('POST', '/auth/register', {
      body: { ...base, email: 'nghenhan@test.vn', role: 'ARTISAN' }, expected: 400,
    })).value;
    assert.equal(err.details[0].field, 'role');

    const user = (await call('POST', '/auth/register', {
      body: { ...base, email: 'khach@test.vn' }, expected: 201,
    })).value;
    assert.equal(user.role, 'BUYER');
    assert.equal(user.mustChangePassword, false);
  });

  await t.test('Chỉ Admin cấp được tài khoản; dữ liệu sai báo đúng ô', async () => {
    const body = { email: 'x@test.vn', fullName: 'Nghệ nhân X', workshopName: 'Xưởng X', address: 'Phố Lụa, Vạn Phúc' };
    await call('POST', '/admin/artisans', { body, expected: 401 });
    await call('POST', '/admin/artisans', { body, cookie: buyer, expected: 403 });

    const half = (await call('POST', '/admin/artisans', {
      body: { ...body, lat: 20.98 }, cookie: admin, expected: 400,
    })).value;
    assert.equal(half.details[0].field, 'lng');

    const badCategory = (await call('POST', '/admin/artisans', {
      body: { ...body, categoryIds: [9999] }, cookie: admin, expected: 400,
    })).value;
    assert.equal(badCategory.details[0].field, 'categoryIds');
  });

  let temporaryPassword;
  await t.test('Admin cấp tài khoản: tạo user + xưởng, slug từ tên, tọa độ mặc định', async () => {
    const body = {
      email: 'Lan@Test.vn', fullName: 'Nguyễn Thị Lan', phone: '0912345678',
      workshopName: 'Xưởng lụa Nguyễn Gia', address: 'Số 12, ngõ 8, Phố Lụa', categoryIds: [1, 2, 2],
    };
    const result = (await call('POST', '/admin/artisans', { body, cookie: admin, expected: 201 })).value;
    temporaryPassword = result.temporaryPassword;
    assert.match(temporaryPassword, /^[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}$/);
    assert.equal(result.user.email, 'lan@test.vn'); // email lưu chữ thường
    assert.equal(result.user.role, 'ARTISAN');
    assert.equal(result.user.mustChangePassword, true);
    assert.equal(result.workshop.slug, 'xuong-lua-nguyen-gia');

    const workshop = await prisma.workshop.findUnique({
      where: { slug: 'xuong-lua-nguyen-gia' },
      include: { categories: true, owner: { select: { passwordHash: true } } },
    });
    assert.equal(Number(workshop.latitude), 20.9805);
    assert.equal(workshop.categories.length, 2); // id trùng đã được bỏ
    assert.notEqual(workshop.owner.passwordHash, temporaryPassword); // chỉ lưu bản băm

    // Trùng tên xưởng thì slug thêm số; trùng email thì báo EMAIL_TAKEN
    const second = (await call('POST', '/admin/artisans', {
      body: { ...body, email: 'lan2@test.vn', categoryIds: undefined }, cookie: admin, expected: 201,
    })).value;
    assert.equal(second.workshop.slug, 'xuong-lua-nguyen-gia-2');
    const taken = (await call('POST', '/admin/artisans', { body, cookie: admin, expected: 409 })).value;
    assert.equal(taken.code, 'EMAIL_TAKEN');
  });

  await t.test('Mật khẩu tạm: chỉ xem mình, đăng xuất, đổi mật khẩu; đổi xong mới dùng được', async () => {
    const { value: user, cookie } = await login('lan@test.vn', temporaryPassword);
    assert.equal(user.mustChangePassword, true);

    await call('GET', '/auth/me', { cookie });
    const blocked = (await call('GET', '/artisan/batches', { cookie, expected: 403 })).value;
    assert.equal(blocked.code, 'PASSWORD_CHANGE_REQUIRED');
    await call('PATCH', '/me', { body: { fullName: 'Lan' }, cookie, expected: 403 });

    const same = (await call('POST', '/me/password', {
      body: { currentPassword: temporaryPassword, newPassword: temporaryPassword }, cookie, expected: 400,
    })).value;
    assert.equal(same.details[0].field, 'newPassword');

    await call('POST', '/me/password', {
      body: { currentPassword: temporaryPassword, newPassword: 'LuaVanPhuc2027' }, cookie, expected: 204,
    });
    assert.equal((await call('GET', '/auth/me', { cookie })).value.mustChangePassword, false);
    await call('GET', '/artisan/batches', { cookie });

    // Mật khẩu tạm không còn dùng được
    await login('lan@test.vn', temporaryPassword, 401);
  });

  await t.test('Nghệ nhân mẫu "mới cấp" của seed cũng bị chặn', async () => {
    const { value: user, cookie } = await login('artisan.moi@vcraft.test', DEMO_PASSWORD);
    assert.equal(user.mustChangePassword, true);
    assert.equal(user.workshop.slug, 'xuong-moi-cap');
    await call('GET', '/artisan/batches', { cookie, expected: 403 });
    await call('POST', '/auth/logout', { cookie, expected: 204 });
  });
});
