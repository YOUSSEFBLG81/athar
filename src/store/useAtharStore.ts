import { useCallback, useEffect, useState } from 'react';
import { INITIAL_STATE } from '../data/seed';
import type {
  AppNotification,
  AtharState,
  Customer,
  InventoryItem,
  NotificationKind,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Purchase,
  QRCampaign,
  ShopSettings,
  SubscriptionPlan,
} from '../types';
import { sendBrowserNotification } from '../utils/notifications';

const STORAGE_KEY = 'athar-cafe-state-v1';

function loadState(): AtharState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<AtharState>;
    return {
      ...INITIAL_STATE,
      ...parsed,
      settings: {
        ...INITIAL_STATE.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return INITIAL_STATE;
  }
}

export interface ToastMessage {
  id: string;
  title: string;
  body?: string;
  tone: 'gold' | 'forest' | 'alert';
}

export function useAtharStore() {
  const [state, setState] = useState<AtharState>(loadState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((title: string, body?: string, tone: ToastMessage['tone'] = 'gold') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, title, body, tone }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist to localStorage whenever state changes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full or unavailable
    }
  }, [state]);

  // Cross-tab synchronization
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as AtharState);
        } catch {
          // ignore corrupted payload
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addNotification = useCallback(
    (
      payload: {
        kind: NotificationKind;
        title: string;
        body: string;
        audience: AppNotification['audience'];
        targetCustomerId?: string;
        actionLabel?: string;
        actionTab?: string;
      },
      options?: { fireBrowserPush?: boolean; toast?: boolean }
    ) => {
      const notif: AppNotification = {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: new Date().toISOString(),
        read: false,
        ...payload,
      };
      setState((prev) => ({
        ...prev,
        notifications: [notif, ...prev.notifications].slice(0, 80),
      }));
      if (options?.fireBrowserPush !== false) {
        sendBrowserNotification(notif.title, notif.body);
      }
      if (options?.toast !== false) {
        pushToast(
          notif.title,
          notif.body,
          notif.kind === 'stock_alert' ? 'alert' : notif.kind === 'loyalty' || notif.kind === 'order_ready' ? 'forest' : 'gold'
        );
      }
      return notif;
    },
    [pushToast]
  );

  // Products CRUD
  const addProduct = useCallback(
    (data: Omit<Product, 'id' | 'createdAt'>, announceNew = true) => {
      const product: Product = {
        ...data,
        id: `prod-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        products: [product, ...prev.products],
      }));
      if (announceNew && product.isNew) {
        addNotification({
          kind: 'new_product',
          title: `Nouveau produit : ${product.name}`,
          body: `${product.description} Disponible à ${product.price} DH.`,
          audience: 'all',
          actionLabel: 'Voir le menu',
          actionTab: 'menu',
        });
      } else {
        pushToast('Produit ajouté', `${product.name} · ${product.price} DH`, 'forest');
      }
    },
    [addNotification, pushToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      pushToast('Produit mis à jour', undefined, 'gold');
    },
    [pushToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
      }));
      pushToast('Produit supprimé', undefined, 'gold');
    },
    [pushToast]
  );

  // Orders / Sales
  const createOrder = useCallback(
    (params: {
      items: OrderItem[];
      paymentMethod: Order['paymentMethod'];
      source: Order['source'];
      customerId?: string;
      customerName?: string;
      tableLabel?: string;
      notes?: string;
      initialStatus?: OrderStatus;
    }) => {
      const totalCups = params.items.reduce((acc, it) => acc + it.quantity, 0);
      const rawTotal = params.items.reduce((acc, it) => acc + it.price * it.quantity, 0);
      const finalTotal =
        params.paymentMethod === 'loyalty' || params.paymentMethod === 'subscription' ? 0 : rawTotal;

      let createdTicket = 0;
      let earnedFree = false;
      let customerFullName = params.customerName || 'Client passage';

      setState((prev) => {
        createdTicket = prev.nextTicketNumber;
        const matchedCustomer = params.customerId
          ? prev.customers.find((c) => c.id === params.customerId)
          : undefined;
        if (matchedCustomer) {
          customerFullName = matchedCustomer.name;
        }

        const newOrder: Order = {
          id: `ord-${createdTicket}-${Date.now()}`,
          ticketNumber: createdTicket,
          customerId: params.customerId,
          customerName: customerFullName,
          items: params.items,
          total: finalTotal,
          paymentMethod: params.paymentMethod,
          source: params.source,
          tableLabel: params.tableLabel,
          notes: params.notes,
          status: params.initialStatus ?? (params.source === 'barista' ? 'served' : 'pending'),
          createdAt: new Date().toISOString(),
        };

        const updatedProducts = prev.products.map((prod) => {
          const item = params.items.find((i) => i.productId === prod.id);
          if (!item) return prod;
          return { ...prod, stockCount: Math.max(0, prod.stockCount - item.quantity) };
        });

        const updatedCustomers = prev.customers.map((cust) => {
          if (cust.id !== params.customerId) return cust;
          let nextStamps = cust.stamps;
          let nextRewards = cust.freeRewardsAvailable;
          let nextSub = cust.subscription;

          if (params.paymentMethod === 'loyalty' && nextRewards > 0) {
            nextRewards -= 1;
          } else {
            nextStamps += totalCups;
            if (nextStamps >= prev.settings.loyaltyTarget) {
              const rewardsWon = Math.floor(nextStamps / prev.settings.loyaltyTarget);
              nextStamps = nextStamps % prev.settings.loyaltyTarget;
              nextRewards += rewardsWon;
              earnedFree = true;
            }
          }

          if (params.paymentMethod === 'subscription' && nextSub && nextSub.active) {
            nextSub = {
              ...nextSub,
              remainingCredits: Math.max(0, nextSub.remainingCredits - totalCups),
            };
          }

          return {
            ...cust,
            stamps: nextStamps,
            totalCoffees: cust.totalCoffees + totalCups,
            freeRewardsAvailable: nextRewards,
            lastVisitAt: new Date().toISOString(),
            subscription: nextSub,
          };
        });

        return {
          ...prev,
          nextTicketNumber: prev.nextTicketNumber + 1,
          orders: [newOrder, ...prev.orders],
          products: updatedProducts,
          customers: updatedCustomers,
        };
      });

      if (earnedFree && params.customerId) {
        addNotification({
          kind: 'loyalty',
          title: 'Félicitations ! 1 café offert gagné',
          body: `${customerFullName} a complété sa carte fidélité Athar Café.`,
          audience: 'client',
          targetCustomerId: params.customerId,
          actionLabel: 'Voir ma carte',
          actionTab: 'home',
        });
      } else {
        pushToast(
          `Commande #${createdTicket} enregistrée`,
          params.paymentMethod === 'subscription'
            ? `Pass abonnement débité (${totalCups} boisson${totalCups > 1 ? 's' : ''})`
            : params.paymentMethod === 'loyalty'
              ? 'Café offert fidélité utilisé'
              : `${rawTotal} DH · ${customerFullName}`,
          'forest'
        );
      }

      return createdTicket;
    },
    [addNotification, pushToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      let targetOrder: Order | undefined;
      setState((prev) => {
        targetOrder = prev.orders.find((o) => o.id === orderId);
        return {
          ...prev,
          orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
        };
      });

      if (status === 'ready' && targetOrder) {
        addNotification({
          kind: 'order_ready',
          title: `Commande #${targetOrder.ticketNumber} prête`,
          body: `${targetOrder.customerName}, votre commande Athar Café vous attend au comptoir.`,
          audience: 'client',
          targetCustomerId: targetOrder.customerId,
          actionLabel: 'Suivre',
          actionTab: 'menu',
        });
      } else {
        pushToast('Statut mis à jour', undefined, 'gold');
      }
    },
    [addNotification, pushToast]
  );

  // Purchases & Inventory
  const addPurchase = useCallback(
    (data: Omit<Purchase, 'id' | 'totalCost'>) => {
      const totalCost = Math.round(data.quantity * data.unitCost * 100) / 100;
      const purchase: Purchase = {
        ...data,
        id: `pur-${Date.now()}`,
        totalCost,
      };
      setState((prev) => ({
        ...prev,
        purchases: [purchase, ...prev.purchases],
      }));
      pushToast('Achat enregistré', `${purchase.itemName} · ${totalCost} DH`, 'forest');
    },
    [pushToast]
  );

  const updateInventoryItem = useCallback(
    (id: string, patch: Partial<InventoryItem>) => {
      setState((prev) => ({
        ...prev,
        inventory: prev.inventory.map((it) =>
          it.id === id ? { ...it, ...patch, lastUpdated: new Date().toISOString() } : it
        ),
      }));
    },
    []
  );

  const reportLowStock = useCallback(
    (itemId: string) => {
      const item = state.inventory.find((i) => i.id === itemId);
      if (!item) return;
      updateInventoryItem(itemId, { alertSentByBarista: true });
      addNotification({
        kind: 'stock_alert',
        title: `Alerte stock : ${item.name}`,
        body: `Stock signalé bas par le barista (${item.quantity} ${item.unit} restant).`,
        audience: 'admin',
        actionLabel: 'Ouvrir les achats',
        actionTab: 'finance',
      });
    },
    [state.inventory, updateInventoryItem, addNotification]
  );

  // Customers, Loyalty & Reminders
  const addCustomer = useCallback(
    (data: { name: string; phone: string; email: string }) => {
      const id = `cust-${Date.now()}`;
      const qrCode = `ATHAR-CL-${Math.floor(1000 + Math.random() * 8999)}`;
      const customer: Customer = {
        id,
        name: data.name.trim(),
        phone: data.phone.trim(),
        email: data.email.trim(),
        qrCode,
        stamps: 0,
        totalCoffees: 0,
        freeRewardsAvailable: 0,
        lastVisitAt: new Date().toISOString(),
        joinedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        customers: [customer, ...prev.customers],
      }));
      pushToast('Client ajouté', `${customer.name} · ${qrCode}`, 'forest');
      return customer;
    },
    [pushToast]
  );

  const addStampByCustomerId = useCallback(
    (customerId: string, count = 1) => {
      let customerName = '';
      let wonFree = false;
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) => {
          if (c.id !== customerId) return c;
          customerName = c.name;
          let nextStamps = c.stamps + count;
          let nextRewards = c.freeRewardsAvailable;
          if (nextStamps >= prev.settings.loyaltyTarget) {
            nextRewards += Math.floor(nextStamps / prev.settings.loyaltyTarget);
            nextStamps = nextStamps % prev.settings.loyaltyTarget;
            wonFree = true;
          }
          return {
            ...c,
            stamps: nextStamps,
            totalCoffees: c.totalCoffees + count,
            freeRewardsAvailable: nextRewards,
            lastVisitAt: new Date().toISOString(),
          };
        }),
      }));

      if (wonFree) {
        addNotification({
          kind: 'loyalty',
          title: 'Café offert débloqué',
          body: `${customerName} a atteint sa récompense fidélité Athar Café.`,
          audience: 'client',
          targetCustomerId: customerId,
        });
      } else {
        pushToast(`+${count} tampon fidélité`, customerName, 'forest');
      }
    },
    [addNotification, pushToast]
  );

  const remindInactiveCustomer = useCallback(
    (customerId: string, customMessage?: string) => {
      const customer = state.customers.find((c) => c.id === customerId);
      if (!customer) return;
      const body =
        customMessage ||
        `Bonjour ${customer.name}, votre café Athar vous manque ! Passez aujourd'hui et recevez +1 tampon fidélité bonus.`;
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId ? { ...c, lastRemindedAt: new Date().toISOString() } : c
        ),
      }));
      addNotification({
        kind: 'reminder_inactive',
        title: `Rappel envoyé à ${customer.name}`,
        body,
        audience: 'client',
        targetCustomerId: customerId,
        actionLabel: 'Commander',
        actionTab: 'menu',
      });
    },
    [state.customers, addNotification]
  );

  const setActiveCustomerId = useCallback((customerId: string) => {
    setState((prev) => ({ ...prev, activeCustomerId: customerId }));
  }, []);

  // Subscriptions
  const subscribeCustomer = useCallback(
    (customerId: string, planId: string) => {
      const plan = state.plans.find((p) => p.id === planId);
      const customer = state.customers.find((c) => c.id === customerId);
      if (!plan || !customer) return;

      const expiresAt = new Date(Date.now() + plan.periodDays * 86400000).toISOString();
      setState((prev) => ({
        ...prev,
        customers: prev.customers.map((c) =>
          c.id === customerId
            ? {
                ...c,
                subscription: {
                  planId: plan.id,
                  planName: plan.name,
                  remainingCredits: plan.monthlyCredits,
                  totalCredits: plan.monthlyCredits,
                  startedAt: new Date().toISOString(),
                  expiresAt,
                  active: true,
                },
              }
            : c
        ),
      }));

      addNotification({
        kind: 'subscription',
        title: `Abonnement activé : ${plan.name}`,
        body: `${customer.name} dispose maintenant de ${plan.monthlyCredits} boissons valables ${plan.periodDays} jours.`,
        audience: 'client',
        targetCustomerId: customerId,
        actionLabel: 'Voir mon pass',
        actionTab: 'subscriptions',
      });
    },
    [state.plans, state.customers, addNotification]
  );

  const addPlan = useCallback(
    (plan: Omit<SubscriptionPlan, 'id'>) => {
      setState((prev) => ({
        ...prev,
        plans: [...prev.plans, { ...plan, id: `plan-${Date.now()}` }],
      }));
      pushToast('Formule créée', plan.name, 'forest');
    },
    [pushToast]
  );

  const updatePlan = useCallback(
    (id: string, patch: Partial<SubscriptionPlan>) => {
      setState((prev) => ({
        ...prev,
        plans: prev.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      pushToast('Formule mise à jour', undefined, 'gold');
    },
    [pushToast]
  );

  const deletePlan = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        plans: prev.plans.filter((p) => p.id !== id),
      }));
      pushToast('Formule supprimée', undefined, 'gold');
    },
    [pushToast]
  );

  // QR Campaigns
  const addQRCampaign = useCallback(
    (data: Omit<QRCampaign, 'id' | 'scans' | 'createdAt'>) => {
      const qr: QRCampaign = {
        ...data,
        id: `qr-${Date.now()}`,
        scans: 0,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        qrCampaigns: [qr, ...prev.qrCampaigns],
      }));
      pushToast('QR Code créé', qr.label, 'forest');
      return qr;
    },
    [pushToast]
  );

  const triggerQRScan = useCallback(
    (campaignId: string) => {
      const campaign = state.qrCampaigns.find((q) => q.id === campaignId || q.type === campaignId);
      if (!campaign) return null;
      setState((prev) => ({
        ...prev,
        qrCampaigns: prev.qrCampaigns.map((q) =>
          q.id === campaign.id ? { ...q, scans: q.scans + 1 } : q
        ),
      }));
      addNotification({
        kind: campaign.type === 'menu' ? 'new_product' : 'passage_offer',
        title: campaign.promoTitle,
        body: campaign.promoMessage,
        audience: 'client',
        actionLabel: campaign.type === 'menu' ? 'Voir le menu' : 'Découvrir',
        actionTab: campaign.type === 'menu' || campaign.type === 'table' ? 'menu' : 'home',
      });
      return campaign;
    },
    [state.qrCampaigns, addNotification]
  );

  const deleteQRCampaign = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        qrCampaigns: prev.qrCampaigns.filter((q) => q.id !== id),
      }));
      pushToast('QR Code supprimé', undefined, 'gold');
    },
    [pushToast]
  );

  const markAllNotificationsRead = useCallback((audience?: AppNotification['audience']) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        !audience || n.audience === 'all' || n.audience === audience ? { ...n, read: true } : n
      ),
    }));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<ShopSettings>) => {
      setState((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      pushToast('Paramètres enregistrés', undefined, 'forest');
    },
    [pushToast]
  );

  const resetDemoData = useCallback(() => {
    window.localStorage.removeItem(STORAGE_KEY);
    setState(INITIAL_STATE);
    pushToast('Données réinitialisées', 'Catalogue et compteurs Athar Café restaurés.', 'gold');
  }, [pushToast]);

  return {
    state,
    toasts,
    dismissToast,
    pushToast,
    addNotification,
    addProduct,
    updateProduct,
    deleteProduct,
    createOrder,
    updateOrderStatus,
    addPurchase,
    updateInventoryItem,
    reportLowStock,
    addCustomer,
    addStampByCustomerId,
    remindInactiveCustomer,
    setActiveCustomerId,
    subscribeCustomer,
    addPlan,
    updatePlan,
    deletePlan,
    addQRCampaign,
    triggerQRScan,
    deleteQRCampaign,
    markAllNotificationsRead,
    updateSettings,
    resetDemoData,
  };
}

export type AtharStore = ReturnType<typeof useAtharStore>;
