import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AtharStore } from '../../store/useAtharStore';
import type { Product, ProductCategory, Purchase } from '../../types';
import { daysSince, formatRelativeDate } from '../../utils/notifications';

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  cafe: 'Café · قهوة',
  boissons: 'Boissons · مشروبات',
  patisseries: 'Pâtisseries · مخبوزات',
};

const PURCHASE_CATEGORIES: { value: Purchase['category']; label: string }[] = [
  { value: 'grains', label: 'Grains de café' },
  { value: 'lait', label: 'Lait & produits frais' },
  { value: 'patisserie', label: 'Viennoiseries / Pâtisserie' },
  { value: 'sirops', label: 'Sirops & arômes' },
  { value: 'emballage', label: 'Gobelets & emballages' },
  { value: 'autre', label: 'Autre fournisseur' },
];

export const AdminOverviewTab: React.FC<{
  store: AtharStore;
  onNavigate: (tab: string) => void;
}> = ({ store, onNavigate }) => {
  const { state } = store;

  const stats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const todayOrders = state.orders.filter(
      (o) => o.createdAt.slice(0, 10) === todayStr && o.status !== 'cancelled'
    );
    const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
    const totalRevenue = state.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + o.total, 0);
    const totalPurchases = state.purchases.reduce((s, p) => s + p.totalCost, 0);
    const activeSubs = state.customers.filter((c) => c.subscription?.active).length;
    const inactiveClients = state.customers.filter(
      (c) => daysSince(c.lastVisitAt) >= state.settings.inactivityReminderDays
    );
    const lowStock = state.inventory.filter((i) => i.quantity <= i.minThreshold);

    // 7-day sales bar data
    const daily: { label: string; amount: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 3);
      const amount = state.orders
        .filter((o) => o.createdAt.slice(0, 10) === key && o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.total, 0);
      daily.push({ label, amount });
    }
    const maxDaily = Math.max(...daily.map((d) => d.amount), 100);

    // Top products
    const counts = new Map<string, { name: string; qty: number; rev: number }>();
    state.orders.forEach((o) => {
      if (o.status === 'cancelled') return;
      o.items.forEach((it) => {
        const prev = counts.get(it.productId) ?? { name: it.name, qty: 0, rev: 0 };
        counts.set(it.productId, {
          name: it.name,
          qty: prev.qty + it.quantity,
          rev: prev.rev + it.price * it.quantity,
        });
      });
    });
    const topProducts = Array.from(counts.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const totalScans = state.qrCampaigns.reduce((s, q) => s + q.scans, 0);

    return {
      todayOrdersCount: todayOrders.length,
      todayRevenue,
      totalRevenue,
      totalPurchases,
      activeSubs,
      inactiveClients,
      lowStock,
      daily,
      maxDaily,
      topProducts,
      totalScans,
    };
  }, [state]);

  return (
    <div className="space-y-8">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Ventes du jour</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F7F1E8]">
            {stats.todayRevenue} <span className="text-sm text-[#D4A36A]">{state.settings.currency}</span>
          </p>
          <p className="mt-1 text-xs text-[#9E9384]">
            {stats.todayOrdersCount} commande{stats.todayOrdersCount > 1 ? 's' : ''}
          </p>
        </div>

        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Abonnés actifs</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F7F1E8]">
            {stats.activeSubs}
          </p>
          <p className="mt-1 text-xs text-[#9E9384]">
            Sur {state.customers.length} clients inscrits
          </p>
        </div>

        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Clients à relancer</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#E6C394]">
            {stats.inactiveClients.length}
          </p>
          <p className="mt-1 text-xs text-[#9E9384]">
            Inactifs ≥ {state.settings.inactivityReminderDays} jours
          </p>
        </div>

        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Scans QR cumulés</p>
          <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#F7F1E8]">
            {stats.totalScans}
          </p>
          <p className="mt-1 text-xs text-[#9E9384]">
            {state.qrCampaigns.length} campagnes actives
          </p>
        </div>
      </div>

      {/* Chart + Action alerts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F7F1E8]">
                Chiffre d’affaires (7 derniers jours)
              </h2>
              <p className="text-xs text-[#9E9384]">
                Total enregistré : <span className="font-mono text-[#EDE0CF]">{stats.totalRevenue} {state.settings.currency}</span>
                {' · '}
                Achats : <span className="font-mono text-[#EDE0CF]">{stats.totalPurchases} {state.settings.currency}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#D4A36A] hover:text-[#E6C394] whitespace-nowrap cursor-pointer"
            >
              Détails
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-6 flex h-48 items-end justify-between gap-2 sm:gap-4">
            {stats.daily.map((d, idx) => {
              const heightPct = Math.max(8, Math.round((d.amount / stats.maxDaily) * 100));
              const isToday = idx === stats.daily.length - 1;
              return (
                <div key={idx} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-[#9E9384]">
                    {d.amount > 0 ? d.amount : '—'}
                  </span>
                  <div className="flex h-36 w-full items-end">
                    <div
                      className={`w-full rounded-t-md transition-all ${
                        isToday ? 'bg-[#D4A36A]' : 'bg-[#2B2722] hover:bg-[#D4A36A]/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] capitalize text-[#9E9384]">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Low stock alerts */}
          <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F7F1E8]">
                <AlertTriangle className="h-4 w-4 text-[#D4A36A]" />
                Alertes stock ({stats.lowStock.length})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('finance')}
                className="text-xs font-medium text-[#D4A36A] hover:text-[#E6C394] cursor-pointer"
              >
                Approvisionner
              </button>
            </div>
            {stats.lowStock.length === 0 ? (
              <p className="mt-3 text-xs text-[#9E9384]">Tous les stocks sont au-dessus du seuil.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#2F2A24]">
                {stats.lowStock.map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-medium text-[#EDE0CF]">{item.name}</p>
                      <p className="text-xs text-[#9E9384]">
                        Seuil min : {item.minThreshold} {item.unit}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#E6A26C]">
                      {item.quantity} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Clients to remind */}
          <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F7F1E8]">
                Rappel clients inactifs
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('customers')}
                className="text-xs font-medium text-[#D4A36A] hover:text-[#E6C394] cursor-pointer"
              >
                Tout voir
              </button>
            </div>
            {stats.inactiveClients.length === 0 ? (
              <p className="mt-3 text-xs text-[#9E9384]">Aucun client inactif détecté.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#2F2A24]">
                {stats.inactiveClients.slice(0, 3).map((cust) => (
                  <li key={cust.id} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#EDE0CF]">{cust.name}</p>
                      <p className="text-xs text-[#9E9384]">
                        Absent depuis {daysSince(cust.lastVisitAt)} jours
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.remindInactiveCustomer(cust.id)}
                      className="min-h-[36px] shrink-0 rounded-lg border border-[#D4A36A]/40 bg-[#211E1A] px-3 py-1.5 text-xs font-medium text-[#E6C394] hover:bg-[#2B2722] cursor-pointer"
                    >
                      Relancer
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Top products + recent orders */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-6 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
            Produits les plus vendus
          </h3>
          <div className="mt-4 divide-y divide-[#2F2A24]">
            {stats.topProducts.map((tp, idx) => (
              <div key={tp.name} className="flex items-center justify-between py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-[#9E9384]">0{idx + 1}</span>
                  <span className="font-medium text-[#EDE0CF]">{tp.name}</span>
                </div>
                <div className="text-right font-mono text-xs tabular-nums">
                  <span className="text-[#E6C394]">{tp.qty} vendus</span>
                  <span className="mx-1.5 text-[#9E9384]">·</span>
                  <span className="text-[#9E9384]">{tp.rev} {state.settings.currency}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
              Dernières commandes
            </h3>
            <span className="text-xs text-[#9E9384]">
              Synchronisé avec le comptoir barista
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#2F2A24] text-xs font-medium text-[#9E9384]">
                  <th className="pb-2.5">Ticket</th>
                  <th className="pb-2.5">Client</th>
                  <th className="pb-2.5">Articles</th>
                  <th className="pb-2.5 text-right">Montant</th>
                  <th className="pb-2.5 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2F2A24]">
                {state.orders.slice(0, 6).map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#211E1A]/60">
                    <td className="py-3 font-mono text-xs tabular-nums text-[#D4A36A]">
                      #{ord.ticketNumber}
                    </td>
                    <td className="py-3 text-[#EDE0CF]">
                      <div>{ord.customerName}</div>
                      <div className="text-[11px] text-[#9E9384]">
                        {formatRelativeDate(ord.createdAt)} · {ord.source}
                      </div>
                    </td>
                    <td className="py-3 text-xs text-[#9E9384]">
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3 text-right font-mono text-xs tabular-nums text-[#F7F1E8]">
                      {ord.paymentMethod === 'subscription'
                        ? 'Pass'
                        : ord.paymentMethod === 'loyalty'
                          ? 'Offert'
                          : `${ord.total} ${state.settings.currency}`}
                    </td>
                    <td className="py-3 text-right text-xs text-[#EDE0CF]/85">
                      {ord.status === 'served'
                        ? 'Servie'
                        : ord.status === 'ready'
                          ? 'Prête'
                          : ord.status === 'preparing'
                            ? 'En cours'
                            : ord.status === 'pending'
                              ? 'En attente'
                              : 'Annulée'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminMenuTab: React.FC<{ store: AtharStore }> = ({ store }) => {
  const { state } = store;
  const [filter, setFilter] = useState<'all' | ProductCategory>('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState({
    name: '',
    nameAr: '',
    category: 'cafe' as ProductCategory,
    price: 25,
    cost: 8,
    description: '',
    stockCount: 50,
    available: true,
    isNew: true,
    announceNew: true,
  });

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: '',
      nameAr: '',
      category: 'cafe',
      price: 26,
      cost: 8,
      description: '',
      stockCount: 50,
      available: true,
      isNew: true,
      announceNew: true,
    });
    setCreating(true);
  };

  const openEdit = (p: Product) => {
    setCreating(false);
    setEditing(p);
    setForm({
      name: p.name,
      nameAr: p.nameAr,
      category: p.category,
      price: p.price,
      cost: p.cost,
      description: p.description,
      stockCount: p.stockCount,
      available: p.available,
      isNew: p.isNew,
      announceNew: false,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    if (editing) {
      store.updateProduct(editing.id, {
        name: form.name.trim(),
        nameAr: form.nameAr.trim(),
        category: form.category,
        price: Number(form.price),
        cost: Number(form.cost),
        description: form.description.trim(),
        stockCount: Number(form.stockCount),
        available: form.available,
        isNew: form.isNew,
      });
      if (form.announceNew && form.isNew) {
        store.addNotification({
          kind: 'new_product',
          title: `Nouveau : ${form.name.trim()}`,
          body: `${form.description.trim() || 'Disponible maintenant au comptoir.'} (${form.price} DH)`,
          audience: 'all',
          actionLabel: 'Voir le menu',
          actionTab: 'menu',
        });
      }
      setEditing(null);
    } else {
      store.addProduct(
        {
          name: form.name.trim(),
          nameAr: form.nameAr.trim(),
          category: form.category,
          price: Number(form.price),
          cost: Number(form.cost),
          description: form.description.trim() || 'Nouvelle création Athar Café.',
          stockCount: Number(form.stockCount),
          available: form.available,
          isNew: form.isNew,
        },
        form.announceNew
      );
      setCreating(false);
    }
  };

  const filtered = state.products.filter((p) => {
    if (filter !== 'all' && p.category !== filter) return false;
    if (
      search.trim() &&
      !`${p.name} ${p.nameAr}`.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
            Carte &amp; Produits
          </h2>
          <p className="text-xs text-[#9E9384]">
            {state.products.length} références · Les changements s’appliquent instantanément au Barista et au Client
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 py-2 text-sm font-semibold text-[#121110] hover:bg-[#E6C394] whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Nouveau produit
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#181614] p-1 border border-[#2F2A24]">
          {(
            [
              { id: 'all', label: 'Tout' },
              { id: 'cafe', label: 'Café' },
              { id: 'boissons', label: 'Boissons' },
              { id: 'patisseries', label: 'Pâtisseries' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filter === t.id
                  ? 'bg-[#D4A36A] text-[#121110]'
                  : 'text-[#9E9384] hover:text-[#F7F1E8]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E9384]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un produit…"
            className="min-h-[40px] w-full rounded-lg border border-[#2F2A24] bg-[#181614] pl-9 pr-3 text-sm text-[#F7F1E8] placeholder:text-[#9E9384] focus:border-[#D4A36A] focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#2F2A24] bg-[#181614]">
        <table className="w-full min-w-[680px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#2F2A24] text-xs font-medium text-[#9E9384]">
              <th className="px-5 py-3">Produit</th>
              <th className="px-4 py-3">Catégorie</th>
              <th className="px-4 py-3 text-right">Prix vente</th>
              <th className="px-4 py-3 text-right">Coût</th>
              <th className="px-4 py-3 text-right">Stock</th>
              <th className="px-4 py-3">État</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#2F2A24]">
            {filtered.map((p) => (
              <tr key={p.id} className="hover:bg-[#211E1A]/50">
                <td className="px-5 py-3.5">
                  <div className="font-medium text-[#F7F1E8]">
                    {p.name}
                    {p.isNew && (
                      <span className="ml-2 text-xs font-medium text-[#D4A36A]">
                        · Nouveau
                      </span>
                    )}
                  </div>
                  <div className="font-arabic text-xs text-[#9E9384]">{p.nameAr}</div>
                </td>
                <td className="px-4 py-3.5 text-xs text-[#9E9384]">
                  {CATEGORY_LABELS[p.category]}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#E6C394]">
                  {p.price} {state.settings.currency}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#9E9384]">
                  {p.cost} {state.settings.currency}
                </td>
                <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[#EDE0CF]">
                  {p.stockCount}
                </td>
                <td className="px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => store.updateProduct(p.id, { available: !p.available })}
                    className={`text-xs font-medium cursor-pointer ${
                      p.available ? 'text-[#7DC499]' : 'text-[#E6A26C]'
                    }`}
                  >
                    {p.available ? 'Disponible' : 'Indisponible'}
                  </button>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        store.addNotification({
                          kind: 'new_product',
                          title: `À découvrir : ${p.name}`,
                          body: `${p.description} — ${p.price} DH au comptoir.`,
                          audience: 'all',
                          actionLabel: 'Voir le menu',
                          actionTab: 'menu',
                        })
                      }
                      title="Notifier les clients de ce produit"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#D4A36A] hover:bg-[#2B2722] cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      title="Modifier"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#EDE0CF] hover:bg-[#2B2722] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => store.deleteProduct(p.id)}
                      title="Supprimer"
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] hover:border-[#A97B47] hover:text-[#E6A26C] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit modal */}
      {(creating || editing) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                {editing ? 'Modifier le produit' : 'Ajouter un produit'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] hover:text-[#F7F1E8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-[#9E9384]">
                Nom (Français)
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Nom (Arabe)
                <input
                  dir="rtl"
                  value={form.nameAr}
                  onChange={(e) => setForm({ ...form, nameAr: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-arabic text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs text-[#9E9384]">
                Catégorie
                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as ProductCategory })
                  }
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
                >
                  <option value="cafe">Café</option>
                  <option value="boissons">Boissons</option>
                  <option value="patisseries">Pâtisseries</option>
                </select>
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Prix vente ({state.settings.currency})
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Coût ({state.settings.currency})
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={form.cost}
                  onChange={(e) => setForm({ ...form, cost: Number(e.target.value) })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-[#9E9384]">
              Description
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 py-2 text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
              />
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-[#9E9384]">
                Stock estimé
                <input
                  type="number"
                  min={0}
                  value={form.stockCount}
                  onChange={(e) => setForm({ ...form, stockCount: Number(e.target.value) })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
                />
              </label>
              <div className="flex flex-col justify-end gap-2 pb-1 text-xs text-[#EDE0CF]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isNew}
                    onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                    className="accent-[#D4A36A]"
                  />
                  Marquer comme « Nouveau produit »
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.announceNew}
                    onChange={(e) => setForm({ ...form, announceNew: e.target.checked })}
                    className="accent-[#D4A36A]"
                  />
                  Notifier immédiatement tous les clients
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false);
                  setEditing(null);
                }}
                className="min-h-[42px] rounded-lg border border-[#2F2A24] px-4 py-2 text-sm text-[#9E9384] hover:text-[#F7F1E8] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#D4A36A] px-5 py-2 text-sm font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
              >
                Enregistrer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const AdminFinanceTab: React.FC<{ store: AtharStore }> = ({ store }) => {
  const { state } = store;
  const [subTab, setSubTab] = useState<'sales' | 'purchases' | 'stock'>('sales');
  const [showAddPurchase, setShowAddPurchase] = useState(false);
  const [purForm, setPurForm] = useState({
    supplier: '',
    itemName: '',
    category: 'grains' as Purchase['category'],
    quantity: 10,
    unit: 'kg',
    unitCost: 140,
  });

  const totalSales = state.orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.total, 0);
  const totalPurchases = state.purchases.reduce((s, p) => s + p.totalCost, 0);
  const netMargin = totalSales - totalPurchases;

  const handleAddPurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purForm.supplier.trim() || !purForm.itemName.trim()) return;
    store.addPurchase({
      supplier: purForm.supplier.trim(),
      itemName: purForm.itemName.trim(),
      category: purForm.category,
      quantity: Number(purForm.quantity),
      unit: purForm.unit.trim() || 'u',
      unitCost: Number(purForm.unitCost),
      date: new Date().toISOString(),
      status: 'received',
    });
    setPurForm({
      supplier: '',
      itemName: '',
      category: 'grains',
      quantity: 10,
      unit: 'kg',
      unitCost: 140,
    });
    setShowAddPurchase(false);
  };

  const handleExportCSV = () => {
    const header = 'Type,Date,Reference,Libelle,Montant_DH\n';
    const salesRows = state.orders.map(
      (o) =>
        `Vente,${o.createdAt.slice(0, 10)},#${o.ticketNumber},"${o.customerName}",${o.total}`
    );
    const purRows = state.purchases.map(
      (p) =>
        `Achat,${p.date.slice(0, 10)},"${p.supplier}","${p.itemName}",-${p.totalCost}`
    );
    const blob = new Blob([header + [...salesRows, ...purRows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `athar-cafe-journal-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
            Achats, Ventes &amp; Stock
          </h2>
          <p className="text-xs text-[#9E9384]">
            Suivi financier consolidé en temps réel
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2F2A24] bg-[#181614] px-3.5 py-2 text-xs font-medium text-[#EDE0CF] hover:bg-[#211E1A] whitespace-nowrap cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Exporter CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAddPurchase(true)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 py-2 text-xs font-semibold text-[#121110] hover:bg-[#E6C394] whitespace-nowrap cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Nouvel achat
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Total ventes</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#7DC499]">
            +{totalSales} {state.settings.currency}
          </p>
        </div>
        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Total achats fournisseurs</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#E6C394]">
            -{totalPurchases} {state.settings.currency}
          </p>
        </div>
        <div className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5">
          <p className="text-xs text-[#9E9384]">Solde net (ventes - achats)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F7F1E8]">
            {netMargin >= 0 ? '+' : ''}
            {netMargin} {state.settings.currency}
          </p>
        </div>
      </div>

      {/* Segmented switcher */}
      <div className="inline-flex gap-1 rounded-lg border border-[#2F2A24] bg-[#181614] p-1">
        {(
          [
            { id: 'sales', label: `Ventes (${state.orders.length})` },
            { id: 'purchases', label: `Achats (${state.purchases.length})` },
            { id: 'stock', label: `Stock matières (${state.inventory.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
              subTab === t.id
                ? 'bg-[#D4A36A] text-[#121110]'
                : 'text-[#9E9384] hover:text-[#F7F1E8]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'sales' && (
        <div className="overflow-x-auto rounded-xl border border-[#2F2A24] bg-[#181614]">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#2F2A24] text-xs font-medium text-[#9E9384]">
                <th className="px-5 py-3">Ticket</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Client / Canal</th>
                <th className="px-4 py-3">Détail</th>
                <th className="px-4 py-3">Paiement</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2F2A24]">
              {state.orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#211E1A]/50">
                  <td className="px-5 py-3 font-mono text-xs text-[#D4A36A]">
                    #{o.ticketNumber}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#9E9384]">
                    {formatRelativeDate(o.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-[#EDE0CF]">
                    {o.customerName}
                    <span className="ml-2 text-xs text-[#9E9384]">· {o.source}</span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#9E9384]">
                    {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                  </td>
                  <td className="px-4 py-3 text-xs capitalize text-[#EDE0CF]/80">
                    {o.paymentMethod === 'cash'
                      ? 'Espèces'
                      : o.paymentMethod === 'card'
                        ? 'Carte'
                        : o.paymentMethod === 'subscription'
                          ? 'Abonnement'
                          : 'Fidélité'}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[#F7F1E8]">
                    {o.total} {state.settings.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'purchases' && (
        <div className="overflow-x-auto rounded-xl border border-[#2F2A24] bg-[#181614]">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#2F2A24] text-xs font-medium text-[#9E9384]">
                <th className="px-5 py-3">Fournisseur</th>
                <th className="px-4 py-3">Article</th>
                <th className="px-4 py-3 text-right">Quantité</th>
                <th className="px-4 py-3 text-right">Coût unitaire</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2F2A24]">
              {state.purchases.map((p) => (
                <tr key={p.id} className="hover:bg-[#211E1A]/50">
                  <td className="px-5 py-3 font-medium text-[#F7F1E8]">{p.supplier}</td>
                  <td className="px-4 py-3 text-[#EDE0CF]">{p.itemName}</td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#9E9384]">
                    {p.quantity} {p.unit}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#9E9384]">
                    {p.unitCost} {state.settings.currency}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#9E9384]">
                    {formatRelativeDate(p.date)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[#E6C394]">
                    {p.totalCost} {state.settings.currency}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'stock' && (
        <div className="grid gap-4 md:grid-cols-2">
          {state.inventory.map((item) => {
            const isLow = item.quantity <= item.minThreshold;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#2F2A24] bg-[#181614] p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#F7F1E8]">{item.name}</p>
                    <p className="font-arabic text-xs text-[#9E9384]">{item.nameAr}</p>
                  </div>
                  <span
                    className={`text-xs font-medium ${
                      isLow ? 'text-[#E6A26C]' : 'text-[#7DC499]'
                    }`}
                  >
                    {isLow ? 'Stock bas' : 'OK'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="font-mono text-lg font-semibold tabular-nums text-[#E6C394]">
                    {item.quantity} <span className="text-xs text-[#9E9384]">{item.unit}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        store.updateInventoryItem(item.id, {
                          quantity: Math.max(0, Math.round((item.quantity - 1) * 10) / 10),
                        })
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] bg-[#211E1A] text-sm font-semibold text-[#F7F1E8] hover:bg-[#2B2722] cursor-pointer"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        store.updateInventoryItem(item.id, {
                          quantity: Math.round((item.quantity + 5) * 10) / 10,
                          alertSentByBarista: false,
                        })
                      }
                      className="min-h-[36px] rounded-lg border border-[#D4A36A]/40 bg-[#211E1A] px-3 text-xs font-medium text-[#E6C394] hover:bg-[#2B2722] cursor-pointer"
                    >
                      +5 {item.unit}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAddPurchase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddPurchase}
            className="w-full max-w-md rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                Enregistrer un achat
              </h3>
              <button
                type="button"
                onClick={() => setShowAddPurchase(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Fournisseur
              <input
                required
                value={purForm.supplier}
                onChange={(e) => setPurForm({ ...purForm, supplier: e.target.value })}
                placeholder="Ex : Torréfaction Atlas"
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Article acheté
              <input
                required
                value={purForm.itemName}
                onChange={(e) => setPurForm({ ...purForm, itemName: e.target.value })}
                placeholder="Ex : Grains Arabica 100%"
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
              />
            </label>
            <label className="block space-y-1 text-xs text-[#9E9384]">
              Catégorie
              <select
                value={purForm.category}
                onChange={(e) =>
                  setPurForm({
                    ...purForm,
                    category: e.target.value as Purchase['category'],
                  })
                }
                className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8] focus:border-[#D4A36A] focus:outline-none"
              >
                {PURCHASE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1 text-xs text-[#9E9384]">
                Qté
                <input
                  type="number"
                  min={0.1}
                  step="0.1"
                  required
                  value={purForm.quantity}
                  onChange={(e) =>
                    setPurForm({ ...purForm, quantity: Number(e.target.value) })
                  }
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Unité
                <input
                  value={purForm.unit}
                  onChange={(e) => setPurForm({ ...purForm, unit: e.target.value })}
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#9E9384]">
                Prix/u
                <input
                  type="number"
                  min={0.1}
                  step="0.1"
                  required
                  value={purForm.unitCost}
                  onChange={(e) =>
                    setPurForm({ ...purForm, unitCost: Number(e.target.value) })
                  }
                  className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 font-mono text-sm text-[#F7F1E8]"
                />
              </label>
            </div>
            <p className="text-right font-mono text-sm text-[#E6C394]">
              Total : {Math.round(purForm.quantity * purForm.unitCost * 100) / 100}{' '}
              {state.settings.currency}
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddPurchase(false)}
                className="min-h-[42px] rounded-lg border border-[#2F2A24] px-4 text-sm text-[#9E9384] cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#D4A36A] px-5 text-sm font-semibold text-[#121110] cursor-pointer"
              >
                Ajouter
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
