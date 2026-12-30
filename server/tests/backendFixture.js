// Kiểm thử Backend 2 trên schema ngẫu nhiên đã cô lập khỏi dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

export async function setupBackend(t) {
  const schema = 'be2_test_' + randomBytes(10).toString('hex');
  const dbUrl = new URL(process.env.DATABASE_URL);
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(dbUrl.hostname));
  dbUrl.searchParams.set('schema', schema);
  process.env.DATABASE_URL = dbUrl.href;
  process.env.NODE_ENV = 'test';
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { stdio: 'pipe' });
  const { prisma } = await import('../src/utils/prisma.js');
  const [current] = await prisma.$queryRaw`SELECT current_schema() AS name`;
  assert.equal(current.name, schema);
  t.after(async () => {
    await prisma.$executeRawUnsafe('DROP SCHEMA "' + schema + '" CASCADE');
    await prisma.$disconnect();
  });
  execFileSync(process.execPath, ['prisma/seed.js']);
  const { createApp } = await import('../src/app.js');
  t.mock.method(PrismaSessionStore.prototype, 'startInterval', () => {});
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const root = 'http://127.0.0.1:' + server.address().port;
  async function login(name) {
    const res = await fetch(root + '/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: name + '.demo@vcraft.test', password: process.env.SEED_PASSWORD || 'VcraftDemo123' }),
    });
    assert.equal(res.status, 200);
    const cookie = res.headers.get('set-cookie').split(';')[0];
    return async (method, path, body, expected = 200) => {
      const response = await fetch(root + '/api' + path, {
        method, headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const value = response.status === 204 ? {} : await response.json();
      assert.ok([].concat(expected).includes(response.status), method + ' ' + path + JSON.stringify(value.error));
      return value.data ?? value.error;
    };
  }
  const artisan = await login('artisan');
  const other = await login('artisan2');
  const buyer = await login('buyer');
  return { prisma, root, login, artisan, other, buyer };
}
