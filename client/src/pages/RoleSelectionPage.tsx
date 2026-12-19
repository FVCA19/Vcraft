import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Factory,
  Network,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { AuthSplitShell } from '../components/AuthSplitShell';
import { useApp } from '../context/AppContext';
import { AUTH_HERO_IMAGE } from '../data/mockData';

export const RoleSelectionPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <AuthSplitShell
      brandSubtitle="Làng lụa Vạn Phúc"
      imageSrc={AUTH_HERO_IMAGE.silkWaves.src}
      imageFallback={AUTH_HERO_IMAGE.silkWaves.fallback}
      imageAlt="Lụa tơ tằm Vạn Phúc màu chàm và vàng sâm-panh mềm mại trên khung cửi truyền thống"
      badgeText="Cổng truy cập thống nhất theo vai trò"
      badgeIcon={<Network className="w-4 h-4" aria-hidden="true" />}
      quote="“Một hệ sinh thái số chung nhịp đập — kết nối đối tác mua sỉ, nghệ nhân dệt lụa và ban quản lý làng nghề.”"
      subcopy="Chọn đúng vai trò của bạn để vào không gian làm việc phù hợp. Tài khoản Nghệ nhân và Ban quản lý được cấp và kiểm duyệt nội bộ."
      footnote="Phường Vạn Phúc, Quận Hà Đông, Hà Nội"
    >
      <div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 text-on-surface-muted hover:text-primary transition-colors font-label text-label-md font-medium"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Về trang chủ</span>
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="font-display text-headline-lg font-semibold text-primary text-balance">
          Bạn truy cập vCraft với vai trò nào?
        </h1>
        <p className="font-body text-body-md text-on-surface-muted text-pretty">
          Chọn cổng phù hợp để đăng nhập, hoặc đăng ký mới nếu bạn là Khách hàng / Đối tác mua sỉ.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {/* Role 1: Buyer */}
        <article className="bg-surface-elevated border border-soft-silk-sand hover:border-accent rounded-3xl p-5 shadow-sm transition-colors flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="w-11 h-11 rounded-full bg-champagne-cream text-on-accent-container flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-headline-sm font-semibold text-primary">
                  Khách hàng / Đối tác mua sỉ
                </h2>
                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                  Gửi yêu cầu báo giá sỉ (RFQ), so sánh chào giá và theo dõi đơn hàng trực tiếp từ xưởng.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-status-approved-bg text-status-approved font-label text-label-md font-medium shrink-0">
              BUYER
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pl-0 sm:pl-14">
            <button
              type="button"
              onClick={() => navigate('/dang-nhap/buyer')}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent hover:opacity-90 text-on-accent font-label text-label-md font-medium px-4 py-2 shadow-sm transition-opacity whitespace-nowrap"
            >
              <span>Đăng nhập Khách mua sỉ</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dang-ky')}
              className="inline-flex items-center gap-1.5 rounded-full border border-soft-silk-sand bg-surface hover:border-primary text-primary font-label text-label-md font-medium px-4 py-2 transition-colors whitespace-nowrap"
            >
              Đăng ký tài khoản mới
            </button>
          </div>
        </article>

        {/* Role 2: Artisan */}
        <article className="bg-surface-elevated border border-soft-silk-sand hover:border-primary rounded-3xl p-5 shadow-sm transition-colors flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                <Factory className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-headline-sm font-semibold text-primary">
                  Nghệ nhân / Chủ xưởng lụa
                </h2>
                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                  Quản lý sản phẩm, nhật ký lô sản xuất QR và phản hồi yêu cầu báo giá từ đối tác.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-champagne-cream text-on-accent-container font-label text-label-md font-medium shrink-0">
              ARTISAN
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pl-0 sm:pl-14">
            <button
              type="button"
              onClick={() => navigate('/dang-nhap/artisan')}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary hover:opacity-90 text-on-primary font-label text-label-md font-medium px-4 py-2 shadow-sm transition-opacity whitespace-nowrap"
            >
              <span>Đăng nhập Cổng Nghệ nhân</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-body text-body-md text-on-surface-muted">
              Tài khoản do Ban quản lý cấp
            </span>
          </div>
        </article>

        {/* Role 3: Admin */}
        <article className="bg-surface-elevated border border-soft-silk-sand hover:border-primary rounded-3xl p-5 shadow-sm transition-colors flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <span className="w-11 h-11 rounded-full bg-primary text-champagne-cream flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h2 className="font-display text-headline-sm font-semibold text-primary">
                  Ban quản lý Làng nghề
                </h2>
                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                  Thẩm định hồ sơ xưởng nghệ nhân, quản lý danh mục lụa và xuất bản tin tức cộng đồng.
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-medium shrink-0">
              ADMIN
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pl-0 sm:pl-14">
            <button
              type="button"
              onClick={() => navigate('/dang-nhap/admin')}
              className="inline-flex items-center gap-1.5 rounded-full border border-primary bg-surface hover:bg-primary hover:text-on-primary text-primary font-label text-label-md font-medium px-4 py-2 transition-colors whitespace-nowrap"
            >
              <span>Đăng nhập Ban quản lý</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-body text-body-md text-on-surface-muted">
              Cổng nội bộ quản trị viên
            </span>
          </div>
        </article>
      </div>
    </AuthSplitShell>
  );
};
