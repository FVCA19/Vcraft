import React, { useState } from 'react';
import { ArrowRight, BadgeCheck, Eye, EyeOff } from 'lucide-react';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { useApp } from '../context/AppContext';
import { AUTH_HERO_IMAGE } from '../data/mockData';
import { authApi } from '../lib/api';
import { validateEmail, validatePassword } from '../lib/validation';
import type { RoutePath } from '../types';

const HOME_BY_ROLE: Record<'BUYER' | 'ARTISAN' | 'ADMIN', RoutePath> = {
  BUYER: '/buyer/bao-gia',
  ARTISAN: '/artisan',
  ADMIN: '/admin',
};

export const LoginPage: React.FC = () => {
  const { navigate, setAuthenticatedUser, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const passwordError = touched.password || submitted ? validatePassword(password) : null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (validateEmail(email) || validatePassword(password)) return;
    setError(null);
    setSubmitting(true);
    try {
      const profile = await authApi.login(email, password);
      setAuthenticatedUser(profile);
      showToast('Đăng nhập thành công.');
      navigate(profile.mustChangePassword ? '/doi-mat-khau' : HOME_BY_ROLE[profile.role]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      brandSubtitle="Làng lụa Vạn Phúc"
      imageSrc={AUTH_HERO_IMAGE.silkWaves.src}
      imageFallback={AUTH_HERO_IMAGE.silkWaves.fallback}
      imageAlt="Lụa tơ tằm Vạn Phúc màu chàm và vàng sâm-panh mềm mại"
      badgeText="Triển lãm số & Giao thương sỉ trực tiếp"
      badgeIcon={<BadgeCheck className="w-4 h-4" aria-hidden="true" />}
      quote="“Mỗi thước lụa Vạn Phúc là một dòng chảy ký ức ngàn năm — nơi sợi tơ óng ả kết nối bàn tay nghệ nhân với thế giới.”"
      subcopy="Kết nối trực tiếp cùng các xưởng dệt gia truyền tại Hà Đông, đặt lô sản xuất minh bạch nguồn gốc và theo dõi nhật ký từng công đoạn."
      footnote="Phường Vạn Phúc, Quận Hà Đông, Hà Nội"
    >
      <div className="max-w-lg w-full mx-auto flex flex-col gap-7">
        <button type="button" onClick={() => navigate('/')} className="self-start font-label text-label-md font-medium text-on-surface-muted hover:text-primary">
          Về trang chủ
        </button>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-headline-lg font-semibold text-primary">Đăng nhập vCraft</h1>
          <p className="font-body text-body-md text-on-surface-muted">Dùng tài khoản khách mua sỉ, nghệ nhân hoặc quản trị. Hệ thống sẽ mở đúng khu vực của bạn.</p>
        </div>
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
          <TextField
            id="login-email"
            label="Địa chỉ Email"
            type="email"
            required
            value={email}
            error={emailError}
            onChange={(event) => setEmail(event.target.value)}
            onBlur={() => setTouched((old) => ({ ...old, email: true }))}
            placeholder="tenban@example.com"
            autoComplete="username"
          />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="font-label text-label-lg font-medium text-on-surface">Mật khẩu</label>
            <div className="relative flex items-center">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                onBlur={() => setTouched((old) => ({ ...old, password: true }))}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu của bạn"
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? 'login-password-error' : undefined}
                className="w-full rounded-xl bg-surface-elevated border border-soft-silk-sand px-4 py-3.5 pr-11 font-body text-body-md text-on-surface placeholder:text-on-surface-muted/70 focus:border-accent"
              />
              <button type="button" aria-label="Hiện hoặc ẩn mật khẩu" onClick={() => setShowPassword((old) => !old)} className="absolute right-3 text-on-surface-muted hover:text-on-surface p-1 rounded-full">
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {passwordError && <p id="login-password-error" role="alert" className="font-body text-body-md text-status-rejected">{passwordError}</p>}
          </div>
          {error && <p role="alert" className="rounded-xl bg-status-rejected-bg text-status-rejected px-4 py-2.5">{error}</p>}
          <Button type="submit" disabled={submitting} className="w-full py-3.5 shadow-sm">
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>
        <div className="pt-4 border-t border-soft-silk-sand text-center font-body text-body-md text-on-surface-muted">
          Chưa có tài khoản khách mua sỉ?{' '}
          <button type="button" onClick={() => navigate('/dang-ky')} className="font-label font-medium text-on-accent-container hover:underline">Đăng ký tài khoản</button>
        </div>
      </div>
    </AuthSplitShell>
  );
};
