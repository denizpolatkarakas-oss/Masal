import { useMemo, useState } from 'react';
import { BookOpen, Heart } from 'lucide-react';
import { HERO_ILLUSTRATION_URL } from '../data/defaultStories';
import { RouteView, Story, StoryCategory } from '../types';
import { ButterflyMotif, StarMotif } from './BrandLogo';
import { StoryCard } from './StoryCard';

interface HomeViewProps {
  stories: Story[];
  loading: boolean;
  onOpenStory: (story: Story) => void;
  onNavigate: (view: RouteView) => void;
}

const CATEGORY_TABS: { id: 'all' | StoryCategory; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'blippi', label: 'Blippi' },
  { id: 'peppa', label: 'Peppa Pig' },
];

export function HomeView({ stories, loading, onOpenStory, onNavigate }: HomeViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | StoryCategory>('all');

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return stories;
    return stories.filter((s) => s.category === categoryFilter);
  }, [stories, categoryFilter]);

  const scrollToStories = () => {
    document.getElementById('hikaye-listesi')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="animate-page-enter">
      {/* Masalsı Giriş (Hero) */}
      <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-12 sm:pb-14">
        <div className="relative rounded-[32px] bg-white shadow-[0_14px_48px_rgba(124,63,140,0.09)] overflow-hidden">
          <div className="relative aspect-[16/9] sm:aspect-[21/9] min-h-[270px] max-h-[460px] w-full overflow-hidden bg-[#ebe0f6]">
            <img
              src={HERO_ILLUSTRATION_URL}
              alt="Masal'ın Dünyası pastel masal diyarı illüstrasyonu"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#3a2849]/75 via-[#3a2849]/25 to-transparent"
              aria-hidden="true"
            />

            <div className="hidden sm:block absolute top-6 left-8 animate-gentle-twinkle pointer-events-none">
              <StarMotif className="w-6 h-6 text-[#fff0b5]" />
            </div>
            <div className="hidden sm:block absolute top-10 right-14 animate-gentle-flutter pointer-events-none">
              <ButterflyMotif className="w-10 h-8" />
            </div>

            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-10 lg:p-12 flex flex-col items-start">
              <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-semibold text-white tracking-tight leading-[1.12] mb-2.5 text-balance drop-shadow-[0_2px_12px_rgba(38,20,52,0.35)]">
                Masal&apos;ın Dünyası
              </h1>
              <p className="text-[16px] sm:text-xl text-[#fdf6fc] font-normal leading-relaxed mb-6 max-w-2xl drop-shadow-[0_1px_8px_rgba(38,20,52,0.35)]">
                Birbirinden güzel hikâyeler ve unutulmaz anılar seni bekliyor!
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={scrollToStories}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 py-3 rounded-full bg-white text-[#5d2e6e] text-[16px] font-semibold hover:bg-[#fdf0f8] active:scale-[0.98] transition-all cursor-pointer shadow-[0_8px_24px_rgba(38,20,52,0.18)]"
                >
                  <BookOpen className="w-5 h-5" />
                  <span>Hikâyeleri Keşfet</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Hikâyeler — Alt Alta Büyük Görselli Kartlar */}
      <section id="hikaye-listesi" className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8 sm:mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#3a2849] leading-tight text-balance">
              Bu Akşam Hangi Hikâyeyi Okuyalım?
            </h2>
            <p className="text-[16px] text-[#6c577b] mt-2 tabular-nums">
              {filtered.length} resimli hikâye seni bekliyor.
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#f3e8fa] self-start md:self-auto"
            role="tablist"
            aria-label="Karakter kategorisi"
          >
            {CATEGORY_TABS.map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategoryFilter(tab.id)}
                  className={`min-h-[42px] px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-white text-[#5e2f70] shadow-[0_2px_8px_rgba(124,63,140,0.1)]'
                      : 'text-[#6c577b] hover:text-[#3a2849]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="space-y-8">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-[320px] rounded-[28px] bg-white/80 animate-pulse shadow-[0_10px_30px_rgba(124,63,140,0.05)]"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-[28px] p-12 text-center shadow-[0_10px_36px_rgba(124,63,140,0.06)]">
            <h3 className="font-display text-2xl font-semibold text-[#3a2849] mb-2">
              Bu kategoride henüz hikâye yok
            </h3>
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className="mt-4 min-h-[48px] px-6 py-2.5 rounded-full bg-[#7c3f8c] text-white font-medium hover:bg-[#632f71] cursor-pointer"
            >
              Tüm Hikâyeleri Göster
            </button>
          </div>
        ) : (
          <div className="space-y-8 sm:space-y-10">
            {filtered.map((story, idx) => (
              <StoryCard key={story.id} story={story} index={idx} onOpen={onOpenStory} />
            ))}
          </div>
        )}

        {/* Bize Özel Aile Anı Defteri Daveti */}
        <div className="mt-16 sm:mt-20 rounded-[28px] bg-[#f5eafa] p-8 sm:p-11 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#3a2849] mb-2 flex items-center gap-2.5">
              <Heart className="w-6 h-6 text-[#c45c95] shrink-0" />
              <span>En Güzel Anılarımız ❤️</span>
            </h3>
            <p className="text-[16px] leading-relaxed text-[#5e496e]">
              Birlikte yaşadığımız en güzel anları görmek için şifresiz ve herkese açık aile anı defterimize göz atabilirsiniz.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('album')}
            className="min-h-[52px] px-7 py-3 rounded-full bg-white text-[#5d2e6e] text-[15px] font-semibold hover:bg-[#fdf2f9] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_6px_18px_rgba(124,63,140,0.08)]"
          >
            Albümü Aç
          </button>
        </div>
      </section>
    </div>
  );
}
