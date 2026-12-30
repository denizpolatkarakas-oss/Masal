import { ArrowRight } from 'lucide-react';
import { Story } from '../types';
import { StoryIllustration } from './StoryIllustration';

interface StoryCardProps {
  story: Story;
  index: number;
  onOpen: (story: Story) => void;
}

const CARD_SURFACES = [
  'bg-white',
  'bg-[#fdf4fa]',
  'bg-[#f7f1fc]',
];

const CATEGORY_LABELS: Record<Story['category'], string> = {
  blippi: 'Blippi',
  peppa: 'Peppa Pig',
  masal: 'Masal',
};

export function StoryCard({ story, index, onOpen }: StoryCardProps) {
  const surface = CARD_SURFACES[index % CARD_SURFACES.length];
  const isReversed = index % 2 === 1;
  const pageCount = story.pages?.length || story.pageCount || 6;

  return (
    <article
      className={`group ${surface} rounded-[28px] overflow-hidden shadow-[0_10px_36px_rgba(124,63,140,0.08)] hover:shadow-[0_16px_46px_rgba(124,63,140,0.13)] transition-all duration-200 cursor-pointer`}
      onClick={() => onOpen(story)}
    >
      <div className={`grid grid-cols-1 lg:grid-cols-12 items-stretch ${isReversed ? 'lg:[&>*:first-child]:order-2' : ''}`}>
        {/* Büyük 16:9 3D Hikâye Kapağı */}
        <div className="lg:col-span-7 relative aspect-[16/9] overflow-hidden bg-[#efe3f8]">
          <StoryIllustration
            imageUrl={story.coverUrl}
            theme={story.coverTheme}
            alt={`${story.title}`}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        {/* Hikâye Bilgisi ve Okuma Butonu */}
        <div className="lg:col-span-5 p-7 sm:p-8 lg:p-10 flex flex-col justify-center">
          <p className="text-[13px] font-medium text-[#6c577b] mb-3 tabular-nums">
            <span className={story.category === 'blippi' ? 'text-[#2e6aa3]' : 'text-[#b5457d]'}>
              {CATEGORY_LABELS[story.category]}
            </span>
            <span aria-hidden="true" className="mx-2 text-[#bfa5d0]">·</span>
            <span>{pageCount} sayfa</span>
            <span aria-hidden="true" className="mx-2 text-[#bfa5d0]">·</span>
            <span>{story.readingMinutes} dk okuma</span>
          </p>

          <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#3a2849] leading-snug mb-3 text-balance group-hover:text-[#7c3f8c] transition-colors">
            {story.title}
          </h3>

          <p className="text-[16px] sm:text-[17px] leading-relaxed text-[#5c486b] mb-7 max-w-[52ch]">
            {story.description}
          </p>

          <div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(story);
              }}
              className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-7 py-3 rounded-full bg-[#7c3f8c] text-white text-[16px] font-medium hover:bg-[#632f71] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Hikâyeyi Oku</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
