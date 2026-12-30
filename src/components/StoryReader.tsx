import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Moon,
  RotateCcw,
  Type,
} from 'lucide-react';
import { Story, StoryPage } from '../types';
import { StarMotif } from './BrandLogo';
import { StoryIllustration } from './StoryIllustration';

interface StoryReaderProps {
  story: Story;
  pages: StoryPage[];
  loadingPages: boolean;
  onClose: () => void;
}

const FONT_SIZES = [
  { label: 'Küçük', className: 'text-[19px] sm:text-[21px] leading-[1.75]' },
  { label: 'Orta', className: 'text-[21px] sm:text-[24px] leading-[1.72]' },
  { label: 'Büyük', className: 'text-[24px] sm:text-[28px] leading-[1.68]' },
];

export function StoryReader({ story, pages, loadingPages, onClose }: StoryReaderProps) {
  const [pageIndex, setPageIndex] = useState(0); // pages.length === bitiş ekranı
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fontSizeIdx, setFontSizeIdx] = useState(1);
  const readerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const totalPages = pages.length;
  const isFinished = totalPages > 0 && pageIndex >= totalPages;
  const currentPage = !isFinished && totalPages > 0 ? pages[pageIndex] : null;
  const progressPercent = totalPages === 0 ? 0 : isFinished ? 100 : Math.round(((pageIndex + 1) / totalPages) * 100);

  useEffect(() => {
    setPageIndex(0);
  }, [story.id]);

  const goPrev = useCallback(() => {
    setPageIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const goNext = useCallback(() => {
    setPageIndex((prev) => Math.min(totalPages, prev + 1));
  }, [totalPages]);

  const toggleFullscreen = useCallback(async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    try {
      if (next && readerRef.current?.requestFullscreen) {
        await readerRef.current.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // iFrame içinde tarayıcı fullscreen engellerse CSS tam ekran modu aktif kalır
    }
  }, [isFullscreen]);

  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        // Kullanıcı ESC ile çıkarsa CSS durumunu koru/kapat
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        goNext();
      } else if (e.key === 'ArrowLeft') {
        goPrev();
      } else if (e.key === 'Escape') {
        if (isFullscreen) {
          void toggleFullscreen();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goNext, goPrev, isFullscreen, onClose, toggleFullscreen]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = e.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (diff < -55) goNext();
    if (diff > 55) goPrev();
  };

  return (
    <div
      ref={readerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 story-ambient-bg overflow-y-auto flex flex-col'
          : 'min-h-[calc(100vh-72px)] story-ambient-bg flex flex-col pb-24 md:pb-12'
      }
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Okuma Üst Çubuğu */}
      <div className="sticky top-0 z-20 bg-[#fdf8fc]/92 backdrop-blur-md border-b border-[#eadcf1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3 sm:px-4 rounded-full inline-flex items-center gap-2 text-[#4c345d] hover:bg-[#f2e5f9] font-medium whitespace-nowrap transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="hidden sm:inline">Masallara Dön</span>
          </button>

          <div className="text-center min-w-0 px-2">
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#3a2849] truncate">
              {story.title}
            </h1>
            {totalPages > 0 && (
              <p className="text-xs font-medium text-[#6c577b] tabular-nums">
                {isFinished ? 'Masal Sonu' : `Sayfa ${pageIndex + 1} / ${totalPages}`}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setFontSizeIdx((i) => (i + 1) % FONT_SIZES.length)}
              title={`Yazı boyutu: ${FONT_SIZES[fontSizeIdx].label}`}
              aria-label={`Yazı boyutunu değiştir (${FONT_SIZES[fontSizeIdx].label})`}
              className="min-h-[44px] px-3 rounded-full inline-flex items-center gap-1.5 bg-[#f4e8fa] text-[#5e2f70] hover:bg-[#e9d5f5] text-sm font-medium transition-colors cursor-pointer"
            >
              <Type className="w-4 h-4" />
              <span className="hidden sm:inline">{FONT_SIZES[fontSizeIdx].label}</span>
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran okuma'}
              aria-label={isFullscreen ? 'Tam ekrandan çık' : 'Tam ekran okuma'}
              className="min-h-[44px] min-w-[44px] px-3 rounded-full inline-flex items-center justify-center gap-1.5 bg-[#f4e8fa] text-[#5e2f70] hover:bg-[#e9d5f5] text-sm font-medium transition-colors cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              <span className="hidden lg:inline">{isFullscreen ? 'Çık' : 'Tam Ekran'}</span>
            </button>
          </div>
        </div>

        {/* İlerleme Çubuğu */}
        <div className="h-1.5 w-full bg-[#efe3f8]">
          <div
            className="h-full bg-gradient-to-r from-[#d87db0] to-[#874c9c] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Ana Okuma Alanı (Tablet Dikey ve Yatay Uyumlu) */}
      <div className="flex-1 flex flex-col justify-center max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9">
        {loadingPages ? (
          <div className="bg-white rounded-[32px] p-12 text-center shadow-[0_14px_45px_rgba(124,63,140,0.08)]">
            <p className="font-display text-xl text-[#5c456e]">Masal sayfaları açılıyor...</p>
          </div>
        ) : totalPages === 0 ? (
          <div className="bg-white rounded-[32px] p-12 text-center shadow-[0_14px_45px_rgba(124,63,140,0.08)]">
            <h2 className="font-display text-2xl font-semibold text-[#3a2849] mb-3">
              Bu masalın sayfaları henüz hazırlanıyor
            </h2>
            <p className="text-[16px] text-[#6c577b] mb-6">
              Yönetici panelinden bu masala yeni sayfalar ve görseller ekleyebilirsiniz.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[50px] px-7 py-3 rounded-full bg-[#7c3f8c] text-white font-medium hover:bg-[#632f71] transition-colors cursor-pointer"
            >
              Masallara Dön
            </button>
          </div>
        ) : isFinished ? (
          /* Masal Bitiş Ekranı */
          <div
            key="ending-card"
            className="max-w-2xl mx-auto w-full rounded-[34px] bg-gradient-to-b from-[#493b75] via-[#6d5496] to-[#9b77b5] p-9 sm:p-14 text-center text-white shadow-[0_20px_60px_rgba(73,59,117,0.28)] animate-page-enter relative overflow-hidden"
          >
            <div className="flex items-center justify-center gap-4 mb-6">
              <StarMotif className="w-6 h-6 text-[#ffe79e] animate-gentle-twinkle" />
              <div className="w-16 h-16 rounded-full bg-white/15 flex items-center justify-center">
                <Moon className="w-9 h-9 text-[#fff3c4]" />
              </div>
              <StarMotif className="w-5 h-5 text-[#ffe79e] animate-gentle-twinkle" />
            </div>

            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-snug mb-4 text-balance">
              Harika! Bir macerayı daha tamamladık. ❤️
            </h2>
            <p className="text-[17px] text-[#f3e9fb] mb-9 max-w-md mx-auto leading-relaxed">
              &ldquo;{story.title}&rdquo; hikâyesini birlikte okuduğumuz için çok mutluyuz.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => setPageIndex(0)}
                className="w-full sm:w-auto min-h-[54px] px-7 py-3 rounded-full bg-white/18 hover:bg-white/28 text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-5 h-5" />
                <span>Tekrar Oku</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto min-h-[54px] px-8 py-3 rounded-full bg-white text-[#4c2e68] hover:bg-[#fdf2fa] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Masallara Dön</span>
              </button>
            </div>
          </div>
        ) : currentPage ? (
          /* Aktif Sayfa */
          <article
            key={currentPage.id}
            className="bg-white rounded-[32px] overflow-hidden shadow-[0_14px_50px_rgba(124,63,140,0.09)] animate-page-enter"
          >
            <div
              className={
                isFullscreen
                  ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch'
                  : 'flex flex-col'
              }
            >
              {/* 16:9 Geniş Ekran 3D Sayfa İllüstrasyonu */}
              <div
                className={
                  isFullscreen
                    ? 'lg:col-span-7 relative aspect-[16/9] bg-[#efe3f8] overflow-hidden'
                    : 'relative w-full aspect-[16/9] bg-[#efe3f8] overflow-hidden'
                }
              >
                <StoryIllustration
                  imageUrl={currentPage.imageUrl}
                  illustrationKey={currentPage.illustrationKey}
                  theme={story.coverTheme}
                  alt={currentPage.title || `${story.title} — Sayfa ${currentPage.pageNumber}`}
                />
              </div>

              {/* Büyük Okunabilir Türkçe Metin */}
              <div
                className={
                  isFullscreen
                    ? 'lg:col-span-5 p-7 sm:p-10 lg:p-12 flex flex-col justify-center bg-white'
                    : 'p-7 sm:p-10 lg:p-12 max-w-4xl mx-auto w-full text-center sm:text-left'
                }
              >
                {currentPage.title && (
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#7c3f8c] mb-4">
                    {currentPage.title}
                  </h2>
                )}
                <p className={`${FONT_SIZES[fontSizeIdx].className} text-[#3a2849] font-normal`}>
                  {currentPage.text}
                </p>
              </div>
            </div>
          </article>
        ) : null}

        {/* Sayfa Kontrolleri (Tablet İçin Büyük Dokunulabilir Butonlar) */}
        {totalPages > 0 && !isFinished && (
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              type="button"
              onClick={goPrev}
              disabled={pageIndex === 0}
              className="w-full sm:w-auto min-h-[54px] px-7 py-3 rounded-full bg-white text-[#4c345d] font-semibold shadow-[0_6px_20px_rgba(124,63,140,0.08)] hover:bg-[#f6eefb] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Önceki Sayfa</span>
            </button>

            {/* Sayfa Noktaları */}
            <div className="flex items-center gap-2" aria-label="Sayfa seçimi">
              {pages.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPageIndex(idx)}
                  aria-label={`${idx + 1}. sayfaya git`}
                  className={`h-3 rounded-full transition-all cursor-pointer ${
                    idx === pageIndex
                      ? 'w-9 bg-[#7c3f8c]'
                      : 'w-3 bg-[#ddc9eb] hover:bg-[#c4a1dc]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={goNext}
              className="w-full sm:w-auto min-h-[54px] px-8 py-3 rounded-full bg-[#7c3f8c] text-white font-semibold shadow-[0_8px_22px_rgba(124,63,140,0.22)] hover:bg-[#632f71] active:scale-[0.98] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>{pageIndex === totalPages - 1 ? 'Hikâyeyi Bitir' : 'Sonraki Sayfa'}</span>
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
