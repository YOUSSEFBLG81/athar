import React, { useState } from 'react';
import { Download, MonitorSmartphone, Share, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BrandMark } from './BrandMark';

interface PWAInstallButtonProps {
  compact?: boolean;
  label?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  label = "Installer l'app",
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#D4A36A]/50 bg-[#D4A36A] font-semibold text-[#121110] transition-colors hover:bg-[#E6C394] whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'min-h-[40px] px-3 py-1.5 text-xs' : 'min-h-[44px] px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{compact ? 'Installer' : label}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Installer Athar Café"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 text-[#EDE0CF]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandMark size="md" />
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
                    Installer Athar Café
                  </h3>
                  <p className="text-xs text-[#9E9384]">Android · iOS · Ordinateur</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] transition-colors hover:text-[#F7F1E8] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#EDE0CF]/90">
              {isIOS ? (
                <div className="space-y-3 rounded-xl border border-[#2F2A24] bg-[#211E1A] p-4">
                  <p className="font-semibold text-[#E6C394]">Sur iPhone / iPad (Safari)</p>
                  <div className="flex items-start gap-3 text-xs text-[#EDE0CF]/85">
                    <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A36A]" />
                    <span>1. Appuyez sur le bouton Partager en bas de Safari.</span>
                  </div>
                  <div className="flex items-start gap-3 text-xs text-[#EDE0CF]/85">
                    <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-[#D4A36A]" />
                    <span>2. Faites défiler et choisissez « Sur l’écran d’accueil ».</span>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-2 rounded-xl border border-[#2F2A24] bg-[#211E1A] p-4">
                    <p className="flex items-center gap-2 font-semibold text-[#E6C394]">
                      <MonitorSmartphone className="h-4 w-4" />
                      Android &amp; Ordinateur (Chrome / Edge)
                    </p>
                    <p className="text-xs text-[#EDE0CF]/85">
                      Ouvrez le menu du navigateur (⋮) puis appuyez sur « Installer l’application » ou « Ajouter à l’écran d’accueil ».
                    </p>
                  </div>
                  <div className="space-y-2 rounded-xl border border-[#2F2A24] bg-[#211E1A] p-4">
                    <p className="flex items-center gap-2 font-semibold text-[#E6C394]">
                      <Share className="h-4 w-4" />
                      iPhone / iPad (Safari)
                    </p>
                    <p className="text-xs text-[#EDE0CF]/85">
                      Appuyez sur Partager puis « Sur l’écran d’accueil » pour utiliser Athar Café comme une vraie application iOS.
                    </p>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-lg bg-[#D4A36A] px-4 py-2 text-sm font-semibold text-[#121110] transition-colors hover:bg-[#E6C394] cursor-pointer"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
