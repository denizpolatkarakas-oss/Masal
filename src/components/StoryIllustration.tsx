import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { CoverTheme } from '../types';

interface StoryIllustrationProps {
  imageUrl?: string;
  illustrationKey?: string;
  theme?: CoverTheme;
  alt: string;
  className?: string;
}

const BACKDROP_GRADIENTS: Record<string, string> = {
  sky: 'from-[#bce2ff] via-[#e2d6ff] to-[#ffe6f0]',
  forest: 'from-[#c6f0d8] via-[#d7f3e3] to-[#fff0c9]',
  meadow: 'from-[#cde9ff] via-[#ffe6f1] to-[#fff4c2]',
  party: 'from-[#ffd3e8] via-[#e4d2ff] to-[#ffe9b5]',
  night: 'from-[#8e85d6] via-[#c7a9eb] to-[#f9d6e9]',
  castle: 'from-[#ffd6c9] via-[#f7d8f5] to-[#fff1cc]',
};

/**
 * Yüksek çözünürlüklü 3D animasyon / kitap görsellerini 16:9 net çerçevede gösterir.
 * Henüz özel görseli yüklenmemiş sayfalarda düz/basit çizim yerine sıcak, ışıklı bir
 * hikâye sahne kartı sunar; yönetici panelinden her sayfanın özel görseli yüklenebilir.
 */
export function StoryIllustration({
  imageUrl,
  theme = 'meadow',
  alt,
  className = '',
}: StoryIllustrationProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`block w-full h-full object-cover object-center ${className}`}
      />
    );
  }

  const grad = BACKDROP_GRADIENTS[theme] || BACKDROP_GRADIENTS.meadow;

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative w-full h-full bg-gradient-to-br ${grad} flex items-center justify-center overflow-hidden p-8 text-center`}
    >
      {/* Yumuşak 3D bokeh ışıkları */}
      <div
        className="w-56 h-56 rounded-full bg-white/45 blur-3xl absolute -top-12 -left-10 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="w-64 h-64 rounded-full bg-white/40 blur-3xl absolute -bottom-16 -right-12 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="w-40 h-40 rounded-full bg-[#fff5b8]/45 blur-2xl absolute top-1/3 right-1/4 pointer-events-none"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-md flex flex-col items-center">
        <div className="w-16 h-16 rounded-3xl bg-white/75 backdrop-blur-sm shadow-[0_12px_30px_rgba(124,63,140,0.12)] flex items-center justify-center mb-4">
          <Sparkles className="w-8 h-8 text-[#a3539d]" />
        </div>
        <p className="font-display text-xl sm:text-2xl font-semibold text-[#3a2849] leading-snug drop-shadow-[0_1px_4px_rgba(255,255,255,0.65)]">
          {alt}
        </p>
      </div>
    </div>
  );
}
