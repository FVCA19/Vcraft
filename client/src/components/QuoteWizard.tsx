import React, { useEffect, useState } from 'react';
import { ApiError } from '../lib/api';
import { draftImageStore } from '../lib/draftImageStore';
import { quotesApi, type Category, type QuoteInput, type Unit } from '../lib/quotesApi';
import { mockApi } from '../data/mockApi';
import { Button } from './Button';

interface QuoteDraft {
  categoryId: number; title: string; description: string; quantity: string; unit: Unit;
  budgetMax: string; neededBy: string; biddingClosesAt: string; deliveryAddress: string;
  step: number; serverCode?: string; serverVersion?: number;
}

const EMPTY_DRAFT: QuoteDraft = {
  categoryId: 0, title: '', description: '', quantity: '', unit: 'CHIEC', budgetMax: '',
  neededBy: '', biddingClosesAt: '', deliveryAddress: '', step: 0,
};

function loadDraft(key: string): QuoteDraft {
  try {
    return { ...EMPTY_DRAFT, ...JSON.parse(localStorage.getItem(key) || '{}') } as QuoteDraft;
  } catch {
    return EMPTY_DRAFT;
  }
}

export function QuoteWizard({ email, apiAvailable, onClose, onDone }: { email: string; apiAvailable: boolean; onClose: () => void; onDone: (code: string) => void }) {
  const draftKey = `vcraft_quote_draft_${email}`;
  const imageKey = `${draftKey}_logo`;
  const [draft, setDraft] = useState<QuoteDraft>(() => loadDraft(draftKey));
  const [categories, setCategories] = useState<Category[]>([]);
  const [logo, setLogo] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    localStorage.setItem(draftKey, JSON.stringify(draft));
  }, [draft, draftKey]);

  useEffect(() => {
    let active = true;
    void quotesApi.categories().then((result) => { if (active) setCategories(result); }).catch(() => {
      if (active) setCategories(mockApi.categories().data);
    });
    void draftImageStore.get(imageKey).then((file) => { if (active && file) setLogo(file); }).catch(() => undefined);
    return () => { active = false; };
  }, [imageKey]);

  const update = (patch: Partial<QuoteDraft>) => { setDraft((old) => ({ ...old, ...patch })); setError(null); };
  const deadlineError = draft.biddingClosesAt && draft.neededBy && new Date(draft.biddingClosesAt).getTime() >= new Date(`${draft.neededBy}T00:00`).getTime()
    ? 'Hạn chào giá phải trước ngày cần hàng.' : null;

  const validateStep = (step: number): string | null => {
    if (step === 0 && (!draft.categoryId || !draft.title.trim() || !draft.description.trim() || Number(draft.quantity) <= 0)) {
      return 'Nhập đầy đủ danh mục, tiêu đề, mô tả và số lượng lớn hơn 0.';
    }
    if (step === 1 && (!draft.neededBy || !draft.biddingClosesAt || !draft.deliveryAddress.trim())) {
      return 'Nhập ngày cần hàng, hạn chào giá và địa chỉ giao hàng.';
    }
    if (step === 1 && deadlineError) return deadlineError;
    return null;
  };

  const next = () => {
    const message = validateStep(draft.step);
    if (message) { setError(message); return; }
    update({ step: Math.min(2, draft.step + 1) });
  };

  const selectLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Chọn một tệp ảnh cho logo.'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Ảnh logo tối đa 10 MB.'); return; }
    try {
      await draftImageStore.put(imageKey, file);
      setLogo(file);
      setError(null);
    } catch {
      setError('Không lưu được ảnh nháp trên thiết bị này. Vui lòng chọn lại ảnh trước khi gửi.');
    }
  };

  const submit = async () => {
    if (!apiAvailable) { setError('API báo giá chưa có trên máy chủ hiện tại. Bản nháp đã được lưu trên thiết bị.'); return; }
    const firstError = validateStep(0) || validateStep(1);
    if (firstError) { setError(firstError); return; }
    setBusy(true);
    setError(null);
    try {
      let code = draft.serverCode;
      let version = draft.serverVersion;
      if (!code) {
        const imageIds = logo ? (await quotesApi.uploadImages([logo])).map((image) => image.id) : [];
        const input: QuoteInput = {
          categoryId: draft.categoryId, title: draft.title.trim(), description: draft.description.trim(),
          quantity: Number(draft.quantity), unit: draft.unit, budgetMax: draft.budgetMax ? Number(draft.budgetMax) : null,
          neededBy: draft.neededBy, biddingClosesAt: new Date(draft.biddingClosesAt).toISOString(),
          deliveryAddress: draft.deliveryAddress.trim(), imageIds,
        };
        const created = await quotesApi.create(input);
        code = created.code;
        version = created.version;
        setDraft((old) => ({ ...old, serverCode: code, serverVersion: version }));
        localStorage.setItem(draftKey, JSON.stringify({ ...draft, serverCode: code, serverVersion: version }));
      }
      const sent = await quotesApi.send(code, version ?? 1);
      localStorage.removeItem(draftKey);
      await draftImageStore.remove(imageKey).catch(() => undefined);
      onDone(sent.code);
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status === 409
        ? 'Yêu cầu đã thay đổi, hãy tải lại.'
        : cause instanceof Error ? cause.message : 'Không gửi được yêu cầu.');
    } finally {
      setBusy(false);
    }
  };

  const inputClass = 'w-full rounded-xl border border-soft-silk-sand bg-surface-elevated px-4 py-2.5 font-body text-body-md text-on-surface';
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-primary/50 p-4" role="dialog" aria-modal="true" aria-labelledby="quote-wizard-title">
    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-surface-elevated p-gutter-lg sm:p-gutter-xl flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4"><div><h2 id="quote-wizard-title" className="font-display text-headline-md font-semibold text-primary">Tạo yêu cầu báo giá</h2><p className="font-body text-body-md text-on-surface-muted">Bước {draft.step + 1}/3 · Tự lưu bản nháp trên thiết bị này</p></div><button type="button" onClick={onClose} aria-label="Đóng và giữ bản nháp" className="text-primary">✕</button></div>
      {draft.step === 0 && <div className="grid gap-4">
        <label className="grid gap-1.5">Danh mục<select className={inputClass} value={draft.categoryId} onChange={(event) => { const category = categories.find((item) => item.id === Number(event.target.value)); update({ categoryId: category?.id || 0, unit: category?.defaultUnit || 'CHIEC' }); }}><option value={0}>Chọn danh mục</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="grid gap-1.5">Tiêu đề<input className={inputClass} value={draft.title} maxLength={200} onChange={(event) => update({ title: event.target.value })} placeholder="Ví dụ: 500 khăn lụa thêu logo" /></label>
        <label className="grid gap-1.5">Mô tả<textarea className={inputClass} rows={4} value={draft.description} onChange={(event) => update({ description: event.target.value })} /></label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4"><label className="grid gap-1.5">Số lượng<input className={inputClass} type="number" min="0.01" step="any" value={draft.quantity} onChange={(event) => update({ quantity: event.target.value })} /></label><label className="grid gap-1.5">Đơn vị<select className={inputClass} value={draft.unit} onChange={(event) => update({ unit: event.target.value as Unit })}><option value="CHIEC">Chiếc</option><option value="MET">Mét</option><option value="BO">Bộ</option></select></label></div>
      </div>}
      {draft.step === 1 && <div className="grid gap-4">
        <label className="grid gap-1.5">Ngày cần hàng<input className={inputClass} type="date" value={draft.neededBy} onChange={(event) => update({ neededBy: event.target.value })} /></label>
        <label className="grid gap-1.5">Hạn chào giá<input className={inputClass} type="datetime-local" value={draft.biddingClosesAt} onChange={(event) => update({ biddingClosesAt: event.target.value })} aria-invalid={!!deadlineError} aria-describedby={deadlineError ? 'quote-deadline-error' : undefined} />{deadlineError && <span id="quote-deadline-error" role="alert" className="text-status-rejected">{deadlineError}</span>}</label>
        <label className="grid gap-1.5">Địa chỉ giao hàng<input className={inputClass} value={draft.deliveryAddress} maxLength={255} onChange={(event) => update({ deliveryAddress: event.target.value })} /></label>
        <label className="grid gap-1.5">Ngân sách tối đa (VND, không bắt buộc)<input className={inputClass} type="number" min="0" value={draft.budgetMax} onChange={(event) => update({ budgetMax: event.target.value })} /></label>
      </div>}
      {draft.step === 2 && <div className="grid gap-4 font-body text-body-md">
        <label className="grid gap-1.5">Ảnh logo hoặc ảnh tham khảo (không bắt buộc)<input className={inputClass} type="file" accept="image/*" onChange={(event) => void selectLogo(event.target.files?.[0])} /></label>
        {logo && <div className="flex items-center justify-between rounded-xl bg-champagne-cream p-3"><span>{logo.name}</span><button type="button" onClick={() => { setLogo(null); void draftImageStore.remove(imageKey); }} className="text-status-rejected">Bỏ ảnh</button></div>}
        <div className="rounded-xl bg-champagne-cream p-4 grid gap-1"><strong>{draft.title}</strong><span>{draft.quantity} {draft.unit} · {draft.neededBy}</span><span>Hạn chào giá: {draft.biddingClosesAt.replace('T', ' ')}</span><span>Giao tới: {draft.deliveryAddress}</span></div>
      </div>}
      {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-3 text-status-rejected">{error}</p>}
      <div className="flex flex-wrap justify-between gap-3 pt-2 border-t border-soft-silk-sand"><Button variant="outline" onClick={draft.step === 0 ? onClose : () => update({ step: draft.step - 1 })}>{draft.step === 0 ? 'Lưu nháp và đóng' : 'Quay lại'}</Button>{draft.step < 2 ? <Button onClick={next}>Tiếp tục</Button> : <Button onClick={() => void submit()} disabled={busy}>{busy ? 'Đang gửi...' : 'Gửi yêu cầu'}</Button>}</div>
    </div>
  </div>;
}
