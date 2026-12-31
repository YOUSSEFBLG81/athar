import { useEffect, useRef, useState } from 'react';
import { QrCode, X } from 'lucide-react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { BaristaInterface } from './components/barista/BaristaInterface';
import { ClientInterface } from './components/client/ClientInterface';
import { PinGateModal } from './components/PinGateModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RoleHub } from './components/RoleHub';
import { ToastHost } from './components/ToastHost';
import { useAtharStore } from './store/useAtharStore';
import type { QRCampaign, UserRole } from './types';
import { daysSince } from './utils/notifications';

export default function App() {
  const store = useAtharStore();
  const [role, setRole] = useState<UserRole>('hub');
  const [clientInitialTab, setClientInitialTab] = useState<string>('home');
  const [tableLabel, setTableLabel] = useState<string | undefined>(undefined);
  const [pendingPinRole, setPendingPinRole] = useState<'admin' | 'barista' | null>(null);
  const [unlockedRoles, setUnlockedRoles] = useState<{ admin: boolean; barista: boolean }>({
    admin: false,
    barista: false,
  });
  const [qrWelcome, setQrWelcome] = useState<QRCampaign | null>(null);
  const qrHandledRef = useRef(false);

  // Handle QR deep links when scanning from phone camera (e.g. /?role=client&qr=qr-passage)
  useEffect(() => {
    if (qrHandledRef.current) return;
    qrHandledRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const paramRole = params.get('role') as UserRole | null;
    const qrId = params.get('qr');

    if (qrId) {
      const campaign = store.triggerQRScan(qrId);
      setRole('client');
      if (campaign) {
        setQrWelcome(campaign);
        if (campaign.type === 'menu') {
          setClientInitialTab('menu');
        } else if (campaign.type === 'table') {
          setClientInitialTab('menu');
          setTableLabel(campaign.tableNumber || campaign.label);
        } else {
          setClientInitialTab('home');
        }
      }
      // Clean URL without reloading
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    if (paramRole === 'client' || paramRole === 'barista' || paramRole === 'admin') {
      setRole(paramRole);
    }
  }, [store]);

  const handleSelectRole = (next: UserRole) => {
    if (next === 'admin' && !unlockedRoles.admin) {
      setPendingPinRole('admin');
      return;
    }
    if (next === 'barista' && !unlockedRoles.barista) {
      setPendingPinRole('barista');
      return;
    }
    setRole(next);
  };

  const handleTestScanInClient = (campaignId: string) => {
    const campaign = store.triggerQRScan(campaignId);
    if (campaign) {
      setQrWelcome(campaign);
      if (campaign.type === 'menu') {
        setClientInitialTab('menu');
        setTableLabel(undefined);
      } else if (campaign.type === 'table') {
        setClientInitialTab('menu');
        setTableLabel(campaign.tableNumber || campaign.label);
      } else {
        setClientInitialTab('home');
        setTableLabel(undefined);
      }
    }
    setRole('client');
  };

  const activeOrdersCount = store.state.orders.filter(
    (o) => o.status === 'pending' || o.status === 'preparing' || o.status === 'ready'
  ).length;
  const inactiveClientsCount = store.state.customers.filter(
    (c) => daysSince(c.lastVisitAt) >= store.state.settings.inactivityReminderDays
  ).length;
  const newProductsCount = store.state.products.filter(
    (p) => p.available && p.isNew
  ).length;

  return (
    <>
      {role === 'hub' && (
        <RoleHub
          onSelectRole={handleSelectRole}
          onSimulatePassageQR={() => handleTestScanInClient('qr-passage')}
          activeOrdersCount={activeOrdersCount}
          inactiveClientsCount={inactiveClientsCount}
          newProductsCount={newProductsCount}
        />
      )}

      {role === 'admin' && (
        <AdminDashboard
          store={store}
          onSwitchRole={handleSelectRole}
          onTestScanInClient={handleTestScanInClient}
        />
      )}

      {role === 'barista' && (
        <BaristaInterface store={store} onSwitchRole={handleSelectRole} />
      )}

      {role === 'client' && (
        <ClientInterface
          key={`${clientInitialTab}-${tableLabel ?? 'std'}`}
          store={store}
          onSwitchRole={handleSelectRole}
          initialTab={clientInitialTab}
          tableLabel={tableLabel}
        />
      )}

      {pendingPinRole && (
        <PinGateModal
          roleLabel={pendingPinRole === 'admin' ? 'Admin' : 'Barista'}
          expectedPin={
            pendingPinRole === 'admin'
              ? store.state.settings.adminPin
              : store.state.settings.baristaPin
          }
          onSuccess={() => {
            setUnlockedRoles((prev) => ({ ...prev, [pendingPinRole]: true }));
            setRole(pendingPinRole);
            setPendingPinRole(null);
          }}
          onClose={() => setPendingPinRole(null)}
        />
      )}

      {qrWelcome && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D4A36A]/50 bg-[#181614] p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4A36A]/40 bg-[#211E1A] text-[#D4A36A]">
                  <QrCode className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-[#D4A36A]">{qrWelcome.label}</p>
                  <h3 className="font-display text-xl font-semibold text-[#F7F1E8]">
                    {qrWelcome.promoTitle}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrWelcome(null)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2F2A24] text-[#9E9384] cursor-pointer"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-[#EDE0CF]/90">
              {qrWelcome.promoMessage}
            </p>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2F2A24] pt-4">
              <PWAInstallButton label="Installer sur iOS / Android" />
              <button
                type="button"
                onClick={() => setQrWelcome(null)}
                className="min-h-[44px] rounded-lg border border-[#2F2A24] bg-[#211E1A] px-4 text-sm font-medium text-[#EDE0CF] hover:bg-[#2B2722] cursor-pointer"
              >
                Continuer
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastHost toasts={store.toasts} onDismiss={store.dismissToast} />
    </>
  );
}
