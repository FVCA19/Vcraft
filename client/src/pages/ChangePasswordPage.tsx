import { useState, type FormEvent } from 'react';
import { useApp } from '../context/AppContext';
import { ApiError, authApi, meApi } from '../lib/api';
import { validatePassword } from '../lib/validation';

export function ChangePasswordPage() {
  const { user, navigate, setAuthenticatedUser, showToast, logout } = useApp();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!currentPassword) next.currentPassword = 'Nhập mật khẩu tạm hiện tại.';
    const passwordError = validatePassword(newPassword);
    if (passwordError) next.newPassword = passwordError;
    else if (currentPassword === newPassword) next.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    if (newPassword !== confirmPassword) next.confirmPassword = 'Mật khẩu nhập lại không khớp.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await meApi.changePassword(currentPassword, newPassword);
      const profile = await authApi.me();
      setAuthenticatedUser(profile);
      showToast('Đã đổi mật khẩu.');
      navigate(profile.role === 'ARTISAN' ? '/artisan' : profile.role === 'ADMIN' ? '/admin' : '/buyer/bao-gia');
    } catch (cause) {
      if (cause instanceof ApiError && cause.details?.length) {
        setErrors(Object.fromEntries(cause.details.map(({ field, message }) => [field, message])));
      } else setErrors({ form: cause instanceof Error ? cause.message : 'Không thể đổi mật khẩu.' });
    } finally { setBusy(false); }
  };

  if (!user) return <main className="min-h-screen grid place-content-center gap-4 text-center"><p>Vui lòng đăng nhập để đổi mật khẩu.</p><button onClick={() => navigate('/dang-nhap')} className="text-primary underline">Đăng nhập</button></main>;

  return <main className="min-h-screen bg-surface px-4 py-16 grid place-items-center">
    <section className="w-full max-w-md rounded-2xl bg-surface-elevated border border-soft-silk-sand p-8 shadow-sm">
      <h1 className="font-display text-headline-lg font-semibold text-primary">Đổi mật khẩu lần đầu</h1>
      <p className="mt-2 text-on-surface-muted">Tài khoản {user.email} đang dùng mật khẩu tạm. Hãy đặt mật khẩu mới để tiếp tục.</p>
      <form onSubmit={submit} className="mt-6 grid gap-4" noValidate>
        {([
          ['currentPassword', 'Mật khẩu tạm', currentPassword, setCurrentPassword, 'current-password'],
          ['newPassword', 'Mật khẩu mới', newPassword, setNewPassword, 'new-password'],
          ['confirmPassword', 'Nhập lại mật khẩu mới', confirmPassword, setConfirmPassword, 'new-password'],
        ] as const).map(([key, label, value, setter, autoComplete]) => <label key={key} className="grid gap-1 font-label text-on-surface">{label}
          <input type="password" value={value} onChange={(e) => setter(e.target.value)} autoComplete={autoComplete} aria-invalid={!!errors[key]} className="rounded-xl border border-soft-silk-sand bg-surface px-4 py-3" />
          {errors[key] && <span role="alert" className="text-sm text-status-rejected">{errors[key]}</span>}
        </label>)}
        {errors.form && <p role="alert" className="text-status-rejected">{errors.form}</p>}
        <button disabled={busy} type="submit" className="rounded-full bg-primary px-6 py-3 text-on-primary disabled:opacity-50">{busy ? 'Đang lưu...' : 'Đổi mật khẩu'}</button>
      </form>
      <button type="button" onClick={() => void logout()} className="mt-5 text-on-surface-muted underline">Đăng xuất</button>
    </section>
  </main>;
}
