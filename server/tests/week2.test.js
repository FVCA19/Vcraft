// Kiểm thử tuần 2 trên schema ngẫu nhiên đã cô lập khỏi dữ liệu đang dùng.
import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaSessionStore } from '@quixo3/prisma-session-store';

test('Nhật ký và báo giá trên dữ liệu demo riêng', async t => {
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
  const { expireQuotes } = await import('../src/jobs/expireQuotes.js');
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
      assert.equal(response.status, expected, method + ' ' + path + JSON.stringify(value.error));
      return value.data ?? value.error;
    };
  }
  const artisan = await login('artisan');
  const other = await login('artisan2');
  const buyer = await login('buyer');
  await t.test('Ba lô hoàn chỉnh có ảnh thật và sản phẩm', async () => {
    for (const code of ['VP-VAN01', 'VP-CHAM02', 'VP-MAY03']) {
      const batch = await buyer('GET', '/batches/' + code);
      assert.equal(batch.milestones.length, 7);
      assert.equal(batch.products.length, 1);
      for (const m of batch.milestones) {
        const response = await fetch(root + m.images[0].mediumUrl);
        assert.equal(response.headers.get('content-type'), 'image/webp');
        await response.arrayBuffer();
      }
    }
  });
  await t.test('Thêm, sửa, xóa, sắp thứ tự, chốt lô và khóa toàn bộ nhật ký', async () => {
    const path = '/artisan/batches/VP-7K3Q9A';
    const steps = path + '/milestones';
    const completion = { completedOn: '2026-10-20' };
    const input = { stage: 'DET', title: 'Dệt', happenedOn: '2026-10-11' };
    const sample = await artisan('GET', '/batches/VP-VAN01');
    const imageIds = [sample.coverImage.id];
    assert.equal((await artisan('POST', path + '/complete', completion, 409)).code, 'BATCH_INCOMPLETE');
    await other('POST', steps, input, 404);
    await artisan('POST', steps, { ...input, happenedOn: '2026-01-01' }, 400);
    const foreign = await artisan('GET', '/batches/VP-CHAM02');
    await artisan('POST', steps, { ...input, imageIds: [foreign.coverImage.id] }, 403);
    const temp = await artisan('POST', steps, input, 201);
    await artisan('DELETE', steps + '/' + temp.id, undefined, 204);
    const step = await artisan('POST', steps, { ...input, imageIds }, 201);
    const url = steps + '/' + step.id;
    const edited = await artisan('PATCH', url, { title: 'Dệt vân', imageIds });
    assert.equal(edited.images[0].id, imageIds[0]);
    const ids = (await artisan('GET', path)).milestones.map(m => m.id).reverse();
    await artisan('PUT', steps + '/order', { ids: ids.slice(1) }, 400);
    const reordered = await artisan('PUT', steps + '/order', { ids });
    assert.deepEqual(reordered.milestones.map(m => m.id), ids);
    assert.equal((await artisan('POST', path + '/complete', completion)).status, 'COMPLETED');
    assert.deepEqual((await artisan('GET', path + '/template')).stages[0], { stage: 'DET', title: 'Dệt vân' });
    for (const [method, route, body] of [['POST', steps, input], ['PATCH', url, input],
      ['DELETE', url], ['PUT', steps + '/order', { ids }], ['PATCH', path, { name: 'X' }]]) {
      assert.equal((await artisan(method, route, body, 409)).code, 'BATCH_LOCKED');
    }
  });
  await t.test('Nháp, gửi đúng danh mục, chống gửi trùng và tự hủy khi không có giá', async () => {
    const input = {
      categoryId: 1, title: 'Khăn lụa', description: 'Khăn quà tặng', quantity: 20, unit: 'CHIEC',
      neededBy: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
      biddingClosesAt: new Date(Date.now() + 60000).toISOString(), deliveryAddress: 'Hà Nội',
    };
    await artisan('POST', '/quotes', input, 403);
    await buyer('POST', '/quotes', { ...input, biddingClosesAt: new Date(0).toISOString() }, 400);
    const draft = await buyer('POST', '/quotes', input, 201);
    await buyer('DELETE', '/quotes/' + draft.code, undefined, 204);
    assert.equal((await buyer('GET', '/quotes?status=DRAFT')).length, 0);
    const q = await buyer('POST', '/quotes', input, 201);
    const path = '/quotes/' + q.code;
    const updated = await buyer('PATCH', path, { quantity: 50 });
    assert.equal(updated.quantity, 50);
    await buyer('POST', path + '/send', { version: q.version }, 409);
    const sent = await buyer('POST', path + '/send', { version: updated.version });
    assert.equal(sent.status, 'SENT');
    assert.deepEqual(sent.history.map(h => h.toStatus), ['DRAFT', 'SENT']);
    await buyer('POST', path + '/send', { version: updated.version }, 409);
    await buyer('PATCH', path, { title: 'X' }, 409);
    await buyer('DELETE', path, undefined, 409);
    const notices = await prisma.notification.findMany({ where: { type: 'QUOTE_NEW' }, orderBy: { userId: 'asc' } });
    assert.deepEqual(notices.map(n => n.userId), [3, 6, 7, 10, 11]);
    const second = await buyer('POST', '/quotes', input, 201);
    await buyer('POST', '/quotes/' + second.code + '/send', { version: second.version });
    const withBid = await prisma.quoteRequest.findUnique({ where: { code: second.code } });
    await prisma.bid.create({ data: { quoteRequestId: withBid.id, workshopId: 1, unitPrice: 20,
      totalPrice: 400, status: 'SUBMITTED', deliveryDate: new Date(input.neededBy) } });
    const later = new Date(Date.now() + 120000);
    assert.equal(await expireQuotes(later), 1);
    assert.equal(await expireQuotes(later), 0);
    assert.equal((await buyer('GET', '/quotes?status=CANCELLED'))[0].code, q.code);
    assert.equal((await buyer('GET', '/quotes?status=SENT'))[0].code, second.code);
  });
});
