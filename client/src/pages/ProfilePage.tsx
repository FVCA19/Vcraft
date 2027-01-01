import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { authApi, meApi, type ApiUser } from '../lib/api';
import { uploadImages } from '../lib/managementApi';
import { validatePassword } from '../lib/validation';

export const ProfilePage: React.FC = () => {
  const { user, navigate, setAuthenticatedUser } = useApp();
  const [profile, setProfile] = useState<ApiUser | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    authApi.me().then((result) => { setProfile(result); setName(result.fullName); setPhone(result.phone || ''); })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Không tải được hồ sơ.'));
  }, [user?.email]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(null); setNotice(null);
    try {
      const avatarImageId = avatar ? (await uploadImages([avatar]))[0].id : undefined;
      const result = await meApi.update({ fullName: name.trim(), phone: phone.trim() || null, ...(avatarImageId ? { avatarImageId } : {}) });
      setProfile(result); setAuthenticatedUser(result); setAvatar(null); setNotice('Đã cập nhật hồ sơ.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Không lưu được hồ sơ.'); }
    finally { setBusy(false); }
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validatePassword(newPassword);
    if (validation) { setError(validation); return; }
    setBusy(true); setError(null); setNotice(null);
    try { await meApi.changePassword(currentPassword, newPassword); setCurrentPassword(''); setNewPassword(''); setNotice('Đã đổi mật khẩu.'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Không đổi được mật khẩu.'); }
    finally { setBusy(false); }
  };

  if (!user) return <main className="flex-1 p-8 text-center"><button onClick={() => navigate('/dang-nhap')} className="underline text-primary">Đăng nhập để xem hồ sơ</button></main>;
  return <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-gutter-xl py-section grid gap-6">
    <h1 className="font-display text-3xl font-bold text-primary">Hồ sơ cá nhân</h1>
    {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-3 text-status-rejected">{error}</p>}
    {notice && <p role="status" className="rounded-xl bg-status-approved-bg p-3 text-status-approved">{notice}</p>}
    <form onSubmit={(event) => void save(event)} className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-6 grid gap-4">
      {profile?.avatarUrl && <img src={profile.avatarUrl} alt="Ảnh đại diện" loading="lazy" className="w-20 h-20 rounded-full object-cover" />}
      <label>Họ tên<input required minLength={2} value={name} onChange={(event) => setName(event.target.value)} className="block w-full rounded-lg border p-2" /></label>
      <label>Email<input readOnly value={profile?.email || user.email} className="block w-full rounded-lg border p-2 bg-champagne-cream" /></label>
      <label>Số điện thoại<input value={phone} onChange={(event) => setPhone(event.target.value)} className="block w-full rounded-lg border p-2" /></label>
      <label>Ảnh đại diện<input type="file" accept="image/*" onChange={(event) => setAvatar(event.target.files?.[0] || null)} className="block w-full" /></label>
      <button disabled={busy} className="justify-self-start rounded-full bg-accent px-6 py-2.5 text-on-accent disabled:opacity-50">Lưu hồ sơ</button>
    </form>
    <form onSubmit={(event) => void changePassword(event)} className="rounded-2xl border border-soft-silk-sand bg-surface-elevated p-6 grid gap-4">
      <h2 className="font-headline text-headline-sm text-primary">Đổi mật khẩu</h2>
      <label>Mật khẩu hiện tại<input type="password" required autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="block w-full rounded-lg border p-2" /></label>
      <label>Mật khẩu mới<input type="password" required autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="block w-full rounded-lg border p-2" /></label>
      <button disabled={busy} className="justify-self-start rounded-full bg-primary px-6 py-2.5 text-on-primary disabled:opacity-50">Đổi mật khẩu</button>
    </form>
  </main>;
};
