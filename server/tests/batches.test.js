// Chạy kiểm thử HTTP trên dữ liệu demo sau npm run seed. Chỉ xóa lô do test tạo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';
import QRCode from 'qrcode';
import { createApp } from '../src/app.js';
import { prisma } from '../src/utils/prisma.js';
import { lanIp, baseUrl } from '../src/utils/network.js';

test('Ưu tiên Wi-Fi khi có nhiều card mạng', () => {
  const ipv4 = address => [{ family: 'IPv4', address }];
  assert.equal(lanIp({ Ethernet: ipv4('192.168.0.1'), 'Wi-Fi': ipv4('192.168.1.102') }), '192.168.1.102');
  assert.equal(lanIp({ 'VMware Network Adapter': ipv4('192.168.1.1') }), undefined);
});

test('Truy xuất, tạo và sửa lô đúng quyền', async t => {
  // Không khởi động lịch dọn phiên 10 phút trong tiến trình kiểm thử.
  t.mock.method(PrismaSessionStore.prototype, 'startInterval', () => {});
  const server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const root = 'http://127.0.0.1:' + server.address().port;
  const cookies = [];
  let batchId;
  const request = (path, method = 'GET', cookie = '', body) => fetch(root + path, {
    method, headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  t.after(async () => {
    for (const cookie of cookies) await request('/api/auth/logout', 'POST', cookie);
    server.close();
    if (batchId) await prisma.batch.delete({ where: { id: batchId } });
    await prisma.$disconnect();
  });
  async function login(name) {
    const res = await request('/api/auth/login', 'POST', '', {
      email: name + '.demo@vcraft.test', password: process.env.SEED_PASSWORD || 'VcraftDemo123',
    });
    assert.equal(res.status, 200, 'Cần chạy trên CSDL demo đã seed');
    const cookie = res.headers.get('set-cookie').split(';')[0];
    cookies.push(cookie);
    return cookie;
  }
  const path = '/api/batches/VP-7K3Q9A';
  assert.equal((await (await request('/api/batches/stages')).json()).data.length, 8);
  const sample = (await (await request(path)).json()).data;
  assert.ok(sample.story && sample.milestones.length >= 3);
  assert.equal((await request('/api/batches/VP-MISSING')).status, 404);
  assert.equal((await request('/api/batches/VP-MISSING/qr')).status, 404);
  assert.equal((await request(path + '/qr?size=1')).status, 400);
  assert.match(await (await request(path + '/qr?format=svg')).text(), /<svg/);
  const png = Buffer.from(await (await request(path + '/qr')).arrayBuffer());
  assert.ok(png.equals(await QRCode.toBuffer(baseUrl + '/lo/VP-7K3Q9A', { width: 512, margin: 4 })));
  assert.ok((await (await request('/lo/VP-7K3Q9A')).text()).includes(sample.name));

  const route = '/api/artisan/batches';
  const body = { name: 'Lô kiểm thử', startedOn: '2026-01-01', lengthM: 3.5 };
  assert.equal((await request(route, 'POST', '', body)).status, 401);
  assert.equal((await request(route, 'POST', await login('buyer'), body)).status, 403);
  const owner = await login('artisan');
  assert.equal((await request(route, 'POST', owner, {})).status, 400);
  const res = await request(route, 'POST', owner, body);
  assert.equal(res.status, 201);
  const batch = (await res.json()).data;
  batchId = batch.id;
  const url = route + '/' + batch.code;
  assert.equal((await request(url, 'GET', owner)).status, 200);
  const list = await (await request(route + '?limit=1&status=IN_PROGRESS', 'GET', owner)).json();
  assert.equal(list.data[0].code, batch.code);
  const change = { name: 'Tên đã sửa' };
  const other = await login('artisan2');
  assert.equal((await request(url, 'GET', other)).status, 404);
  assert.equal((await request(url, 'PATCH', other, change)).status, 404);
  assert.equal((await (await request(url, 'PATCH', owner, change)).json()).data.name, change.name);
  await prisma.batch.update({ where: { id: batchId }, data: { status: 'COMPLETED' } });
  assert.equal((await request(url, 'PATCH', owner, change)).status, 409);
});
