import { useState, type FormEvent } from 'react';
import { adminApi, ApiError, type ArtisanCreated } from '../lib/api';

export function CreateArtisanAccount() {
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', workshopName: '', address: '' });
  const [created, setCreated] = useState<ArtisanCreated | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setErrors({}); setBusy(true);
    try {
      const result = await adminApi.createArtisan({ ...form, phone: form.phone || undefined });
      setCreated(result);
      setForm({ fullName: '', email: '', phone: '', workshopName: '', address: '' });
    } catch (cause) {
      if (cause instanceof ApiError && cause.details?.length) setErrors(Object.fromEntries(cause.details.map(({ field, message }) => [field, message])));
      else setErrors({ form: cause instanceof Error ? cause.message : 'Không thể cấp tài khoản.' });
    } finally { setBusy(false); }
  };
  const fields = [
    ['fullName', 'Họ tên nghệ nhân'], ['email', 'Email đăng nhập'], ['phone', 'Số điện thoại (nếu có)'],
    ['workshopName', 'Tên xưởng'], ['address', 'Địa chỉ xưởng'],
  ] as const;
  return <section className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-gutter-lg">
    <h2 className="font-headline text-headline-sm font-semibold text-primary">Cấp tài khoản nghệ nhân</h2>
    <p className="mt-2 text-on-surface-muted">Chỉ cấp sau khi đã kiểm tra giấy tờ ngoài đời.</p>
    {created ? <div id="artisan-credentials-print" className="mt-6 grid gap-3 rounded-xl border border-status-pending-text bg-status-pending-bg p-5 print:border-2">
      <h3 className="font-semibold text-primary">Tài khoản đã cấp cho {created.user.fullName}</h3>
      <p>Email: <strong>{created.user.email}</strong></p>
      <p>Xưởng: {created.workshop.name}</p>
      <p className="font-semibold text-status-rejected">Mật khẩu tạm chỉ hiện một lần. Hãy sao chép hoặc in ngay và giao riêng cho nghệ nhân.</p>
      <div className="rounded-lg bg-surface px-4 py-3 font-mono text-xl font-bold tracking-wide break-all select-all">{created.temporaryPassword}</div>
      <div className="flex flex-wrap gap-3 print:hidden">
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(created.temporaryPassword); setCopied(true); } catch { setErrors({ copy: 'Không thể sao chép. Hãy chọn mật khẩu ở trên để sao chép thủ công.' }); } }} className="rounded-full bg-primary px-5 py-2 text-on-primary">{copied ? 'Đã sao chép' : 'Sao chép'}</button>
        <button type="button" onClick={() => window.print()} className="rounded-full border border-soft-silk-sand px-5 py-2 text-primary">In</button>
        <button type="button" onClick={() => { setCreated(null); setCopied(false); }} className="rounded-full border border-soft-silk-sand px-5 py-2 text-primary">Cấp tài khoản khác</button>
      </div>
      {errors.copy && <p role="alert" className="text-status-rejected">{errors.copy}</p>}
    </div> : <form onSubmit={submit} className="mt-5 grid max-w-2xl gap-4" noValidate>
      {fields.map(([key, label]) => <label key={key} className="grid gap-1 text-on-surface">{label}
        <input value={form[key]} onChange={(e) => setForm((old) => ({ ...old, [key]: e.target.value }))} required={key !== 'phone'} type={key === 'email' ? 'email' : 'text'} className="rounded-xl border border-soft-silk-sand bg-surface px-4 py-3" />
        {errors[key] && <span role="alert" className="text-sm text-status-rejected">{errors[key]}</span>}
      </label>)}
      {errors.form && <p role="alert" className="text-status-rejected">{errors.form}</p>}
      <button disabled={busy} type="submit" className="w-fit rounded-full bg-primary px-6 py-3 text-on-primary disabled:opacity-50">{busy ? 'Đang cấp...' : 'Cấp tài khoản'}</button>
    </form>}
  </section>;
}
