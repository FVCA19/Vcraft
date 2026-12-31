import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { SilkImage } from '../components/SilkImage';
import { thumbnailForImage } from '../lib/images';
import { newsApi } from '../lib/newsApi';
import { LOCAL_IMAGES } from '../data/mockData';
import type { NewsArticle } from '../types';

function newsBadgeClass(variant: NewsArticle['badgeVariant']) {
  if (variant === 'accent') return 'bg-accent-container text-on-accent-container';
  if (variant === 'approved') return 'bg-status-approved-bg text-status-approved';
  return 'bg-primary-container text-on-primary-container';
}

export const NewsEventsPage: React.FC = () => {
  const { navigate } = useApp();
  const [activeCat, setActiveCat] = useState<'all' | 'festival' | 'exhibition'>('all');
  const [apiNews, setApiNews] = useState<NewsArticle[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const publishedNews = (apiNews || []).filter((n) => n.published);

  useEffect(() => {
    let active = true;
    void newsApi.list().then((items) => {
      if (!active) return;
      setApiNews(items.map((item) => ({
        id: item.slug, category: item.type === 'SU_KIEN' ? 'festival' : 'exhibition',
        categoryLabel: item.type === 'SU_KIEN' ? 'Sự kiện' : 'Thông tin làng nghề',
        badgeVariant: item.isPinned ? 'accent' : 'primary',
        date: item.publishedAt ? new Date(item.publishedAt).toLocaleDateString('vi-VN') : '',
        title: item.title, excerpt: item.summary || '', location: 'Vạn Phúc, Hà Đông',
        content: [], image: item.coverUrl || LOCAL_IMAGES.festivalLanterns,
        fallbackImage: LOCAL_IMAGES.festivalLanterns, featured: item.isPinned, published: true,
      })));
      setError(null);
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Không tải được tin tức.');
    });
    return () => { active = false; };
  }, []);

  const filtered =
    activeCat === 'all'
      ? publishedNews
      : publishedNews.filter((a) => a.category === activeCat);

  const featuredArticle = filtered.find((a) => a.featured) || filtered[0];
  const gridArticles = filtered.filter((a) => a.id !== featuredArticle?.id);

  return (
    <div className="flex-1">
      {/* Header Banner */}
      <section className="relative w-full bg-champagne-cream overflow-hidden border-b border-soft-silk-sand">
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <path
            d="M0,145 C360,55 720,215 1080,115 C1260,65 1370,105 1440,80 L1440,220 L0,220 Z"
            fill="var(--color-raw-silk-ivory)"
            opacity="0.55"
          />
          <path
            d="M0,180 C440,110 920,215 1440,140 L1440,220 L0,220 Z"
            fill="var(--color-raw-silk-ivory)"
            opacity="0.92"
          />
          <path
            d="M920,0 C1060,80 1220,30 1440,95 L1440,0 Z"
            fill="var(--color-soft-silk-sand)"
            opacity="0.55"
          />
        </svg>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-gutter-xl py-12 flex flex-col gap-gutter-md">
          <nav aria-label="Breadcrumb" className="font-label text-label-md font-medium text-on-surface-muted flex items-center gap-2">
            <button type="button" onClick={() => navigate('/')} className="hover:text-primary transition-colors">
              Trang chủ
            </button>
            <span aria-hidden="true">/</span>
            <span className="text-primary">Tin tức &amp; Sự kiện</span>
          </nav>

          <div>
            <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary text-balance">
              Tin tức &amp; Sự kiện Làng lụa Vạn Phúc
            </h1>
            <p className="font-body text-body-lg text-on-surface-muted mt-1.5 max-w-prose text-pretty">
              Thông báo lễ hội truyền thống, triển lãm và hoạt động trải nghiệm dành cho du khách
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-xl">
        {apiNews === null && !error && <p role="status" className="text-on-surface-muted">Đang tải tin tức...</p>}
        {error && <p role="alert" className="text-status-rejected">{error}</p>}
        {apiNews !== null && filtered.length === 0 && <p className="text-on-surface-muted">Chưa có tin tức phù hợp.</p>}
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-gutter-sm" role="group" aria-label="Lọc danh mục tin tức">
          {[
            { id: 'all' as const, label: 'Tất cả' },
            { id: 'festival' as const, label: 'Lễ hội văn hóa' },
            { id: 'exhibition' as const, label: 'Triển lãm & Trải nghiệm' },
          ].map((tab) => {
            const active = activeCat === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCat(tab.id)}
                className={`px-5 py-2 rounded-full font-label text-label-lg font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-elevated border border-soft-silk-sand text-on-surface hover:bg-champagne-cream'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Featured Hero Article */}
        {featuredArticle && (
          <article
            onClick={() => navigate({ path: '/tin-tuc/chi-tiet', newsId: featuredArticle.id })}
            className="cursor-pointer group bg-surface-elevated rounded-3xl border border-soft-silk-sand overflow-hidden shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] hover:shadow-[0_18px_36px_-12px_var(--color-shadow-sand-16)] transition-shadow grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            <div className="lg:col-span-6 relative min-h-[300px] lg:min-h-[340px] bg-champagne-cream overflow-hidden">
              <SilkImage
                src={featuredArticle.image}
                fallbackSrc={featuredArticle.fallbackImage}
                alt={featuredArticle.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>

            <div className="lg:col-span-6 p-gutter-lg sm:p-gutter-xl lg:p-12 flex flex-col justify-between gap-gutter-lg">
              <div className="flex flex-col gap-gutter-md">
                <span
                  className={`self-start px-3.5 py-1 rounded-full font-label text-label-md font-medium tabular-nums ${newsBadgeClass(
                    featuredArticle.badgeVariant
                  )}`}
                >
                  {featuredArticle.categoryLabel} · {featuredArticle.date}
                </span>
                <h2 className="font-display text-2xl sm:text-headline-lg font-semibold text-primary text-balance group-hover:text-on-accent-container transition-colors">
                  {featuredArticle.title}
                </h2>
                <p className="font-body text-body-lg text-on-surface-muted max-w-prose text-pretty">
                  {featuredArticle.excerpt}
                </p>
              </div>

              <div className="pt-gutter-md border-t border-soft-silk-sand flex flex-wrap items-center justify-between gap-4">
                <span className="font-label text-label-md font-medium text-on-surface-muted">
                  Địa điểm: {featuredArticle.location}
                </span>
                <span className="font-label text-label-lg font-medium text-primary group-hover:text-on-accent-container inline-flex items-center gap-1 transition-colors">
                  Đọc bài viết →
                </span>
              </div>
            </div>
          </article>
        )}

        {/* Event Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
          {gridArticles.map((article) => (
            <article
              key={article.id}
              onClick={() => navigate({ path: '/tin-tuc/chi-tiet', newsId: article.id })}
              className="cursor-pointer group h-full bg-surface-elevated rounded-2xl border border-soft-silk-sand overflow-hidden flex flex-col shadow-[0_10px_30px_-10px_var(--color-shadow-sand-08)] hover:shadow-[0_18px_36px_-12px_var(--color-shadow-sand-16)] transition-shadow"
            >
              <div className="aspect-[4/3] overflow-hidden bg-champagne-cream">
                <SilkImage
                  src={article.thumbUrl || thumbnailForImage(article.image, article.fallbackImage)}
                  fallbackSrc={thumbnailForImage(article.fallbackImage)}
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
                <div className="flex flex-col gap-2">
                  <span
                    className={`self-start px-3 py-0.5 rounded-full font-label text-label-md font-medium tabular-nums ${newsBadgeClass(
                      article.badgeVariant
                    )}`}
                  >
                    {article.categoryLabel} · {article.date}
                  </span>
                  <h3 className="font-headline text-headline-sm font-semibold text-primary group-hover:text-on-accent-container transition-colors">
                    {article.title}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    {article.excerpt}
                  </p>
                </div>
                <span className="font-label text-label-lg font-medium text-primary group-hover:text-on-accent-container inline-flex items-center gap-1">
                  Đọc bài viết →
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

    </div>
  );
};
