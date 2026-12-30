import { useMemo, useState } from 'react';
import { Story, StoryCategory } from '../types';
import { StoryCard } from './StoryCard';

interface StoriesViewProps {
  stories: Story[];
  loading: boolean;
  onOpenStory: (story: Story) => void;
}

const CATEGORY_TABS: { id: 'all' | StoryCategory; label: string }[] = [
  { id: 'all', label: 'Tüm Hikâyeler' },
  { id: 'blippi', label: 'Blippi' },
  { id: 'peppa', label: 'Peppa Pig' },
];

export function StoriesView({ stories, loading, onOpenStory }: StoriesViewProps) {
  const [category, setCategory] = useState<'all' | StoryCategory>('all');

  const filtered = useMemo(() => {
    if (category === 'all') return stories;
    return stories.filter((s) => s.category === category);
  }, [stories, category]);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-20 sm:pb-24 animate-page-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#3a2849] mb-2">
            Hikâyeler Kitaplığı
          </h1>
          <p className="text-[16px] sm:text-[17px] text-[#6c577b] max-w-xl">
            Blippi ve Peppa Pig maceralarından dilediğini seç; sayfa sayfa keyifle okuyalım.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1.5 rounded-full bg-[#f3e8fa] self-start md:self-auto"
          role="tablist"
          aria-label="Hikâye kategorisi filtresi"
        >
          {CATEGORY_TABS.map((f) => {
            const active = category === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(f.id)}
                className={`min-h-[42px] px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#5e2f70] shadow-[0_2px_8px_rgba(124,63,140,0.1)]'
                    : 'text-[#6c577b] hover:text-[#3a2849]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="space-y-8">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[320px] rounded-[28px] bg-white/80 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-[28px] p-12 text-center shadow-[0_10px_36px_rgba(124,63,140,0.06)]">
          <h2 className="font-display text-2xl font-semibold text-[#3a2849] mb-2">
            Bu kategoride hikâye bulunamadı
          </h2>
          <p className="text-[16px] text-[#6c577b] mb-6">
            Tüm hikâyeleri görmek için filtreyi değiştirebilirsiniz.
          </p>
          <button
            type="button"
            onClick={() => setCategory('all')}
            className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#7c3f8c] text-white font-medium hover:bg-[#632f71] transition-colors cursor-pointer"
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
    </section>
  );
}
