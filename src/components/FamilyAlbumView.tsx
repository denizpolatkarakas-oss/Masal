import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Heart,
  ImagePlus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getFriendlyErrorMessage,
  uploadImageWithProgress,
} from '../lib/firebase';
import {
  deleteFamilyPhoto,
  fetchFamilyPhotos,
  formatTurkishDate,
  saveFamilyPhoto,
} from '../lib/firestoreService';
import { FamilyPhoto, FamilyPhotoDraft } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface FamilyAlbumViewProps {
  embedded?: boolean;
}

interface UploadQueueItem {
  id: string;
  fileName: string;
  percent: number;
  status: 'uploading' | 'done' | 'error';
  error?: string;
}

function EmptyAlbumIllustration() {
  return (
    <svg viewBox="0 0 220 150" className="w-48 h-32 mx-auto mb-5" fill="none" aria-hidden="true">
      <rect x="28" y="28" width="110" height="86" rx="14" transform="rotate(-7 28 28)" fill="#f5e6f8" stroke="#d8bee8" strokeWidth="2.5" />
      <rect x="78" y="22" width="114" height="88" rx="14" transform="rotate(6 78 22)" fill="#fff4f9" stroke="#e8bfd6" strokeWidth="2.5" />
      <rect x="92" y="38" width="84" height="50" rx="8" transform="rotate(6 92 38)" fill="#f0def7" />
      <circle cx="116" cy="57" r="7" fill="#ffe194" />
      <path d="M92 80 L118 59 L138 74 L152 63 L172 86" stroke="#c9a5dc" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40 16 L43 24 L51 27 L43 30 L40 38 L37 30 L29 27 L37 24 Z" fill="#e5b85b" />
      <path d="M188 112 L190 118 L196 120 L190 122 L188 128 L186 122 L180 120 L186 118 Z" fill="#e5b85b" />
    </svg>
  );
}

