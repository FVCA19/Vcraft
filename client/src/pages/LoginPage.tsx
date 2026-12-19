import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Eye,
  EyeOff,
  Factory,
  Gavel,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useApp } from '../context/AppContext';
import { AUTH_HERO_IMAGE } from '../data/mockData';
import type { UserRole } from '../types';
import { authApi } from '../lib/api';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { validateEmail, validatePassword } from '../lib/validation';

interface LoginPageProps {
  role: UserRole;
}

export const LoginPage: React.FC<LoginPageProps> = ({ role }) => {
  const { navigate, setAuthenticatedUser, showToast } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const emailError = touched.email || submitted ? validateEmail(email) : null;
  const passwordError = touched.password || submitted ? validatePassword(password) : null;

  const config =
    role === 'buyer'
      ? {
          brandTitle: 'vCraft',
          brandSubtitle: 'Làng lụa Vạn Phúc',
          brandIcon: 'spa' as const,
          imageSrc: AUTH_HERO_IMAGE.silkWaves.src,
          imageFallback: AUTH_HERO_IMAGE.silkWaves.fallback,
          imageAlt: 'Lụa tơ tằm Vạn Phúc màu chàm và vàng sâm-panh mềm mại',
          imageOpacityClass: 'opacity-85',
          badgeText: 'Triển lãm số & Giao thương sỉ trực tiếp',
          badgeIcon: <BadgeCheck className="w-4 h-4" aria-hidden="true" />,
          quote:
            '“Mỗi thước lụa Vạn Phúc là một dòng chảy ký ức ngàn năm — nơi sợi tơ óng ả kết nối bàn tay nghệ nhân với thế giới.”',
          subcopy:
            'Kết nối trực tiếp cùng các xưởng dệt gia truyền tại Hà Đông, đặt lô sản xuất minh bạch nguồn gốc và theo dõi nhật ký từng công đoạn.',
          footnote: 'Phường Vạn Phúc, Quận Hà Đông, Hà Nội',
          footnoteIcon: 'location' as const,
          roleChip: 'Khách mua sỉ · BUYER',
          roleChipClass: 'bg-status-approved-bg text-status-approved',
          heading: 'Đăng nhập Khách mua sỉ',
          description:
            'Chào mừng trở lại. Đăng nhập để quản lý đơn hàng sỉ và kết nối với các nghệ nhân Vạn Phúc.',
          emailLabel: 'Địa chỉ Email',
          emailPlaceholder: 'minhanh@thuonghieulua.vn',
          pwLabel: 'Mật khẩu',
          pwPlaceholder: 'Nhập mật khẩu của bạn',
          btnLabel: 'Đăng nhập',
          btnClass: 'bg-accent text-on-accent',
          targetPath: '/buyer/bao-gia' as const,
          noticeIcon: null,
          noticeText: null,
        }
      : role === 'artisan'
      ? {
          brandTitle: 'vCraft',
          brandSubtitle: 'Cổng Nghệ nhân Vạn Phúc',
          brandIcon: 'spa' as const,
          imageSrc: AUTH_HERO_IMAGE.artisan.src,
          imageFallback: AUTH_HERO_IMAGE.artisan.fallback,
          imageAlt: 'Nghệ nhân dệt lụa truyền thống Làng nghề Vạn Phúc bên khung cửi',
          imageOpacityClass: 'opacity-85',
          badgeText: 'Không gian vận hành Xưởng dệt',
          badgeIcon: <Factory className="w-4 h-4" aria-hidden="true" />,
          quote:
            '“Mỗi thước lụa xuất xưởng là danh dự của cả một gia đình làm nghề truyền thống qua bao thế hệ.”',
          subcopy:
            'Đăng nhập để cập nhật sản phẩm lụa, tạo mã QR truy xuất nguồn gốc từng lô sản xuất và phản hồi trực tiếp các yêu cầu báo giá sỉ.',
          footnote: 'Phường Vạn Phúc, Quận Hà Đông, Hà Nội',
          footnoteIcon: 'location' as const,
          roleChip: 'Cổng Nghệ nhân · ARTISAN',
          roleChipClass: 'bg-champagne-cream border border-soft-silk-sand text-on-accent-container',
          heading: 'Đăng nhập Xưởng Nghệ nhân',
          description:
            'Sử dụng tài khoản hộ kinh doanh đã được Ban quản lý Làng nghề Vạn Phúc cấp quyền để truy cập xưởng.',
          emailLabel: 'Email hoặc Mã hộ kinh doanh',
          emailPlaceholder: 'xuongtrieuvanmao@vanphuc.vn',
          pwLabel: 'Mật khẩu',
          pwPlaceholder: 'Nhập mật khẩu xưởng của bạn',
          btnLabel: 'Đăng nhập vào Xưởng',
          btnClass: 'bg-accent text-on-accent',
          targetPath: '/artisan' as const,
          noticeIcon: <ShieldCheck className="w-5 h-5 text-on-accent-container shrink-0 mt-0.5" aria-hidden="true" />,
          noticeText:
            'Cổng Nghệ nhân không mở tự đăng ký. Tài khoản xưởng được Ban quản lý Làng nghề Vạn Phúc cấp sau khi thẩm định hồ sơ và chứng nhận nghề truyền thống.',
        }
      : {
          brandTitle: 'vCraft Admin',
          brandSubtitle: 'Ban quản lý Làng nghề Vạn Phúc',
          brandIcon: 'shield' as const,
          imageSrc: AUTH_HERO_IMAGE.adminLoom.src,
          imageFallback: AUTH_HERO_IMAGE.adminLoom.fallback,
          imageAlt: 'Không gian khung cửi Làng lụa Vạn Phúc',
          imageOpacityClass: 'opacity-45',
          badgeText: 'Cổng điều hành & Kiểm duyệt nội bộ',
          badgeIcon: <Gavel className="w-4 h-4" aria-hidden="true" />,
          quote:
            '“Giữ vững chuẩn mực chất lượng lụa truyền thống và sự minh bạch cho toàn thể cộng đồng nghệ nhân Vạn Phúc.”',
          subcopy:
            'Thẩm định hồ sơ hộ sản xuất, chuẩn hóa danh mục phân loại lụa và điều phối bản tin công khai lẫn thông báo nội bộ làng nghề.',
          footnote: 'Ban quản lý xã & Hội Làng nghề Vạn Phúc',
          footnoteIcon: 'building' as const,
          roleChip: 'Cổng Quản trị · ADMIN',
          roleChipClass: 'bg-primary-container text-on-primary-container',
          heading: 'Đăng nhập Ban quản lý',
          description:
            'Đăng nhập bằng tài khoản quản trị được phân quyền để kiểm duyệt xưởng và vận hành hệ thống vCraft.',
          emailLabel: 'Email công vụ',
          emailPlaceholder: 'quanly@langluavanphuc.gov.vn',
          pwLabel: 'Mật khẩu quản trị',
          pwPlaceholder: 'Nhập mật khẩu bảo mật',
          btnLabel: 'Đăng nhập Quản trị',
          btnClass: 'bg-primary text-on-primary',
          targetPath: '/admin' as const,
          noticeIcon: <Lock className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />,
          noticeText:
            'Cổng nội bộ chỉ dành cho cán bộ Ban quản lý xã & Hội đồng Làng nghề Vạn Phúc được cấp quyền trực tiếp.',
        };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (validateEmail(email) || validatePassword(password)) return;
    setError(null);
    setSubmitting(true);
    try {
      const profile = await authApi.login(email, password);
      if (profile.role.toLowerCase() !== role) {
        await authApi.logout();
        throw new Error('Tài khoản này không thuộc vai trò đã chọn.');
      }
      setAuthenticatedUser(profile);
      showToast(`Đăng nhập thành công (${config.roleChip}).`);
      navigate(config.targetPath);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitShell
      brandTitle={config.brandTitle}
      brandSubtitle={config.brandSubtitle}
      brandIcon={config.brandIcon}
      imageSrc={config.imageSrc}
      imageFallback={config.imageFallback}
      imageAlt={config.imageAlt}
      imageOpacityClass={config.imageOpacityClass}
      badgeText={config.badgeText}
      badgeIcon={config.badgeIcon}
      quote={config.quote}
      subcopy={config.subcopy}
      footnote={config.footnote}
      footnoteIcon={config.footnoteIcon}
    >
      <div className="max-w-lg w-full mx-auto flex flex-col gap-7">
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
          <span className={`inline-flex self-start px-3 py-1 rounded-full font-label text-label-md font-medium ${config.roleChipClass}`}>
            {config.roleChip}
          </span>
          <h1 className="font-display text-headline-lg font-semibold text-primary text-balance">
            {config.heading}
          </h1>
          <p className="font-body text-body-md text-on-surface-muted text-pretty">
            {config.description}
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
          <TextField
              label={config.emailLabel}
              id={`login-email-${role}`}
              type="email"
              required
              error={emailError}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((old) => ({ ...old, email: true }))}
              placeholder={config.emailPlaceholder}
              autoComplete="username"
            />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor={`login-pw-${role}`} className="font-label text-label-lg font-medium text-on-surface">
                {config.pwLabel}
              </label>
              <button
                type="button"
                onClick={() => navigate('/thong-bao')}
                className="font-label text-label-md font-medium text-on-accent-container hover:underline"
              >
                Quên mật khẩu?
              </button>
            </div>
            <div className="relative flex items-center">
              <input
                id={`login-pw-${role}`}
                type={showPw ? 'text' : 'password'}
                required
                aria-invalid={!!passwordError}
                aria-describedby={passwordError ? `login-pw-${role}-error` : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched((old) => ({ ...old, password: true }))}
                placeholder={config.pwPlaceholder}
                autoComplete="current-password"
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
            {passwordError && <p id={`login-pw-${role}-error`} role="alert" className="font-body text-body-md text-status-rejected">{passwordError}</p>}
          </div>

          {error && <p role="alert" className="rounded-xl bg-status-rejected-bg text-status-rejected px-4 py-2.5">{error}</p>}
          <Button
            type="submit"
            variant={role === 'admin' ? 'primary' : 'accent'}
            disabled={submitting}
            className="w-full mt-2 py-3.5 shadow-sm"
          >
            <span>{submitting ? 'Đang đăng nhập...' : config.btnLabel}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Button>
        </form>

        {role === 'buyer' ? (
          <div className="pt-4 border-t border-soft-silk-sand text-center">
            <p className="font-body text-body-md text-on-surface-muted">
              Chưa có tài khoản?{' '}
              <button
                type="button"
                onClick={() => navigate('/dang-ky')}
                className="font-label text-label-lg font-medium text-on-accent-container hover:underline ml-1"
              >
                Đăng ký tài khoản mới
              </button>
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-2xl bg-champagne-cream border border-soft-silk-sand px-4 py-3.5">
            {config.noticeIcon}
            <p className="font-body text-body-md text-on-surface text-pretty">{config.noticeText}</p>
          </div>
        )}
      </div>
    </AuthSplitShell>
  );
};
