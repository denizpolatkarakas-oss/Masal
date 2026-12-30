import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_STORIES } from '../data/defaultStories';
import {
  FamilyPhoto,
  FamilyPhotoDraft,
  OperationType,
  Story,
  StoryCategory,
  StoryDraft,
  StoryPage,
  StoryPageDraft,
} from '../types';
import { auth, db, deleteStorageFile, handleFirestoreError } from './firebase';
import {
  makeSafeId,
  validateFamilyPhotoDraft,
  validateStoryDraft,
  validateStoryPageDraft,
} from './validators';

function toDate(val: unknown): Date | null {
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return null;
}

function mapStory(id: string, data: Record<string, unknown>): Story {
  const rawCat = String(data.category ?? 'masal');
  const category: StoryCategory =
    rawCat === 'blippi' || rawCat === 'peppa' || rawCat === 'masal' ? rawCat : 'masal';

  return {
    id,
    title: String(data.title ?? ''),
    subtitle: String(data.subtitle ?? ''),
    description: String(data.description ?? ''),
    category,
    coverUrl: String(data.coverUrl ?? ''),
    coverTheme: (data.coverTheme as Story['coverTheme']) ?? 'forest',
    ageRange: String(data.ageRange ?? '2-6 yaş'),
    readingMinutes: Number(data.readingMinutes ?? 5),
    published: Boolean(data.published),
    sortOrder: Number(data.sortOrder ?? 0),
    pageCount: Number(data.pageCount ?? 0),
    ownerId: data.ownerId ? String(data.ownerId) : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapPage(id: string, data: Record<string, unknown>): StoryPage {
  return {
    id,
    storyId: String(data.storyId ?? ''),
    pageNumber: Number(data.pageNumber ?? 1),
    title: String(data.title ?? ''),
    text: String(data.text ?? ''),
    imageUrl: String(data.imageUrl ?? ''),
    illustrationKey: String(data.illustrationKey ?? ''),
    ownerId: data.ownerId ? String(data.ownerId) : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapFamilyPhoto(id: string, data: Record<string, unknown>): FamilyPhoto {
  return {
    id,
    title: String(data.title ?? ''),
    date: String(data.date ?? ''),
    description: String(data.description ?? ''),
    imageUrl: String(data.imageUrl ?? ''),
    storagePath: String(data.storagePath ?? ''),
    ownerId: data.ownerId ? String(data.ownerId) : undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchPublishedStories(): Promise<Story[]> {
  const path = 'stories';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(60),
    );
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapStory(d.id, d.data()));
    return list.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, 'tr'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllStoriesForAdmin(): Promise<Story[]> {
  const path = 'stories';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => mapStory(d.id, d.data()));
    return list.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, 'tr'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchStoryPages(storyId: string): Promise<StoryPage[]> {
  const path = `stories/${storyId}/pages`;
  try {
    const q = query(collection(db, path), orderBy('pageNumber', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapPage(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStoryWithPages(
  draft: StoryDraft,
  pageDrafts: StoryPageDraft[],
  existingPageIds: string[] = [],
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('İşlem yapmak için yönetici girişi yapmalısınız.');

  const storyErr = validateStoryDraft(draft);
  if (storyErr) throw new Error(storyErr);

  const normalizedPages = pageDrafts
    .slice(0, 50)
    .map((p, idx) => ({
      ...p,
      pageNumber: idx + 1,
      title: p.title.trim(),
      text: p.text.trim(),
      imageUrl: p.imageUrl.trim(),
      illustrationKey: p.illustrationKey.trim(),
    }));

  for (const p of normalizedPages) {
    const pageErr = validateStoryPageDraft(p);
    if (pageErr) throw new Error(`${p.pageNumber}. sayfa: ${pageErr}`);
  }

  const isEditing = Boolean(draft.id);
  const storyId = draft.id || makeSafeId('hikaye');
  const storyRef = doc(db, 'stories', storyId);

  try {
    const batch = writeBatch(db);
    if (isEditing) {
      batch.update(storyRef, {
        title: draft.title.trim(),
        subtitle: draft.subtitle.trim(),
        description: draft.description.trim(),
        category: draft.category,
        coverUrl: draft.coverUrl.trim(),
        coverTheme: draft.coverTheme,
        ageRange: draft.ageRange.trim(),
        readingMinutes: Math.round(draft.readingMinutes),
        published: draft.published,
        sortOrder: Math.round(draft.sortOrder),
        pageCount: normalizedPages.length,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(storyRef, {
        title: draft.title.trim(),
        subtitle: draft.subtitle.trim(),
        description: draft.description.trim(),
        category: draft.category,
        coverUrl: draft.coverUrl.trim(),
        coverTheme: draft.coverTheme,
        ageRange: draft.ageRange.trim(),
        readingMinutes: Math.round(draft.readingMinutes),
        published: draft.published,
        sortOrder: Math.round(draft.sortOrder),
        pageCount: normalizedPages.length,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const retainedIds = new Set<string>();
    for (const p of normalizedPages) {
      const isExistingPage = Boolean(p.id && existingPageIds.includes(p.id));
      const pageId = isExistingPage && p.id ? p.id : makeSafeId('sayfa');
      retainedIds.add(pageId);
      const pageRef = doc(db, 'stories', storyId, 'pages', pageId);

      if (isExistingPage) {
        batch.update(pageRef, {
          pageNumber: p.pageNumber,
          title: p.title,
          text: p.text,
          imageUrl: p.imageUrl,
          illustrationKey: p.illustrationKey,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(pageRef, {
          storyId,
          pageNumber: p.pageNumber,
          title: p.title,
          text: p.text,
          imageUrl: p.imageUrl,
          illustrationKey: p.illustrationKey,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    for (const oldId of existingPageIds) {
      if (!retainedIds.has(oldId)) {
        batch.delete(doc(db, 'stories', storyId, 'pages', oldId));
      }
    }

    await batch.commit();
    return storyId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `stories/${storyId}`);
  }
}

export async function toggleStoryPublished(storyId: string, nextPublished: boolean): Promise<void> {
  const path = `stories/${storyId}`;
  try {
    await updateDoc(doc(db, 'stories', storyId), {
      published: nextPublished,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteStoryWithPages(storyId: string): Promise<void> {
  const path = `stories/${storyId}`;
  try {
    const pagesSnap = await getDocs(query(collection(db, `stories/${storyId}/pages`), limit(50)));
    const batch = writeBatch(db);
    for (const pageDoc of pagesSnap.docs) {
      batch.delete(pageDoc.ref);
    }
    batch.delete(doc(db, 'stories', storyId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedDefaultStoriesToFirestore(
  existingStoryIds: string[],
  targetCategory: 'all' | 'blippi' | 'peppa' = 'all',
  onProgress?: (current: number, total: number) => void,
): Promise<number> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Aktarım için yönetici girişi yapmalısınız.');

  const existingSet = new Set(existingStoryIds);
  const toSeed = DEFAULT_STORIES.filter(
    (s) =>
      !existingSet.has(s.id) &&
      (targetCategory === 'all' || s.category === targetCategory),
  );
  if (toSeed.length === 0) return 0;

  let seeded = 0;
  for (const story of toSeed) {
    const storyRef = doc(db, 'stories', story.id);
    const pages = story.pages || [];
    try {
      const batch = writeBatch(db);
      batch.set(storyRef, {
        title: story.title,
        subtitle: story.subtitle,
        description: story.description,
        category: story.category,
        coverUrl: story.coverUrl,
        coverTheme: story.coverTheme,
        ageRange: story.ageRange,
        readingMinutes: story.readingMinutes,
        published: true,
        sortOrder: story.sortOrder,
        pageCount: pages.length,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const page of pages) {
        const pageRef = doc(db, 'stories', story.id, 'pages', page.id);
        batch.set(pageRef, {
          storyId: story.id,
          pageNumber: page.pageNumber,
          title: page.title,
          text: page.text,
          imageUrl: page.imageUrl,
          illustrationKey: page.illustrationKey,
          ownerId: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      seeded += 1;
      onProgress?.(seeded, toSeed.length);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `stories/${story.id}`);
    }
  }
  return seeded;
}

export async function fetchFamilyPhotos(): Promise<FamilyPhoto[]> {
  const path = 'familyPhotos';
  try {
    // Güvenlik kuralı ile uyumlu tarih aralığı filtresi (şifresiz herkese açık okuma)
    const q = query(
      collection(db, path),
      where('date', '>=', '1900-01-01'),
      orderBy('date', 'desc'),
      limit(120),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapFamilyPhoto(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveFamilyPhoto(draft: FamilyPhotoDraft): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Fotoğraf eklemek için yönetici yetkisi gerekiyor.');

  const validationError = validateFamilyPhotoDraft(draft);
  if (validationError) throw new Error(validationError);

  const isEditing = Boolean(draft.id);
  const photoId = draft.id || makeSafeId('ani');
  const path = `familyPhotos/${photoId}`;

  try {
    if (isEditing) {
      await updateDoc(doc(db, 'familyPhotos', photoId), {
        title: draft.title.trim(),
        date: draft.date.trim(),
        description: draft.description.trim(),
        imageUrl: draft.imageUrl.trim(),
        storagePath: draft.storagePath.trim(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'familyPhotos', photoId), {
        title: draft.title.trim(),
        date: draft.date.trim(),
        description: draft.description.trim(),
        imageUrl: draft.imageUrl.trim(),
        storagePath: draft.storagePath.trim(),
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return photoId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFamilyPhoto(photo: FamilyPhoto): Promise<void> {
  const path = `familyPhotos/${photo.id}`;
  try {
    await deleteDoc(doc(db, 'familyPhotos', photo.id));
    if (photo.storagePath) {
      await deleteStorageFile(photo.storagePath);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function formatTurkishDate(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
