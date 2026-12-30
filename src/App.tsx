import { useCallback, useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FamilyAlbumView } from './components/FamilyAlbumView';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { StoriesView } from './components/StoriesView';
import { StoryReader } from './components/StoryReader';
import { AuthProvider } from './context/AuthContext';
import { DEFAULT_STORIES } from './data/defaultStories';
import { fetchPublishedStories, fetchStoryPages } from './lib/firestoreService';
import { RouteView, Story, StoryPage } from './types';

function readInitialView(): RouteView {
  if (typeof window !== 'undefined' && window.location.hash === '#yonetim') {
    return 'admin';
  }
  return 'home';
}

function MasalApp() {
  const [currentView, setCurrentView] = useState<RouteView>(readInitialView);
  const [stories, setStories] = useState<Story[]>(DEFAULT_STORIES);
  const [loadingStories, setLoadingStories] = useState(true);

  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [activePages, setActivePages] = useState<StoryPage[]>([]);
  const [loadingPages, setLoadingPages] = useState(false);

  const loadStories = useCallback(async () => {
    setLoadingStories(true);
    try {
      const dbStories = await fetchPublishedStories();
      if (dbStories.length > 0) {
        setStories(dbStories);
      } else {
        setStories(DEFAULT_STORIES);
      }
    } catch {
      setStories(DEFAULT_STORIES);
    } finally {
      setLoadingStories(false);
    }
  }, []);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#yonetim') {
        setActiveStory(null);
        setCurrentView('admin');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = (view: RouteView) => {
    setActiveStory(null);
    setCurrentView(view);
    if (view === 'admin') {
      window.location.hash = 'yonetim';
    } else if (window.location.hash === '#yonetim') {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStory = async (story: Story) => {
    setActiveStory(story);
    setLoadingPages(true);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    if (story.isSample && story.pages && story.pages.length > 0) {
      setActivePages(story.pages);
      setLoadingPages(false);
      return;
    }

    try {
      const pages = await fetchStoryPages(story.id);
      if (pages.length > 0) {
        setActivePages(pages);
      } else {
        const fallback = DEFAULT_STORIES.find((d) => d.id === story.id)?.pages || [];
        setActivePages(fallback);
      }
    } catch {
      const fallback = DEFAULT_STORIES.find((d) => d.id === story.id)?.pages || [];
      setActivePages(fallback);
    } finally {
      setLoadingPages(false);
    }
  };

  return (
    <div className="min-h-screen story-ambient-bg flex flex-col">
      {!activeStory && <Header currentView={currentView} onNavigate={handleNavigate} />}

      <main className="flex-1 pb-16 md:pb-0">
        {activeStory ? (
          <StoryReader
            story={activeStory}
            pages={activePages}
            loadingPages={loadingPages}
            onClose={() => setActiveStory(null)}
          />
        ) : currentView === 'home' ? (
          <HomeView
            stories={stories}
            loading={loadingStories}
            onOpenStory={(s) => void handleOpenStory(s)}
            onNavigate={handleNavigate}
          />
        ) : currentView === 'stories' ? (
          <StoriesView
            stories={stories}
            loading={loadingStories}
            onOpenStory={(s) => void handleOpenStory(s)}
          />
        ) : currentView === 'album' ? (
          <FamilyAlbumView />
        ) : (
          <AdminPanel onStoriesChanged={loadStories} />
        )}
      </main>

      {!activeStory && (
        <footer className="border-t border-[#eadcf1] bg-white/60 pb-20 md:pb-0">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-[#6c577b]">
            <p className="font-display font-medium text-[#4a355b]">Masal&apos;ın Dünyası</p>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => handleNavigate('home')}
                className="hover:text-[#7c3f8c] transition-colors cursor-pointer"
              >
                Ana Sayfa
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('stories')}
                className="hover:text-[#7c3f8c] transition-colors cursor-pointer"
              >
                Hikayeler
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('album')}
                className="hover:text-[#7c3f8c] transition-colors cursor-pointer"
              >
                Bize Özel
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className="text-xs text-[#9c89ab] hover:text-[#7c3f8c] transition-colors cursor-pointer"
              >
                Yönetim
              </button>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MasalApp />
      </AuthProvider>
    </ErrorBoundary>
  );
}
