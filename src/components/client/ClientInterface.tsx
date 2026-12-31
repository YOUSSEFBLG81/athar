import React, { useMemo, useState } from 'react';
import {
  Bell,
  Coffee,
  CreditCard,
  Home,
  LogOut,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import type { AtharStore } from '../../store/useAtharStore';
import type { Order, OrderItem, ProductCategory, UserRole } from '../../types';
import {
  formatRelativeDate,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from '../../utils/notifications';
import { BrandMark } from '../BrandMark';
import { PWAInstallButton } from '../PWAInstallButton';
import { QRCodeCard } from '../QRCodeCard';

interface ClientInterfaceProps {
  store: AtharStore;
  onSwitchRole: (role: UserRole) => void;
  initialTab?: string;
  tableLabel?: string;
}

export const ClientInterface: React.FC<ClientInterfaceProps> = ({
  store,
  onSwitchRole,
  initialTab = 'home',
  tableLabel,
}) => {
  const { state } = store;
  const [tab, setTab] = useState<'home' | 'menu' | 'subscriptions' | 'alerts'>(
    (initialTab as 'home' | 'menu' | 'subscriptions' | 'alerts') || 'home'
  );
  const [catFilter, setCatFilter] = useState<'all' | 'new' | ProductCategory>('all');
  const [cart, setCart] = useState<OrderItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('card');
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(
    getBrowserNotificationPermission
  );

  const customer =
    state.customers.find((c) => c.id === state.activeCustomerId) ?? state.customers[0];

  const clientNotifications = useMemo(
    () =>
      state.notifications.filter(
        (n) =>
          n.audience === 'all' ||
          (n.audience === 'client' &&
            (!n.targetCustomerId || n.targetCustomerId === customer?.id))
      ),
    [state.notifications, customer?.id]
  );

  const unreadCount = clientNotifications.filter((n) => !n.read).length;
  const newProducts = state.products.filter((p) => p.available && p.isNew);
  const myActiveOrders = state.orders.filter(
    (o) =>
      o.customerId === customer?.id &&
      (o.status === 'pending' || o.status === 'preparing' || o.status === 'ready')
  );

  const filteredProducts = state.products.filter((p) => {
    if (!p.available) return false;
    if (catFilter === 'all') return true;
    if (catFilter === 'new') return p.isNew;
    return p.category === catFilter;
  });

  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  const addToCart = (productId: string, name: string, price: number) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.productId === productId);
      if (ex) {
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

  const handlePlaceOrder = () => {
    if (!customer || cart.length === 0) return;
    if (paymentMethod === 'subscription') {
      if (!customer.subscription?.active || customer.subscription.remainingCredits < cartCount) {
        store.pushToast('Crédits abonnement insuffisants', undefined, 'alert');
        return;
      }
    }
    if (paymentMethod === 'loyalty' && customer.freeRewardsAvailable < 1) {
      store.pushToast('Aucun café offert disponible', undefined, 'alert');
      return;
    }

    store.createOrder({
      items: cart,
      paymentMethod,
      source: tableLabel ? 'qr' : 'client',
      tableLabel: tableLabel || 'Retrait comptoir',
      customerId: customer.id,
      customerName: customer.name,
      initialStatus: 'pending',
    });
    setCart([]);
    setShowCart(false);
    setTab('menu');
  };

  const handleEnablePush = async () => {
    const res = await requestBrowserNotificationPermission();
    setNotifPerm(res);
    if (res === 'granted') {
      store.addNotification(
        {
          kind: 'passage_offer',
          title: 'Notifications activées',
          body: 'Vous recevrez nos nouveaux produits, offres de passage et récompenses fidélité.',
          audience: 'client',
          targetCustomerId: customer?.id,
        },
        { fireBrowserPush: true, toast: true }
      );
    }
  };

  if (!customer) return null;

  const progressPct = Math.min(
    100,
    Math.round((customer.stamps / state.settings.loyaltyTarget) * 100)
  );

  return (
    <div className="min-h-dvh bg-[#121110] text-[#EDE0CF]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#2F2A24] bg-[#121110]/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <div className="flex items-center gap-3 min-w-0">
            <BrandMark size="sm" />
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-[#E6C394]">
                Athar Café
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#9E9384] md:flex">
            {(
              [
                { id: 'home', label: 'Ma Carte' },
                { id: 'menu', label: 'Menu & Nouveautés' },
                { id: 'subscriptions', label: 'Abonnements' },
                {
                  id: 'alerts',
                  label: `Notifications${unreadCount > 0 ? ` (${unreadCount})` : ''}`,
                },
              ] as const
            ).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  setTab(n.id);
                  if (n.id === 'alerts') store.markAllNotificationsRead('client');
                }}
                className={`transition-colors whitespace-nowrap cursor-pointer ${
                  tab === n.id ? 'text-[#E6C394]' : 'hover:text-[#F7F1E8]'
                }`}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => onSwitchRole('hub')}
              className="flex min-h-[38px] items-center justify-center rounded-lg border border-[#2F2A24] bg-[#181614] px-2.5 text-xs text-[#9E9384] hover:text-[#F7F1E8] cursor-pointer"
              title="Changer d'espace"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:px-6 lg:pb-12">
        {tableLabel && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#23523B] bg-[#163626]/80 px-4 py-3 text-sm text-[#F7F1E8]">
            <span>
              Bienvenue ! Vous commandez depuis <strong className="text-[#E6C394]">{tableLabel}</strong>.
            </span>
            <button
              type="button"
              onClick={() => setTab('menu')}
              className="text-xs font-semibold text-[#E6C394] underline whitespace-nowrap cursor-pointer"
            >
              Voir le menu
            </button>
          </div>
        )}

        {tab === 'home' && (
          <div className="space-y-8">
            {/* Hero Digital Loyalty Card + Personal QR */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#D4A36A]/40 bg-[#181614] p-6 sm:p-8 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-[#D4A36A]">
                      Carte Fidélité · {state.settings.shopNameAr}
                    </p>
                    <h1 className="font-display text-3xl font-semibold text-[#F7F1E8]">
                      Bonjour, {customer.name.split(' ')[0]}
                    </h1>
                    <p className="font-arabic text-sm text-[#9E9384]" dir="rtl">
                      {state.settings.sloganAr}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-3xl font-semibold tabular-nums text-[#E6C394]">
                      {customer.stamps}
                      <span className="text-base text-[#9E9384]">
                        /{state.settings.loyaltyTarget}
                      </span>
                    </p>
                    <p className="text-xs text-[#9E9384]">tampons cumulés</p>
                  </div>
                </div>

                {/* Stamp grid */}
                <div className="grid grid-cols-5 gap-2.5 sm:gap-3">
                  {Array.from({ length: state.settings.loyaltyTarget }).map((_, idx) => {
                    const filled = idx < customer.stamps;
                    return (
                      <div
                        key={idx}
                        className={`flex aspect-square items-center justify-center rounded-xl border transition-colors ${
                          filled
                            ? 'border-[#D4A36A] bg-[#D4A36A] text-[#121110]'
                            : 'border-[#2F2A24] bg-[#121110] text-[#9E9384]/50'
                        }`}
                      >
                        <Coffee className="h-5 w-5" />
                      </div>
                    );
                  })}
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#2B2722]">
                    <div
                      className="h-full rounded-full bg-[#D4A36A] transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#9E9384]">
                      Plus que{' '}
                      <strong className="text-[#EDE0CF]">
                        {Math.max(0, state.settings.loyaltyTarget - customer.stamps)}
                      </strong>{' '}
                      café(s) pour une boisson offerte
                    </span>
                    {customer.freeRewardsAvailable > 0 && (
                      <span className="font-semibold text-[#7DC499]">
                        {customer.freeRewardsAvailable} boisson offerte disponible
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 text-center lg:col-span-5">
                <QRCodeCard
                  value={`${window.location.origin}/?role=barista&customer=${encodeURIComponent(
                    customer.qrCode
                  )}`}
                  size={172}
                  label="Ma Carte QR Athar Café"
                  theme="cream"
                />
                <div>
                  <p className="font-mono text-sm font-semibold text-[#E6C394]">
                    {customer.qrCode}
                  </p>
                  <p className="mt-1 text-xs text-[#9E9384]">
                    Présentez ce QR au barista à chaque passage pour cumuler vos
                    tampons ou utiliser votre abonnement.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => store.triggerQRScan('qr-passage')}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#2F2A24] bg-[#211E1A] px-3.5 text-xs font-medium text-[#EDE0CF] hover:border-[#D4A36A]/50 cursor-pointer"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#D4A36A]" />
                  Simuler un scan QR passage
                </button>
              </div>
            </div>

            {/* Active Subscription + New products */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#9E9384]">Mon abonnement</p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[#F7F1E8]">
                      {customer.subscription?.active
                        ? customer.subscription.planName
                        : 'Aucun pass actif'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('subscriptions')}
                    className="text-xs font-semibold text-[#D4A36A] hover:text-[#E6C394] whitespace-nowrap cursor-pointer"
                  >
                    {customer.subscription?.active ? 'Gérer' : 'Découvrir'} →
                  </button>
                </div>
                {customer.subscription?.active ? (
                  <div className="space-y-2">
                    <p className="font-mono text-2xl font-semibold tabular-nums text-[#E6C394]">
                      {customer.subscription.remainingCredits}{' '}
                      <span className="text-xs font-sans text-[#9E9384]">
                        / {customer.subscription.totalCredits} cafés restants
                      </span>
                    </p>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#2B2722]">
                      <div
                        className="h-full rounded-full bg-[#23523B]"
                        style={{
                          width: `${Math.round(
                            (customer.subscription.remainingCredits /
                              customer.subscription.totalCredits) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#9E9384]">
                    Économisez jusqu’à 30 % sur vos cafés du mois avec un pass
                    mensuel Athar Café.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-[#2F2A24] bg-[#181614] p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs text-[#D4A36A]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Nouveautés du moment
                    </p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[#F7F1E8]">
                      À découvrir au comptoir
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCatFilter('new');
                      setTab('menu');
                    }}
                    className="text-xs font-semibold text-[#D4A36A] hover:text-[#E6C394] whitespace-nowrap cursor-pointer"
                  >
                    Tout voir →
                  </button>
                </div>
                <ul className="divide-y divide-[#2F2A24]">
                  {newProducts.slice(0, 3).map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#F7F1E8]">{p.name}</p>
                        <p className="font-arabic text-xs text-[#9E9384]">{p.nameAr}</p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#E6C394]">
                        {p.price} {state.settings.currency}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Push notification opt-in + account selector */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2F2A24] bg-[#181614] p-5">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[#F7F1E8]">
                  Ne ratez aucun nouveau produit ni avantage fidélité
                </p>
                <p className="text-xs text-[#9E9384]">
                  {notifPerm === 'granted'
                    ? 'Notifications push actives sur cet appareil.'
                    : 'Activez les alertes pour recevoir nos rappels et offres de passage.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                  <button
                    type="button"
                    onClick={handleEnablePush}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 text-xs font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    Activer les notifications
                  </button>
                )}
                <select
                  aria-label="Compte client actif (démo)"
                  value={customer.id}
                  onChange={(e) => store.setActiveCustomerId(e.target.value)}
                  className="min-h-[40px] rounded-lg border border-[#2F2A24] bg-[#121110] px-3 text-xs text-[#EDE0CF]"
                >
                  {state.customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      Compte : {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {tab === 'menu' && (
          <div className="space-y-6">
            {myActiveOrders.length > 0 && (
              <div className="rounded-xl border border-[#23523B] bg-[#163626]/70 p-4">
                <p className="text-xs font-semibold text-[#E6C394]">
                  Suivi de votre commande en cours
                </p>
                {myActiveOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <span className="text-[#F7F1E8]">
                      Ticket <strong className="font-mono">#{ord.ticketNumber}</strong> ·{' '}
                      {ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </span>
                    <span className="font-medium text-[#E6C394]">
                      {ord.status === 'pending'
                        ? 'Reçue par le barista'
                        : ord.status === 'preparing'
                          ? 'En préparation'
                          : 'Prête au comptoir !'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                  Carte &amp; Nouveautés
                </h1>
                <p className="font-arabic text-xs text-[#D4A36A]">
                  قهوة · مخبوزات · مشروبات متنوعة
                </p>
              </div>

              {cartCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCart(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#D4A36A] px-4 text-xs font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  Panier ({cartCount}) · {cartTotal} {state.settings.currency}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tout' },
                  { id: 'new', label: 'Nouveautés' },
                  { id: 'cafe', label: 'Café' },
                  { id: 'boissons', label: 'Boissons' },
                  { id: 'patisseries', label: 'Pâtisseries' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCatFilter(f.id)}
                  className={`min-h-[40px] rounded-lg border px-3.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    catFilter === f.id
                      ? 'border-[#D4A36A] bg-[#D4A36A] text-[#121110]'
                      : 'border-[#2F2A24] bg-[#181614] text-[#9E9384] hover:text-[#F7F1E8]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => {
                const inCart = cart.find((i) => i.productId === p.id);
                return (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-[#2F2A24] bg-[#181614] p-5"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#9E9384]">
                        {p.category === 'cafe'
                          ? 'Café'
                          : p.category === 'boissons'
                            ? 'Boisson'
                            : 'Pâtisserie'}
                        {p.isNew && (
                          <span className="ml-1.5 font-semibold text-[#D4A36A]">
                            · Nouveau
                          </span>
                        )}
                      </p>
                      <h3 className="font-display text-lg font-semibold text-[#F7F1E8]">
                        {p.name}
                      </h3>
                      <p className="font-arabic text-xs text-[#D4A36A]">{p.nameAr}</p>
                      <p className="pt-1 text-xs leading-relaxed text-[#9E9384]">
                        {p.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="font-mono text-base font-semibold tabular-nums text-[#E6C394]">
                        {p.price} {state.settings.currency}
                      </span>
                      {inCart ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQty(p.id, -1)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] bg-[#211E1A] cursor-pointer"
                            aria-label="Retirer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center font-mono text-sm">
                            {inCart.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(p.id, 1)}
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D4A36A] text-[#121110] cursor-pointer"
                            aria-label="Ajouter"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(p.id, p.name, p.price)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4A36A]/45 bg-[#211E1A] px-3.5 text-xs font-semibold text-[#E6C394] hover:bg-[#D4A36A] hover:text-[#121110] cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Ajouter
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'subscriptions' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                Abonnements Athar Café
              </h1>
              <p className="text-xs text-[#9E9384]">
                Activez votre pass mensuel et commandez sans compter chaque matin.
              </p>
            </div>

            {customer.subscription?.active && (
              <div className="rounded-2xl border border-[#23523B] bg-[#163626]/70 p-6">
                <p className="text-xs text-[#E6C394]">Votre pass actif</p>
                <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                      {customer.subscription.planName}
                    </h2>
                    <p className="mt-1 text-xs text-[#EDE0CF]/80">
                      Valable jusqu’au{' '}
                      {new Date(customer.subscription.expiresAt).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <p className="font-mono text-3xl font-semibold tabular-nums text-[#E6C394]">
                    {customer.subscription.remainingCredits}/
                    {customer.subscription.totalCredits}{' '}
                    <span className="text-xs font-sans text-[#EDE0CF]/80">boissons</span>
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-5 md:grid-cols-3">
              {state.plans
                .filter((p) => p.active)
                .map((plan) => {
                  const isCurrent =
                    customer.subscription?.active &&
                    customer.subscription.planId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`flex flex-col justify-between gap-6 rounded-2xl border p-6 ${
                        plan.highlighted
                          ? 'border-[#D4A36A] bg-[#211E1A]'
                          : 'border-[#2F2A24] bg-[#181614]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div>
                          <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                            {plan.name}
                          </h3>
                          <p className="font-arabic text-xs text-[#D4A36A]">
                            {plan.nameAr}
                          </p>
                        </div>
                        <p className="font-mono text-3xl font-semibold tabular-nums text-[#E6C394]">
                          {plan.price}{' '}
                          <span className="text-xs font-sans text-[#9E9384]">
                            {state.settings.currency} / mois
                          </span>
                        </p>
                        <p className="text-xs text-[#9E9384]">{plan.description}</p>
                        <ul className="space-y-1.5 pt-2 text-xs text-[#EDE0CF]/90">
                          {plan.perks.map((perk) => (
                            <li key={perk}>— {perk}</li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        onClick={() => store.subscribeCustomer(customer.id, plan.id)}
                        className={`min-h-[44px] w-full rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                          plan.highlighted || isCurrent
                            ? 'bg-[#D4A36A] text-[#121110] hover:bg-[#E6C394]'
                            : 'border border-[#D4A36A]/50 bg-[#181614] text-[#E6C394] hover:bg-[#2B2722]'
                        }`}
                      >
                        {isCurrent ? 'Renouveler ce pass' : 'Souscrire maintenant'}
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {tab === 'alerts' && (
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#F7F1E8]">
                  Notifications &amp; Offres
                </h1>
                <p className="text-xs text-[#9E9384]">
                  Nouveaux produits, offres QR passage, rappels et suivi fidélité
                </p>
              </div>
              {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleEnablePush}
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#D4A36A] px-3.5 text-xs font-semibold text-[#121110] cursor-pointer"
                >
                  <Bell className="h-3.5 w-3.5" />
                  Activer push mobile
                </button>
              )}
            </div>

            {clientNotifications.length === 0 ? (
              <div className="rounded-2xl border border-[#2F2A24] bg-[#181614] p-10 text-center text-sm text-[#9E9384]">
                Aucune notification pour le moment.
              </div>
            ) : (
              <div className="space-y-3">
                {clientNotifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[#2F2A24] bg-[#181614] p-5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-xs text-[#D4A36A]">
                        {n.kind === 'new_product'
                          ? 'Nouveau produit'
                          : n.kind === 'passage_offer'
                            ? 'Offre passage QR'
                            : n.kind === 'reminder_inactive'
                              ? 'Rappel café'
                              : n.kind === 'loyalty'
                                ? 'Fidélité'
                                : n.kind === 'order_ready'
                                  ? 'Commande prête'
                                  : 'Abonnement'}
                        {' · '}
                        <span className="text-[#9E9384]">
                          {formatRelativeDate(n.createdAt)}
                        </span>
                      </p>
                    </div>
                    <h3 className="font-semibold text-[#F7F1E8]">{n.title}</h3>
                    <p className="text-sm leading-relaxed text-[#9E9384]">{n.body}</p>
                    {n.actionTab && (
                      <button
                        type="button"
                        onClick={() =>
                          setTab(n.actionTab as 'home' | 'menu' | 'subscriptions' | 'alerts')
                        }
                        className="pt-1 text-xs font-semibold text-[#D4A36A] hover:text-[#E6C394] cursor-pointer"
                      >
                        {n.actionLabel || 'Ouvrir'} →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Cart drawer modal */}
      {showCart && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-[#2F2A24] bg-[#181614] p-6 sm:rounded-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                Votre commande
              </h3>
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-56 divide-y divide-[#2F2A24] overflow-y-auto">
              {cart.map((it) => (
                <div
                  key={it.productId}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-[#F7F1E8]">{it.name}</p>
                    <p className="font-mono text-xs text-[#9E9384]">
                      {it.price * it.quantity} {state.settings.currency}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQty(it.productId, -1)}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2F2A24] bg-[#211E1A] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-mono text-sm">
                      {it.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(it.productId, 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-[#2F2A24] bg-[#211E1A] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'card', label: 'Carte au comptoir' },
                  { id: 'cash', label: 'Espèces' },
                  { id: 'subscription', label: 'Mon abonnement' },
                  { id: 'loyalty', label: 'Café offert' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`min-h-[40px] rounded-lg border text-xs font-medium cursor-pointer ${
                    paymentMethod === m.id
                      ? 'border-[#D4A36A] bg-[#D4A36A]/20 text-[#E6C394]'
                      : 'border-[#2F2A24] bg-[#121110] text-[#9E9384]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-baseline justify-between border-t border-[#2F2A24] pt-4">
              <span className="text-sm text-[#9E9384]">Total</span>
              <span className="font-mono text-2xl font-semibold text-[#E6C394]">
                {paymentMethod === 'subscription' || paymentMethod === 'loyalty'
                  ? 0
                  : cartTotal}{' '}
                {state.settings.currency}
              </span>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              className="min-h-[48px] w-full rounded-xl bg-[#D4A36A] text-sm font-semibold text-[#121110] hover:bg-[#E6C394] cursor-pointer"
            >
              Envoyer au barista
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#2F2A24] bg-[#161412]/95 backdrop-blur-md pb-safe md:hidden">
        <div className="grid grid-cols-4 h-16">
          {(
            [
              { id: 'home', label: 'Carte QR', icon: Home },
              { id: 'menu', label: 'Menu', icon: Coffee },
              { id: 'subscriptions', label: 'Pass', icon: CreditCard },
              {
                id: 'alerts',
                label: unreadCount > 0 ? `Alertes (${unreadCount})` : 'Alertes',
                icon: Bell,
              },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  if (item.id === 'alerts') store.markAllNotificationsRead('client');
                }}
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
