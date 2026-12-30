import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import {
  deleteObject,
  getDownloadURL,
  getStorage,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { FirestoreErrorInfo, OperationType } from '../types';

export const SUPER_ADMIN_EMAIL = 'denizpolatkarakas@gmail.com';

const app = initializeApp(firebaseConfig);

// CRITICAL: Pass firestoreDatabaseId explicitly for Enterprise Firestore instance
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

let connectionChecked = false;
export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firebase yapılandırması kontrol edilmeli: istemci çevrimdışı.');
    }
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaExceededError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = error.message.toLowerCase();
  return msg.includes('quota exceeded') || msg.includes('resource-exhausted');
}

export function getFriendlyErrorMessage(error: unknown): string {
  if (isQuotaExceededError(error)) {
    return 'Günlük veritabanı kullanım sınırına ulaşıldı. Kota gece yarısı (Pasifik saati) yenilenir.';
  }
  if (error instanceof Error) {
    try {
      const parsed = JSON.parse(error.message) as FirestoreErrorInfo;
      if (parsed.error?.includes('Missing or insufficient permissions')) {
        return 'Bu işlem için yetkiniz bulunmuyor. Lütfen yetkili yönetici hesabınızla giriş yaptığınızdan emin olun.';
      }
      if (parsed.error) return parsed.error;
    } catch {
      // düz hata metni
    }
    if (error.message.includes('auth/popup-closed-by-user')) {
      return 'Giriş penceresi kapatıldı. Lütfen tekrar deneyin.';
    }
    if (error.message.includes('auth/popup-blocked')) {
      return 'Tarayıcı giriş penceresini engelledi. Lütfen açılır pencerelere izin verin.';
    }
    if (error.message.includes('auth/invalid-credential') || error.message.includes('auth/wrong-password')) {
      return 'E-posta veya şifre hatalı görünüyor. Lütfen bilgilerinizi kontrol edin.';
    }
    if (error.message.includes('auth/user-not-found')) {
      return 'Bu e-posta adresine kayıtlı bir yönetici hesabı bulunamadı.';
    }
    if (error.message.includes('auth/operation-not-allowed')) {
      return 'E-posta/şifre girişi Firebase Console üzerinden henüz etkinleştirilmemiş. Lütfen Google ile giriş yapın veya Firebase Console > Authentication > Sign-in method bölümünden E-posta/Şifre seçeneğini açın.';
    }
    if (error.message.includes('auth/unauthorized-domain')) {
      return 'Bu alan adı Firebase Authentication yetkili alan adları listesinde bulunmuyor.';
    }
    if (error.message.includes('storage/unauthorized')) {
      return 'Dosya yükleme yetkisi reddedildi. Firebase Storage güvenlik kurallarını (storage.rules) Firebase Console üzerinden yayınladığınızdan emin olun.';
    }
    if (error.message.includes('storage/bucket-not-found') || error.message.includes('storage/no-default-bucket')) {
      return 'Firebase Storage henüz etkinleştirilmemiş. Görsel adresini (HTTPS URL) doğrudan yapıştırarak ekleyebilir veya Firebase Console üzerinden Storage hizmetini başlatabilirsiniz.';
    }
    if (error.message.includes('storage/retry-limit-exceeded')) {
      return 'Yükleme zaman aşımına uğradı. Lütfen internet bağlantınızı kontrol edip tekrar deneyin.';
    }
    return error.message;
  }
  return 'Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.';
}

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'gorsel.jpg';
}

export interface UploadResult {
  downloadUrl: string;
  storagePath: string;
}

export function uploadImageWithProgress(
  file: File,
  folder: 'stories' | 'familyPhotos',
  onProgress?: (percent: number) => void,
): Promise<UploadResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Lütfen yalnızca resim dosyası (JPG, PNG, WebP) seçin.'));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      reject(new Error('Dosya boyutu 10 MB sınırını aşamaz.'));
      return;
    }

    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${sanitizeFileName(file.name)}`;
    const storagePath = `${folder}/${uniqueName}`;
    const storageRef = ref(storage, storagePath);

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type,
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const percent = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          onProgress?.(percent);
        }
      },
      (error) => {
        reject(error);
      },
      async () => {
        try {
          const downloadUrl = await getDownloadURL(task.snapshot.ref);
          resolve({ downloadUrl, storagePath });
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

export async function deleteStorageFile(storagePath: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (err) {
    // Dosya önceden silinmişse veya yoksa işlemi engelleme
    console.warn('Depolama dosyası silinirken uyarı:', err);
  }
}
