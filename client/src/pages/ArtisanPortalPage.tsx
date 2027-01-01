import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ApiError } from '../lib/api';
import { managementApi, uploadImages, type ArtisanQuote, type OwnBatch, type OwnProduct, type OwnWorkshop, type Stage } from '../lib/managementApi';
import { publicApi, type CategoryDto } from '../lib/publicApi';
import type { QuoteDetail } from '../lib/quotesApi';
import { WorkshopLocationPicker } from '../components/WorkshopLocationPicker';

type Tab = 'overview' | 'workshop' | 'products' | 'batches' | 'quotes';
const today = () => new Date().toISOString().slice(0, 10);
const box = 'rounded-2xl border border-soft-silk-sand bg-surface-elevated p-5';
const input = 'w-full rounded-lg border border-soft-silk-sand bg-surface px-3 py-2';
const action = 'rounded-full bg-accent px-5 py-2 text-on-accent disabled:opacity-50';

export const ArtisanPortalPage: React.FC = () => {
  const { user, navigate } = useApp();
  const [tab, setTab] = useState<Tab>('overview');
  const [workshop, setWorkshop] = useState<OwnWorkshop | null>(null);
  const [products, setProducts] = useState<OwnProduct[]>([]);
  const [batches, setBatches] = useState<OwnBatch[]>([]);
  const [categories, setCategories] = useState<CategoryDto[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [openQuotes, setOpenQuotes] = useState<ArtisanQuote[]>([]);
  const [ownQuotes, setOwnQuotes] = useState<ArtisanQuote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<QuoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [productForm, setProductForm] = useState({ id: 0, name: '', categoryId: 0, batchId: 0, description: '', material: '', pattern: '', color: '', price: 0, unit: 'CHIEC', stockQty: 0, isUnique: false });
  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [batchForm, setBatchForm] = useState({ name: '', startedOn: today(), material: '', pattern: '', story: '', lengthM: 0 });
  const [selectedBatch, setSelectedBatch] = useState('');
  const [editingMilestoneId, setEditingMilestoneId] = useState(0);
  const [milestone, setMilestone] = useState({ stage: 'NHAP_TO', title: '', description: '', happenedOn: today() });
  const [milestoneFiles, setMilestoneFiles] = useState<File[]>([]);
  const [bidPrice, setBidPrice] = useState(0);
  const [bidDate, setBidDate] = useState(today());
  const [bidNote, setBidNote] = useState('');
  const [attachBatchId, setAttachBatchId] = useState(0);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [certificateName, setCertificateName] = useState('');
  const [certificateIssuer, setCertificateIssuer] = useState('');
  const [certificateFile, setCertificateFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    if (user?.role !== 'artisan') return;
    setLoading(true); setError(null);
    const results = await Promise.allSettled([
      managementApi.workshop(), managementApi.products(), managementApi.batches(),
      publicApi.categories(), managementApi.stages(), managementApi.openQuotes(), managementApi.ownQuotes(),
    ]);
    const [ws, ps, bs, cs, ss, oq, mq] = results;
    if (ws.status === 'fulfilled') setWorkshop(ws.value);
    if (ps.status === 'fulfilled') setProducts(ps.value);
    if (bs.status === 'fulfilled') setBatches(bs.value);
    if (cs.status === 'fulfilled') setCategories(cs.value);
    if (ss.status === 'fulfilled') setStages(ss.value);
    if (oq.status === 'fulfilled') setOpenQuotes(oq.value);
    if (mq.status === 'fulfilled') setOwnQuotes(mq.value);
    const failure = results.find((result) => result.status === 'rejected');
    if (failure?.status === 'rejected') setError(failure.reason instanceof Error ? failure.reason.message : 'Không tải được dữ liệu nghệ nhân.');
    setLoading(false);
  }, [user?.role]);
  useEffect(() => { void load(); }, [load]);

  const run = async (task: () => Promise<unknown>, success: string) => {
    setBusy(true); setError(null); setNotice(null);
    try { await task(); setNotice(success); await load(); }
    catch (cause) { setError(cause instanceof ApiError && cause.code === 'PRODUCT_NOT_DRAFT'
      ? 'Chỉ xóa được sản phẩm nháp. Hãy chuyển sản phẩm đã đăng sang ẩn.'
      : cause instanceof Error ? cause.message : 'Không lưu được thay đổi.'); }
    finally { setBusy(false); }
  };

  const saveProduct = async (event: React.FormEvent) => {
    event.preventDefault();
    await run(async () => {
      const uploaded = productFiles.length ? await uploadImages(productFiles) : [];
      const existing = products.find((item) => item.id === productForm.id);
      const imageIds = [...(existing?.imageIds || []), ...uploaded.map((item) => item.id)];
      const fields = { name: productForm.name, categoryId: productForm.categoryId, batchId: productForm.batchId || null,
        description: productForm.description, material: productForm.material, pattern: productForm.pattern, color: productForm.color,
        price: Number(productForm.price), unit: productForm.unit, stockQty: Number(productForm.stockQty), isUnique: productForm.isUnique,
        imageIds, coverImageId: imageIds[coverIndex] || imageIds[0] || null };
      if (productForm.id) await managementApi.updateProduct(productForm.id, fields);
      else await managementApi.createProduct(fields);
      setProductFiles([]); setCoverIndex(0); setProductForm({ id: 0, name: '', categoryId: 0, batchId: 0, description: '', material: '', pattern: '', color: '', price: 0, unit: 'CHIEC', stockQty: 0, isUnique: false });
    }, 'Đã lưu sản phẩm.');
  };

  const saveMilestone = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedBatch) return;
    await run(async () => {
      const imageIds = milestoneFiles.length ? (await uploadImages(milestoneFiles)).map((item) => item.id) : [];
      const existing = batches.find((item) => item.code === selectedBatch)?.milestones.find((item) => item.id === editingMilestoneId);
      const allImageIds = [...(existing?.images.map((image) => image.id) || []), ...imageIds];
      if (editingMilestoneId) await managementApi.updateMilestone(selectedBatch, editingMilestoneId, { ...milestone, imageIds: allImageIds });
      else await managementApi.addMilestone(selectedBatch, { ...milestone, imageIds });
      setMilestoneFiles([]); setEditingMilestoneId(0); setMilestone({ stage: 'NHAP_TO', title: '', description: '', happenedOn: today() });
    }, 'Đã thêm mốc nhật ký.');
  };

  const openQuote = async (code: string) => {
    setError(null);
    try { setSelectedQuote(await managementApi.quote(code)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không tải được yêu cầu.'); }
  };

  if (user?.role !== 'artisan') return <main className="flex-1 p-8 text-center"><h1>Không có quyền truy cập</h1><button onClick={() => navigate('/dang-nhap')} className="text-primary underline">Đăng nhập nghệ nhân</button></main>;
  return <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section grid gap-6">
    <header><p className="text-on-surface-muted">{workshop?.name || user.name}</p><h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary">Không gian nghệ nhân</h1></header>
    <nav aria-label="Mục nghệ nhân" className="flex flex-wrap gap-2">{([
      ['overview', 'Tổng quan'], ['workshop', 'Hồ sơ xưởng'], ['products', 'Sản phẩm'], ['batches', 'Lô và nhật ký'], ['quotes', 'Báo giá'],
    ] as const).map(([id, label]) => <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-full px-4 py-2 ${tab === id ? 'bg-primary text-on-primary' : 'border border-soft-silk-sand'}`}>{label}</button>)}</nav>
    {loading && <p role="status">Đang tải dữ liệu...</p>}
    {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-3 text-status-rejected">{error} <button onClick={() => void load()} className="underline">Thử lại</button></p>}
    {notice && <p role="status" className="rounded-xl bg-status-approved-bg p-3 text-status-approved">{notice}</p>}
    {tab === 'overview' && <div className="grid sm:grid-cols-3 gap-4">{[['Yêu cầu mới', openQuotes.length], ['Sản phẩm', products.length], ['Lô đang làm', batches.filter((item) => item.status === 'IN_PROGRESS').length]].map(([label, count]) => <div key={label} className={box}><span>{label}</span><strong className="block text-3xl text-primary">{count}</strong></div>)}</div>}
    {tab === 'workshop' && workshop && <form onSubmit={(event) => { event.preventDefault(); void run(() => managementApi.updateWorkshop({ name: workshop.name, tagline: workshop.tagline, story: workshop.story, address: workshop.address, phone: workshop.phone, lat: Number(workshop.lat), lng: Number(workshop.lng), visitHours: workshop.visitHours, isOpenForVisit: workshop.isOpenForVisit }), 'Đã lưu hồ sơ xưởng.'); }} className={`${box} grid sm:grid-cols-2 gap-4`}>
      <label>Tên xưởng<input required minLength={2} className={input} value={workshop.name} onChange={(event) => setWorkshop({ ...workshop, name: event.target.value })} /></label>
      <label>Địa chỉ<input required minLength={5} className={input} value={workshop.address} onChange={(event) => setWorkshop({ ...workshop, address: event.target.value })} /></label>
      <label>Điện thoại<input className={input} value={workshop.phone || ''} onChange={(event) => setWorkshop({ ...workshop, phone: event.target.value })} /></label>
      <label>Giờ tham quan<input className={input} value={workshop.visitHours || ''} onChange={(event) => setWorkshop({ ...workshop, visitHours: event.target.value })} /></label>
      <label>Vĩ độ<input required type="number" step="any" className={input} value={workshop.lat} onChange={(event) => setWorkshop({ ...workshop, lat: Number(event.target.value) })} /></label>
      <label>Kinh độ<input required type="number" step="any" className={input} value={workshop.lng} onChange={(event) => setWorkshop({ ...workshop, lng: Number(event.target.value) })} /></label>
      <div className="sm:col-span-2"><p className="mb-2">Chạm lên bản đồ để chọn vị trí</p><WorkshopLocationPicker lat={workshop.lat} lng={workshop.lng} onPick={(lat, lng) => setWorkshop((current) => current ? { ...current, lat, lng } : current)} /></div>
      <label className="sm:col-span-2">Khẩu hiệu<input className={input} value={workshop.tagline || ''} onChange={(event) => setWorkshop({ ...workshop, tagline: event.target.value })} /></label>
      <label className="sm:col-span-2">Câu chuyện<textarea className={input} rows={4} value={workshop.story || ''} onChange={(event) => setWorkshop({ ...workshop, story: event.target.value })} /></label>
      <label className="sm:col-span-2"><input type="checkbox" checked={workshop.isOpenForVisit} onChange={(event) => setWorkshop({ ...workshop, isOpenForVisit: event.target.checked })} /> Nhận khách tham quan</label>
      <button disabled={busy} className={action}>Lưu hồ sơ</button>
    </form>}
    {tab === 'workshop' && workshop && <div className="grid lg:grid-cols-2 gap-4">
      <section className={`${box} grid gap-3`}><h2 className="font-headline text-headline-sm text-primary">Ảnh xưởng</h2>
        <div className="grid gap-2">{workshop.images.map((item, index) => <div key={item.image.id} className="flex items-center gap-3"><img src={item.image.thumbUrl} alt={item.caption || workshop.name} loading="lazy" className="w-16 h-16 object-cover rounded-lg" /><span className="flex-1">{item.caption || 'Ảnh xưởng'}</span><button type="button" disabled={busy || index === 0} onClick={() => { const next = [...workshop.images]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; void run(() => managementApi.workshopImages(next.map(({ image, caption }) => ({ imageId: image.id, caption: caption || '' }))), 'Đã đổi thứ tự ảnh.'); setWorkshop({ ...workshop, images: next }); }} className="underline disabled:opacity-50">Lên</button></div>)}</div>
        <label>Thêm ảnh<input type="file" accept="image/*" multiple onChange={(event) => setGalleryFiles(Array.from(event.target.files || []))} /></label>
        <button type="button" disabled={busy || galleryFiles.length === 0} onClick={() => void run(async () => { const uploaded = await uploadImages(galleryFiles); await managementApi.workshopImages([...workshop.images.map(({ image, caption }) => ({ imageId: image.id, caption: caption || '' })), ...uploaded.map((image) => ({ imageId: image.id, caption: '' }))]); setGalleryFiles([]); }, 'Đã thêm ảnh xưởng.')} className={action}>Lưu ảnh</button>
      </section>
      <section className={`${box} grid gap-3 content-start`}><h2 className="font-headline text-headline-sm text-primary">Chứng nhận</h2>{workshop.certificates.map((cert) => <div key={cert.id} className="flex justify-between gap-2"><span>{cert.name} · {cert.issuer || ''}</span><button type="button" disabled={busy} onClick={() => void run(() => managementApi.deleteCertificate(cert.id), 'Đã xóa chứng nhận.')} className="underline text-status-rejected">Xóa</button></div>)}
        <form onSubmit={(event) => { event.preventDefault(); void run(async () => { const imageId = certificateFile ? (await uploadImages([certificateFile]))[0].id : undefined; await managementApi.createCertificate({ name: certificateName, issuer: certificateIssuer, ...(imageId ? { imageId } : {}) }); setCertificateName(''); setCertificateIssuer(''); setCertificateFile(null); }, 'Đã thêm chứng nhận.'); }} className="grid gap-2"><label>Tên chứng nhận<input required minLength={2} className={input} value={certificateName} onChange={(event) => setCertificateName(event.target.value)} /></label><label>Đơn vị cấp<input className={input} value={certificateIssuer} onChange={(event) => setCertificateIssuer(event.target.value)} /></label><label>Ảnh giấy chứng nhận<input type="file" accept="image/*" onChange={(event) => setCertificateFile(event.target.files?.[0] || null)} /></label><button disabled={busy} className={action}>Thêm chứng nhận</button></form>
      </section>
    </div>}
    {tab === 'products' && <div className="grid lg:grid-cols-2 gap-6"><form onSubmit={(event) => void saveProduct(event)} className={`${box} grid gap-3`}><h2 className="font-headline text-headline-sm text-primary">{productForm.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm nháp'}</h2>
      <label>Tên sản phẩm<input required minLength={2} className={input} value={productForm.name} onChange={(event) => setProductForm({ ...productForm, name: event.target.value })} /></label>
      <label>Danh mục<select required className={input} value={productForm.categoryId} onChange={(event) => { const item = categories.find((category) => category.id === Number(event.target.value)); setProductForm({ ...productForm, categoryId: item?.id || 0, unit: item?.defaultUnit || 'CHIEC' }); }}><option value={0}>Chọn danh mục</option>{categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Lô<select className={input} value={productForm.batchId} onChange={(event) => setProductForm({ ...productForm, batchId: Number(event.target.value) })}><option value={0}>Chưa chọn</option>{batches.map((item) => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}</select></label>
      <label>Giá (VND)<input required type="number" min="0" className={input} value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: Number(event.target.value) })} /></label>
      <label>Đơn vị<select className={input} value={productForm.unit} onChange={(event) => setProductForm({ ...productForm, unit: event.target.value })}><option value="CHIEC">Chiếc</option><option value="MET">Mét</option><option value="BO">Bộ</option></select></label>
      <label>Số lượng<input type="number" min="0" step="0.01" className={input} value={productForm.stockQty} onChange={(event) => setProductForm({ ...productForm, stockQty: Number(event.target.value) })} /></label>
      <label>Chất liệu<input className={input} value={productForm.material} onChange={(event) => setProductForm({ ...productForm, material: event.target.value })} /></label>
      <label>Màu<input className={input} value={productForm.color} onChange={(event) => setProductForm({ ...productForm, color: event.target.value })} /></label>
      <label>Mô tả<textarea className={input} value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
      <label>Ảnh sản phẩm<input type="file" accept="image/*" multiple onChange={(event) => setProductFiles(Array.from(event.target.files || []))} /></label>
      {(products.find((item) => item.id === productForm.id)?.imageIds.length || 0) + productFiles.length > 1 && <label>Ảnh đại diện<select className={input} value={coverIndex} onChange={(event) => setCoverIndex(Number(event.target.value))}>{[...(products.find((item) => item.id === productForm.id)?.imageIds || []).map((id) => `Ảnh #${id}`), ...productFiles.map((file) => file.name)].map((label, index) => <option key={`${label}-${index}`} value={index}>{label}</option>)}</select></label>}
      <button disabled={busy || !productForm.categoryId} className={action}>Lưu sản phẩm</button>
    </form><div className="grid gap-3 content-start">{products.map((item) => <article key={item.id} className={`${box} grid gap-2`}><strong>{item.name}</strong><span className="text-on-surface-muted">{item.status} · {Number(item.price).toLocaleString('vi-VN')} ₫</span><div className="flex flex-wrap gap-3">
      <button type="button" onClick={() => { setProductForm({ id: item.id, name: item.name, categoryId: item.categoryId, batchId: item.batchId || 0, description: item.description || '', material: item.material || '', pattern: item.pattern || '', color: item.color || '', price: Number(item.price), unit: item.unit, stockQty: Number(item.stockQty), isUnique: item.isUnique }); setCoverIndex(Math.max(0, item.imageIds.indexOf(item.coverImageId || -1))); }} className="underline">Sửa</button>
      <button type="button" disabled={busy} onClick={() => void run(() => managementApi.updateProduct(item.id, { status: item.status === 'PUBLISHED' ? 'HIDDEN' : 'PUBLISHED' }), 'Đã cập nhật trạng thái sản phẩm.')} className="underline">{item.status === 'PUBLISHED' ? 'Ẩn' : 'Đăng'}</button>
      {item.status === 'DRAFT' && <button type="button" disabled={busy} onClick={() => void run(() => managementApi.deleteProduct(item.id), 'Đã xóa nháp.')} className="underline text-status-rejected">Xóa nháp</button>}
    </div></article>)}{!loading && products.length === 0 && <p>Chưa có sản phẩm.</p>}</div></div>}
    {tab === 'batches' && <div className="grid lg:grid-cols-2 gap-6"><div className="grid gap-4 content-start"><form onSubmit={(event) => { event.preventDefault(); void run(async () => { const created = await managementApi.createBatch(batchForm); setSelectedBatch(created.code); setBatchForm({ name: '', startedOn: today(), material: '', pattern: '', story: '', lengthM: 0 }); }, 'Đã tạo lô.'); }} className={`${box} grid gap-3`}><h2 className="font-headline text-headline-sm text-primary">Tạo lô</h2><label>Tên lô<input required className={input} value={batchForm.name} onChange={(event) => setBatchForm({ ...batchForm, name: event.target.value })} /></label><label>Ngày bắt đầu<input required type="date" className={input} value={batchForm.startedOn} onChange={(event) => setBatchForm({ ...batchForm, startedOn: event.target.value })} /></label><label>Chất liệu<input className={input} value={batchForm.material} onChange={(event) => setBatchForm({ ...batchForm, material: event.target.value })} /></label><label>Chiều dài (m)<input type="number" step="0.01" min="0" className={input} value={batchForm.lengthM} onChange={(event) => setBatchForm({ ...batchForm, lengthM: Number(event.target.value) })} /></label><button disabled={busy} className={action}>Tạo lô</button></form>
      {selectedBatch && <form onSubmit={(event) => void saveMilestone(event)} className={`${box} grid gap-3`}><h2 className="font-headline text-headline-sm text-primary">Thêm mốc cho {selectedBatch}</h2><label>Công đoạn<select className={input} value={milestone.stage} onChange={(event) => { const selected = stages.find((stage) => stage.stage === event.target.value); setMilestone({ ...milestone, stage: event.target.value, title: selected?.defaultTitle || '' }); }}>{stages.map((stage) => <option key={stage.stage} value={stage.stage}>{stage.defaultTitle}</option>)}</select></label><label>Tiêu đề<input required className={input} value={milestone.title} onChange={(event) => setMilestone({ ...milestone, title: event.target.value })} /></label><label>Ngày thực hiện<input type="date" required className={input} value={milestone.happenedOn} onChange={(event) => setMilestone({ ...milestone, happenedOn: event.target.value })} /></label><label>Ghi chú<textarea className={input} value={milestone.description} onChange={(event) => setMilestone({ ...milestone, description: event.target.value })} /></label><label>Ảnh công đoạn<input type="file" accept="image/*" multiple onChange={(event) => setMilestoneFiles(Array.from(event.target.files || []))} /></label><button disabled={busy} className={action}>{editingMilestoneId ? 'Lưu mốc' : 'Thêm mốc'}</button>{editingMilestoneId > 0 && <button type="button" onClick={() => { setEditingMilestoneId(0); setMilestone({ stage: 'NHAP_TO', title: '', description: '', happenedOn: today() }); }} className="underline">Hủy sửa</button>}</form>}
    </div><div className="grid gap-3 content-start">
      {batches.length > 0 && <label>Tạo từ lô cũ<select className={input} defaultValue="" onChange={(event) => {
        if (!event.target.value) return;
        void run(async () => {
          const template = await managementApi.batchTemplate(event.target.value);
          setBatchForm({ name: template.name, startedOn: today(), material: template.material || '', pattern: template.pattern || '', story: template.story || '', lengthM: 0 });
          setMilestone({ stage: template.stages[0]?.stage || 'NHAP_TO', title: template.stages[0]?.title || '', description: '', happenedOn: today() });
        }, 'Đã điền thông tin từ lô cũ.');
      }}><option value="">Chọn lô để điền mẫu</option>{batches.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}</select></label>}
      {batches.map((item) => <article key={item.code} className={`${box} grid gap-2`}><strong>{item.name}</strong><span className="font-mono">{item.code} · {item.status}</span><span>{item.milestones.length} mốc nhật ký</span><div className="flex flex-wrap gap-3"><button type="button" onClick={() => { setSelectedBatch(item.code); setEditingMilestoneId(0); }} className="underline">Chọn lô</button><a href={`/api/batches/${encodeURIComponent(item.code)}/qr?format=png&size=512`} target="_blank" rel="noreferrer" className="underline">In QR</a>{item.status === 'IN_PROGRESS' && <button type="button" disabled={busy} onClick={() => void run(() => managementApi.completeBatch(item.code, today()), 'Đã hoàn thành lô.')} className="underline">Hoàn thành</button>}</div>
      {selectedBatch === item.code && item.milestones.map((entry, index) => <div key={entry.id} className="border-t border-soft-silk-sand pt-2 grid gap-2">
        <strong>{index + 1}. {entry.title}</strong><span>{entry.happenedOn.slice(0, 10)}</span>
        <div className="flex flex-wrap gap-3">
          {item.status === 'IN_PROGRESS' && <>
            <button type="button" className="underline" onClick={() => { setEditingMilestoneId(entry.id); setMilestone({ stage: entry.stage, title: entry.title, description: entry.description || '', happenedOn: entry.happenedOn.slice(0, 10) }); }}>Sửa</button>
            <button type="button" className="underline" disabled={busy || index === 0} onClick={() => void run(() => managementApi.orderMilestones(item.code, item.milestones.map((m, i) => i === index - 1 ? entry.id : i === index ? item.milestones[index - 1].id : m.id)), 'Đã đổi thứ tự mốc.')}>Lên</button>
            <button type="button" className="underline" disabled={busy || index === item.milestones.length - 1} onClick={() => void run(() => managementApi.orderMilestones(item.code, item.milestones.map((m, i) => i === index + 1 ? entry.id : i === index ? item.milestones[index + 1].id : m.id)), 'Đã đổi thứ tự mốc.')}>Xuống</button>
            <button type="button" className="underline text-status-rejected" disabled={busy} onClick={() => void run(() => managementApi.deleteMilestone(item.code, entry.id), 'Đã xóa mốc.')}>Xóa</button>
          </>}
        </div>
      </div>)}
      </article>)}{!loading && batches.length === 0 && <p>Chưa có lô.</p>}</div></div>}
    {tab === 'quotes' && <div className="grid lg:grid-cols-2 gap-6"><div className="grid gap-4 content-start"><h2 className="font-headline text-headline-sm text-primary">Yêu cầu đang mở</h2>{openQuotes.map((item) => <button type="button" key={item.code} onClick={() => void openQuote(item.code)} className={`${box} text-left`}><strong>{item.title}</strong><span className="block text-on-surface-muted">{item.code} · {item.status} · Cần {item.neededBy}</span></button>)}<h2 className="font-headline text-headline-sm text-primary">Đã chào giá</h2>{ownQuotes.map((item) => <button type="button" key={item.code} onClick={() => void openQuote(item.code)} className={`${box} text-left`}><strong>{item.title}</strong><span className="block text-on-surface-muted">{item.code} · {item.status}</span></button>)}</div>
      {selectedQuote && <div className={`${box} grid gap-3 content-start`}><h2 className="font-headline text-headline-sm text-primary">{selectedQuote.title}</h2><p>{selectedQuote.description}</p><p>Số lượng: {selectedQuote.quantity} {selectedQuote.unit} · Cần hàng {selectedQuote.neededBy}</p>{['SENT', 'BIDDING'].includes(selectedQuote.status) && <form onSubmit={(event) => { event.preventDefault(); void run(async () => { await managementApi.bid(selectedQuote.code, bidPrice, bidDate, bidNote); await openQuote(selectedQuote.code); }, 'Đã gửi giá chào.'); }} className="grid gap-2"><label>Đơn giá<input required type="number" min="1" className={input} value={bidPrice} onChange={(event) => setBidPrice(Number(event.target.value))} /></label><label>Ngày giao<input required type="date" className={input} value={bidDate} onChange={(event) => setBidDate(event.target.value)} /></label><label>Ghi chú<textarea className={input} value={bidNote} onChange={(event) => setBidNote(event.target.value)} /></label><button disabled={busy} className={action}>{selectedQuote.myBid?.status === 'SUBMITTED' ? 'Cập nhật giá chào' : 'Gửi giá chào'}</button></form>}
        {selectedQuote.myBid?.status === 'SUBMITTED' && ['SENT', 'BIDDING'].includes(selectedQuote.status) && <button type="button" disabled={busy} className="underline text-status-rejected" onClick={() => void run(async () => { await managementApi.withdrawBid(selectedQuote.code); await openQuote(selectedQuote.code); }, 'Đã rút giá chào.')}>Rút giá chào</button>}
        {selectedQuote.viewerRole === 'WINNER' && selectedQuote.status === 'ACCEPTED' && <button disabled={busy} onClick={() => void run(async () => { const result = await managementApi.startProduction(selectedQuote.code, selectedQuote.version); setSelectedQuote(result); }, 'Đã bắt đầu sản xuất.')} className={action}>Bắt đầu sản xuất</button>}
        {selectedQuote.viewerRole === 'WINNER' && selectedQuote.status === 'IN_PRODUCTION' && <div className="flex gap-2"><select className={input} value={attachBatchId} onChange={(event) => setAttachBatchId(Number(event.target.value))}><option value={0}>Chọn lô</option>{batches.map((item) => <option key={item.id} value={item.id}>{item.code}</option>)}</select><button disabled={busy || !attachBatchId} onClick={() => void run(async () => { const result = await managementApi.attachBatch(selectedQuote.code, attachBatchId); setSelectedQuote(result); }, 'Đã gắn lô.')} className={action}>Gắn lô</button></div>}
        {selectedQuote.viewerRole === 'WINNER' && selectedQuote.batches?.length > 0 && <div className="grid gap-2">{selectedQuote.batches.map((batch) => <div key={batch.code} className="flex justify-between gap-3"><span>{batch.code} · {batch.name}</span>{selectedQuote.status === 'IN_PRODUCTION' && <button type="button" disabled={busy} className="underline text-status-rejected" onClick={() => void run(async () => { await managementApi.detachBatch(selectedQuote.code, batch.code); await openQuote(selectedQuote.code); }, 'Đã gỡ lô.')}>Gỡ lô</button>}</div>)}</div>}
      </div>}</div>}
  </main>;
};
