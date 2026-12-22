import React from 'react';
import { Building2, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SilkImage } from './SilkImage';

interface AuthSplitShellProps {
  brandTitle?: string;
  brandSubtitle: string;
  brandIcon?: 'spa' | 'shield';
  imageSrc: string;
  imageFallback: string;
  imageAlt: string;
  imageOpacityClass?: string;
  badgeText: string;
  badgeIcon: React.ReactNode;
  quote: string;
  subcopy: string;
  footnote: string;
  footnoteIcon?: 'location' | 'building';
  children: React.ReactNode;
}

export const AuthSplitShell: React.FC<AuthSplitShellProps> = ({
  brandTitle = 'vCraft',
  brandSubtitle,
  brandIcon = 'spa',
  imageSrc,
  imageFallback,
  imageAlt,
  imageOpacityClass = 'opacity-85',
  badgeText,
  badgeIcon,
  quote,
  subcopy,
  footnote,
  footnoteIcon = 'location',
  children,
}) => {
  const { navigate } = useApp();

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-surface">
      {/* Left Half: Flowing Indigo & Champagne Silk Heritage Visual */}
      <section className="relative hidden lg:flex flex-col justify-between min-h-screen overflow-hidden bg-primary text-on-primary p-12 pr-24">
        <SilkImage
          src={imageSrc}
          fallbackSrc={imageFallback}
          alt={imageAlt}
          className={`absolute inset-0 w-full h-full object-cover object-center ${imageOpacityClass}`}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 via-primary/70 to-primary/85" />

        {/* Soft Organic Silk-Wave Curved Right Edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 1024"
          preserveAspectRatio="none"
          className="pointer-events-none absolute top-0 right-0 h-full w-20 text-surface fill-current z-20"
        >
          <path d="M120,0 L120,1024 L36,1024 C-14,820 82,660 42,460 C8,290 -8,140 52,0 Z" />
        </svg>

        {/* Top Brand Mark */}
        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-3 text-left group"
          >
            <span className="w-10 h-10 rounded-full bg-surface-elevated/15 border border-surface-elevated/25 flex items-center justify-center text-champagne-cream">
              {brandIcon === 'shield' ? (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Sparkles className="w-5 h-5" aria-hidden="true" />
              )}
            </span>
            <span className="flex flex-col">
              <span className="font-display text-headline-md font-semibold text-on-primary tracking-tight">
                {brandTitle}
              </span>
              <span className="font-label text-label-md text-on-primary/80">
                {brandSubtitle}
              </span>
            </span>
          </button>
        </div>

        {/* Heritage Quote */}
        <div className="relative z-10 max-w-lg flex flex-col gap-6 my-auto py-12">
          <span className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-surface-elevated/15 border border-surface-elevated/25 text-on-primary font-label text-label-md font-medium">
            {badgeIcon}
            <span>{badgeText}</span>
          </span>

          <blockquote className="font-display italic text-headline-lg font-semibold text-on-primary leading-relaxed text-balance">
            {quote}
          </blockquote>

          <p className="font-body text-body-lg text-on-primary/85 text-pretty">{subcopy}</p>
        </div>

        {/* Bottom Footnote */}
        <div className="relative z-10 flex items-center gap-2.5 text-on-primary/80 font-label text-label-md font-medium">
          {footnoteIcon === 'building' ? (
            <Building2 className="w-4 h-4" aria-hidden="true" />
          ) : (
            <MapPin className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{footnote}</span>
        </div>
      </section>

      {/* Right Half: Raw Silk Ivory Form Surface */}
      <section className="flex flex-col justify-center items-center min-h-screen px-6 py-12 sm:px-14 bg-surface">
        <div className="w-full max-w-xl flex flex-col gap-6">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2.5"
            >
              <span className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-champagne-cream">
                {brandIcon === 'shield' ? (
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                )}
              </span>
              <span className="font-display text-headline-md font-semibold text-primary">
                {brandTitle}
              </span>
            </button>
          </div>

          {children}
        </div>
      </section>
    </main>
  );
};
