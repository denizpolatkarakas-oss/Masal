import React, { useState } from 'react';
import { Lock, LogOut, Mail, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getFriendlyErrorMessage } from '../lib/firebase';
import { BrandLogo } from './BrandLogo';

interface AuthGateProps {
  title: string;
  description: string;
}

export function AuthGate({ title, description }: AuthGateProps) {
  const { user, isAdmin, checkingAdmin, signInWithGoogle, signInWithEmail, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(getFriendlyErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (checkingAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-[32px] p-10 shadow-[0_14px_45px_rgba(124,63,140,0.08)]">
          <p className="font-display text-xl text-[#5c456e]">Yetki kontrol ediliyor...</p>
        </div>
      </div>
    );
  }

  // Giriş yapılmış ancak yetkili yönetici değil
  if (user && !isAdmin) {
    return (
      <section className="max-w-lg mx-auto px-4 py-14 sm:py-20 animate-page-enter">
        <div className="bg-white rounded-[32px] p-8 sm:p-10 text-center shadow-[0_14px_48px_rgba(124,63,140,0.09)]">
          <div className="w-16 h-16 rounded-2xl bg-[#fdecf3] text-[#b83f6c] flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#3a2849] mb-3">
            Bu alan yalnızca yöneticiye açık
          </h1>
          <p className="text-[15px] leading-relaxed text-[#6c577b] mb-6">
            Şu anda <span className="font-medium text-[#3a2849]">{user.email || 'misafir'}</span> hesabı ile giriş yaptınız.
            {!user.emailVerified
              ? ' E-posta adresiniz henüz doğrulanmadığı için bu alana erişilemiyor.'
              : ' Bu bölüm sadece yetkili aile yöneticisinin erişimine açıktır.'}
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="min-h-[50px] px-7 py-3 rounded-full bg-[#7c3f8c] text-white font-medium hover:bg-[#632f71] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Çıkış Yap ve Farklı Hesapla Giriş Yap</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-lg mx-auto px-4 py-12 sm:py-16 animate-page-enter">
      <div className="bg-white rounded-[32px] p-7 sm:p-10 shadow-[0_16px_52px_rgba(124,63,140,0.1)]">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-4 relative">
            <BrandLogo size={54} />
            <span className="w-7 h-7 rounded-full bg-[#7c3f8c] text-white flex items-center justify-center absolute -bottom-1 -right-1 shadow-sm">
              <Lock className="w-3.5 h-3.5" />
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#3a2849] mb-2">
            {title}
          </h1>
          <p className="text-[15px] leading-relaxed text-[#6c577b] max-w-sm">
            {description}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-2xl bg-[#fdecf3] p-4 text-[14px] leading-relaxed text-[#8f2e52]"
          >
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={busy}
          className="w-full min-h-[54px] px-6 py-3 rounded-full bg-[#7c3f8c] text-white text-[16px] font-medium hover:bg-[#632f71] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-3 shadow-[0_8px_22px_rgba(124,63,140,0.18)]"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#ffffff"
              d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
            />
          </svg>
          <span>{busy ? 'Bağlanıyor...' : 'Google ile Yönetici Girişi'}</span>
        </button>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#eadcf1]" />
          <span className="text-xs font-medium text-[#7e6a8d]">veya e-posta ile</span>
          <div className="h-px flex-1 bg-[#eadcf1]" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-sm font-medium text-[#4a355b] mb-1.5">
              E-posta adresi
            </label>
            <input
              id="admin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@eposta.com"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849] placeholder:text-[#9c89ab] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-medium text-[#4a355b] mb-1.5">
              Şifre
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#faf5fc] border border-[#e3d2ec] text-[#3a2849] placeholder:text-[#9c89ab] focus:bg-white transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[50px] px-6 py-2.5 rounded-full bg-[#f4e8fa] text-[#5e2f70] font-semibold hover:bg-[#e9d5f5] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Mail className="w-4 h-4" />
            <span>E-posta ve Şifre ile Giriş</span>
          </button>
        </form>
      </div>
    </section>
  );
}
