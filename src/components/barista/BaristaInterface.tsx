import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Coffee,
  LogOut,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type { AtharStore } from '../../store/useAtharStore';
import type { Order, OrderItem, ProductCategory, UserRole } from '../../types';
import { formatRelativeDate } from '../../utils/notifications';
import { BrandMark } from '../BrandMark';

interface BaristaInterfaceProps {
  store: AtharStore;
  onSwitchRole: (role: UserRole) => void;
}

export const BaristaInterface: React.FC<BaristaInterfaceProps> = ({
  store,
  onSwitchRole,
}) => {
  const { state } = store;
  const [tab, setTab] = useState<'pos' | 'queue' | 'qr' | 'stock'>('pos');
  const [cat, setCat] = useState<'all' | ProductCategory>('all');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('cash');
  const [qrInput, setQrInput] = useState('');
  const [matchedCustomerId, setMatchedCustomerId] = useState<string | null>(null);

  const selectedCustomer = state.customers.find((c) => c.id === selectedCustomerId);
  const activeOrders = state.orders.filter(
    (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready'
  );
  const filteredProducts = state.products.filter(
    (p) => p.available && (cat === 'all' || p.category === cat)
  );

  const cartTotal = cart.reduce((s, it) => s + it.price * it.quantity, 0);
  const cartCount = cart.reduce((s, it) => s + it.quantity, 0);

  const addToCart = (productId: string, name: string, price: number) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { productId, name, price, quantity: 1 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === 'subscription') {
      if (!selectedCustomer?.subscription?.active) {
        store.pushToast('Sélectionnez un client abonné', undefined, 'alert');
        return;
      }
      if (selectedCustomer.subscription.remainingCredits < cartCount) {
        store.pushToast('Crédits abonnement insuffisants', undefined, 'alert');
        return;
      }
    }
    if (paymentMethod === 'loyalty') {
      if (!selectedCustomer || selectedCustomer.freeRewardsAvailable < 1) {
        store.pushToast('Aucun café offert disponible', undefined, 'alert');
        return;
      }
    }

    store.createOrder({
      items: cart,
      paymentMethod,
      source: 'barista',
      customerId: selectedCustomerId || undefined,
      customerName: selectedCustomer?.name || 'Client passage',
      initialStatus: 'served',
    });
    setCart([]);
    setSelectedCustomerId('');
    setPaymentMethod('cash');
  };

  const handleLookupQR = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = qrInput.trim().toLowerCase();
    const found = state.customers.find(
      (c) =>
        c.qrCode.toLowerCase() === cleaned ||
        c.name.toLowerCase().includes(cleaned) ||
        c.phone.replace(/\s/g, '').includes(cleaned.replace(/\s/g, ''))
    );
    if (found) {
      setMatchedCustomerId(found.id);
    } else {
      setMatchedCustomerId(null);
      store.pushToast('Client introuvable', 'Vérifiez le code QR ou le nom.', 'alert');
    }
  };

  const matchedCustomer = state.customers.find((c) => c.id === matchedCustomerId);

  return (
    <div className="min-h-dvh bg-[#121110] text-[#EDE0CF]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#2F2A24] bg-[#161412]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark size="sm" variant="forest" />
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-[#F7F1E8]">
                Athar Café · Barista
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 rounded-lg border border-[#2F2A24] bg-[#121110] p-1 md:flex">
            {(
              [
                { id: 'pos', label: 'Caisse POS' },
                { id: 'queue', label: `Commandes (${activeOrders.length})` },
                { id: 'qr', label: 'Scanner QR' },
                { id: 'stock', label: 'Alertes stock' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`min-h-[36px] rounded-md px-3.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#D4A36A] text-[#121110]'
                    : 'text-[#9E9384] hover:text-[#F7F1E8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onSwitchRole('hub')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2F2A24] bg-[#181614] px-3 text-xs font-medium text-[#EDE0CF] hover:bg-[#211E1A] whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Portails
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 lg:pb-10">
        {tab === 'pos' && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Catalog */}
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'Tout' },
                    { id: 'cafe', label: 'Café · قهوة' },
                    { id: 'boissons', label: 'Boissons · مشروبات' },
                    { id: 'patisseries', label: 'Pâtisseries · مخبوزات' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCat(c.id)}
                    className={`min-h-[42px] rounded-lg border px-4 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      cat === c.id
                        ? 'border-[#D4A36A] bg-[#D4A36A] text-[#121110]'
                        : 'border-[#2F2A24] bg-[#181614] text-[#EDE0CF] hover:border-[#D4A36A]/40'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {filteredProducts.map((p) => {
                  const inCart = cart.find((i) => i.productId === p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => addToCart(p.id, p.name, p.price)}
                      className={`flex min-h-[112px] flex-col justify-between rounded-xl border p-4 text-left transition-colors active:scale-[0.99] cursor-pointer ${
                        inCart
                          ? 'border-[#D4A36A] bg-[#211E1A]'
                          : 'border-[#2F2A24] bg-[#181614] hover:border-[#D4A36A]/45'
                      }`}
                    >
                      <div>
                        <p className="font-semibold leading-snug text-[#F7F1E8]">
                          {p.name}
                        </p>
                        <p className="font-arabic text-xs text-[#9E9384]">{p.nameAr}</p>
                      </div>
                      <div className="flex items-center justify-between pt-3">
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#E6C394]">
                          {p.price} {state.settings.currency}
                        </span>
                        {inCart && (
                          <span className="font-mono text-xs font-semibold text-[#7DC499]">
                            ×{inCart.quantity}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ticket Cart */}
            <div className="lg:col-span-4">
              <div className="sticky top-20 space-y-5 rounded-2xl border border-[#2F2A24] bg-[#181614] p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-[#F7F1E8]">
                    Ticket #{state.nextTicketNumber}
                  </h2>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="inline-flex items-center gap-1 text-xs text-[#9E9384] hover:text-[#E6A26C] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Vider
                    </button>
                  )}
                </div>

                {/* Customer link */}
                <label className="block space-y-1 text-xs text-[#9E9384]">
                  Client fidélité / abonné (optionnel)
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="min-h-[42px] w-full rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-sm text-[#F7F1E8]"
                  >
                    <option value="">Client passage</option>
                    {state.customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.stamps}/{state.settings.loyaltyTarget}
                        {c.subscription?.active
                          ? ` · Pass ${c.subscription.remainingCredits}`
                          : ''}
                        )
                      </option>
                    ))}
                  </select>
                </label>

                {selectedCustomer && (
                  <div className="rounded-lg border border-[#23523B] bg-[#163626]/60 px-3 py-2 text-xs text-[#EDE0CF]">
                    <p>
                      Tampons : <span className="font-mono text-[#E6C394]">{selectedCustomer.stamps}/{state.settings.loyaltyTarget}</span>
                      {' · '}
                      Offerts : <span className="font-mono text-[#7DC499]">{selectedCustomer.freeRewardsAvailable}</span>
                    </p>
                    {selectedCustomer.subscription?.active && (
                      <p className="mt-0.5 text-[#EDE0CF]/85">
                        {selectedCustomer.subscription.planName} :{' '}
                        <span className="font-mono text-[#E6C394]">
                          {selectedCustomer.subscription.remainingCredits} restants
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {/* Items */}
                <div className="max-h-60 divide-y divide-[#2F2A24] overflow-y-auto">
                  {cart.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#9E9384]">
                      Touchez les produits à gauche pour composer la commande.
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between gap-2 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#F7F1E8]">
                            {item.name}
                          </p>
                          <p className="font-mono text-xs text-[#9E9384]">
                            {item.price * item.quantity} {state.settings.currency}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, -1)}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2F2A24] bg-[#211E1A] cursor-pointer"
                            aria-label="Retirer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono text-sm">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.productId, 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2F2A24] bg-[#211E1A] cursor-pointer"
                            aria-label="Ajouter"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Payment */}
                <div className="space-y-2">
                  <p className="text-xs text-[#9E9384]">Mode de règlement</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'cash', label: 'Espèces' },
                        { id: 'card', label: 'Carte' },
                        { id: 'subscription', label: 'Pass Abonnement' },
                        { id: 'loyalty', label: 'Café Offert' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setPaymentMethod(m.id)}
                        className={`min-h-[38px] rounded-lg border px-2 text-xs font-medium cursor-pointer ${
                          paymentMethod === m.id
                            ? 'border-[#D4A36A] bg-[#D4A36A]/20 text-[#E6C394]'
                            : 'border-[#2F2A24] bg-[#121110] text-[#9E9384]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#2F2A24] pt-4">
                  <div className="mb-3 flex items-baseline justify-between">
                    <span className="text-sm text-[#9E9384]">Total à encaisser</span>
                    <span className="font-mono text-2xl font-semibold tabular-nums text-[#E6C394]">
                      {paymentMethod === 'subscription' || paymentMethod === 'loyalty'
                        ? 0
                        : cartTotal}{' '}
                      {state.settings.currency}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={handleCheckout}
                    className="min-h-[48px] w-full rounded-xl bg-[#D4A36A] text-sm font-semibold text-[#121110] transition-colors hover:bg-[#E6C394] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                  >
                    Valider &amp; encaisser
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'queue' && (
          <div className="space-y-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                File de préparation
              </h2>
              <p className="text-xs text-[#9E9384]">
                {activeOrders.length} commande{activeOrders.length > 1 ? 's' : ''} active
                {activeOrders.length > 1 ? 's' : ''}
              </p>
            </div>

            {activeOrders.length === 0 ? (
              <div className="rounded-2xl border border-[#2F2A24] bg-[#181614] p-10 text-center">
                <CheckCircle2 className="mx-auto h-8 w-8 text-[#7DC499]" />
                <p className="mt-3 font-medium text-[#F7F1E8]">
                  Toutes les commandes sont servies
                </p>
                <p className="mt-1 text-xs text-[#9E9384]">
                  Les nouvelles commandes clients et QR tables apparaîtront ici automatiquement.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {activeOrders.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-[#2F2A24] bg-[#181614] p-5"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-mono text-lg font-semibold text-[#D4A36A]">
                            #{o.ticketNumber}
                          </p>
                          <p className="text-sm font-medium text-[#F7F1E8]">
                            {o.customerName}
                          </p>
                        </div>
                        <span className="text-xs text-[#9E9384]">
                          {o.tableLabel || o.source} · {formatRelativeDate(o.createdAt)}
                        </span>
                      </div>

                      <ul className="divide-y divide-[#2F2A24] border-y border-[#2F2A24] py-1 text-sm">
                        {o.items.map((it) => (
                          <li
                            key={it.productId}
                            className="flex items-center justify-between py-2"
                          >
                            <span className="text-[#EDE0CF]">
                              <span className="mr-2 font-mono text-[#D4A36A]">
                                {it.quantity}×
                              </span>
                              {it.name}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <p className="text-xs text-[#9E9384]">
                        Statut :{' '}
                        <span className="font-semibold text-[#E6C394]">
                          {o.status === 'pending'
                            ? 'En attente'
                            : o.status === 'preparing'
                              ? 'En préparation'
                              : 'Prête au comptoir'}
                        </span>
                      </p>
                    </div>

                    <div className="flex gap-2">
                      {o.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => store.updateOrderStatus(o.id, 'preparing')}
                          className="min-h-[42px] flex-1 rounded-lg bg-[#D4A36A] text-xs font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
                        >
                          Préparer
                        </button>
                      )}
                      {o.status === 'preparing' && (
                        <button
                          type="button"
                          onClick={() => store.updateOrderStatus(o.id, 'ready')}
                          className="min-h-[42px] flex-1 rounded-lg bg-[#23523B] text-xs font-semibold text-[#F7F1E8] hover:bg-[#2c664a] cursor-pointer"
                        >
                          Marquer prête &amp; notifier
                        </button>
                      )}
                      {o.status === 'ready' && (
                        <button
                          type="button"
                          onClick={() => store.updateOrderStatus(o.id, 'served')}
                          className="min-h-[42px] flex-1 rounded-lg border border-[#D4A36A]/50 bg-[#211E1A] text-xs font-semibold text-[#E6C394] hover:bg-[#2B2722] cursor-pointer"
                        >
                          Remise au client
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'qr' && (
          <div className="mx-auto max-w-2xl space-y-6">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                Validation QR Fidélité &amp; Abonnement
              </h2>
              <p className="text-xs text-[#9E9384]">
                Saisissez le code QR du client ou choisissez son compte pour valider un passage.
              </p>
            </div>

            <form onSubmit={handleLookupQR} className="flex gap-2">
              <input
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="Ex : ATHAR-CL-1001 ou Youssef"
                className="min-h-[46px] flex-1 rounded-lg border border-[#2F2A24] bg-[#181614] px-4 text-sm text-[#F7F1E8] placeholder:text-[#9E9384] focus:border-[#D4A36A] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[46px] rounded-lg bg-[#D4A36A] px-5 text-sm font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
              >
                Rechercher
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {state.customers.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setQrInput(c.qrCode);
                    setMatchedCustomerId(c.id);
                  }}
                  className="min-h-[36px] rounded-lg border border-[#2F2A24] bg-[#181614] px-3 text-xs text-[#EDE0CF] hover:border-[#D4A36A]/50 cursor-pointer"
                >
                  {c.name} · <span className="font-mono text-[#D4A36A]">{c.qrCode}</span>
                </button>
              ))}
            </div>

            {matchedCustomer && (
              <div className="rounded-2xl border border-[#D4A36A]/45 bg-[#181614] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-xs text-[#D4A36A]">
                      {matchedCustomer.qrCode}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-[#F7F1E8]">
                      {matchedCustomer.name}
                    </h3>
                    <p className="text-xs text-[#9E9384]">{matchedCustomer.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-[#9E9384]">Fidélité</p>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#E6C394]">
                      {matchedCustomer.stamps}/{state.settings.loyaltyTarget}
                    </p>
                    {matchedCustomer.freeRewardsAvailable > 0 && (
                      <p className="text-xs text-[#7DC499]">
                        {matchedCustomer.freeRewardsAvailable} café offert prêt
                      </p>
                    )}
                  </div>
                </div>

                {matchedCustomer.subscription?.active && (
                  <div className="rounded-xl border border-[#23523B] bg-[#163626]/60 p-4">
                    <p className="text-xs text-[#EDE0CF]/80">Abonnement actif</p>
                    <p className="mt-1 font-semibold text-[#F7F1E8]">
                      {matchedCustomer.subscription.planName} ·{' '}
                      <span className="font-mono text-[#E6C394]">
                        {matchedCustomer.subscription.remainingCredits}/
                        {matchedCustomer.subscription.totalCredits} cafés restants
                      </span>
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => store.addStampByCustomerId(matchedCustomer.id, 1)}
                    className="min-h-[44px] flex-1 rounded-lg bg-[#D4A36A] px-4 text-sm font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
                  >
                    Valider +1 tampon fidélité
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCustomerId(matchedCustomer.id);
                      setTab('pos');
                    }}
                    className="min-h-[44px] flex-1 rounded-lg border border-[#2F2A24] bg-[#211E1A] px-4 text-sm font-medium text-[#EDE0CF] hover:bg-[#2B2722] cursor-pointer"
                  >
                    Ouvrir sa commande
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'stock' && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                Signaler une rupture au gérant
              </h2>
              <p className="text-xs text-[#9E9384]">
                Un appui envoie immédiatement une alerte stock à l’espace Admin.
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {state.inventory.map((item) => {
                const isLow = item.quantity <= item.minThreshold;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[#2F2A24] bg-[#181614] p-5"
                  >
                    <div>
                      <p className="font-semibold text-[#F7F1E8]">{item.name}</p>
                      <p className="font-arabic text-xs text-[#9E9384]">{item.nameAr}</p>
                      <p
                        className={`mt-1 font-mono text-xs ${
                          isLow ? 'text-[#E6A26C]' : 'text-[#9E9384]'
                        }`}
                      >
                        Reste : {item.quantity} {item.unit}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => store.reportLowStock(item.id)}
                      className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium cursor-pointer ${
                        item.alertSentByBarista
                          ? 'border-[#A97B47] bg-[#2C1F14] text-[#E6C394]'
                          : 'border-[#2F2A24] bg-[#211E1A] text-[#EDE0CF] hover:border-[#D4A36A]/50'
                      }`}
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {item.alertSentByBarista ? 'Alerté' : 'Alerter Admin'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#2F2A24] bg-[#161412]/95 backdrop-blur-md pb-safe md:hidden">
        <div className="grid grid-cols-4 h-16">
          {(
            [
              { id: 'pos', label: 'Caisse', icon: ShoppingBag },
              { id: 'queue', label: `File (${activeOrders.length})`, icon: ClipboardList },
              { id: 'qr', label: 'QR Client', icon: QrCode },
              { id: 'stock', label: 'Stock', icon: Coffee },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer ${
                  active ? 'text-[#D4A36A]' : 'text-[#9E9384]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
