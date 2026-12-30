import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let msg = 'Beklenmeyen bir sorun oluştu. Sayfayı yenileyerek tekrar deneyebilirsiniz.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        msg = parsed.error.includes('Missing or insufficient permissions')
          ? 'Bu içeriğe erişim yetkiniz bulunmuyor. Lütfen yönetici hesabınızla giriş yapın.'
          : parsed.error;
      }
    } catch {
      if (error.message && error.message.length < 220) {
        msg = error.message;
      }
    }
    return { hasError: true, message: msg };
  }

  componentDidCatch(error: Error) {
    console.error('Uygulama hatası:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen story-ambient-bg flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white rounded-3xl p-8 text-center shadow-[0_12px_40px_rgba(124,63,140,0.08)]">
            <h1 className="font-display text-2xl font-semibold text-[#3a2849] mb-3">
              Küçük bir aksaklık oldu
            </h1>
            <p className="text-[15px] leading-relaxed text-[#6c577b] mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-full bg-[#7c3f8c] text-white font-medium hover:bg-[#632f71] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Sayfayı Yenile
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