const todayIso = () => new Date().toISOString().slice(0, 10);

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function FamilyAlbumView({ embedded = false }: FamilyAlbumViewProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [photos, setPhotos] = useState<FamilyPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Yükleme & Ekleme penceresi
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<FamilyPhotoDraft>({
    title: '',
    date: todayIso(),
    description: '',
    imageUrl: '',
    storagePath: '',
  });
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Yetkisiz kişi yükleme/silme/düzenleme butonuna tıkladığında açılan nazik onay penceresi
  const [adminPromptOpen, setAdminPromptOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<FamilyPhoto | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFamilyPhotos();
      setPhotos(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPhotos();
  }, [loadPhotos]);

  const sortedPhotos = useMemo(() => {
    const copy = [...photos];
    copy.sort((a, b) =>
      sortOrder === 'desc' ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date),
    );
    return copy;
  }, [photos, sortOrder]);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') {
        setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % sortedPhotos.length));
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIdx((prev) =>
          prev === null ? null : (prev - 1 + sortedPhotos.length) % sortedPhotos.length,
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, sortedPhotos.length]);

  const requireAdminOrOpen = (action: () => void) => {
    if (user && isAdmin) {
      action();
    } else {
      setAuthError(null);
      setAdminPromptOpen(true);
    }
  };

  const handleGoogleAdminAuth = async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      setAdminPromptOpen(false);
    } catch (err) {
      setAuthError(getFriendlyErrorMessage(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const openAddModal = () => {
    requireAdminOrOpen(() => {
      setFormError(null);
      setUploadQueue([]);
      setDraft({
        title: '',
        date: todayIso(),
        description: '',
        imageUrl: '',
        storagePath: '',
      });
      setModalOpen(true);
    });
  };

  const openEditModal = (photo: FamilyPhoto) => {
    requireAdminOrOpen(() => {
      setFormError(null);
      setUploadQueue([]);
      setDraft({
        id: photo.id,
        title: photo.title,
        date: photo.date,
        description: photo.description,
        imageUrl: photo.imageUrl,
        storagePath: photo.storagePath,
      });
      setModalOpen(true);
    });
  };

  const requestDelete = (photo: FamilyPhoto) => {
    requireAdminOrOpen(() => {
      setPendingDelete(photo);
    });
  };

  // Birden fazla fotoğraf seçimi (JPG, JPEG, PNG, WEBP)
  const handleMultipleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setFormError(null);

    const validFiles = files.filter((f) => ALLOWED_TYPES.includes(f.type.toLowerCase()));
    if (validFiles.length === 0) {
      setFormError('Lütfen yalnızca JPG, JPEG, PNG veya WEBP formatında fotoğraf seçin.');
      e.target.value = '';
      return;
    }

    // Tek dosya düzenleme veya yeni tek fotoğraf formunda önizleme olarak yükle
    if (draft.id || validFiles.length === 1) {
      const file = validFiles[0];
      const itemId = `${Date.now()}-${Math.random()}`;
      setUploadQueue([{ id: itemId, fileName: file.name, percent: 1, status: 'uploading' }]);
      try {
        const res = await uploadImageWithProgress(file, 'familyPhotos', (pct) => {
          setUploadQueue([{ id: itemId, fileName: file.name, percent: pct, status: 'uploading' }]);
        });
        setUploadQueue([{ id: itemId, fileName: file.name, percent: 100, status: 'done' }]);
        setDraft((prev) => ({
          ...prev,
          title: prev.title || file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '),
          imageUrl: res.downloadUrl,
          storagePath: res.storagePath,
        }));
      } catch (err) {
        setUploadQueue([
          {
            id: itemId,
            fileName: file.name,
            percent: 0,
            status: 'error',
            error: getFriendlyErrorMessage(err),
          },
        ]);
        setFormError(getFriendlyErrorMessage(err));
      } finally {
        e.target.value = '';
      }
      return;
    }

    // Birden fazla fotoğraf seçildiğinde hepsini sırayla Storage + Firestore'a kaydet
    const initialQueue: UploadQueueItem[] = validFiles.map((file, idx) => ({
      id: `${Date.now()}-${idx}`,
      fileName: file.name,
      percent: 0,
      status: 'uploading',
    }));
    setUploadQueue(initialQueue);
    setSaving(true);

    let successCount = 0;
    for (let i = 0; i < validFiles.length; i += 1) {
      const file = validFiles[i];
      const qId = initialQueue[i].id;
      try {
        const res = await uploadImageWithProgress(file, 'familyPhotos', (pct) => {
          setUploadQueue((prev) =>
            prev.map((q) => (q.id === qId ? { ...q, percent: pct } : q)),
          );
        });
        const cleanTitle =
          draft.title.trim() && validFiles.length > 1
            ? `${draft.title.trim()} (${i + 1})`
            : file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 110) || 'Aile Anısı';
        await saveFamilyPhoto({
          title: cleanTitle,
          date: draft.date || todayIso(),
          description: draft.description.trim(),
          imageUrl: res.downloadUrl,
          storagePath: res.storagePath,
        });
        successCount += 1;
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === qId ? { ...q, percent: 100, status: 'done' } : q)),
        );
      } catch (err) {
        const msg = getFriendlyErrorMessage(err);
        setUploadQueue((prev) =>
          prev.map((q) => (q.id === qId ? { ...q, status: 'error', error: msg } : q)),
        );
        setFormError(msg);
      }
    }

    setSaving(false);
    e.target.value = '';
    if (successCount > 0) {
      await loadPhotos();
      if (successCount === validFiles.length) {
        setModalOpen(false);
      }
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      await saveFamilyPhoto(draft);
      setModalOpen(false);
      await loadPhotos();
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteFamilyPhoto(pendingDelete);
      setPendingDelete(null);
      setLightboxIdx(null);
      await loadPhotos();
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const activePhoto = lightboxIdx !== null ? sortedPhotos[lightboxIdx] : null;
  const isUploadingAny = uploadQueue.some((q) => q.status === 'uploading');

  return (
    <div className={embedded ? '' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-20 sm:pb-24 animate-page-enter'}>
      {/* Doğrudan Açılan Albüm Başlığı (Şifresiz!) */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
        <div>
          {!embedded && (
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#3a2849] mb-2.5">
              En Güzel Anılarımız ❤️
            </h1>
          )}
          <p className="text-[16px] sm:text-[18px] text-[#6c577b]">
            Birlikte yaşadığımız en güzel anlar burada saklı.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {sortedPhotos.length > 1 && (
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
              className="min-h-[50px] px-5 py-2.5 rounded-full bg-white text-[#5e2f70] font-medium hover:bg-[#f6eefb] shadow-[0_4px_16px_rgba(124,63,140,0.08)] inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <ArrowDownUp className="w-4 h-4" />
              <span>{sortOrder === 'desc' ? 'En Yeniler' : 'En Eskiler'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[52px] px-7 py-3 rounded-full bg-[#c45c95] text-white text-[16px] font-semibold hover:bg-[#ab477f] shadow-[0_8px_22px_rgba(196,92,149,0.25)] inline-flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer"
          >
            <ImagePlus className="w-5 h-5" />
            <span>+ Fotoğraf Ekle</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="mb-8 rounded-2xl bg-[#fdecf3] p-4 text-[15px] text-[#8f2e52]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-80 rounded-[26px] bg-white/80 animate-pulse" />
          ))}
        </div>
      ) : sortedPhotos.length === 0 ? (
        /* Boş Albüm Ekranı (Örnek fotoğraf yok) */
        <div className="bg-white rounded-[32px] p-10 sm:p-16 text-center shadow-[0_12px_40px_rgba(124,63,140,0.08)] max-w-2xl mx-auto">
          <EmptyAlbumIllustration />
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#3a2849] mb-3">
            Anı defterimiz ilk fotoğrafını bekliyor
          </h2>
          <p className="text-[16px] leading-relaxed text-[#6c577b] mb-7 max-w-md mx-auto">
            Ailece paylaştığınız özel anları, gülüşleri ve kutlamaları ekledikçe burada zarif bir albüm oluşacak.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="min-h-[52px] px-7 py-3 rounded-full bg-[#c45c95] text-white font-semibold hover:bg-[#ab477f] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Heart className="w-5 h-5" />
            <span>+ Fotoğraf Ekle</span>
          </button>
        </div>
      ) : (
        /* Anı Defteri Galeri Düzeni */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7 sm:gap-8">
          {sortedPhotos.map((photo, idx) => (
            <article
              key={photo.id}
              className="group bg-white rounded-[26px] p-3.5 pb-5 shadow-[0_10px_32px_rgba(124,63,140,0.08)] hover:shadow-[0_16px_42px_rgba(124,63,140,0.13)] transition-all flex flex-col"
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="relative aspect-[4/3] w-full rounded-[18px] overflow-hidden bg-[#f4eaf9] mb-4 cursor-pointer text-left"
              >
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </button>

              <div className="px-2 flex-1 flex flex-col">
                <p className="text-[12px] font-medium text-[#7e6a8d] mb-1 tabular-nums">
                  {formatTurkishDate(photo.date)}
                </p>
                <h3 className="font-display text-xl font-semibold text-[#3a2849] mb-1.5 leading-snug">
                  {photo.title}
                </h3>
                {photo.description && (
                  <p className="text-[14px] leading-relaxed text-[#6c577b] line-clamp-3 mb-4">
                    {photo.description}
                  </p>
                )}

                {isAdmin && (
                  <div className="mt-auto pt-3 border-t border-[#f2e8f6] flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(photo)}
                      aria-label={`${photo.title} anısını düzenle`}
                      className="min-h-[40px] px-3 rounded-full text-sm font-medium text-[#5e2f70] hover:bg-[#f6eefb] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Düzenle</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => requestDelete(photo)}
                      aria-label={`${photo.title} anısını sil`}
                      className="min-h-[40px] px-3 rounded-full text-sm font-medium text-[#b83f6c] hover:bg-[#fdecf3] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Sil</span>
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Fotoğraf Yükleme / Düzenleme Penceresi (Yalnızca Yetkili Yöneticiye Açılır) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2c1c38]/50 backdrop-blur-xs p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="photo-modal-title"
        >
          <div className="bg-white rounded-[30px] max-w-lg w-full p-6 sm:p-8 shadow-[0_24px_64px_rgba(58,40,73,0.22)] my-8 animate-page-enter">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 id="photo-modal-title" className="font-display text-2xl font-semibold text-[#3a2849]">
                {draft.id ? 'Anıyı Düzenle' : 'Albüme Fotoğraf Ekle'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Kapat"
                className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-full hover:bg-[#f6eefb] text-[#6c577b] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div role="alert" className="mb-5 rounded-2xl bg-[#fdecf3] p-4 text-sm text-[#8f2e52] leading-relaxed">
                {formError}
              </div>
            )}

            <form onSubmit={handleSavePhoto} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#4a355b] mb-2">
                  Fotoğraf Seçin (JPG, JPEG, PNG, WEBP)
                </label>

                {draft.imageUrl && (
                  <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#f4eaf9] mb-3">
                    <img
                      src={draft.imageUrl}
                      alt="Önizleme"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <label className="min-h-[50px] w-full px-4 py-2.5 rounded-2xl bg-[#f6eefb] hover:bg-[#ebd9f6] text-[#5e2f70] font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>{draft.id ? 'Yeni Fotoğraf Yükle' : 'Galeriden Bir veya Birden Fazla Fotoğraf Seç'}</span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    multiple={!draft.id}
                    onChange={handleMultipleFiles}
                    className="sr-only"
                  />
                </label>

                {uploadQueue.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {uploadQueue.map((item) => (
                      <div key={item.id} className="rounded-xl bg-[#faf5fc] p-3">
                        <div className="flex items-center justify-between text-xs font-medium text-[#4a355b] mb-1 tabular-nums">
                          <span className="truncate pr-2">{item.fileName}</span>
                          <span>
                            {item.status === 'done'
                              ? 'Tamamlandı'
                              : item.status === 'error'
                                ? 'Hata'
                                : `%${item.percent}`}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#e8d9f1] overflow-hidden">
                          <div
                            className={`h-full transition-all duration-150 ${
                              item.status === 'error' ? 'bg-[#c94a77]' : 'bg-[#7c3f8c]'
                            }`}
                            style={{ width: `${item.status === 'done' ? 100 : item.percent}%` }}
                          />
                        </div>
                        {item.error && <p className="text-xs text-[#9b2f58] mt-1">{item.error}</p>}
                      </div>
                    ))}
                  </div>
                )}

                <input
                  type="url"
                  value={draft.imageUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, imageUrl: e.target.value }))}
                  placeholder="veya HTTPS fotoğraf adresi yapıştırın..."
                  className="mt-3 w-full min-h-[44px] px-4 rounded-xl bg-[#faf5fc] border border-[#e3d2ec] text-sm text-[#3a2849]"
                />
              </div>

              <div>
                <label htmlFor="photo-title" className="block text-sm font-medium text-[#4a355b] mb-1.5">
                  Başlık
                </label>
                <input
                  id="photo-title"
                  type="text"
                  required
                  maxLength={120}
                  value={draft.title}
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="Örn. Bahçede Güzel Bir Gün"
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849]"
                />
              </div>

              <div>
                <label htmlFor="photo-date" className="block text-sm font-medium text-[#4a355b] mb-1.5">
                  Tarih
                </label>
                <input
                  id="photo-date"
                  type="date"
                  required
                  value={draft.date}
                  onChange={(e) => setDraft((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849] tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="photo-desc" className="block text-sm font-medium text-[#4a355b] mb-1.5">
                  Açıklama
                </label>
                <textarea
                  id="photo-desc"
                  rows={3}
                  maxLength={1200}
                  value={draft.description}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Bu özel günden güzel bir not..."
                  className="w-full p-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849] resize-y"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[48px] px-6 py-2.5 rounded-full bg-[#f6eefb] text-[#3a2849] font-medium hover:bg-[#eadbf2] cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={saving || isUploadingAny}
                  className="min-h-[48px] px-7 py-2.5 rounded-full bg-[#7c3f8c] text-white font-semibold hover:bg-[#632f71] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Kaydediliyor...' : draft.id ? 'Değişiklikleri Kaydet' : 'Albüme Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Yetkisiz işlem uyarısı ve yönetici doğrulama penceresi (Albümü engellemez) */}
      {adminPromptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2c1c38]/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-[30px] max-w-md w-full p-7 sm:p-8 text-center shadow-[0_20px_60px_rgba(58,40,73,0.2)] animate-page-enter">
            <div className="w-14 h-14 rounded-2xl bg-[#f4e8fa] text-[#7c3f8c] flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h3 className="font-display text-2xl font-semibold text-[#3a2849] mb-2">
              Yönetici Onayı Gerekiyor
            </h3>
            <p className="text-[15px] leading-relaxed text-[#6c577b] mb-6">
              Albümdeki fotoğrafları herkes görüntüleyebilir; ancak yeni fotoğraf ekleme, düzenleme ve silme işlemleri güvenliğiniz için yalnızca yetkili yönetici hesabıyla yapılabilir.
            </p>
            {authError && (
              <p className="mb-4 rounded-xl bg-[#fdecf3] p-3 text-sm text-[#8f2e52]">{authError}</p>
            )}
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleGoogleAdminAuth}
                disabled={authBusy}
                className="min-h-[50px] w-full px-6 py-2.5 rounded-full bg-[#7c3f8c] text-white font-semibold hover:bg-[#632f71] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {authBusy ? 'Doğrulanıyor...' : 'Google ile Yönetici Doğrulaması Yap'}
              </button>
              <button
                type="button"
                onClick={() => setAdminPromptOpen(false)}
                className="min-h-[46px] w-full px-6 py-2 rounded-full bg-[#f6eefb] text-[#4a355b] font-medium hover:bg-[#ebd9f6] transition-colors cursor-pointer"
              >
                Albüme Dön
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Büyük Fotoğraf Görüntüleyici (Lightbox) */}
      {activePhoto && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-[#21152b]/92 backdrop-blur-sm flex flex-col justify-center items-center p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Kapat"
            className="absolute top-4 right-4 min-h-[48px] min-w-[48px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>

          {sortedPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((lightboxIdx - 1 + sortedPhotos.length) % sortedPhotos.length)
                }
                aria-label="Önceki fotoğraf"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 min-h-[52px] min-w-[52px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIdx((lightboxIdx + 1) % sortedPhotos.length)}
                aria-label="Sonraki fotoğraf"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 min-h-[52px] min-w-[52px] rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div className="max-w-4xl w-full flex flex-col items-center">
            <img
              src={activePhoto.imageUrl}
              alt={activePhoto.title}
              referrerPolicy="no-referrer"
              className="max-h-[68vh] w-auto rounded-2xl object-contain shadow-2xl mb-5"
            />
            <div className="text-center text-white max-w-2xl px-4">
              <p className="text-xs font-medium text-[#e4ccef] mb-1 tabular-nums">
                {formatTurkishDate(activePhoto.date)}
                <span className="mx-2">·</span>
                {lightboxIdx + 1} / {sortedPhotos.length}
              </p>
              <h3 className="font-display text-2xl font-semibold mb-1.5">{activePhoto.title}</h3>
              {activePhoto.description && (
                <p className="text-[15px] text-[#f3e9f9] leading-relaxed">
                  {activePhoto.description}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Anıyı silmek istiyor musunuz?"
        description={`"${pendingDelete?.title ?? ''}" başlıklı fotoğraf albümden kalıcı olarak silinecektir.`}
        confirmLabel="Evet, Sil"
        destructive
        busy={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
