import React, { useState } from 'react';
import { BadgeCheck, Check, Newspaper } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LOCAL_IMAGES } from '../data/mockData';
import { CreateArtisanAccount } from '../components/CreateArtisanAccount';

export const AdminPortalPage: React.FC = () => {
  const {
    navigate,
    user,
    workshops,
    news,
    toggleWorkshopVerification,
    verifyCertificate,
    addNewsArticle,
    toggleNewsPublish,
  } = useApp();

  const [tab, setTab] = useState<'workshops' | 'news' | 'accounts'>('workshops');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [location, setLocation] = useState('Phố Lụa Vạn Phúc');
  const [category, setCategory] = useState<'festival' | 'exhibition'>('festival');

  if (!user || user.role !== 'admin') {
    return (
      <main className="flex-1 max-w-2xl mx-auto px-4 py-20 text-center flex flex-col items-center gap-4">
        <span className="px-3.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-md font-medium">
          Cổng Quản trị · ADMIN
        </span>
        <h1 className="font-display text-headline-lg font-semibold text-primary">
          Đăng nhập Ban quản lý Làng nghề
        </h1>
        <p className="font-body text-body-md text-on-surface-muted max-w-md">
          Vui lòng đăng nhập bằng tài khoản quản trị nội bộ để thẩm định hộ xưởng, chứng nhận chất lượng và xuất bản tin tức làng nghề.
        </p>
        <button
          type="button"
          onClick={() => navigate('/dang-nhap')}
          className="px-6 py-3 rounded-full bg-primary text-on-primary font-label text-label-lg font-medium"
        >
          Đăng nhập Ban quản lý
        </button>
      </main>
    );
  }

  const handleAddNews = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addNewsArticle({
      category,
      categoryLabel: category === 'festival' ? 'Lễ hội văn hóa' : 'Triển lãm & Trải nghiệm',
      badgeVariant: category === 'festival' ? 'accent' : 'primary',
      date: new Date().toLocaleDateString('vi-VN'),
      title: title.trim(),
      excerpt: excerpt.trim() || 'Thông báo mới từ Ban quản lý Làng lụa Vạn Phúc.',
      location,
      content: [excerpt.trim() || 'Thông báo chính thức từ Hội Làng nghề Dệt lụa Vạn Phúc.'],
      image: category === 'festival' ? LOCAL_IMAGES.festivalLanterns : LOCAL_IMAGES.dyeingCourtyard,
      fallbackImage: LOCAL_IMAGES.heroLoom,
      published: true,
    });
    setTitle('');
    setExcerpt('');
  };

  return (
    <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-xl">
      <div>
        <span className="font-label text-label-md font-medium text-primary">
          Cổng Điều hành Nội bộ · vCraft Admin
        </span>
        <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary mt-1">
          Quản trị Làng lụa Vạn Phúc
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setTab('accounts')} className={`px-5 py-2.5 rounded-full font-label text-label-md font-medium ${tab === 'accounts' ? 'bg-primary text-on-primary' : 'bg-surface-elevated border border-soft-silk-sand text-primary'}`}>Cấp tài khoản nghệ nhân</button>
        <button
          type="button"
          onClick={() => setTab('workshops')}
          className={`px-5 py-2.5 rounded-full font-label text-label-md font-medium transition-colors ${
            tab === 'workshops'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-elevated border border-soft-silk-sand text-primary'
          }`}
        >
          Thẩm định Xưởng &amp; Chứng nhận ({workshops.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('news')}
          className={`px-5 py-2.5 rounded-full font-label text-label-md font-medium transition-colors ${
            tab === 'news'
              ? 'bg-primary text-on-primary'
              : 'bg-surface-elevated border border-soft-silk-sand text-primary'
          }`}
        >
          Tin tức &amp; Sự kiện ({news.length})
        </button>
      </div>

      {tab === 'accounts' ? <CreateArtisanAccount /> : tab === 'workshops' ? (
        <div className="flex flex-col gap-4">
          {workshops.map((w) => (
            <div
              key={w.id}
              className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-headline text-headline-sm font-semibold text-primary">
                      {w.name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-md font-medium ${
                        w.verified
                          ? 'bg-status-approved-bg text-status-approved'
                          : 'bg-status-pending-bg text-status-pending-text'
                      }`}
                    >
                      {w.verified ? 'Đã xác thực' : 'Chờ thẩm định'}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-muted mt-0.5">
                    {w.address} · {w.loomsCount} khung cửi
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleWorkshopVerification(w.id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-soft-silk-sand bg-surface hover:bg-champagne-cream font-label text-label-md font-medium text-primary whitespace-nowrap"
                >
                  <BadgeCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{w.verified ? 'Chuyển về chờ duyệt' : 'Phê duyệt xác thực'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {w.certificates.map((cert) => (
                  <div
                    key={cert.id}
                    className="p-3.5 rounded-xl bg-surface border border-soft-silk-sand flex flex-col justify-between gap-2"
                  >
                    <div>
                      <p className="font-title text-body-md font-semibold text-primary">{cert.title}</p>
                      <p className="font-mono text-mono-sm text-on-surface-muted">{cert.code}</p>
                    </div>
                    {cert.status === 'verified' ? (
                      <span className="self-start inline-flex items-center gap-1 text-status-approved font-label text-label-md font-medium">
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Đã xác minh
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => verifyCertificate(w.id, cert.id)}
                        className="self-start px-3 py-1 rounded-full bg-accent text-on-accent font-label text-label-md font-medium"
                      >
                        Duyệt chứng nhận
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <form
            onSubmit={handleAddNews}
            className="lg:col-span-4 bg-surface-elevated rounded-2xl border border-soft-silk-sand p-gutter-lg flex flex-col gap-4"
          >
            <h2 className="font-headline text-headline-sm font-semibold text-primary flex items-center gap-2">
              <Newspaper className="w-5 h-5 text-accent" aria-hidden="true" />
              <span>Xuất bản tin mới</span>
            </h2>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tiêu đề bài viết / sự kiện"
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'festival' | 'exhibition')}
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            >
              <option value="festival">Lễ hội văn hóa</option>
              <option value="exhibition">Triển lãm &amp; Trải nghiệm</option>
            </select>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Địa điểm tổ chức"
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            />
            <textarea
              rows={3}
              required
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Tóm tắt nội dung..."
              className="rounded-xl bg-surface border border-soft-silk-sand px-4 py-2.5 font-body text-body-md"
            />
            <button
              type="submit"
              className="py-2.5 rounded-full bg-accent text-on-accent font-label text-label-lg font-medium"
            >
              Xuất bản ngay
            </button>
          </form>

          <div className="lg:col-span-8 flex flex-col gap-3">
            {news.map((n) => (
              <div
                key={n.id}
                className="bg-surface-elevated rounded-2xl border border-soft-silk-sand p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="max-w-xl">
                  <span className="font-mono text-mono-sm text-on-surface-muted tabular-nums">
                    {n.categoryLabel} · {n.date}
                  </span>
                  <h3 className="font-headline text-title-md font-semibold text-primary mt-0.5">
                    {n.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => toggleNewsPublish(n.id)}
                  className={`px-4 py-1.5 rounded-full font-label text-label-md font-medium whitespace-nowrap ${
                    n.published
                      ? 'bg-status-approved-bg text-status-approved'
                      : 'bg-champagne-cream text-on-surface-muted'
                  }`}
                >
                  {n.published ? 'Đang hiển thị' : 'Đã ẩn'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  );
};
