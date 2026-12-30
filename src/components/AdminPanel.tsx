import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Images,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_STORIES, ILLUSTRATION_OPTIONS } from '../data/defaultStories';
import {
  getFriendlyErrorMessage,
  SUPER_ADMIN_EMAIL,
  uploadImageWithProgress,
} from '../lib/firebase';
import {
  deleteStoryWithPages,
  fetchAllStoriesForAdmin,
  fetchStoryPages,
  saveStoryWithPages,
  seedDefaultStoriesToFirestore,
  toggleStoryPublished,
} from '../lib/firestoreService';
import { CoverTheme, Story, StoryCategory, StoryDraft, StoryPageDraft } from '../types';
import { AuthGate } from './AuthGate';
import { ConfirmDialog } from './ConfirmDialog';
import { FamilyAlbumView } from './FamilyAlbumView';
import { StoryIllustration } from './StoryIllustration';

interface AdminPanelProps {
  onStoriesChanged: () => Promise<void>;
}

type AdminTab = 'stories' | 'album' | 'security';

const CATEGORY_LABELS: Record<StoryCategory, string> = {
  blippi: 'Blippi',
  peppa: 'Peppa Pig',
  masal: 'Masal',
};

const COVER_THEME_LABELS: Record<CoverTheme, string> = {
  sky: 'Gökyüzü & Yolculuk',
  forest: 'Doğa & Orman',
  meadow: 'Çayır & Bahçe',
  party: 'Renkler & Kutlama',
  night: 'Gece & Keşif',
  castle: 'İstasyon & Macera',
};

