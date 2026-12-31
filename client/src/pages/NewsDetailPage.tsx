import React, { useEffect, useState } from 'react';
import { Calendar, MapPin } from 'lucide-react';
import { SilkImage } from '../components/SilkImage';
import { useApp } from '../context/AppContext';
import { LOCAL_IMAGES } from '../data/mockData';
import { newsApi, type NewsDetailDto } from '../lib/newsApi';

export const NewsDetailPage: React.FC = () => {
  const { route, navigate } = useApp();
  const [article, setArticle] = useState<NewsDetailDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const slug = route.newsId || '';

  useEffect(() => {
    if (!slug) { setLoading(false); setError('Không tìm thấy bài viết.'); return; }
    let active = true;
    setLoading(true);
    setError(null);
    void newsApi.detail(slug).then((result) => {
      if (active) setArticle(result);
    }).catch((cause) => {
      if (!active) return;
      setArticle(null);
      setError(cause instanceof Error ? cause.message : 'Không tải được bài viết.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  return <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-lg">
    <button type="button" onClick={() => navigate('/tin-tuc')} className="self-start font-label text-on-accent-container hover:underline">← Tin tức &amp; Sự kiện</button>
    {loading && <p className="text-on-surface-muted">Đang tải bài viết...</p>}
    {error && <p role="alert" className="rounded-xl bg-status-rejected-bg p-4 text-status-rejected">{error}</p>}
    {article && <article className="overflow-hidden rounded-3xl border border-soft-silk-sand bg-surface-elevated">
      <div className="aspect-[16/9] bg-champagne-cream"><SilkImage src={article.coverUrl || LOCAL_IMAGES.festivalLanterns} fallbackSrc={LOCAL_IMAGES.festivalLanterns} alt={article.title} className="h-full w-full object-cover" /></div>
      <div className="p-gutter-lg sm:p-gutter-xl flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4 font-label text-label-md text-on-surface-muted"><span className="rounded-full bg-primary-container px-3 py-1 text-on-primary-container">{article.type === 'SU_KIEN' ? 'Sự kiện' : 'Thông tin làng nghề'}</span>{article.publishedAt && <span className="inline-flex items-center gap-1"><Calendar className="h-4 w-4" />{new Date(article.publishedAt).toLocaleDateString('vi-VN')}</span>}<span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />Vạn Phúc, Hà Đông</span></div>
        <h1 className="font-display text-3xl sm:text-display-lg font-bold text-primary text-balance">{article.title}</h1>
        {article.summary && <p className="font-body text-body-lg text-on-surface-muted">{article.summary}</p>}
        <div className="font-body text-body-lg text-on-surface leading-relaxed whitespace-pre-wrap break-words">{article.content}</div>
      </div>
    </article>}
  </main>;
};
