import React, { useState } from 'react';
import {
  Bell,
  Plus,
  QrCode,
  RotateCcw,
  Send,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type { AtharStore } from '../../store/useAtharStore';
import type { NotificationKind, QRCampaignType } from '../../types';
import { daysSince } from '../../utils/notifications';
import { QRCodeCard } from '../QRCodeCard';

export const AdminCustomersTab: React.FC<{ store: AtharStore }> = ({ store }) => {
  const { state } = store;
  const [filter, setFilter] = useState<'all' | 'inactive' | 'subscribed'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '' });

  const list = state.customers.filter((c) => {
    if (filter === 'inactive') {
      return daysSince(c.lastVisitAt) >= state.settings.inactivityReminderDays;
    }
    if (filter === 'subscribed') return !!c.subscription?.active;
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    store.addCustomer(form);
    setForm({ name: '', phone: '', email: '' });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
            Clients, Fidélité &amp; Relances
          </h2>
          <p className="text-xs text-[#9E9384]">
            Objectif fidélité : {state.settings.loyaltyTarget} cafés = 1 offert · Seuil rappel : {state.settings.inactivityReminderDays} jours sans achat
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const inactive = state.customers.filter(
                (c) => daysSince(c.lastVisitAt) >= state.settings.inactivityReminderDays
              );
              inactive.forEach((c) => store.remindInactiveCustomer(c.id));
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4A36A]/45 bg-[#211E1A] px-3.5 py-2 text-xs font-medium text-[#E6C394] hover:bg-[#2B2722] whitespace-nowrap cursor-pointer"
          >
            <Bell className="h-3.5 w-3.5" />
            Relancer tous les inactifs
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 py-2 text-xs font-semibold text-[#121110] hover:bg-[#E6C394] whitespace-nowrap cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Nouveau client
          </button>
        </div>
      </div>

      <div className="inline-flex gap-1 rounded-lg border border-[#2F2A24] bg-[#181614] p-1">
        {(
          [
            { id: 'all', label: `Tous (${state.customers.length})` },
            {
              id: 'inactive',
              label: `Inactifs (${
                state.customers.filter(
                  (c) => daysSince(c.lastVisitAt) >= state.settings.inactivityReminderDays
                ).length
              })`,
            },
            {
              id: 'subscribed',
              label: `Abonnés (${
                state.customers.filter((c) => c.subscription?.active).length
              })`,
            },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              filter === t.id
                ? 'bg-[#D4A36A] text-[#121110]'
                : 'text-[#9E9384] hover:text-[#F7F1E8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#2F2A24] bg-[#181614]">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#2F2A24] text-xs font-medium text-[#9E9384]">
              <th className="px-5 py-3">Client</th>
              <th className="px-4 py-3">Code QR</th>
              <th className="px-4 py-3 text-right">Tampons</th>
              <th className="px-4 py-3">Abonnement</th>
              <th className="px-4 py-3">Dernière visite</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2F2A24]">
            {list.map((c) => {
              const absentDays = daysSince(c.lastVisitAt);
              const isInactive = absentDays >= state.settings.inactivityReminderDays;
              const whatsappMsg = encodeURIComponent(
                `Bonjour ${c.name}, votre café Athar (أثر كافيه) vous manque ! Passez aujourd'hui et profitez d'un tampon fidélité bonus.`
              );
              const cleanPhone = c.phone.replace(/[^\d]/g, '');

              return (
                <tr key={c.id} className="hover:bg-[#211E1A]/50">
                  <td className="px-5 py-3.5">
                    <div className="font-medium text-[#F7F1E8]">{c.name}</div>
                    <div className="text-xs text-[#9E9384]">{c.phone}</div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[#D4A36A]">
                    {c.qrCode}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                    <span className="text-[#F7F1E8]">
                      {c.stamps}/{state.settings.loyaltyTarget}
                    </span>
                    {c.freeRewardsAvailable > 0 && (
                      <div className="text-[11px] text-[#7DC499]">
                        {c.freeRewardsAvailable} offert
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    {c.subscription?.active ? (
                      <div>
                        <div className="text-[#EDE0CF]">{c.subscription.planName}</div>
                        <div className="font-mono text-[#D4A36A]">
                          {c.subscription.remainingCredits}/{c.subscription.totalCredits} cafés
                        </div>
                      </div>
                    ) : (
                      <span className="text-[#9E9384]">Sans pass</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs">
                    <span className={isInactive ? 'text-[#E6A26C]' : 'text-[#9E9384]'}>
                      {absentDays === 0 ? "Aujourd'hui" : `Il y a ${absentDays} j`}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => store.addStampByCustomerId(c.id, 1)}
                        className="min-h-[34px] rounded-lg border border-[#2F2A24] bg-[#211E1A] px-2.5 text-xs font-medium text-[#EDE0CF] hover:bg-[#2B2722] cursor-pointer"
                      >
                        +1 tampon
                      </button>
                      <button
                        type="button"
                        onClick={() => store.remindInactiveCustomer(c.id)}
                        className="min-h-[34px] rounded-lg border border-[#D4A36A]/40 bg-[#211E1A] px-2.5 text-xs font-medium text-[#E6C394] hover:bg-[#2B2722] cursor-pointer"
                      >
                        Notifier
                      </button>
                      {cleanPhone && (
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${whatsappMsg}`}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-[34px] inline-flex items-center rounded-lg border border-[#23523B] bg-[#163626] px-2.5 text-xs font-medium text-[#F7F1E8] hover:bg-[#23523B]"
                        >
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                Ajouter un client
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Nom complet
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
              />
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Téléphone (WhatsApp)
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+212 6 ..."
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
              />
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              E-mail
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[42px] rounded-lg border border-[#2F2A24] px-4 text-sm text-[#9E9384] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#D4A36A] px-5 text-sm font-semibold text-[#121110] cursor-pointer"
              >
                Créer carte QR
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminSubscriptionsTab: React.FC<{ store: AtharStore }> = ({ store }) => {
  const { state } = store;
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    nameAr: '',
    description: '',
    price: 350,
    monthlyCredits: 25,
    periodDays: 30,
    perksText: '25 cafés au choix\nRetrait prioritaire QR',
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    store.addPlan({
      name: form.name.trim(),
      nameAr: form.nameAr.trim(),
      description: form.description.trim() || 'Formule mensuelle Athar Café.',
      price: Number(form.price),
      monthlyCredits: Number(form.monthlyCredits),
      periodDays: Number(form.periodDays),
      perks: form.perksText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      active: true,
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
            Formules d’abonnement
          </h2>
          <p className="text-xs text-[#9E9384]">
            Les clients peuvent souscrire directement depuis l’application mobile
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 py-2 text-xs font-semibold text-[#121110] hover:bg-[#E6C394] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Nouvelle formule
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {state.plans.map((plan) => {
          const subscribers = state.customers.filter(
            (c) => c.subscription?.planId === plan.id && c.subscription.active
          ).length;
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between gap-5 rounded-xl border p-6 ${
                plan.highlighted
                  ? 'border-[#D4A36A]/60 bg-[#211E1A]'
                  : 'border-[#2F2A24] bg-[#181614]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                      {plan.name}
                    </h3>
                    <p className="font-arabic text-xs text-[#D4A36A]">{plan.nameAr}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => store.deletePlan(plan.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] hover:text-[#E6A26C] cursor-pointer"
                    aria-label="Supprimer la formule"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="font-mono text-3xl font-semibold tabular-nums text-[#E6C394]">
                  {plan.price}{' '}
                  <span className="text-xs font-sans text-[#9E9384]">
                    {state.settings.currency} / {plan.periodDays} j
                  </span>
                </p>
                <p className="text-xs text-[#9E9384]">{plan.description}</p>
                <ul className="space-y-1.5 pt-1 text-xs text-[#EDE0CF]/90">
                  {plan.perks.map((perk) => (
                    <li key={perk}>— {perk}</li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between border-t border-[#2F2A24] pt-4 text-xs">
                <span className="text-[#9E9384]">
                  {subscribers} abonné{subscribers > 1 ? 's' : ''} actif{subscribers > 1 ? 's' : ''}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    store.updatePlan(plan.id, { active: !plan.active })
                  }
                  className={`font-medium cursor-pointer ${
                    plan.active ? 'text-[#7DC499]' : 'text-[#E6A26C]'
                  }`}
                >
                  {plan.active ? 'Active' : 'En pause'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAdd}
            className="w-full max-w-md rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                Créer une formule
              </h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs text-[#9E9384]">
                Nom
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Nom arabe
                <input
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-arabic text-sm text-[#F7F1E8]"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1 text-xs text-[#9E9384]">
                Prix (DH)
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Cafés inclus
                <input
                  type="number"
                  required
                  value={form.monthlyCredits}
                  onChange={(e) =>
                    setForm({ ...form, monthlyCredits: Number(e.target.value) })
                  }
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Durée (j)
                <input
                  type="number"
                  required
                  value={form.periodDays}
                  onChange={(e) =>
                    setForm({ ...form, periodDays: Number(e.target.value) })
                  }
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Avantages (1 par ligne)
              <textarea
                rows={3}
                value={form.perksText}
                onChange={(e) => setForm({ ...form, perksText: e.target.value })}
                className="w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 py-2 text-sm text-[#F7F1E8]"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[42px] rounded-lg border border-[#2F2A24] px-4 text-sm text-[#9E9384] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#D4A36A] px-5 text-sm font-semibold text-[#121110] cursor-pointer"
              >
                Créer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminQRNotificationsTab: React.FC<{
  store: AtharStore;
  onTestScanInClient: (campaignId: string) => void;
}> = ({ store, onTestScanInClient }) => {
  const { state } = store;
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://athar-cafe.app';

  const [notifForm, setNotifForm] = useState({
    kind: 'passage_offer' as NotificationKind,
    title: 'Pause café chez Athar ?',
    body: 'Présentez votre QR fidélité aujourd’hui et recevez +1 tampon offert sur votre commande.',
  });

  const [qrForm, setQrForm] = useState({
    type: 'table' as QRCampaignType,
    label: 'QR Table 7',
    tableNumber: 'Table 7',
    promoTitle: 'Commande rapide Table 7',
    promoMessage: 'Commandez directement depuis votre téléphone sans attendre.',
  });
  const [showAddQR, setShowAddQR] = useState(false);

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifForm.title.trim()) return;
    store.addNotification({
      kind: notifForm.kind,
      title: notifForm.title.trim(),
      body: notifForm.body.trim(),
      audience: 'all',
      actionLabel: 'Voir le menu',
      actionTab: 'menu',
    });
  };

  const handleCreateQR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrForm.label.trim()) return;
    store.addQRCampaign({
      type: qrForm.type,
      label: qrForm.label.trim(),
      labelAr: qrForm.type === 'table' ? `رمز ${qrForm.tableNumber}` : 'رمز أثر كافيه',
      tableNumber: qrForm.type === 'table' ? qrForm.tableNumber : undefined,
      promoTitle: qrForm.promoTitle.trim(),
      promoMessage: qrForm.promoMessage.trim(),
      active: true,
    });
    setShowAddQR(false);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
            QR Codes &amp; Notifications Clients
          </h2>
          <p className="text-xs text-[#9E9384]">
            Imprimez vos QR codes pour la vitrine, le comptoir et les tables. Chaque scan déclenche l’offre et propose l’installation Android / iOS.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddQR(true)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 py-2 text-xs font-semibold text-[#121110] hover:bg-[#E6C394] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Nouveau QR Code
        </button>
      </div>

      {/* QR Grid */}
      <div className="grid gap-5 md:grid-cols-2">
        {state.qrCampaigns.map((qr) => {
          const url = `${origin}/?role=client&qr=${encodeURIComponent(qr.id)}`;
          return (
            <div
              key={qr.id}
              className="flex flex-col gap-5 rounded-xl border border-[#2F2A24] bg-[#181614] p-5 sm:flex-row sm:items-start"
            >
              <QRCodeCard
                value={url}
                size={150}
                label={qr.label}
                sublabel={qr.promoTitle}
                allowDownload
                downloadName={`athar-${qr.id}.png`}
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
                        {qr.label}
                      </h3>
                      <p className="font-arabic text-xs text-[#D4A36A]">{qr.labelAr}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.deleteQRCampaign(qr.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] hover:text-[#E6A26C] cursor-pointer"
                      aria-label="Supprimer ce QR code"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs font-medium text-[#EDE0CF]">{qr.promoTitle}</p>
                  <p className="text-xs leading-relaxed text-[#9E9384]">
                    {qr.promoMessage}
                  </p>
                </div>

                <div className="space-y-3">
                  <p className="font-mono text-xs text-[#9E9384]">
                    {qr.scans} scans enregistrés
                  </p>
                  <button
                    type="button"
                    onClick={() => onTestScanInClient(qr.id)}
                    className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#D4A36A]/45 bg-[#211E1A] px-3 py-1.5 text-xs font-medium text-[#E6C394] hover:bg-[#2B2722] cursor-pointer"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Tester le scan côté Client
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Broadcast push campaign */}
      <form
        onSubmit={handleBroadcast}
        className="rounded-xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4"
      >
        <div>
          <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
            Envoyer une notification groupée
          </h3>
          <p className="text-xs text-[#9E9384]">
            Idéal pour annoncer un nouveau produit, une offre de passage ou rappeler vos clients fidèles.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <label className="space-y-1 text-xs text-[#9E9384]">
            Type de notification
            <select
              value={notifForm.kind}
              onChange={(e) =>
                setNotifForm({ ...notifForm, kind: e.target.value as NotificationKind })
              }
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
            >
              <option value="passage_offer">Offre passage</option>
              <option value="new_product">Nouveau produit</option>
              <option value="reminder_inactive">Rappel « oubli d’achat »</option>
              <option value="loyalty">Avantage fidélité</option>
              <option value="subscription">Offre abonnement</option>
            </select>
          </label>

          <label className="space-y-1 text-xs text-[#9E9384] md:col-span-2">
            Titre
            <input
              required
              value={notifForm.title}
              onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
            />
          </label>
        </div>

        <label className="block space-y-1 text-xs text-[#9E9384]">
          Message aux clients
          <textarea
            rows={2}
            required
            value={notifForm.body}
            onChange={(e) => setNotifForm({ ...notifForm, body: e.target.value })}
            className="w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 py-2 text-sm text-[#F7F1E8]"
          />
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4A36A] px-5 py-2 text-sm font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
          >
            <Send className="h-4 w-4" />
            Diffuser la notification
          </button>
        </div>
      </form>

      {showAddQR && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateQR}
            className="w-full max-w-md rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                Créer un QR Code
              </h3>
              <button
                type="button"
                onClick={() => setShowAddQR(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Type
              <select
                value={qrForm.type}
                onChange={(e) =>
                  setQrForm({ ...qrForm, type: e.target.value as QRCampaignType })
                }
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
              >
                <option value="table">Table en salle</option>
                <option value="passage">Vitrine / Passage</option>
                <option value="install">Installation App</option>
                <option value="menu">Menu &amp; Nouveautés</option>
              </select>
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Nom de l’affiche
              <input
                required
                value={qrForm.label}
                onChange={(e) => setQrForm({ ...qrForm, label: e.target.value })}
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
              />
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Titre de la notification au scan
              <input
                required
                value={qrForm.promoTitle}
                onChange={(e) => setQrForm({ ...qrForm, promoTitle: e.target.value })}
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
              />
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Message promotionnel
              <textarea
                rows={2}
                value={qrForm.promoMessage}
                onChange={(e) => setQrForm({ ...qrForm, promoMessage: e.target.value })}
                className="w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 py-2 text-sm text-[#F7F1E8]"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddQR(false)}
                className="min-h-[42px] rounded-lg border border-[#2F2A24] px-4 text-sm text-[#9E9384] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#D4A36A] px-5 text-sm font-semibold text-[#121110] cursor-pointer"
              >
                Générer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminSettingsTab: React.FC<{ store: AtharStore }> = ({ store }) => {
  const { state } = store;
  const [form, setForm] = useState(state.settings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    store.updateSettings(form);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
          Paramètres Athar Café
        </h2>
        <p className="text-xs text-[#9E9384]">
          Identité, règles de fidélité et codes d’accès Admin / Barista
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-[#2F2A24] bg-[#181614] p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#9E9384]">
            Nom du café
            <input
              value={form.shopName}
              onChange={(e) => setForm({ ...form, shopName: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
            />
          </label>
          <label className="space-y-1 text-xs text-[#9E9384]">
            Nom arabe
            <input
              dir="rtl"
              value={form.shopNameAr}
              onChange={(e) => setForm({ ...form, shopNameAr: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-arabic text-sm text-[#F7F1E8]"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#9E9384]">
            Adresse
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
            />
          </label>
          <label className="space-y-1 text-xs text-[#9E9384]">
            Téléphone
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#9E9384]">
            Objectif fidélité (cafés pour 1 offert)
            <input
              type="number"
              min={3}
              max={20}
              value={form.loyaltyTarget}
              onChange={(e) =>
                setForm({ ...form, loyaltyTarget: Number(e.target.value) })
              }
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
            />
          </label>
          <label className="space-y-1 text-xs text-[#9E9384]">
            Seuil rappel client inactif (jours)
            <input
              type="number"
              min={1}
              max={30}
              value={form.inactivityReminderDays}
              onChange={(e) =>
                setForm({ ...form, inactivityReminderDays: Number(e.target.value) })
              }
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
            />
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-[#9E9384]">
            Code PIN Admin
            <input
              value={form.adminPin}
              onChange={(e) => setForm({ ...form, adminPin: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
            />
          </label>
          <label className="space-y-1 text-xs text-[#9E9384]">
            Code PIN Barista
            <input
              value={form.baristaPin}
              onChange={(e) => setForm({ ...form, baristaPin: e.target.value })}
              className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2F2A24] pt-4">
          <button
            type="button"
            onClick={store.resetDemoData}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2F2A24] px-3.5 text-xs text-[#9E9384] hover:text-[#E6A26C] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Réinitialiser les données
          </button>
          <button
            type="submit"
            className="min-h-[42px] rounded-lg bg-[#D4A36A] px-5 text-sm font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
          >
            Enregistrer
          </button>
        </div>
      </form>
    </div>
  );
};
