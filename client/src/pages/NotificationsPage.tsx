import React from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAllNotificationsRead, navigate } = useApp();

  return (
    <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-gutter-xl py-section flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-label text-label-md font-medium text-on-accent-container">
            Hộp thư vCraft
          </span>
          <h1 className="font-display text-headline-lg font-semibold text-primary mt-1">
            Thông báo &amp; Cập nhật
          </h1>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-soft-silk-sand bg-surface-elevated font-label text-label-md font-medium text-primary hover:bg-champagne-cream"
          >
            <CheckCheck className="w-4 h-4" aria-hidden="true" />
            <span>Đánh dấu đã đọc</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {notifications.map((n) => (
          <article
            key={n.id}
            className={`rounded-2xl border p-gutter-lg flex items-start gap-4 ${
              n.read
                ? 'bg-surface-elevated border-soft-silk-sand'
                : 'bg-champagne-cream border-accent/40'
            }`}
          >
            <span className="w-10 h-10 rounded-full bg-surface-elevated border border-soft-silk-sand flex items-center justify-center text-primary shrink-0">
              <Bell className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-headline text-title-md font-semibold text-primary">{n.title}</h2>
                <span className="font-label text-label-md text-on-surface-muted">{n.time}</span>
              </div>
              <p className="font-body text-body-md text-on-surface-muted mt-1">{n.message}</p>
            </div>
          </article>
        ))}
      </div>

      <div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="font-label text-label-md font-medium text-primary hover:underline"
        >
          ← Quay về trang chủ
        </button>
      </div>
    </main>
  );
};
