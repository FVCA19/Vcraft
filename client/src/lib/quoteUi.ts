import type { RfqRequest } from '../types';
import type { QuoteDetail, QuoteStatus, QuoteSummary, Unit } from './quotesApi';

export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  DRAFT: 'Bản nháp', SENT: 'Đã gửi', BIDDING: 'Đang nhận báo giá', ACCEPTED: 'Đã chấp nhận',
  IN_PRODUCTION: 'Đang sản xuất', DELIVERED: 'Đã giao', CANCELLED: 'Đã hủy',
};

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);
}

export function formatUnit(unit: Unit): string {
  return { MET: 'mét', CHIEC: 'chiếc', BO: 'bộ' }[unit];
}

export function mockQuoteSummary(rfq: RfqRequest): QuoteSummary {
  const status: QuoteStatus = rfq.status === 'accepted' ? 'ACCEPTED' : rfq.status === 'quoted' ? 'BIDDING' : 'SENT';
  return {
    code: rfq.id, title: rfq.productName, category: { id: 0, slug: '', name: 'Sản phẩm lụa' },
    quantity: Number.parseFloat(rfq.quantity) || 0, unit: 'MET', neededBy: rfq.targetDate,
    biddingClosesAt: '', status, version: 1, createdAt: rfq.createdAt,
    bidCount: rfq.quotedPrice ? 1 : 0,
  };
}

export function mockQuoteDetail(rfq: RfqRequest): QuoteDetail {
  const unitPrice = rfq.quotedPrice ? Number(rfq.quotedPrice.replace(/[^0-9]/g, '')) || 0 : 0;
  return {
    ...mockQuoteSummary(rfq), viewerRole: 'OWNER', description: rfq.note,
    budgetMax: null, deliveryAddress: null, images: [],
    buyer: { fullName: rfq.buyerName, email: rfq.buyerEmail, phone: null },
    acceptedBidId: rfq.status === 'accepted' ? 1 : null,
    bids: rfq.quotedPrice ? [{
      id: 1, workshop: { id: 0, slug: rfq.workshopId, name: rfq.workshopName },
      unitPrice,
      totalPrice: unitPrice * (Number.parseFloat(rfq.quantity) || 0), deliveryDate: '', note: rfq.artisanReply || null,
      status: rfq.status === 'accepted' ? 'ACCEPTED' : 'SUBMITTED', updatedAt: rfq.createdAt,
    }] : [],
    history: [], batches: [],
  };
}
