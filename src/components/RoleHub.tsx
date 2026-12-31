import React from 'react';
import {
  ArrowRight,
  Coffee,
  QrCode,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface RoleHubProps {
  onSelectRole: (role: UserRole) => void;
  onSimulatePassageQR: () => void;
  activeOrdersCount: number;
  inactiveClientsCount: number;
  newProductsCount: number;
}

export const RoleHub: React.FC<RoleHubProps> = ({
  onSelectRole,
  onSimulatePassageQR,
  activeOrdersCount,
  inactiveClientsCount,
  newProductsCount,
}) => {
  return (
    <div className="min-h-dvh bg-[#121110] text-[#EDE0CF]">
      {/* Top Bar — 3 clean zones */}
      <header className="sticky top-0 z-30 border-b border-[#2F2A24] bg-[#121110]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onSelectRole('hub')}
            className="font-display text-lg font-semibold tracking-tight text-[#E6C394] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Athar Café
          </button>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#9E9384] md:flex">
            <button
              type="button"
              onClick={() => onSelectRole('client')}
              className="transition-colors hover:text-[#F7F1E8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Client
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('barista')}
              className="transition-colors hover:text-[#F7F1E8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Barista
            </button>
            <button
              type="button"
              onClick={() => onSelectRole('admin')}
              className="transition-colors hover:text-[#F7F1E8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Administration
            </button>
            <button
              type="button"
              onClick={onSimulatePassageQR}
              className="transition-colors hover:text-[#F7F1E8] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Tester QR
            </button>
          </nav>

          <div className="shrink-0">
            <PWAInstallButton compact />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Hero 2-column balanced split */}
        <section className="grid items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-8 rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 sm:p-8 lg:col-span-6 lg:p-10">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wide text-[#D4A36A]">
                Android · iOS · Ordinateur
              </p>

              <div className="space-y-3">
                <h1 className="font-display text-4xl font-semibold leading-[1.12] text-[#F7F1E8] text-balance sm:text-5xl">
                  Votre coffee shop, fidèle à chaque tasse.
                </h1>
                <p
                  className="font-arabic text-xl font-semibold text-[#D4A36A]"
                  dir="rtl"
                >
                  أثر كافيه — قهوتك تخلي أثر ...
                </p>
              </div>

              <p className="max-w-lg text-sm leading-relaxed text-[#9E9384] sm:text-base">
                Pilotez les ventes et achats, préparez les commandes au comptoir,
                fédérez vos clients avec les QR codes, abonnements, cartes de
                fidélité et rappels automatiques.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onSelectRole('client')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4A36A] px-5 py-2.5 text-sm font-semibold text-[#121110] transition-colors hover:bg-[#E6C394] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ouvrir l’espace Client
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onSimulatePassageQR}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#2F2A24] bg-[#211E1A] px-4 py-2.5 text-sm font-medium text-[#EDE0CF] transition-colors hover:border-[#D4A36A]/50 hover:text-[#F7F1E8] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <QrCode className="h-4 w-4 text-[#D4A36A]" />
                Simuler un scan QR
              </button>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-[#2F2A24] bg-[#181614] lg:col-span-6">
            <img
              src="/athar-storefront.jpg"
              alt="Façade Athar Café — أثر كافيه"
              referrerPolicy="no-referrer"
              className="h-72 w-full object-cover sm:h-96 lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#121110]/90 via-[#121110]/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
              <div>
                <p className="font-arabic text-base font-semibold text-[#F7F1E8]">
                  قهوة · مخبوزات · مشروبات متنوعة
                </p>
                <p className="text-xs text-[#EDE0CF]/80">
                  Expérience mobile &amp; comptoir synchronisée
                </p>
              </div>
              <div className="hidden items-center gap-1.5 sm:flex">
                <img
                  src="/athar-badge-noir.png"
                  alt="Emblème noir Athar"
                  className="h-10 w-10 rounded-full border border-[#D4A36A]/40 object-cover"
                />
                <img
                  src="/athar-badge-cream.png"
                  alt="Emblème crème Athar"
                  className="h-10 w-10 rounded-full border border-[#D4A36A]/40 object-cover"
                />
                <img
                  src="/athar-badge-forest.png"
                  alt="Emblème vert Athar"
                  className="h-10 w-10 rounded-full border border-[#D4A36A]/40 object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Three dedicated spaces */}
        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
              Choisir un espace
            </h2>
            <p className="text-xs text-[#9E9384]">
              Admin PIN : <span className="font-mono text-[#D4A36A]">1234</span>
              {' · '}
              Barista PIN : <span className="font-mono text-[#D4A36A]">2026</span>
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {/* Admin Card */}
            <button
              type="button"
              onClick={() => onSelectRole('admin')}
              className="group flex flex-col justify-between gap-6 rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 text-left transition-colors hover:border-[#D4A36A]/55 hover:bg-[#1E1B18] cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4A36A]/35 bg-[#211E1A] text-[#D4A36A]">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[#9E9384]">
                    Direction · {inactiveClientsCount} client
                    {inactiveClientsCount > 1 ? 's' : ''} à relancer
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                    Espace Admin
                  </h3>
                  <p className="text-sm leading-relaxed text-[#9E9384]">
                    Modifiez le menu et les prix, suivez achats, ventes, marges,
                    abonnements, QR codes et notifications clients.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#D4A36A] transition-transform group-hover:translate-x-1">
                Gérer la boutique
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>

            {/* Barista Card */}
            <button
              type="button"
              onClick={() => onSelectRole('barista')}
              className="group flex flex-col justify-between gap-6 rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 text-left transition-colors hover:border-[#D4A36A]/55 hover:bg-[#1E1B18] cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#23523B] bg-[#163626] text-[#E6C394]">
                  <Coffee className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[#9E9384]">
                    Comptoir · {activeOrdersCount} commande
                    {activeOrdersCount > 1 ? 's' : ''} en cours
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                    Espace Barista
                  </h3>
                  <p className="text-sm leading-relaxed text-[#9E9384]">
                    Caisse tactile rapide, file de préparation, validation des
                    QR fidélité et décompte des abonnements.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#D4A36A] transition-transform group-hover:translate-x-1">
                Ouvrir la caisse
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>

            {/* Client Card */}
            <button
              type="button"
              onClick={() => onSelectRole('client')}
              className="group flex flex-col justify-between gap-6 rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 text-left transition-colors hover:border-[#D4A36A]/55 hover:bg-[#1E1B18] cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4A36A]/35 bg-[#EDE0CF] text-[#141311]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[#9E9384]">
                    Mobile · {newProductsCount} nouveauté
                    {newProductsCount > 1 ? 's' : ''} à découvrir
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                    Espace Client
                  </h3>
                  <p className="text-sm leading-relaxed text-[#9E9384]">
                    Carte fidélité QR, nouveautés, commande express, gestion
                    d’abonnement et centre de notifications.
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#D4A36A] transition-transform group-hover:translate-x-1">
                Accéder à mon compte
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>
          </div>
        </section>

        {/* Interior counter strip */}
        <section className="mt-10 grid items-center gap-6 overflow-hidden rounded-2xl border border-[#2F2A24] bg-[#181614] md:grid-cols-12">
          <div className="md:col-span-5">
            <img
              src="/athar-counter.jpg"
              alt="Comptoir Athar Café avec machine espresso et viennoiseries"
              referrerPolicy="no-referrer"
              className="h-56 w-full object-cover md:h-full"
            />
          </div>
          <div className="space-y-4 p-6 md:col-span-7 md:p-8">
            <p className="text-xs text-[#D4A36A]">Charte Athar Café préservée</p>
            <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
              Conçue pour le comptoir, la salle et la poche de chaque client
            </h2>
            <p className="text-sm leading-relaxed text-[#9E9384]">
              Toutes les modifications effectuées depuis l’espace Admin (prix,
              nouveaux produits, abonnements, campagnes QR) sont immédiatement
              visibles côté Barista et Client.
            </p>
            <div className="flex flex-wrap gap-6 pt-1 text-xs text-[#EDE0CF]/85">
              <span>Café · 20 à 29 DH</span>
              <span>Boissons · 10 à 32 DH</span>
              <span>Pâtisseries · 14 à 28 DH</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-[#2F2A24] py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#9E9384] sm:px-6 lg:px-8">
          <span>© {new Date().getFullYear()} Athar Café — أثر كافيه</span>
          <span>Installable sur Android, iOS et ordinateur</span>
        </div>
      </footer>
    </div>
  );
};
