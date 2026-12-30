export type CoverTheme = 'forest' | 'meadow' | 'sky' | 'night' | 'party' | 'castle';

export type StoryCategory = 'blippi' | 'peppa' | 'masal';

export type RouteView = 'home' | 'stories' | 'album' | 'admin';

export interface StoryPage {
  id: string;
  storyId: string;
  pageNumber: number;
  title: string;
  text: string;
  imageUrl: string;
  illustrationKey: string;
  ownerId?: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface Story {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: StoryCategory;
  coverUrl: string;
  coverTheme: CoverTheme;
  ageRange: string;
  readingMinutes: number;
  published: boolean;
  sortOrder: number;
  pageCount: number;
  ownerId?: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  pages?: StoryPage[];
  isSample?: boolean;
}

export interface FamilyPhoto {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  description: string;
  imageUrl: string;
  storagePath: string;
  ownerId?: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface StoryDraft {
  id?: string;
  title: string;
  subtitle: string;
  description: string;
  category: StoryCategory;
  coverUrl: string;
  coverTheme: CoverTheme;
  ageRange: string;
  readingMinutes: number;
  published: boolean;
  sortOrder: number;
}

export interface StoryPageDraft {
  id?: string;
  pageNumber: number;
  title: string;
  text: string;
  imageUrl: string;
  illustrationKey: string;
}

export interface FamilyPhotoDraft {
  id?: string;
  title: string;
  date: string;
  description: string;
  imageUrl: string;
  storagePath: string;
}
