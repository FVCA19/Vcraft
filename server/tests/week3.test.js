import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupBackend } from './backendFixture.js';

test('Báo giá kín và vòng đời đơn sỉ', async t => {
  const { prisma, login, artisan, other, buyer } = await setupBackend(t);
  const admin = await login('admin');
  const secondTab = await login('buyer');
  const outsider = await login('artisan3');
  const neededBy = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const input = {
    categoryId: 1, title: 'Lụa đặt riêng', description: 'Khăn thêu', quantity: 12, unit: 'CHIEC',
    neededBy, biddingClosesAt: new Date(Date.now() + 3600000).toISOString(), deliveryAddress: 'Hà Nội',
  };
  const offer = { unitPrice: 123000, deliveryDate: neededBy };
  await prisma.user.update({ where: { email: 'buyer.demo@vcraft.test' }, data: { phone: '0901234567' } });
  const draft = await buyer('POST', '/quotes', input, 201);
  const path = '/quotes/' + draft.code;
  const bidPath = path + '/my-bid';
  await admin('GET', path, undefined, 404);
  await artisan('GET', path, undefined, 404);
  const sent = await buyer('POST', path + '/send', { version: draft.version });
  const a = await artisan('PUT', bidPath, offer);
  assert.equal(a.totalPrice, 1476000);
  assert.equal((await buyer('GET', path)).status, 'BIDDING');
  const b = await other('PUT', bidPath, { ...offer, unitPrice: 987654 });
  const before = await buyer('GET', path);

  await t.test('Giá kín và liên hệ riêng tư trên chi tiết và danh sách', async () => {
    const view = await artisan('GET', path);
    assert.equal(view.myBid.id, a.id);
    assert.deepEqual(Object.keys(view.buyer), ['fullName']);
    for (const field of ['deliveryAddress', 'bidCount', 'bids', 'history', 'acceptedBidId']) assert.ok(!(field in view));
    assert.ok(!JSON.stringify(view).includes('987654'));
    const open = await artisan('GET', '/artisan/quotes/open?category=khan-lua');
    assert.equal(open[0].code, draft.code);
    assert.equal(open[0].matchesMyCategories, true);
    assert.ok(!('bidCount' in open[0]));
    assert.equal((await other('GET', '/artisan/quotes?bidStatus=SUBMITTED'))[0].myBid.id, b.id);
    assert.equal((await admin('GET', '/admin/quotes?q=' + draft.code))[0].code, draft.code);
    assert.equal((await admin('GET', path)).bids.length, 2);
    const stale = await buyer('POST', path + '/accept', { version: sent.version, bidId: a.id }, 409);
    assert.equal(stale.code, 'QUOTE_VERSION_CONFLICT');
    assert.equal(stale.current.version, before.version);
  });

  await t.test('Hai phiên cùng chấp nhận hai giá khác nhau chỉ một phiên thành công', async () => {
    const results = await Promise.all([buyer, secondTab].map((client, i) =>
      client('POST', path + '/accept', { version: before.version, bidId: [a.id, b.id][i] }, [200, 409])));
    assert.deepEqual(results.map(r => r.status ?? r.code).sort(), ['ACCEPTED', 'QUOTE_VERSION_CONFLICT']);
    const quote = await buyer('GET', path);
    assert.equal(quote.version, before.version + 1);
    assert.deepEqual(quote.bids.map(row => row.status).sort(), ['ACCEPTED', 'REJECTED']);
    assert.equal(quote.history.filter(row => row.toStatus === 'ACCEPTED').length, 1);
    const notices = await prisma.notification.findMany({
      where: { link: '/bao-gia/' + draft.code, type: { in: ['BID_ACCEPTED', 'BID_REJECTED'] } },
    });
    assert.deepEqual(notices.map(n => n.type).sort(), ['BID_ACCEPTED', 'BID_REJECTED']);
  });

  const accepted = await buyer('GET', path);
  const won = accepted.acceptedBidId === a.id;
  const [winner, loser] = won ? [artisan, other] : [other, artisan];
  await t.test('Không thể sửa hoặc rút giá sau khi khách đã chọn', async () => {
    for (const client of [winner, loser]) {
      const error = await client('PUT', bidPath, { ...offer, unitPrice: 1 }, 409);
      assert.equal(error.code, 'BIDDING_CLOSED');
      await client('DELETE', bidPath, undefined, 409);
    }
    assert.deepEqual(await buyer('GET', path), accepted);
    assert.equal((await winner('GET', path)).buyer.phone, '0901234567');
    const lost = await loser('GET', path);
    assert.equal(lost.myBid.status, 'REJECTED');
    assert.ok(!lost.buyer.phone && !lost.acceptedBidId && !lost.batches);
    await outsider('GET', path, undefined, 404);
  });

  await t.test('Chỉ xưởng thắng sản xuất, gắn và gỡ lô của mình trước khi giao', async () => {
    const body = { version: accepted.version };
    assert.equal((await buyer('POST', path + '/confirm-delivery', body, 409)).code, 'QUOTE_INVALID_STATE');
    await loser('POST', path + '/start-production', body, 403);
    const started = await winner('POST', path + '/start-production', body);
    assert.equal(started.viewerRole, 'WINNER');
    assert.equal(started.status, 'IN_PRODUCTION');
    const [own, foreign] = won ? ['VP-VAN01', 'VP-CHAM02'] : ['VP-CHAM02', 'VP-VAN01'];
    const batchId = async code => (await prisma.batch.findUnique({ where: { code } })).id;
    await winner('POST', path + '/batches', { batchId: await batchId(foreign) }, 404);
    const link = { batchId: await batchId(own) };
    await winner('POST', path + '/batches', link);
    await winner('DELETE', path + '/batches/' + own, undefined, 204);
    assert.deepEqual((await buyer('GET', path)).batches, []);
    const attached = await winner('POST', path + '/batches', link);
    assert.equal(attached.batches[0].code, own);
    const done = await buyer('POST', path + '/confirm-delivery', { version: attached.version });
    assert.equal(done.status, 'DELIVERED');
    await winner('DELETE', path + '/batches/' + own, undefined, 409);
  });

  await t.test('Sửa, rút, chào lại và hủy có lý do', async () => {
    const q = await buyer('POST', '/quotes', input, 201);
    const url = '/quotes/' + q.code;
    await buyer('POST', url + '/send', { version: q.version });
    const bid = await artisan('PUT', url + '/my-bid', offer);
    const edited = await artisan('PUT', url + '/my-bid', { ...offer, unitPrice: 200 });
    assert.equal(edited.id, bid.id);
    assert.equal(edited.totalPrice, 2400);
    await artisan('DELETE', url + '/my-bid', undefined, 204);
    const withdrawn = await buyer('GET', url);
    assert.equal(withdrawn.bids[0].status, 'WITHDRAWN');
    await buyer('POST', url + '/accept', { version: withdrawn.version, bidId: bid.id }, 409);
    assert.equal((await artisan('PUT', url + '/my-bid', offer)).id, bid.id);
    const { version } = await buyer('GET', url);
    await buyer('POST', url + '/cancel', { version }, 400);
    assert.equal((await buyer('POST', url + '/cancel', { version, reason: 'Thay đổi kế hoạch' })).status, 'CANCELLED');
  });

  await t.test('Ưu tiên danh mục trước khi phân trang và khóa chào giá sau hạn', async () => {
    const createSent = async categoryId => {
      const row = await buyer('POST', '/quotes', { ...input, categoryId }, 201);
      return buyer('POST', '/quotes/' + row.code + '/send', { version: row.version });
    };
    const match = await createSent(1);
    const outside = await createSent(3);
    const page = '/artisan/quotes/open?limit=1&page=';
    assert.equal((await artisan('GET', page + 1))[0].code, match.code);
    assert.equal((await artisan('GET', page + 2))[0].code, outside.code);
    const url = '/quotes/' + match.code;
    await artisan('PUT', url + '/my-bid', offer);
    await prisma.quoteRequest.update({ where: { code: match.code }, data: { biddingClosesAt: new Date(0) } });
    assert.equal((await artisan('PUT', url + '/my-bid', offer, 409)).code, 'BIDDING_CLOSED');
    await artisan('DELETE', url + '/my-bid', undefined, 409);
    assert.equal((await artisan('GET', page + 1))[0].code, outside.code);
  });

  await t.test('Khách khác không được xem hoặc thay đổi đơn', async () => {
    const { passwordHash } = await prisma.user.findUnique({ where: { email: 'buyer.demo@vcraft.test' } });
    await prisma.user.create({ data: {
      email: 'another.demo@vcraft.test', passwordHash, role: 'BUYER', fullName: 'Khách khác', status: 'ACTIVE',
    } });
    const another = await login('another');
    await another('GET', path, undefined, 404);
    await another('POST', path + '/accept', { version: before.version, bidId: a.id }, 404);
    await another('GET', '/admin/quotes', undefined, 403);
    await another('GET', '/artisan/quotes/open', undefined, 403);
  });
});
