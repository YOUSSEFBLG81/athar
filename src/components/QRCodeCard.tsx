import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

interface QRCodeCardProps {
  value: string;
  size?: number;
  label?: string;
  sublabel?: string;
  theme?: 'cream' | 'noir';
  allowDownload?: boolean;
  downloadName?: string;
}

export const QRCodeCard: React.FC<QRCodeCardProps> = ({
  value,
  size = 180,
  label,
  sublabel,
  theme = 'cream',
  allowDownload = false,
  downloadName = 'athar-cafe-qr.png',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setError(false);
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      color:
        theme === 'cream'
          ? { dark: '#141311', light: '#F7F1E8' }
          : { dark: '#E6C394', light: '#141311' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [value, size, theme]);

  const handleDownloadPoster = async () => {
    if (!dataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background espresso noir
    ctx.fillStyle = '#141311';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle gold frame
    ctx.strokeStyle = '#D4A36A';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, canvas.width - 72, canvas.height - 72);

    // Header text
    ctx.fillStyle = '#E6C394';
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATHAR CAFÉ', canvas.width / 2, 128);

    ctx.fillStyle = '#EDE0CF';
    ctx.font = '24px sans-serif';
    ctx.fillText(label || 'Scannez pour découvrir', canvas.width / 2, 178);

    // QR box
    const qrImg = new Image();
    qrImg.onload = () => {
      const boxSize = 460;
      const x = (canvas.width - boxSize) / 2;
      const y = 230;
      ctx.fillStyle = '#F7F1E8';
      ctx.fillRect(x - 16, y - 16, boxSize + 32, boxSize + 32);
      ctx.drawImage(qrImg, x, y, boxSize, boxSize);

      if (sublabel) {
        ctx.fillStyle = '#D4A36A';
        ctx.font = '22px sans-serif';
        ctx.fillText(sublabel, canvas.width / 2, 770);
      }

      ctx.fillStyle = '#9E9384';
      ctx.font = '20px sans-serif';
      ctx.fillText('قهوتك تخلي أثر ...', canvas.width / 2, 832);

      const link = document.createElement('a');
      link.download = downloadName;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    qrImg.src = dataUrl;
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`flex items-center justify-center rounded-xl p-2.5 ${
          theme === 'cream'
            ? 'bg-[#F7F1E8] border border-[#D4A36A]/40'
            : 'bg-[#141311] border border-[#D4A36A]/50'
        }`}
        style={{ width: size + 20, height: size + 20 }}
      >
        {error ? (
          <p className="text-center text-xs text-[#9E9384] px-2">QR indisponible</p>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt={label || 'QR Code Athar Café'}
            width={size}
            height={size}
            className="h-full w-full rounded-md"
          />
        ) : (
          <div className="h-full w-full rounded-md bg-[#EDE0CF]/20" />
        )}
      </div>

      {allowDownload && dataUrl && (
        <button
          type="button"
          onClick={handleDownloadPoster}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4A36A]/40 bg-[#211E1A] px-3.5 py-2 text-xs font-medium text-[#E6C394] transition-colors hover:bg-[#2B2722] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Télécharger l'affiche PNG
        </button>
      )}
    </div>
  );
};
