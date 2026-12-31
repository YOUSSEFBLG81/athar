import React, { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface PinGateModalProps {
  roleLabel: string;
  expectedPin: string;
  onSuccess: () => void;
  onClose: () => void;
}

export const PinGateModal: React.FC<PinGateModalProps> = ({
  roleLabel,
  expectedPin,
  onSuccess,
  onClose,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === expectedPin) {
      onSuccess();
    } else {
      setError('Code PIN incorrect.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[#2F2A24] bg-[#181614] p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark size="sm" />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
                Accès {roleLabel}
              </h3>
              <p className="text-xs text-[#9E9384]">Saisissez votre code PIN</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] hover:text-[#F7F1E8] cursor-pointer"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9384]" />
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError('');
              }}
              placeholder="Code PIN"
              className="min-h-[44px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] pl-10 pr-4 text-center font-mono text-lg tracking-widest text-[#F7F1E8] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-[#9E9384] focus:border-[#D4A36A] focus:outline-none"
            />
          </div>

          {error && <p className="text-center text-xs text-[#E6A26C]">{error}</p>}

          <div className="flex items-center justify-between text-xs text-[#9E9384]">
            <span>Code par défaut : {expectedPin}</span>
            <button
              type="button"
              onClick={() => setPin(expectedPin)}
              className="font-medium text-[#D4A36A] hover:text-[#E6C394] cursor-pointer"
            >
              Pré-remplir
            </button>
          </div>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-lg bg-[#D4A36A] px-4 py-2 text-sm font-semibold text-[#121110] transition-colors hover:bg-[#E6C394] cursor-pointer"
          >
            Ouvrir l’espace {roleLabel}
          </button>
        </form>
      </div>
    </div>
  );
};
