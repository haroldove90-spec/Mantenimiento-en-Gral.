import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { normalizeRole } from './types';
import { Navbar } from './components/Navbar';
import { HomeDashboard } from './components/HomeDashboard';
import { OfficeDashboard } from './components/OfficeModule/OfficeDashboard';
import { OwnerDashboard } from './components/OwnerModule/OwnerDashboard';
import { TechMobileView } from './components/TechModule/TechMobileView';
import { ClientPortalView } from './components/ClientModule/ClientPortalView';
import { CreateOrderModal } from './components/OfficeModule/CreateOrderModal';
import { NotificationToast } from './components/NotificationToast';
import { SaveTelemetryToast } from './components/SaveTelemetryToast';
import { SupabaseAuditModal } from './components/SupabaseAuditModal';

function MainContent() {
  const { activeRole, currentUser, isAuditModalOpen, setIsAuditModalOpen } = useApp();
  const [isNavCreateOpen, setIsNavCreateOpen] = useState(false);

  // RBAC Guard: Restrict views based on currentUser role
  let effectiveRole = activeRole;
  if (currentUser) {
    const normRole = normalizeRole(currentUser.role);
    if (normRole === 'tech' && (activeRole === 'owner' || activeRole === 'office')) {
      effectiveRole = 'tech';
    } else if (normRole === 'office' && activeRole === 'owner') {
      effectiveRole = 'office';
    } else if (normRole === 'client' && (activeRole === 'owner' || activeRole === 'office' || activeRole === 'tech')) {
      effectiveRole = 'client';
    }
  }

  return (
    <div className="min-h-screen bg-white text-sij-dark font-sans flex flex-col selection:bg-sij-cyan selection:text-white max-w-full overflow-x-hidden">
      {/* Navigation (Left Sidebar on desktop, Top Header + Bottom Navbar on Mobile/Tablet) */}
      <Navbar onOpenCreateModal={() => setIsNavCreateOpen(true)} />

      {/* Main Content Area (Offset for Desktop Sidebar when inside a role module) */}
      <main className={`flex-1 transition-all ${effectiveRole !== 'home' ? 'lg:pl-64 pb-24 lg:pb-0' : 'pb-8'}`}>
        {effectiveRole === 'home' && <HomeDashboard />}
        {effectiveRole === 'owner' && <OwnerDashboard />}
        {effectiveRole === 'office' && <OfficeDashboard />}
        {effectiveRole === 'tech' && <TechMobileView />}
        {effectiveRole === 'client' && <ClientPortalView />}
      </main>

      {/* Global Quick Modal for Navbar */}
      <CreateOrderModal
        isOpen={isNavCreateOpen}
        onClose={() => setIsNavCreateOpen(false)}
      />

      {/* Global Real-time Notification Banner / Toast */}
      <NotificationToast />

      {/* Global Supabase Save Telemetry Toast */}
      <SaveTelemetryToast />

      {/* Global Supabase Audit & Diagnostics Modal */}
      <SupabaseAuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
      />

      {/* Clean Subtle Footer */}
      <footer className={`${activeRole !== 'home' ? 'lg:pl-64 pb-20 lg:pb-0' : ''} border-t border-slate-200 bg-white py-3 text-center text-xs text-slate-500 no-print`}>
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            © {new Date().getFullYear()} Sistema de Mantenimiento & Servicios
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Módulos por Rol: Oficina • Técnico • Cliente
          </span>
        </div>
      </footer>
    </div>
  );
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  declare props: Readonly<ErrorBoundaryProps>;
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error?.message || 'Error inesperado de renderizado' };
  }

  componentDidCatch(error: Error) {
    console.error('AppErrorBoundary capturó un error:', error);
    // If localStorage quota caused the crash, proactively clear heavy cached orders
    if (
      error?.name === 'QuotaExceededError' ||
      String(error?.message || '').toLowerCase().includes('quota')
    ) {
      try {
        localStorage.removeItem('app_service_orders');
      } catch {}
    }
  }

  handleClearAndReload = () => {
    try {
      localStorage.removeItem('app_service_orders');
      localStorage.removeItem('app_supabase_telemetry_logs');
      localStorage.removeItem('app_notifications');
    } catch {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-lg max-w-md w-full p-6 text-center space-y-4">
            <h1 className="text-lg font-extrabold text-slate-900">
              Se detectó un problema al cargar el sistema
            </h1>
            <p className="text-sm text-slate-600">
              La memoria caché del navegador pudo haberse saturado. Haz clic en el botón para restaurar el sistema de forma segura sin perder tus datos en la nube.
            </p>
            <button
              type="button"
              onClick={this.handleClearAndReload}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-colors cursor-pointer"
            >
              Limpiar caché y recargar sistema
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppProvider>
        <MainContent />
      </AppProvider>
    </AppErrorBoundary>
  );
}
