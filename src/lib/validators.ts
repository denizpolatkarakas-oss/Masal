import { CoverTheme, FamilyPhotoDraft, StoryCategory, StoryDraft, StoryPageDraft } from '../types';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const URL_OR_ASSET_PATTERN = /^(|https?:\/\/.*|\/src\/assets\/.*)$/;
export const HTTPS_URL_PATTERN = /^https?:\/\/.*$/;
export const DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const ILLUSTRATION_KEY_PATTERN = /^[a-zA-Z0-9_-]*$/;

export const VALID_COVER_THEMES: CoverTheme[] = [
  'forest',
  'meadow',
  'sky',
  'night',
  'party',
  'castle',
];

export const VALID_CATEGORIES: StoryCategory[] = ['blippi', 'peppa', 'masal'];

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 9);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

export function validateStoryDraft(draft: StoryDraft): string | null {
  const title = draft.title.trim();
  const subtitle = draft.subtitle.trim();
  const description = draft.description.trim();
  const coverUrl = draft.coverUrl.trim();
  const ageRange = draft.ageRange.trim();

  if (title.length < 1 || title.length > 120) {
    return 'Hikâye başlığı 1 ile 120 karakter arasında olmalıdır.';
  }
  if (subtitle.length > 180) {
    return 'Alt başlık en fazla 180 karakter olabilir.';
  }
  if (description.length < 1 || description.length > 600) {
    return 'Kısa açıklama 1 ile 600 karakter arasında olmalıdır.';
  }
  if (!VALID_CATEGORIES.includes(draft.category)) {
    return 'Geçerli bir hikâye kategorisi seçin.';
  }
  if (coverUrl.length > 1200 || !URL_OR_ASSET_PATTERN.test(coverUrl)) {
    return 'Kapak görseli geçerli bir HTTPS/HTTP adresi olmalıdır.';
  }
  if (!VALID_COVER_THEMES.includes(draft.coverTheme)) {
    return 'Geçerli bir hikâye teması seçin.';
  }
  if (ageRange.length < 1 || ageRange.length > 40) {
    return 'Yaş aralığı 1 ile 40 karakter arasında olmalıdır.';
  }
  if (!Number.isInteger(draft.readingMinutes) || draft.readingMinutes < 1 || draft.readingMinutes > 60) {
    return 'Okuma süresi 1 ile 60 dakika arasında bir tam sayı olmalıdır.';
  }
  if (!Number.isInteger(draft.sortOrder) || draft.sortOrder < 0 || draft.sortOrder > 1000) {
    return 'Sıralama değeri 0 ile 1000 arasında bir tam sayı olmalıdır.';
  }
  return null;
}

export function validateStoryPageDraft(page: StoryPageDraft): string | null {
  const title = page.title.trim();
  const text = page.text.trim();
  const imageUrl = page.imageUrl.trim();
  const illustrationKey = page.illustrationKey.trim();

  if (!Number.isInteger(page.pageNumber) || page.pageNumber < 1 || page.pageNumber > 50) {
    return 'Sayfa numarası 1 ile 50 arasında olmalıdır.';
  }
  if (title.length > 120) {
    return 'Sayfa başlığı en fazla 120 karakter olabilir.';
  }
  if (text.length < 1 || text.length > 2500) {
    return 'Sayfa metni 1 ile 2500 karakter arasında olmalıdır.';
  }
  if (imageUrl.length > 1200 || !URL_OR_ASSET_PATTERN.test(imageUrl)) {
    return 'Sayfa görseli geçerli bir adres olmalıdır.';
  }
  if (illustrationKey.length > 80 || !ILLUSTRATION_KEY_PATTERN.test(illustrationKey)) {
    return 'Görsel sahne anahtarı geçersiz karakter içeriyor.';
  }
  return null;
}

export function validateFamilyPhotoDraft(draft: FamilyPhotoDraft): string | null {
  const title = draft.title.trim();
  const date = draft.date.trim();
  const description = draft.description.trim();
  const imageUrl = draft.imageUrl.trim();
  const storagePath = draft.storagePath.trim();

  if (title.length < 1 || title.length > 120) {
    return 'Fotoğraf başlığı 1 ile 120 karakter arasında olmalıdır.';
  }
  if (!DATE_PATTERN.test(date)) {
    return 'Lütfen geçerli bir tarih seçin.';
  }
  if (description.length > 1200) {
    return 'Açıklama en fazla 1200 karakter olabilir.';
  }
  if (imageUrl.length < 8 || imageUrl.length > 1200 || !HTTPS_URL_PATTERN.test(imageUrl)) {
    return 'Lütfen bir fotoğraf yükleyin veya geçerli bir HTTPS fotoğraf adresi girin.';
  }
  if (storagePath.length > 400) {
    return 'Depolama yolu sınırı aşıldı.';
  }
  return null;
}
