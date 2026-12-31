import React, { useState } from 'react';
import {
  Coffee,
  CreditCard,
  LayoutDashboard,
  LogOut,
  QrCode,
  Receipt,
  Settings,
  Users,
} from 'lucide-react';
import type { AtharStore } from '../../store/useAtharStore';
import type { UserRole } from '../../types';
import { BrandMark } from '../BrandMark';
import { PWAInstallButton } from '../PWAInstallButton';
import {
  AdminFinanceTab,
  AdminMenuTab,
  AdminOverviewTab,
} from './AdminOverviewFinance';
import {
  AdminCustomersTab,
  AdminQRNotificationsTab,
  AdminSettingsTab,
  AdminSubscriptionsTab,
} from './AdminGrowthPanel';

interface AdminDashboardProps {
  store: AtharStore;
  onSwitchRole: (role: UserRole) => void;
  onTestScanInClient: (campaignId: string) => void;
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Tableau de bord', short: 'Accueil', icon: LayoutDashboard },
  { id: 'menu', label: 'Menu & Prix', short: 'Menu', icon: Coffee },
  { id: 'finance', label: 'Achats & Ventes', short: 'Finance', icon: Receipt },
  { id: 'customers', label: 'Clients & Relances', short: 'Clients', icon: Users },
  { id: 'subscriptions', label: 'Abonnements', short: 'Pass', icon: CreditCard },
  { id: 'qr', label: 'QR & Notifications', short: 'QR', icon: QrCode },
  { id: 'settings', label: 'Paramètres', short: 'Réglages', icon: Settings },
] as const;

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  store,
  onSwitchRole,
  onTestScanInClient,
}) => {
  const [activeTab, setActiveTab] = useState<string>('overview');

  return (
    <div className="min-h-dvh bg-[#121110] text-[#EDE0CF] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#2F2A24] bg-[#161412] p-5 lg:flex">
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-1">
            <BrandMark size="md" />
            <div className="min-w-0">
              <p className="font-display text-base font-semibold text-[#F7F1E8] truncate">
                Athar Café
              </p>
              <p className="text-xs text-[#D4A36A]">Espace Admin</p>
            </div>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#D4A36A] text-[#121110]'
                      : 'text-[#9E9384] hover:bg-[#211E1A] hover:text-[#F7F1E8]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#2F2A24] pt-4">
          <button
            type="button"
            onClick={() => onSwitchRole('barista')}
            className="flex min-h-[38px] w-full items-center justify-between rounded-lg px-3 text-xs text-[#9E9384] hover:bg-[#211E1A] hover:text-[#F7F1E8] cursor-pointer"
          >
            <span>Voir espace Barista</span>
            <span>→</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchRole('client')}
            className="flex min-h-[38px] w-full items-center justify-between rounded-lg px-3 text-xs text-[#9E9384] hover:bg-[#211E1A] hover:text-[#F7F1E8] cursor-pointer"
          >
            <span>Voir espace Client</span>
            <span>→</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchRole('hub')}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-lg px-3 text-xs text-[#9E9384] hover:bg-[#211E1A] hover:text-[#F7F1E8] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Accueil portails</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#2F2A24] bg-[#121110]/95 px-4 backdrop-blur-md sm:px-6 lg:h-16 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandMark size="sm" />
            </div>
            <p className="truncate font-display text-base font-semibold text-[#F7F1E8] sm:text-lg">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => onSwitchRole('hub')}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2F2A24] bg-[#181614] px-3 text-xs font-medium text-[#EDE0CF] hover:bg-[#211E1A] lg:hidden cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Portails
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {activeTab === 'overview' && (
            <AdminOverviewTab store={store} onNavigate={setActiveTab} />
          )}
          {activeTab === 'menu' && <AdminMenuTab store={store} />}
          {activeTab === 'finance' && <AdminFinanceTab store={store} />}
          {activeTab === 'customers' && <AdminCustomersTab store={store} />}
          {activeTab === 'subscriptions' && <AdminSubscriptionsTab store={store} />}
          {activeTab === 'qr' && (
            <AdminQRNotificationsTab
              store={store}
              onTestScanInClient={onTestScanInClient}
            />
          )}
          {activeTab === 'settings' && <AdminSettingsTab store={store} />}
        </main>

        {/* Mobile scrollable bottom bar */}
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#2F2A24] bg-[#161412]/95 backdrop-blur-md pb-safe lg:hidden">
          <div className="flex items-center justify-between overflow-x-auto px-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[54px] min-w-[60px] flex-1 flex-col items-center justify-center gap-1 px-1 text-[10px] font-medium whitespace-nowrap cursor-pointer ${
                    isActive ? 'text-[#D4A36A]' : 'text-[#9E9384]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.short}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};