export function AdminPanel({ onStoriesChanged }: AdminPanelProps) {
  const { user, authReady, isAdmin, signOut } = useAuth();
  const [tab, setTab] = useState<AdminTab>('stories');

  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const [seeding, setSeeding] = useState(false);
  const [seedProgress, setSeedProgress] = useState<string | null>(null);

  // Hikâye ve Sayfa Düzenleyici
  const [editorOpen, setEditorOpen] = useState(false);
  const [loadingEditor, setLoadingEditor] = useState(false);
  const [saving, setSaving] = useState(false);
  const [coverUploadPct, setCoverUploadPct] = useState<number | null>(null);
  const [pageUploadPct, setPageUploadPct] = useState<Record<number, number>>({});
  const [editorError, setEditorError] = useState<string | null>(null);
  const [existingPageIds, setExistingPageIds] = useState<string[]>([]);
  const [storyDraft, setStoryDraft] = useState<StoryDraft>({
    title: '',
    subtitle: '',
    description: '',
    category: 'blippi',
    coverUrl: '',
    coverTheme: 'sky',
    ageRange: '2-6 yaş',
    readingMinutes: 5,
    published: true,
    sortOrder: 1,
  });
  const [pagesDraft, setPagesDraft] = useState<StoryPageDraft[]>([]);

  const [pendingDelete, setPendingDelete] = useState<Story | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAdminStories = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoading(true);
    try {
      const data = await fetchAllStoriesForAdmin();
      setStories(data);
    } catch (err) {
      setNotice({ type: 'error', text: getFriendlyErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    void loadAdminStories();
  }, [loadAdminStories]);

  const missingBlippiCount = DEFAULT_STORIES.filter(
    (ds) => ds.category === 'blippi' && !stories.some((s) => s.id === ds.id),
  ).length;
  const missingPeppaCount = DEFAULT_STORIES.filter(
    (ds) => ds.category === 'peppa' && !stories.some((s) => s.id === ds.id),
  ).length;

  const handleSeedCategory = async (target: 'blippi' | 'peppa') => {
    setNotice(null);
    setSeeding(true);
    setSeedProgress('Hazırlanıyor...');
    try {
      const count = await seedDefaultStoriesToFirestore(
        stories.map((s) => s.id),
        target,
        (curr, total) => setSeedProgress(`${curr} / ${total} hikâye aktarılıyor...`),
      );
      await loadAdminStories();
      await onStoriesChanged();
      setNotice({
        type: 'ok',
        text:
          count > 0
            ? `${count} ${target === 'blippi' ? 'Blippi' : 'Peppa Pig'} hikâyesi ve tüm sayfaları veritabanına kaydedildi.`
            : 'Bu kategorideki örnek hikâyeler zaten veritabanında mevcut.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: getFriendlyErrorMessage(err) });
    } finally {
      setSeeding(false);
      setSeedProgress(null);
    }
  };

  const openNewStoryEditor = () => {
    setEditorError(null);
    setCoverUploadPct(null);
    setPageUploadPct({});
    setExistingPageIds([]);
    setStoryDraft({
      title: '',
      subtitle: '',
      description: '',
      category: 'blippi',
      coverUrl: '',
      coverTheme: 'sky',
      ageRange: '2-6 yaş',
      readingMinutes: 5,
      published: true,
      sortOrder: stories.length + 1,
    });
    setPagesDraft([
      {
        pageNumber: 1,
        title: '1. Bölüm',
        text: '',
        imageUrl: '',
        illustrationKey: 'b-car-1',
      },
    ]);
    setEditorOpen(true);
  };

  const openEditStoryEditor = async (story: Story) => {
    setEditorError(null);
    setCoverUploadPct(null);
    setPageUploadPct({});
    setEditorOpen(true);
    setLoadingEditor(true);
    setStoryDraft({
      id: story.id,
      title: story.title,
      subtitle: story.subtitle,
      description: story.description,
      category: story.category,
      coverUrl: story.coverUrl,
      coverTheme: story.coverTheme,
      ageRange: story.ageRange,
      readingMinutes: story.readingMinutes,
      published: story.published,
      sortOrder: story.sortOrder,
    });

    try {
      const dbPages = await fetchStoryPages(story.id);
      setExistingPageIds(dbPages.map((p) => p.id));
      if (dbPages.length > 0) {
        setPagesDraft(
          dbPages.map((p) => ({
            id: p.id,
            pageNumber: p.pageNumber,
            title: p.title,
            text: p.text,
            imageUrl: p.imageUrl,
            illustrationKey: p.illustrationKey,
          })),
        );
      } else {
        setPagesDraft([
          {
            pageNumber: 1,
            title: '1. Bölüm',
            text: '',
            imageUrl: '',
            illustrationKey: story.category === 'peppa' ? 'p-day-1' : 'b-car-1',
          },
        ]);
      }
    } catch (err) {
      setEditorError(getFriendlyErrorMessage(err));
    } finally {
      setLoadingEditor(false);
    }
  };

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditorError(null);
    setCoverUploadPct(1);
    try {
      const res = await uploadImageWithProgress(file, 'stories', (pct) => setCoverUploadPct(pct));
      setStoryDraft((prev) => ({ ...prev, coverUrl: res.downloadUrl }));
      setCoverUploadPct(100);
    } catch (err) {
      setCoverUploadPct(null);
      setEditorError(getFriendlyErrorMessage(err));
    } finally {
      e.target.value = '';
    }
  };

  const handlePageFile = async (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setEditorError(null);
    setPageUploadPct((prev) => ({ ...prev, [idx]: 1 }));
    try {
      const res = await uploadImageWithProgress(file, 'stories', (pct) =>
        setPageUploadPct((prev) => ({ ...prev, [idx]: pct })),
      );
      setPagesDraft((prev) =>
        prev.map((p, i) => (i === idx ? { ...p, imageUrl: res.downloadUrl } : p)),
      );
      setPageUploadPct((prev) => ({ ...prev, [idx]: 100 }));
    } catch (err) {
      setPageUploadPct((prev) => {
        const copy = { ...prev };
        delete copy[idx];
        return copy;
      });
      setEditorError(getFriendlyErrorMessage(err));
    } finally {
      e.target.value = '';
    }
  };

  const addPage = () => {
    setPagesDraft((prev) => [
      ...prev,
      {
        pageNumber: prev.length + 1,
        title: `${prev.length + 1}. Bölüm`,
        text: '',
        imageUrl: '',
        illustrationKey: storyDraft.category === 'peppa' ? 'p-day-1' : 'b-car-1',
      },
    ]);
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    setPagesDraft((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy.map((p, i) => ({ ...p, pageNumber: i + 1 }));
    });
  };

  const removePage = (idx: number) => {
    setPagesDraft((prev) => prev.filter((_, i) => i !== idx).map((p, i) => ({ ...p, pageNumber: i + 1 })));
  };

  const handleSaveStory = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditorError(null);
    if (pagesDraft.length === 0) {
      setEditorError('Hikâyede en az 1 sayfa bulunmalıdır.');
      return;
    }
    setSaving(true);
    try {
      await saveStoryWithPages(storyDraft, pagesDraft, existingPageIds);
      setEditorOpen(false);
      await loadAdminStories();
      await onStoriesChanged();
      setNotice({ type: 'ok', text: 'Hikâye ve sayfaları başarıyla kaydedildi.' });
    } catch (err) {
      setEditorError(getFriendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (story: Story) => {
    setNotice(null);
    try {
      await toggleStoryPublished(story.id, !story.published);
      await loadAdminStories();
      await onStoriesChanged();
      setNotice({
        type: 'ok',
        text: !story.published ? `"${story.title}" yayına alındı.` : `"${story.title}" taslağa alındı.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: getFriendlyErrorMessage(err) });
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteStoryWithPages(pendingDelete.id);
      setPendingDelete(null);
      await loadAdminStories();
      await onStoriesChanged();
      setNotice({ type: 'ok', text: 'Hikâye ve tüm sayfaları silindi.' });
    } catch (err) {
      setNotice({ type: 'error', text: getFriendlyErrorMessage(err) });
    } finally {
      setDeleting(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="font-display text-xl text-[#5c456e]">Hazırlanıyor...</p>
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <AuthGate
        title="Yönetici Girişi"
        description="Blippi ve Peppa Pig hikâyelerini düzenlemek, lisanslı karakter görselleri yüklemek ve aile albümünü yönetmek için yetkili hesabınızla giriş yapın."
      />
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-20 sm:pb-24 animate-page-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-8">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#3a2849] mb-1.5">
            Yönetici Paneli
          </h1>
          <p className="text-[15px] text-[#6c577b]">
            Aktif hesap: <span className="font-medium text-[#3a2849]">{user.email}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="self-start sm:self-auto min-h-[46px] px-5 py-2.5 rounded-full bg-[#f4e8fa] text-[#5e2f70] font-medium hover:bg-[#e9d5f5] inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Çıkış Yap</span>
        </button>
      </div>

      {/* Sekme Çubuğu */}
      <div
        className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl sm:rounded-full bg-[#f2e7fa] mb-8"
        role="tablist"
      >
        {(
          [
            { id: 'stories', label: 'Hikâyeler', icon: BookOpen },
            { id: 'album', label: 'Bize Özel Albümü', icon: Images },
            { id: 'security', label: 'Güvenlik & Kurulum', icon: ShieldCheck },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-[44px] px-5 py-2 rounded-xl sm:rounded-full text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-white text-[#5e2f70] shadow-[0_2px_10px_rgba(124,63,140,0.1)]'
                  : 'text-[#6c577b] hover:text-[#3a2849]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'stories' && (
        <div>
          {notice && (
            <div
              role="status"
              className={`mb-6 rounded-2xl p-4 text-[15px] flex items-center justify-between gap-3 ${
                notice.type === 'ok'
                  ? 'bg-[#edf7f0] text-[#285e3e]'
                  : 'bg-[#fdecf3] text-[#8f2e52]'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Bildirimi kapat"
                className="p-1.5 rounded-full hover:bg-black/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Lisanslı görsel yükleme rehberi */}
          <div className="mb-6 rounded-2xl bg-[#f7f0fb] p-4 sm:p-5 text-[14px] leading-relaxed text-[#574068]">
            Blippi ve Peppa Pig telifli karakterler olduğundan, bu panel üzerinden her hikâyenin kapağına ve sayfalarına sahip olduğunuz lisanslı veya izinli görselleri doğrudan yükleyebilirsiniz.
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openNewStoryEditor}
                className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#7c3f8c] text-white font-medium hover:bg-[#632f71] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-5 h-5" />
                <span>Yeni Hikâye Ekle</span>
              </button>

              {missingBlippiCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleSeedCategory('blippi')}
                  disabled={seeding}
                  className="min-h-[48px] px-5 py-2.5 rounded-full bg-white text-[#2e6aa3] font-medium hover:bg-[#eef5fc] shadow-[0_4px_16px_rgba(124,63,140,0.08)] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Database className="w-4 h-4" />
                  <span>
                    {seeding && seedProgress ? seedProgress : `Blippi Hikâyelerini Aktar (${missingBlippiCount})`}
                  </span>
                </button>
              )}

              {missingPeppaCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleSeedCategory('peppa')}
                  disabled={seeding}
                  className="min-h-[48px] px-5 py-2.5 rounded-full bg-white text-[#b5457d] font-medium hover:bg-[#fdf0f6] shadow-[0_4px_16px_rgba(124,63,140,0.08)] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Database className="w-4 h-4" />
                  <span>
                    {seeding && seedProgress ? seedProgress : `Peppa Pig Hikâyelerini Aktar (${missingPeppaCount})`}
                  </span>
                </button>
              )}
            </div>

            <p className="text-sm font-medium text-[#6c577b] tabular-nums">
              {stories.length} kayıtlı hikâye
            </p>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-28 rounded-3xl bg-white/80 animate-pulse" />
              ))}
            </div>
          ) : stories.length === 0 ? (
            <div className="bg-white rounded-[30px] p-10 text-center shadow-[0_10px_34px_rgba(124,63,140,0.07)]">
              <h2 className="font-display text-2xl font-semibold text-[#3a2849] mb-2">
                Veritabanında henüz kayıtlı hikâye yok
              </h2>
              <p className="text-[15px] text-[#6c577b] max-w-lg mx-auto mb-6">
                Ana sayfada 6 Blippi ve 6 Peppa Pig hikâyesi hemen okunabilir durumdadır. Görsellerini yüklemek ve düzenlemek için yukarıdaki butonlarla veritabanına aktarabilirsiniz.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {stories.map((story) => (
                <article
                  key={story.id}
                  className="bg-white rounded-[24px] p-4 sm:p-5 shadow-[0_6px_24px_rgba(124,63,140,0.07)] flex flex-col md:flex-row md:items-center gap-5"
                >
                  <div className="w-full md:w-36 aspect-[4/3] rounded-2xl overflow-hidden bg-[#efe3f8] shrink-0">
                    <StoryIllustration
                      imageUrl={story.coverUrl}
                      theme={story.coverTheme}
                      alt={story.title}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-[#6c577b] mb-1 tabular-nums">
                      <span className={story.category === 'blippi' ? 'text-[#2e6aa3]' : 'text-[#b5457d]'}>
                        {CATEGORY_LABELS[story.category]}
                      </span>
                      <span className="mx-2 text-[#c9b2d8]">·</span>
                      <span className={story.published ? 'text-[#285e3e]' : 'text-[#8c5d2a]'}>
                        {story.published ? 'Yayında' : 'Taslak'}
                      </span>
                      <span className="mx-2 text-[#c9b2d8]">·</span>
                      <span>{story.pageCount} sayfa</span>
                      <span className="mx-2 text-[#c9b2d8]">·</span>
                      <span>{story.ageRange}</span>
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#3a2849] truncate">
                      {story.title}
                    </h3>
                    <p className="text-[14px] text-[#6c577b] line-clamp-2 mt-1">
                      {story.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(story)}
                      className="min-h-[42px] px-4 rounded-full bg-[#f6eefb] text-[#5e2f70] hover:bg-[#ebd9f6] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {story.published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      <span>{story.published ? 'Gizle' : 'Yayınla'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void openEditStoryEditor(story)}
                      className="min-h-[42px] px-4 rounded-full bg-[#f6eefb] text-[#5e2f70] hover:bg-[#ebd9f6] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Düzenle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(story)}
                      className="min-h-[42px] px-4 rounded-full bg-[#fdecf3] text-[#a6345d] hover:bg-[#f9dce8] text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Sil</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'album' && <FamilyAlbumView embedded />}

      {tab === 'security' && (
        <div className="bg-white rounded-[30px] p-7 sm:p-10 shadow-[0_10px_34px_rgba(124,63,140,0.07)] max-w-3xl space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#3a2849] mb-2">
              Güvenlik ve Firebase Yapılandırması
            </h2>
            <p className="text-[15px] leading-relaxed text-[#6c577b]">
              Bize Özel albümü ziyaretçiler için şifresiz ve herkese açık olarak görüntülenir; ancak tüm fotoğraf yükleme, düzenleme, silme ve hikâye yönetim işlemleri sunucu tarafında Firestore Security Rules ile yalnızca yetkili yöneticiye sınırlandırılır.
            </p>
          </div>

          <div className="divide-y divide-[#efe4f5] border-t border-b border-[#efe4f5]">
            <div className="py-4 flex items-start gap-3">
              <Check className="w-5 h-5 text-[#285e3e] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#3a2849] text-[15px]">Yetkili Yönetici E-postası</h3>
                <p className="text-[14px] text-[#6c577b] mt-0.5">
                  Doğrulanmış süper yönetici: <span className="font-medium text-[#3a2849]">{SUPER_ADMIN_EMAIL}</span>.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3">
              <Check className="w-5 h-5 text-[#285e3e] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#3a2849] text-[15px]">Firestore Güvenlik Kuralları</h3>
                <p className="text-[14px] text-[#6c577b] mt-0.5">
                  Güncel <code className="text-xs bg-[#f6eefb] px-1.5 py-0.5 rounded">firestore.rules</code> kuralları yayınlandı. Uygulamayı geniş kitlelerle paylaşmadan önce güvenlik kurallarını kendi senaryolarınıza göre gözden geçirmeniz önerilir.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[#7c3f8c] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-[#3a2849] text-[15px]">Firebase Storage ve E-posta Girişi</h3>
                <p className="text-[14px] text-[#6c577b] mt-0.5">
                  Cihazdan fotoğraf/görsel yüklemek için Firebase Console &rarr; Storage bölümünde <code className="text-xs bg-[#f6eefb] px-1.5 py-0.5 rounded">storage.rules</code> dosyasını uygulayın. E-posta/şifre girişi için Firebase Console &rarr; Authentication &rarr; Sign-in method bölümünden <strong>Email/Password</strong> seçeneğini etkinleştirin.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hikâye ve Sayfa Düzenleme Penceresi */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2c1c38]/55 backdrop-blur-xs overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="story-editor-title"
        >
          <div className="bg-white rounded-[30px] max-w-4xl w-full p-6 sm:p-9 shadow-[0_24px_70px_rgba(58,40,73,0.26)] my-6 animate-page-enter">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 id="story-editor-title" className="font-display text-2xl sm:text-3xl font-semibold text-[#3a2849]">
                {storyDraft.id ? 'Hikâyeyi Düzenle' : 'Yeni Hikâye Oluştur'}
              </h2>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Kapat"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full hover:bg-[#f6eefb] text-[#6c577b] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {loadingEditor ? (
              <p className="py-12 text-center font-display text-lg text-[#6c577b]">
                Sayfalar yükleniyor...
              </p>
            ) : (
              <form onSubmit={handleSaveStory} className="space-y-8">
                {editorError && (
                  <div role="alert" className="rounded-2xl bg-[#fdecf3] p-4 text-sm text-[#8f2e52]">
                    {editorError}
                  </div>
                )}

                <div className="space-y-5">
                  <h3 className="font-display text-xl font-semibold text-[#7c3f8c]">
                    Hikâye Bilgileri
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                        Hikâye Başlığı
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={120}
                        value={storyDraft.title}
                        onChange={(e) => setStoryDraft((p) => ({ ...p, title: e.target.value }))}
                        className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                        Kısa Açıklama
                      </label>
                      <textarea
                        rows={2}
                        required
                        maxLength={600}
                        value={storyDraft.description}
                        onChange={(e) => setStoryDraft((p) => ({ ...p, description: e.target.value }))}
                        className="w-full p-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849]"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                        Kategori
                      </label>
                      <select
                        value={storyDraft.category}
                        onChange={(e) =>
                          setStoryDraft((p) => ({ ...p, category: e.target.value as StoryCategory }))
                        }
                        className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849]"
                      >
                        <option value="blippi">Blippi</option>
                        <option value="peppa">Peppa Pig</option>
                        <option value="masal">Özgün Masal</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                        Görsel Tema
                      </label>
                      <select
                        value={storyDraft.coverTheme}
                        onChange={(e) =>
                          setStoryDraft((p) => ({ ...p, coverTheme: e.target.value as CoverTheme }))
                        }
                        className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849]"
                      >
                        {(Object.keys(COVER_THEME_LABELS) as CoverTheme[]).map((themeKey) => (
                          <option key={themeKey} value={themeKey}>
                            {COVER_THEME_LABELS[themeKey]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                        Yaş Aralığı
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={storyDraft.ageRange}
                        onChange={(e) => setStoryDraft((p) => ({ ...p, ageRange: e.target.value }))}
                        className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                          Süre (dk)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={60}
                          required
                          value={storyDraft.readingMinutes}
                          onChange={(e) =>
                            setStoryDraft((p) => ({ ...p, readingMinutes: Number(e.target.value) || 1 }))
                          }
                          className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-[#4a355b] mb-1.5">
                          Sıra
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={1000}
                          required
                          value={storyDraft.sortOrder}
                          onChange={(e) =>
                            setStoryDraft((p) => ({ ...p, sortOrder: Number(e.target.value) || 0 }))
                          }
                          className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849] tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium text-[#4a355b] mb-2">
                        Kapak Görseli (Lisanslı görsel yükleyin)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-4 items-start">
                        <div className="w-40 aspect-[4/3] rounded-2xl overflow-hidden bg-[#efe3f8] shrink-0">
                          <StoryIllustration
                            imageUrl={storyDraft.coverUrl}
                            theme={storyDraft.coverTheme}
                            alt="Kapak önizleme"
                          />
                        </div>
                        <div className="flex-1 w-full space-y-2.5">
                          <label className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#f6eefb] hover:bg-[#ebd9f6] text-[#5e2f70] font-medium inline-flex items-center gap-2 cursor-pointer transition-colors">
                            <Upload className="w-4 h-4" />
                            <span>Kapak Resmi Yükle</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                              onChange={handleCoverFile}
                              className="sr-only"
                            />
                          </label>
                          {coverUploadPct !== null && (
                            <p className="text-xs font-medium text-[#6c577b] tabular-nums">
                              {coverUploadPct === 100 ? 'Kapak yüklendi (%100)' : `Yükleniyor... %${coverUploadPct}`}
                            </p>
                          )}
                          <input
                            type="text"
                            value={storyDraft.coverUrl}
                            onChange={(e) => setStoryDraft((p) => ({ ...p, coverUrl: e.target.value }))}
                            placeholder="veya HTTPS görsel URL adresi"
                            className="w-full min-h-[44px] px-4 rounded-xl bg-[#faf5fc] border border-[#e3d2ec] text-sm text-[#3a2849]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="sm:col-span-2 pt-1">
                      <label className="inline-flex items-center gap-3 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={storyDraft.published}
                          onChange={(e) => setStoryDraft((p) => ({ ...p, published: e.target.checked }))}
                          className="w-5 h-5 accent-[#7c3f8c] rounded"
                        />
                        <span className="text-[15px] font-medium text-[#3a2849]">
                          Hikâyeyi ziyaretçilere yayınla
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-[#efe4f5] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-semibold text-[#7c3f8c]">
                      Hikâye Sayfaları ({pagesDraft.length})
                    </h3>
                    <button
                      type="button"
                      onClick={addPage}
                      className="min-h-[44px] px-5 py-2 rounded-full bg-[#f6eefb] text-[#5e2f70] font-medium hover:bg-[#ebd9f6] inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Yeni Sayfa Ekle</span>
                    </button>
                  </div>

                  <div className="space-y-6">
                    {pagesDraft.map((pg, idx) => (
                      <div key={pg.id || `new-${idx}`} className="rounded-3xl bg-[#faf6fc] p-5 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <span className="font-display text-lg font-semibold text-[#3a2849] tabular-nums">
                            Sayfa {idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => movePage(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Yukarı taşı"
                              className="min-h-[40px] min-w-[40px] rounded-full hover:bg-white text-[#5e2f70] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePage(idx, 1)}
                              disabled={idx === pagesDraft.length - 1}
                              aria-label="Aşağı taşı"
                              className="min-h-[40px] min-w-[40px] rounded-full hover:bg-white text-[#5e2f70] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removePage(idx)}
                              disabled={pagesDraft.length <= 1}
                              aria-label="Sayfayı sil"
                              className="min-h-[40px] min-w-[40px] rounded-full hover:bg-[#fdecf3] text-[#a6345d] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                          <div className="md:col-span-4 space-y-2.5">
                            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-[#efe3f8]">
                              <StoryIllustration
                                imageUrl={pg.imageUrl}
                                illustrationKey={pg.illustrationKey}
                                theme={storyDraft.coverTheme}
                                alt={`Sayfa ${idx + 1} önizleme`}
                              />
                            </div>
                            <label className="min-h-[42px] w-full px-3 py-2 rounded-xl bg-white text-[#5e2f70] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#f4e8fa] transition-colors">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Sayfa Görseli Yükle</span>
                              <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                onChange={(e) => handlePageFile(idx, e)}
                                className="sr-only"
                              />
                            </label>
                            {pageUploadPct[idx] !== undefined && (
                              <p className="text-xs text-[#6c577b] text-center tabular-nums">
                                {pageUploadPct[idx] === 100
                                  ? 'Yüklendi (%100)'
                                  : `Yükleniyor... %${pageUploadPct[idx]}`}
                              </p>
                            )}
                            <select
                              value={pg.illustrationKey}
                              onChange={(e) =>
                                setPagesDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, illustrationKey: e.target.value } : item,
                                  ),
                                )
                              }
                              className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#e3d2ec] text-xs text-[#3a2849]"
                            >
                              {ILLUSTRATION_OPTIONS.map((opt) => (
                                <option key={opt.key} value={opt.key}>
                                  {opt.group} · {opt.label}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={pg.imageUrl}
                              onChange={(e) =>
                                setPagesDraft((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, imageUrl: e.target.value } : item,
                                  ),
                                )
                              }
                              placeholder="Görsel URL (isteğe bağlı)"
                              className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-[#e3d2ec] text-xs text-[#3a2849]"
                            />
                          </div>

                          <div className="md:col-span-8 space-y-3">
                            <div>
                              <label className="block text-xs font-medium text-[#6c577b] mb-1">
                                Sayfa Başlığı
                              </label>
                              <input
                                type="text"
                                maxLength={120}
                                value={pg.title}
                                onChange={(e) =>
                                  setPagesDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, title: e.target.value } : item,
                                    ),
                                  )
                                }
                                className="w-full min-h-[46px] px-4 rounded-xl bg-white border border-[#e3d2ec] text-[#3a2849]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-[#6c577b] mb-1">
                                Hikâye Metni
                              </label>
                              <textarea
                                rows={5}
                                required
                                maxLength={2500}
                                value={pg.text}
                                onChange={(e) =>
                                  setPagesDraft((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, text: e.target.value } : item,
                                    ),
                                  )
                                }
                                className="w-full p-4 rounded-xl bg-white border border-[#e3d2ec] text-[15px] leading-relaxed text-[#3a2849]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-[#efe4f5]">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="min-h-[50px] px-6 py-2.5 rounded-full bg-[#f6eefb] text-[#3a2849] font-medium hover:bg-[#eadbf2] cursor-pointer"
                  >
                    Vazgeç
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[50px] px-8 py-2.5 rounded-full bg-[#7c3f8c] text-white font-semibold hover:bg-[#632f71] disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? 'Kaydediliyor...' : 'Hikâyeyi Kaydet'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hikâyeyi silmek istiyor musunuz?"
        description={`"${pendingDelete?.title ?? ''}" hikâyesi ve tüm sayfaları kalıcı olarak silinecektir.`}
        confirmLabel="Evet, Sil"
        destructive
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </section>
  );
}
