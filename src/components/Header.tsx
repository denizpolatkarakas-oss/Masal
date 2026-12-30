import { BookOpen, Heart, Home, Settings2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { RouteView } from '../types';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  currentView: RouteView;
  onNavigate: (view: RouteView) => void;
}

export function Header({ currentView, onNavigate }: HeaderProps) {
  const { user, isAdmin } = useAuth();

  const navItems: { id: RouteView; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Ana Sayfa', icon: Home },
    { id: 'stories', label: 'Hikayeler', icon: BookOpen },
    { id: 'album', label: 'Bize Özel', icon: Heart },
  ];

  return (
    <>
      {/* Üst Menü — Sade, Çocuk Dostu ve Geniş */}
      <header className="sticky top-0 z-30 bg-[#fdf8fc]/92 backdrop-blur-md border-b border-[#eadcf1]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[74px] flex items-center justify-between gap-8">
          {/* Bölge 1: Özel Logo + Tek Satır Başlık */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <BrandLogo size={38} />
            <span className="font-display text-lg sm:text-xl font-semibold tracking-tight text-[#3a2849] group-hover:text-[#7c3f8c] transition-colors">
              Masal&apos;ın Dünyası
            </span>
          </button>

          {/* Bölge 2: Ana Menü (Tablet & Masaüstü) */}
          <nav className="hidden md:flex items-center gap-8" aria-label="Ana menü">
            {navItems.map((item) => {
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-2 text-[15px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active ? 'text-[#7c3f8c]' : 'text-[#5b456c] hover:text-[#7c3f8c]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2.5px] rounded-full bg-[#c45c95]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Bölge 3: Yönetici oturum açıksa Panel butonu, ziyaretçilerde ise doğrudan Albüm kısayolu */}
          <div className="flex items-center shrink-0">
            {isAdmin && user ? (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`min-h-[42px] px-5 py-2 rounded-full text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-2 ${
                  currentView === 'admin'
                    ? 'bg-[#632f71] text-white'
                    : 'bg-[#f4e7fa] text-[#5e2f70] hover:bg-[#ead6f6]'
                }`}
              >
                <Settings2 className="w-4 h-4 shrink-0" />
                <span>Yönetim Paneli</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('album')}
                className="hidden sm:inline-flex min-h-[42px] px-5 py-2 rounded-full bg-[#fbe8f3] text-[#9b366a] hover:bg-[#f6d9eb] text-sm font-medium whitespace-nowrap shrink-0 items-center gap-2 transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4 shrink-0" />
                <span>Anı Defteri</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobil Alt Gezinme Çubuğu (3 sade ana sekme) */}
      <nav
        aria-label="Mobil menü"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#eadcf1] pb-safe"
      >
        <div className="grid grid-cols-3 h-16 items-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#7c3f8c]' : 'text-[#6c577b]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.75} />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
