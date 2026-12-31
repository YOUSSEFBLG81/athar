import React from 'react';
import { Bell, CheckCircle2, AlertTriangle, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';
import type { ToastMessage } from '../store/useAtharStore';

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastHost: React.FC<ToastHostProps> = ({ toasts, onDismiss }) => {
  const isOnline = useOnlineStatus();

  return (
    <>
      {!isOnline && (
        <div className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#D4A36A]/40 bg-[#2B2722] px-3 py-2 text-xs font-medium text-[#E6C394] lg:bottom-4">
          <WifiOff className="h-3.5 w-3.5" />
          <span>Mode hors ligne — Données locales actives</span>
        </div>
      )}

      <div className="pointer-events-none fixed right-4 top-16 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 text-sm shadow-lg ${
              toast.tone === 'forest'
                ? 'border-[#23523B] bg-[#163626] text-[#F7F1E8]'
                : toast.tone === 'alert'
                  ? 'border-[#A97B47] bg-[#2C1F14] text-[#F7F1E8]'
                  : 'border-[#D4A36A]/40 bg-[#1F1D1A] text-[#F7F1E8]'
            }`}
          >
            {toast.tone === 'forest' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C394]" />
            ) : toast.tone === 'alert' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E6C394]" />
            ) : (
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A36A]" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug">{toast.title}</p>
              {toast.body && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#EDE0CF]/80">
                  {toast.body}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#9E9384] hover:text-[#F7F1E8] cursor-pointer"
              aria-label="Fermer la notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
};
