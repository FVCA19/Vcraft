import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BadgeCheck, Eye, EyeOff, Info } from 'lucide-react';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useApp } from '../context/AppContext';
import { AUTH_HERO_IMAGE } from '../data/mockData';
import { authApi } from '../lib/api';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { validateEmail, validateFullName, validatePassword } from '../lib/validation';

export const RegisterBuyerPage: React.FC = () => {
  const { navigate, setAuthenticatedUser, showToast } = useApp();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({ fullName: false, email: false, password: false, confirmPassword: false });
  const [submitted, setSubmitted] = useState(false);
  const nameError = touched.fullName || submitted ? validateFullName(fullName) : null;
  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const passwordError = touched.password || submitted ? validatePassword(password) : null;
  const confirmError = touched.confirmPassword || submitted
    ? !confirmPassword ? 'Vui lòng xác nhận mật khẩu.' : password !== confirmPassword ? 'Mật khẩu xác nhận chưa trùng khớp.' : null
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setError(null);
    if (validateFullName(fullName) || validateEmail(email) || validatePassword(password) || !confirmPassword || password !== confirmPassword) return;
    setSubmitting(true);
    try {
      const profile = await authApi.registerBuyer(fullName, email, password);
      setAuthenticatedUser(profile);
      showToast('Chào mừng bạn gia nhập vCraft — Làng lụa Vạn Phúc.');
      navigate('/buyer/bao-gia');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Đăng ký thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      brandSubtitle="Làng lụa Vạn Phúc"
      imageSrc={AUTH_HERO_IMAGE.silkWaves.src}
      imageFallback={AUTH_HERO_IMAGE.silkWaves.fallback}
      imageAlt="Lụa tơ tằm Vạn Phúc màu chàm và vàng sâm-panh mềm mại trên khung cửi truyền thống"
      badgeText="Triển lãm số & Giao thương sỉ trực tiếp"
      badgeIcon={<BadgeCheck className="w-4 h-4" aria-hidden="true" />}
      quote="“Mỗi thước lụa Vạn Phúc là một dòng chảy ký ức ngàn năm — nơi sợi tơ óng ả kết nối bàn tay nghệ nhân với thế giới.”"
      subcopy="Kết nối trực tiếp cùng các xưởng dệt gia truyền tại Hà Đông, đặt lô sản xuất minh bạch nguồn gốc và theo dõi nhật ký từng công đoạn."
      footnote="Phường Vạn Phúc, Quận Hà Đông, Hà Nội"
    >
      <div className="max-w-lg w-full mx-auto flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigate('/chon-vai-tro')}
            className="inline-flex items-center gap-1.5 text-on-surface-muted hover:text-primary transition-colors font-label text-label-md font-medium"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Chọn lại vai trò</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="font-label text-label-md font-medium text-on-surface-muted hover:text-primary transition-colors"
          >
            Về trang chủ
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="font-display text-headline-lg font-semibold text-primary text-balance">
            Đăng ký tài khoản Khách mua sỉ
          </h1>
          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            Tạo tài khoản để gửi yêu cầu báo giá sỉ và theo dõi tiến độ lô lụa trực tiếp từ xưởng.
          </p>
        </div>

        <div className="flex items-start gap-3 rounded-2xl bg-champagne-cream border border-soft-silk-sand px-4 py-3.5">
          <Info className="w-5 h-5 text-on-accent-container shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-body text-body-md text-on-surface text-pretty">
            Tài khoản đăng ký mặc định dành cho Khách hàng / Đối tác mua sỉ (BUYER)
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
          <TextField
              label="Họ và tên"
              id="reg-fullname"
              type="text"
              required
              error={nameError}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onBlur={() => setTouched((old) => ({ ...old, fullName: true }))}
              placeholder="Nguyễn Minh Anh"
              autoComplete="name"
            />

          <TextField
              label="Địa chỉ Email"
              id="reg-email"
              type="email"
              required
              error={emailError}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((old) => ({ ...old, email: true }))}
              placeholder="minhanh@thuonghieulua.vn"
              autoComplete="email"
            />

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-password" className="font-label text-label-lg font-medium text-on-surface">
              Mật khẩu
            </label>
            <div className="relative flex items-center">
              <input
                id="reg-password"
                type={showPw ? 'text' : 'password'}
                required
                minLength={8}
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? 'reg-password-error' : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((old) => ({ ...old, password: true }))}
                placeholder="Tối thiểu 8 ký tự"
                autoComplete="new-password"
                className="w-full rounded-xl bg-surface-elevated border border-soft-silk-sand px-4 py-3.5 pr-11 font-body text-body-md text-on-surface placeholder:text-on-surface-muted/70 focus:border-accent"
              />
              <button
                type="button"
                aria-label="Hiện hoặc ẩn mật khẩu"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 text-on-surface-muted hover:text-on-surface p-1 rounded-full"
              >
                {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {passwordError && <p id="reg-password-error" role="alert" className="font-body text-body-md text-status-rejected">{passwordError}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reg-confirm-password" className="font-label text-label-lg font-medium text-on-surface">
              Xác nhận mật khẩu
            </label>
            <div className="relative flex items-center">
              <input
                id="reg-confirm-password"
                type={showConfirmPw ? 'text' : 'password'}
                required
                aria-invalid={!!confirmError}
                aria-describedby={confirmError ? 'reg-confirm-password-error' : undefined}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => setTouched((old) => ({ ...old, confirmPassword: true }))}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                className="w-full rounded-xl bg-surface-elevated border border-soft-silk-sand px-4 py-3.5 pr-11 font-body text-body-md text-on-surface placeholder:text-on-surface-muted/70 focus:border-accent"
              />
              <button
                type="button"
                aria-label="Hiện hoặc ẩn xác nhận mật khẩu"
                onClick={() => setShowConfirmPw((v) => !v)}
                className="absolute right-3 text-on-surface-muted hover:text-on-surface p-1 rounded-full"
              >
                {showConfirmPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {confirmError && <p id="reg-confirm-password-error" role="alert" className="font-body text-body-md text-status-rejected">{confirmError}</p>}
          </div>

          {error && (
            <p className="rounded-xl bg-status-rejected-bg text-status-rejected px-4 py-2.5 font-body text-body-md">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3.5 shadow-sm"
          >
            <span>{submitting ? 'Đang đăng ký...' : 'Đăng ký tài khoản'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>

        <div className="pt-4 border-t border-soft-silk-sand text-center">
          <p className="font-body text-body-md text-on-surface-muted">
            Đã có tài khoản?{' '}
            <button
              type="button"
              onClick={() => navigate('/dang-nhap/buyer')}
              className="font-label text-label-lg font-medium text-on-accent-container hover:underline ml-1"
            >
              Đăng nhập ngay
            </button>
          </p>
        </div>
      </div>
    </AuthSplitShell>
  );
};
