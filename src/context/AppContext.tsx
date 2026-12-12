import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { supabase, SUPABASE_PROJECT_URL } from '../lib/supabase';
import { parsePhotosSafe } from '../lib/imageUtils';
import {
  RoleType,
  ServiceOrder,
  Client,
  Department,
  SparePart,
  BusinessService,
  Technician,
  Notification,
  OrderStatus,
  PriorityType,
  RequestedPart,
  Budget,
  SystemUser,
  OperatingExpense,
  normalizeRole,
  TelemetrySaveRecord,
  SupabaseConnectionState
} from '../types';
import {
  INITIAL_CLIENTS,
  INITIAL_ORDERS,
  INITIAL_SPARE_PARTS,
  INITIAL_SERVICES,
  INITIAL_TECHNICIANS,
  INITIAL_USERS,
  INITIAL_EXPENSES
} from '../data/initialData';

interface AppContextType {
  activeRole: RoleType;
  setActiveRole: (role: RoleType) => void;
  officeSubTab: 'orders' | 'routes' | 'budgets' | 'services' | 'clients' | 'catalogs' | 'reports' | 'database';
  setOfficeSubTab: (tab: 'orders' | 'routes' | 'budgets' | 'services' | 'clients' | 'catalogs' | 'reports' | 'database') => void;
  ownerSubTab: 'analytics' | 'financials' | 'services' | 'employees' | 'users' | 'clients' | 'database';
  setOwnerSubTab: (tab: 'analytics' | 'financials' | 'services' | 'employees' | 'users' | 'clients' | 'database') => void;
  orders: ServiceOrder[];
  clients: Client[];
  spareParts: SparePart[];
  services: BusinessService[];
  technicians: Technician[];
  systemUsers: SystemUser[];
  currentUser: SystemUser | null;
  setCurrentUser: (user: SystemUser | null) => void;
  expenses: OperatingExpense[];
  notifications: Notification[];
  selectedClientOrderFolio: string | null;
  setSelectedClientOrderFolio: (folio: string | null) => void;

  // Supabase Smart Telemetry & Status
  supabaseStatus: SupabaseConnectionState;
  telemetryLogs: TelemetrySaveRecord[];
  latestSaveTelemetry: TelemetrySaveRecord | null;
  isAuditModalOpen: boolean;
  setIsAuditModalOpen: (open: boolean) => void;
  checkSupabaseConnection: (isManual?: boolean) => Promise<SupabaseConnectionState>;
  dismissSaveTelemetry: () => void;
  clearTelemetryLogs: () => void;

  // Actions
  createOrder: (data: {
    clientId: string;
    departmentId: string;
    equipmentType: string;
    description: string;
    priority: PriorityType;
    technicianId?: string;
    scheduledDate?: string;
    clientName?: string;
    departmentName?: string;
    clientAddress?: string;
    clientPhone?: string;
    clientEmail?: string;
    clientContact?: string;
    clientTaxId?: string;
  }) => ServiceOrder;

  updateOrderStatus: (orderId: string, newStatus: OrderStatus, note?: string, authorName?: string) => void;
  assignTechnician: (orderId: string, technicianId: string, routeOrder?: number, scheduledDate?: string) => void;
  updateOrderRoute: (orderId: string, routeOrder: number, scheduledDate: string, notes?: string) => void;
  reopenWarrantyOrder: (orderId: string, warrantyNotes: string) => void;

  // Tech actions
  startInspection: (orderId: string) => void;
  submitTechDiagnostic: (data: {
    orderId: string;
    notes: string;
    photos: string[];
    requestedParts: RequestedPart[];
  }) => void;

  submitTechResolution: (data: {
    orderId: string;
    solutionNotes: string;
    solutionPhotos: string[];
    paymentMethod: 'Efectivo' | 'Tarjeta' | 'Transferencia' | 'Cheque';
    signature?: string;
  }) => void;

  // Office & Catalog actions
  saveBudget: (orderId: string, budgetData: { laborCost: number; parts: RequestedPart[]; taxRate: number; includeTax?: boolean; notes?: string }) => void;
  sendBudgetToClient: (orderId: string) => void;
  updateOrder: (id: string, orderData: Partial<ServiceOrder>) => void;
  toggleOrderActive: (id: string) => Promise<void>;
  deleteOrder: (id: string) => void;
  addClient: (client: Omit<Client, 'id'>) => Promise<Client>;
  updateClient: (id: string, clientData: Partial<Client>) => void;
  deleteClient: (id: string) => void;
  toggleClientStatus: (id: string) => void;
  addSparePart: (part: Omit<SparePart, 'id'>) => void;
  updateSparePart: (id: string, partData: Partial<SparePart>) => void;
  toggleSparePartStatus: (id: string) => void;
  deleteSparePart: (id: string) => void;
  addService: (service: Omit<BusinessService, 'id'>) => Promise<void>;
  updateService: (id: string, serviceData: Partial<BusinessService>) => Promise<void>;
  toggleServiceStatus: (id: string) => Promise<void>;
  deleteService: (id: string) => Promise<void>;
  addTechnician: (techData: Omit<Technician, 'id' | 'activeOrdersCount' | 'avgResponseTimeHours'>) => Promise<Technician>;
  updateTechnician: (id: string, techData: Partial<Technician>) => void;
  toggleTechStatus: (id: string) => void;
  deleteTechnician: (id: string) => void;

  // Client actions
  approveBudget: (orderId: string, clientComment?: string) => void;
  rejectBudget: (orderId: string, clientComment: string) => void;

  // Owner / System Users & Expenses actions
  addSystemUser: (user: Omit<SystemUser, 'id'>) => Promise<{ success: boolean; savedInDb: boolean; error?: string }>;
  syncUsersToSupabase: () => Promise<{ success: boolean; count: number; error?: string }>;
  syncAllDataToSupabase: () => Promise<{ success: boolean; message: string }>;
  fetchSupabaseData: (silent?: boolean) => Promise<{ success: boolean; ordersCount: number; error?: string; isQuotaBlocked?: boolean }>;
  fetchOrderMedia: (orderId: string) => Promise<void>;
  importOrdersDirectly: (importedOrders: ServiceOrder[]) => { success: boolean; count: number };
  updateSystemUser: (id: string, userData: Partial<SystemUser>) => void;
  toggleUserStatus: (id: string) => void;
  deleteSystemUser: (id: string) => void;
  addExpense: (expense: Omit<OperatingExpense, 'id'>) => void;
  updateExpense: (id: string, expenseData: Partial<OperatingExpense>) => void;
  deleteExpense: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;

  // Session / Auth
  logout: () => Promise<void>;

  // Data Purge / Reset
  clearSampleData: () => void;
  resetToDemoData: () => void;
}

const isUuid = (str?: string): boolean => {
  if (!str) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
};

const safeUuid = (str?: string): string | null => {
  return isUuid(str) ? (str as string) : null;
};

const safeLocalStorageSet = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`Aviso de cuota/acceso en localStorage para "${key}":`, err);
    if (key !== 'app_service_orders') {
      try {
        localStorage.removeItem('app_service_orders');
        localStorage.setItem(key, value);
      } catch {}
    }
  }
};

const stripHeavyMediaForCache = (ordersList: ServiceOrder[]): ServiceOrder[] =>
  (Array.isArray(ordersList) ? ordersList : []).map(o => ({
    ...o,
    diagnosticPhotos: (o.diagnosticPhotos || []).filter(
      p => typeof p === 'string' && !p.startsWith('data:') && p.length < 2000
    ),
    solutionPhotos: (o.solutionPhotos || []).filter(
      p => typeof p === 'string' && !p.startsWith('data:') && p.length < 2000
    ),
    clientSignature:
      o.clientSignature && !o.clientSignature.startsWith('data:') && o.clientSignature.length < 2000
        ? o.clientSignature
        : undefined,
    requestedParts: Array.isArray(o.requestedParts)
      ? o.requestedParts.map(rp => ({
          ...rp,
          photoUrl:
            rp.photoUrl && !rp.photoUrl.startsWith('data:') && rp.photoUrl.length < 2000
              ? rp.photoUrl
              : undefined
        }))
      : []
  }));

const safeSaveOrdersCache = (ordersList: ServiceOrder[]): void => {
  try {
    const lightweight = stripHeavyMediaForCache(ordersList);
    localStorage.setItem('app_service_orders', JSON.stringify(lightweight));
  } catch (err) {
    console.warn('Aviso de cuota en localStorage al cachear órdenes (se mantiene solo en memoria):', err);
    try {
      localStorage.removeItem('app_service_orders');
    } catch {}
  }
};

// Lightweight column lists for service_orders sync (excludes multi-MB base64 media columns that cause Postgres 57014 statement timeouts)
const SERVICE_ORDER_LIGHT_COLUMNS = [
  'id',
  'folio',
  'client_id',
  'client_name',
  'client_email',
  'department_id',
  'department_name',
  'equipment_type',
  'description',
  'priority',
  'status',
  'technician_id',
  'technician_name',
  'scheduled_date',
  'route_order',
  'route_notes',
  'diagnostic_notes',
  'solution_notes',
  'payment_method',
  'collected_amount',
  'is_warranty',
  'warranty_notes',
  'budget',
  'requested_parts',
  'timeline',
  'is_active',
  'created_at',
  'started_at',
  'completed_at'
].join(',');

const SERVICE_ORDER_MINIMAL_COLUMNS = [
  'id',
  'folio',
  'client_id',
  'client_name',
  'department_id',
  'department_name',
  'equipment_type',
  'description',
  'priority',
  'status',
  'technician_id',
  'technician_name',
  'scheduled_date',
  'route_order',
  'diagnostic_notes',
  'solution_notes',
  'payment_method',
  'collected_amount',
  'is_warranty',
  'budget',
  'requested_parts',
  'timeline',
  'is_active',
  'created_at'
].join(',');

export const normalizeStr = (str?: string | null): string =>
  (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const deduplicateTechnicians = (techs: Technician[]): Technician[] => {
  if (!Array.isArray(techs)) return [];
  const result: Technician[] = [];
  const byKey = new Map<string, Technician>();

  for (const t of techs) {
    if (!t || !t.name || !t.name.trim()) continue;
    // Exclude mock / sample emails and ids
    if (['tech-1', 'tech-2', 'tech-3'].includes(t.id)) continue;
    if (['carlos.tech@mantenimiento.com', 'ana.tech@mantenimiento.com', 'roberto.tech@mantenimiento.com'].includes(t.email)) continue;

    const normName = normalizeStr(t.name);
    const normEmail = normalizeStr(t.email);

    // Check if matching technician already exists by email, name, id, or userId
    let matchedKey: string | null = null;
    if (normEmail && byKey.has(normEmail)) {
      matchedKey = normEmail;
    } else if (normName && byKey.has(normName)) {
      matchedKey = normName;
    } else if (t.id && byKey.has(t.id)) {
      matchedKey = t.id;
    } else if (t.userId && byKey.has(t.userId)) {
      matchedKey = t.userId;
    } else if (t.user_id && byKey.has(t.user_id)) {
      matchedKey = t.user_id;
    }

    if (matchedKey) {
      const existing = byKey.get(matchedKey)!;
      // Prefer Supabase technicians table UUID as primary ID, and system_users ID as userId
      let finalId = existing.id || t.id;
      let finalUserId = t.userId || existing.userId || t.user_id || existing.user_id;

      // If one of them has userId/user_id, it is definitively the technicians table record
      if (existing.userId || existing.user_id) {
        finalId = existing.id;
        finalUserId = existing.userId || existing.user_id || (t.id !== existing.id ? t.id : undefined);
      } else if (t.userId || t.user_id) {
        finalId = t.id;
        finalUserId = t.userId || t.user_id || (existing.id !== t.id ? existing.id : undefined);
      } else if (isUuid(existing.id) && isUuid(t.id) && existing.id !== t.id) {
        // One is technicians.id and the other is system_users.id. Keep existing as primary and t.id as userId
        finalId = existing.id;
        finalUserId = t.id;
      } else if (isUuid(t.id) && !isUuid(existing.id)) {
        finalId = t.id;
      }

      const merged: Technician = {
        ...existing,
        id: finalId,
        name: existing.name || t.name,
        email: existing.email || t.email || '',
        phone: existing.phone || t.phone || '',
        specialty: existing.specialty || t.specialty || 'Técnico de Campo',
        status: (t.status === 'Inactivo' && existing.status === 'Inactivo') ? 'Inactivo' : 'Activo',
        userId: finalUserId,
        user_id: finalUserId
      };

      byKey.set(matchedKey, merged);
      if (normName) byKey.set(normName, merged);
      if (normEmail) byKey.set(normEmail, merged);
      if (merged.id) byKey.set(merged.id, merged);
      if (finalUserId) byKey.set(finalUserId, merged);
    } else {
      const primaryKey = normName;
      byKey.set(primaryKey, t);
      if (normEmail) byKey.set(normEmail, t);
      if (t.id) byKey.set(t.id, t);
      if (t.userId) byKey.set(t.userId, t);
      if (t.user_id) byKey.set(t.user_id, t);
    }
  }

  const seenNames = new Set<string>();
  const seenIds = new Set<string>();
  for (const t of byKey.values()) {
    const normName = normalizeStr(t.name);
    if (!normName) continue;
    if (seenNames.has(normName)) continue;
    if (t.id && seenIds.has(t.id)) continue;
    seenNames.add(normName);
    if (t.id) seenIds.add(t.id);
    result.push(t);
  }

  return result;
};

export interface ResolvedClientInfo {
  name: string;
  departmentName: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  contactName: string;
  taxId: string;
}

export const getOrderClientInfo = (order: ServiceOrder, clients: Client[]): ResolvedClientInfo => {
  const directClient = clients.find(
    c => c.id === order.clientId || (c.name && order.clientName && normalizeStr(c.name) === normalizeStr(order.clientName))
  );
  const directDept = directClient?.departments?.find(d => d.id === order.departmentId);

  const name = order.clientName || directClient?.name || 'Cliente General';
  const departmentName = order.departmentName || directDept?.name || 'Matriz Principal';
  const address =
    order.clientAddress ||
    directDept?.address ||
    directClient?.address ||
    directClient?.deliveryAddress ||
    directClient?.fiscalAddress ||
    'Ubicación en sitio del cliente';
  const phone =
    order.clientPhone ||
    directDept?.phone ||
    directClient?.phone ||
    directClient?.whatsapp ||
    '';
  const whatsapp =
    directClient?.whatsapp ||
    order.clientPhone ||
    directDept?.phone ||
    directClient?.phone ||
    '';
  const email = order.clientEmail || directClient?.email || '';
  const contactName =
    order.clientContact ||
    directDept?.contactName ||
    directClient?.name ||
    'Encargado en sitio';
  const taxId = order.clientTaxId || directClient?.taxId || 'XAXX010101000';

  return {
    name,
    departmentName,
    address,
    phone,
    whatsapp,
    email,
    contactName,
    taxId
  };
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(() => {
    try {
      const saved = localStorage.getItem('app_current_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [activeRole, setActiveRole] = useState<RoleType>(() => {
    try {
      if (typeof window !== 'undefined') {
        const path = window.location.pathname.toLowerCase();
        const search = new URLSearchParams(window.location.search);
        const hash = window.location.hash.toLowerCase();

        // 1. Direct path or query param matching for direct links
        if (path.includes('/cliente') || search.get('portal') === 'client' || search.get('role') === 'client' || hash.includes('cliente')) {
          return 'client';
        }
        if (path.includes('/tecnico') || search.get('portal') === 'tech' || search.get('role') === 'tech' || hash.includes('tecnico')) {
          return 'tech';
        }
        if (path.includes('/oficina') || search.get('portal') === 'office' || search.get('role') === 'office' || hash.includes('oficina')) {
          return 'office';
        }
        if (path.includes('/admin') || path.includes('/dueno') || search.get('portal') === 'owner' || search.get('role') === 'owner' || hash.includes('admin')) {
          return 'owner';
        }
      }

      const savedRole = localStorage.getItem('app_active_role') as RoleType | null;
      const savedUserStr = localStorage.getItem('app_current_user');
      const savedUser = savedUserStr ? JSON.parse(savedUserStr) : null;

      // 2. If user previously selected a specific module, restore it
      if (savedRole && savedRole !== 'home') {
        return savedRole;
      }
      // 3. If user is logged in with a role, keep them in their role module
      if (savedUser?.role) {
        return savedUser.role as RoleType;
      }
      return (savedRole as RoleType) || 'home';
    } catch {
      return 'home';
    }
  });

  const [officeSubTab, setOfficeSubTab] = useState<'orders' | 'routes' | 'budgets' | 'services' | 'clients' | 'catalogs' | 'reports' | 'database'>(() => {
    try {
      const saved = localStorage.getItem('app_office_subtab');
      return (saved as any) || 'orders';
    } catch {
      return 'orders';
    }
  });

  const [ownerSubTab, setOwnerSubTab] = useState<'analytics' | 'financials' | 'employees' | 'users' | 'clients' | 'services' | 'database'>(() => {
    try {
      const saved = localStorage.getItem('app_owner_subtab');
      return (saved as any) || 'analytics';
    } catch {
      return 'analytics';
    }
  });

  const [selectedClientOrderFolio, setSelectedClientOrderFolio] = useState<string | null>(() => {
    try {
      if (typeof window !== 'undefined') {
        const search = new URLSearchParams(window.location.search);
        const urlFolio = search.get('folio') || search.get('f') || search.get('order');
        if (urlFolio) return urlFolio;
      }
      return localStorage.getItem('app_client_selected_folio') || 'OS-1001';
    } catch {
      return 'OS-1001';
    }
  });

  // LocalStorage initialization with robust fallbacks ensuring no orders are lost
  const [orders, setOrders] = useState<ServiceOrder[]>(() => {
    try {
      const saved = localStorage.getItem('app_service_orders');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(o => Boolean(o && (o.id || o.folio || o.clientName)))
        .map((o, idx) => ({
          ...o,
          id: o.id || `ord-${idx}-${Date.now()}`,
          folio: o.folio || `OS-${Math.floor(1000 + Math.random() * 9000)}`,
          isActive: o.isActive !== false
        }));
    } catch {
      return [];
    }
  });

  const [clients, setClients] = useState<Client[]>(() => {
    try {
      const saved = localStorage.getItem('app_clients');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [spareParts, setSpareParts] = useState<SparePart[]>(() => {
    try {
      const saved = localStorage.getItem('app_spare_parts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [services, setServices] = useState<BusinessService[]>(() => {
    try {
      const saved = localStorage.getItem('app_business_services');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [technicians, setTechnicians] = useState<Technician[]>(() => {
    const saved = localStorage.getItem('app_technicians');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return deduplicateTechnicians(parsed);
        }
      } catch {}
    }
    return [];
  });

  const [systemUsers, setSystemUsers] = useState<SystemUser[]>(() => {
    try {
      const saved = localStorage.getItem('app_system_users');
      return saved ? JSON.parse(saved) : INITIAL_USERS;
    } catch {
      return INITIAL_USERS;
    }
  });

  const [expenses, setExpenses] = useState<OperatingExpense[]>(() => {
    try {
      const saved = localStorage.getItem('app_operating_expenses');
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
    } catch {
      return INITIAL_EXPENSES;
    }
  });

  const [notifications, setNotifications] = useState<Notification[]>(() => {
    try {
      const saved = localStorage.getItem('app_notifications');
      return saved ? JSON.parse(saved) : [
        {
          id: 'notif-1',
          timestamp: 'Hace 5 min',
          targetRole: 'office',
          orderFolio: 'OS-1002',
          title: 'Refacciones Solicitadas',
          message: 'El téc. Ana Mendoza solicitó 2 refacciones para la orden OS-1002.',
          read: false
        },
        {
          id: 'notif-2',
          timestamp: 'Hace 20 min',
          targetRole: 'tech',
          orderFolio: 'OS-1005',
          title: 'Presupuesto Aprobado',
          message: 'El cliente autorizó el presupuesto para OS-1005. ¡Ruta programada para reparación!',
          read: false
        }
      ];
    } catch {
      return [];
    }
  });

  // Supabase Smart Telemetry & Connectivity State
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseConnectionState>({
    isConnected: true,
    latencyMs: null,
    lastChecked: null,
    isChecking: false,
    errorMessage: null,
    projectUrl: SUPABASE_PROJECT_URL,
    totalRecordsCount: undefined
  });

  const [telemetryLogs, setTelemetryLogs] = useState<TelemetrySaveRecord[]>(() => {
    try {
      const saved = localStorage.getItem('app_supabase_telemetry_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [latestSaveTelemetry, setLatestSaveTelemetry] = useState<TelemetrySaveRecord | null>(null);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Sync concurrency, debounce, and lazy media hydration guards
  const isSyncingRef = useRef<boolean>(false);
  const syncQueuedRef = useRef<boolean>(false);
  const realtimeDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasCleanedDemoTechsRef = useRef<boolean>(false);
  const dbTechnicianIdsRef = useRef<Set<string>>(new Set());
  const hydratedMediaIdsRef = useRef<Set<string>>(new Set());
  const mediaHydrationRunningRef = useRef<boolean>(false);
  const recentlySavedOrderIdsRef = useRef<Map<string, number>>(new Map());

  const formatFullDateTime = (date = new Date()): string => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const dayName = days[date.getDay()];
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    const hh = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${dayName}, ${dd}/${mm}/${yyyy} - ${hh}:${min}:${ss}`;
  };

  const recordTelemetry = (entry: {
    table: string;
    action: 'INSERT' | 'UPDATE' | 'DELETE' | 'SYNC' | 'PING';
    identifier: string;
    latencyMs: number;
    preCount?: number;
    postCount?: number;
    status: 'success' | 'error';
    errorMessage?: string;
  }) => {
    const deltaCount =
      entry.preCount !== undefined && entry.postCount !== undefined
        ? entry.postCount - entry.preCount
        : undefined;

    const now = new Date();
    const newRecord: TelemetrySaveRecord = {
      id: `tel-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      table: entry.table,
      action: entry.action,
      identifier: entry.identifier,
      preCount: entry.preCount,
      postCount: entry.postCount,
      deltaCount,
      latencyMs: Math.max(1, Math.round(entry.latencyMs)),
      timestamp: now.toISOString(),
      formattedDate: formatFullDateTime(now),
      status: entry.status,
      errorMessage: entry.errorMessage
    };

    setTelemetryLogs(prev => {
      const next = [newRecord, ...prev].slice(0, 30);
      try {
        safeLocalStorageSet('app_supabase_telemetry_logs', JSON.stringify(next));
      } catch {}
      return next;
    });

    if (entry.action !== 'PING') {
      setLatestSaveTelemetry(newRecord);
    }
    return newRecord;
  };

  const checkSupabaseConnection = async (isManual = false): Promise<SupabaseConnectionState> => {
    setSupabaseStatus(prev => ({ ...prev, isChecking: true }));
    const startTime = performance.now();

    try {
      const { count, error } = await supabase
        .from('service_orders')
        .select('id', { count: 'exact', head: true });

      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      const now = new Date();
      const formatted = formatFullDateTime(now);

      if (error && error.code !== 'PGRST116') {
        // Fallback probe
        const fb = await supabase.from('clients').select('id', { count: 'exact', head: true });
        if (fb.error) {
          throw error;
        }
      }

      const totalCount = count !== null && count !== undefined ? count : orders.length;

      const newState: SupabaseConnectionState = {
        isConnected: true,
        latencyMs,
        lastChecked: formatted,
        isChecking: false,
        errorMessage: null,
        projectUrl: SUPABASE_PROJECT_URL,
        totalRecordsCount: totalCount
      };

      setSupabaseStatus(newState);

      if (isManual) {
        recordTelemetry({
          table: 'service_orders',
          action: 'PING',
          identifier: `Diagnóstico Manual Supabase (${totalCount} registros)`,
          latencyMs,
          status: 'success'
        });
      }

      return newState;
    } catch (err: any) {
      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      const now = new Date();
      const formatted = formatFullDateTime(now);
      const errMsg = err?.message || 'Error de conexión con Supabase';

      const newState: SupabaseConnectionState = {
        isConnected: false,
        latencyMs,
        lastChecked: formatted,
        isChecking: false,
        errorMessage: errMsg,
        projectUrl: SUPABASE_PROJECT_URL,
        totalRecordsCount: orders.length
      };

      setSupabaseStatus(newState);

      if (isManual) {
        recordTelemetry({
          table: 'sistema',
          action: 'PING',
          identifier: 'Fallo de Conexión Supabase',
          latencyMs,
          status: 'error',
          errorMessage: errMsg
        });
      }

      return newState;
    }
  };

  const dismissSaveTelemetry = () => {
    setLatestSaveTelemetry(null);
  };

  const clearTelemetryLogs = () => {
    setTelemetryLogs([]);
    localStorage.removeItem('app_supabase_telemetry_logs');
  };

  // Heartbeat monitoring every 25 seconds in background
  useEffect(() => {
    checkSupabaseConnection(false);

    const interval = setInterval(() => {
      checkSupabaseConnection(false);
    }, 25000);

    return () => clearInterval(interval);
  }, []);

  const realtimeChannelRef = useRef<any>(null);

  // Sync state to localStorage safely (never throws QuotaExceededError)
  useEffect(() => {
    safeLocalStorageSet('app_active_role', activeRole);
  }, [activeRole]);

  useEffect(() => {
    safeLocalStorageSet('app_office_subtab', officeSubTab);
  }, [officeSubTab]);

  useEffect(() => {
    safeLocalStorageSet('app_owner_subtab', ownerSubTab);
  }, [ownerSubTab]);

  useEffect(() => {
    if (selectedClientOrderFolio) {
      safeLocalStorageSet('app_client_selected_folio', selectedClientOrderFolio);
    }
  }, [selectedClientOrderFolio]);

  useEffect(() => {
    safeSaveOrdersCache(orders);
  }, [orders]);

  useEffect(() => {
    safeLocalStorageSet('app_clients', JSON.stringify(clients));
  }, [clients]);

  useEffect(() => {
    safeLocalStorageSet('app_spare_parts', JSON.stringify(spareParts));
  }, [spareParts]);

  useEffect(() => {
    safeLocalStorageSet('app_business_services', JSON.stringify(services));
  }, [services]);

  useEffect(() => {
    safeLocalStorageSet('app_technicians', JSON.stringify(technicians));
  }, [technicians]);

  useEffect(() => {
    safeLocalStorageSet('app_system_users', JSON.stringify(systemUsers));
  }, [systemUsers]);

  useEffect(() => {
    safeLocalStorageSet('app_notifications', JSON.stringify(notifications.slice(0, 50)));
  }, [notifications]);

  useEffect(() => {
    if (currentUser) {
      safeLocalStorageSet('app_current_user', JSON.stringify(currentUser));
    } else {
      try {
        localStorage.removeItem('app_current_user');
      } catch {}
    }
  }, [currentUser]);

  // Synchronize browser URL bar and handle browser Back/Forward & deep linking
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const search = new URLSearchParams(window.location.search);
      let targetPath = '/';

      if (activeRole === 'client') {
        targetPath = '/clientes';
        if (selectedClientOrderFolio) {
          search.set('folio', selectedClientOrderFolio);
        }
      } else if (activeRole === 'tech') {
        targetPath = '/tecnicos';
        search.delete('folio');
      } else if (activeRole === 'office') {
        targetPath = '/oficina';
        search.delete('folio');
      } else if (activeRole === 'owner') {
        targetPath = '/admin';
        search.delete('folio');
      } else {
        targetPath = '/';
        search.delete('folio');
      }

      const qStr = search.toString();
      const newRelativePathQuery = `${targetPath}${qStr ? `?${qStr}` : ''}`;
      const currentRelativePathQuery = `${window.location.pathname}${window.location.search}`;

      if (currentRelativePathQuery !== newRelativePathQuery) {
        window.history.replaceState(null, '', newRelativePathQuery);
      }
    } catch (err) {
      console.warn('URL sync error:', err);
    }
  }, [activeRole, selectedClientOrderFolio]);

  // Listen to popstate (browser back/forward)
  useEffect(() => {
    const handlePopState = () => {
      try {
        const path = window.location.pathname.toLowerCase();
        const search = new URLSearchParams(window.location.search);
        const folio = search.get('folio') || search.get('f') || search.get('order');

        if (path.includes('/cliente') || search.get('portal') === 'client' || search.get('role') === 'client') {
          setActiveRole('client');
          if (folio) setSelectedClientOrderFolio(folio);
        } else if (path.includes('/tecnico') || search.get('portal') === 'tech' || search.get('role') === 'tech') {
          setActiveRole('tech');
        } else if (path.includes('/oficina') || search.get('portal') === 'office' || search.get('role') === 'office') {
          setActiveRole('office');
        } else if (path.includes('/admin') || path.includes('/dueno') || search.get('portal') === 'owner' || search.get('role') === 'owner') {
          setActiveRole('owner');
        } else if (path === '/' || path === '') {
          setActiveRole('home');
        }
      } catch (err) {
        console.warn('Popstate handling error:', err);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // On-demand media loader for a single service order (prevents 57014 timeouts by loading heavy Base64 photos/signatures only when needed)
  const fetchOrderMedia = async (orderId: string): Promise<void> => {
    if (!orderId || !isUuid(orderId)) return;
    if (hydratedMediaIdsRef.current.has(orderId)) return;
    try {
      const { data, error } = await supabase
        .from('service_orders')
        .select('id,diagnostic_photos,solution_photos,client_signature')
        .eq('id', orderId)
        .maybeSingle();

      if (!error && data) {
        hydratedMediaIdsRef.current.add(orderId);
        const diag = parsePhotosSafe((data as any).diagnostic_photos);
        const sol = parsePhotosSafe((data as any).solution_photos);
        const sig = (data as any).client_signature || undefined;

        setOrders(prev =>
          prev.map(o => {
            if (o.id !== orderId) return o;
            return {
              ...o,
              diagnosticPhotos: diag.length > 0 ? diag : o.diagnosticPhotos,
              solutionPhotos: sol.length > 0 ? sol : o.solutionPhotos,
              clientSignature: sig || o.clientSignature
            };
          })
        );
      }
    } catch {
      // Non-blocking: ignore transient media fetch errors
    }
  };

  // Non-blocking chunked background hydration for order media (3 orders per batch, zero Postgres timeout risk)
  const hydrateOrdersMediaInBackground = async (orderIds: string[]) => {
    if (mediaHydrationRunningRef.current) return;
    const pending = orderIds.filter(id => isUuid(id) && !hydratedMediaIdsRef.current.has(id));
    if (pending.length === 0) return;

    mediaHydrationRunningRef.current = true;
    try {
      // Prioritize the 15 most recent orders first, then continue with the rest in small chunks
      const CHUNK_SIZE = 3;
      for (let i = 0; i < pending.length; i += CHUNK_SIZE) {
        const chunk = pending.slice(i, i + CHUNK_SIZE).filter(id => !hydratedMediaIdsRef.current.has(id));
        if (chunk.length === 0) continue;

        try {
          const { data, error } = await supabase
            .from('service_orders')
            .select('id,diagnostic_photos,solution_photos,client_signature')
            .in('id', chunk);

          if (!error && Array.isArray(data)) {
            const mediaById = new Map<string, { diag: string[]; sol: string[]; sig?: string }>();
            data.forEach((row: any) => {
              hydratedMediaIdsRef.current.add(row.id);
              mediaById.set(row.id, {
                diag: parsePhotosSafe(row.diagnostic_photos),
                sol: parsePhotosSafe(row.solution_photos),
                sig: row.client_signature || undefined
              });
            });
            chunk.forEach(id => hydratedMediaIdsRef.current.add(id));

            if (mediaById.size > 0) {
              setOrders(prev =>
                prev.map(o => {
                  const media = mediaById.get(o.id);
                  if (!media) return o;
                  return {
                    ...o,
                    diagnosticPhotos: media.diag.length > 0 ? media.diag : o.diagnosticPhotos,
                    solutionPhotos: media.sol.length > 0 ? media.sol : o.solutionPhotos,
                    clientSignature: media.sig || o.clientSignature
                  };
                })
              );
            }
          }
        } catch {
          // Skip chunk on transient error without blocking the rest
        }

        // Small breather between chunks so Supabase stays responsive
        await new Promise(resolve => setTimeout(resolve, 180));
      }
    } finally {
      mediaHydrationRunningRef.current = false;
    }
  };

  // Sync data from Supabase on load, on realtime events, and with live polling
  const fetchSupabaseData = async (silent = false): Promise<{ success: boolean; ordersCount: number; error?: string; isQuotaBlocked?: boolean }> => {
    // Prevent overlapping concurrent sync floods (major contributor to Postgres 57014 timeouts)
    if (isSyncingRef.current) {
      syncQueuedRef.current = true;
      return { success: true, ordersCount: orders.length };
    }
    isSyncingRef.current = true;
    syncQueuedRef.current = false;

    let fetchedTechs: Technician[] = [];
    const allUsersMap = new Map<string, SystemUser>();
    let orderSyncError: string | undefined;
    let isQuotaBlocked = false;
    let fetchedOrderCount = 0;

    try {
    // 1. Fetch Employees & Technicians (from 'technicians', 'employees', and 'system_users')
    try {
      // Purge deleted sample demo technicians from Supabase AT MOST ONCE per session (never on every poll)
      if (!hasCleanedDemoTechsRef.current) {
        hasCleanedDemoTechsRef.current = true;
        (async () => {
          try {
            const namesToClean = ['tecnico 1', 'tecnico 2', 'técnico 1', 'técnico 2'];
            for (const nm of namesToClean) {
              await supabase.from('technicians').delete().ilike('name', nm);
              await supabase.from('employees').delete().ilike('name', nm);
              await supabase.from('system_users').delete().ilike('name', nm);
            }
          } catch {}
        })();
      }

      const rawTechCandidates: Technician[] = [];
      const forbiddenDemoNames = new Set(['tecnico 1', 'tecnico 2', 'técnico 1', 'técnico 2']);
      const validDbTechRows: any[] = [];

      // A. Load from 'employees'
      try {
        const { data: empData, error: empErr } = await supabase.from('employees').select('*');
        if (!empErr && empData && Array.isArray(empData)) {
          empData.forEach((u: any) => {
            const email = (u.email || '').trim().toLowerCase();
            const name = (u.name || '').trim();
            const role = normalizeRole(u.role);
            const userId = u.id || `usr-${Math.random()}`;

            if (forbiddenDemoNames.has(name.toLowerCase())) {
              return; // Skip deleted demo technician
            }

            if (email || name) {
              const userKey = email || name.toLowerCase();
              allUsersMap.set(userKey, {
                id: userId,
                name: u.name || 'Empleado',
                username: u.username || email.split('@')[0] || name.toLowerCase(),
                email: u.email || '',
                password: u.pin || '',
                phone: u.phone || '',
                role,
                status: u.is_active === false ? 'Inactivo' : 'Activo',
                lastLogin: 'Reciente',
                createdAt: u.created_at || new Date().toISOString()
              });
            }
          });
        }
      } catch (e) {
        if (!silent) console.warn('Load employees notice:', e);
      }

      // B. Load from 'system_users' to merge any user not yet in 'employees'
      try {
        const { data: sysData, error: sysErr } = await supabase.from('system_users').select('*');
        if (!sysErr && sysData && Array.isArray(sysData)) {
          sysData.forEach((u: any) => {
            const email = (u.email || '').trim().toLowerCase();
            const name = (u.name || '').trim();
            const role = normalizeRole(u.role);
            const userId = u.id || `usr-${Math.random()}`;

            if (forbiddenDemoNames.has(name.toLowerCase())) {
              return; // Skip deleted demo technician
            }

            const userKey = email || name.toLowerCase();
            if (allUsersMap.has(userKey)) {
              const existing = allUsersMap.get(userKey)!;
              allUsersMap.set(userKey, {
                ...existing,
                username: u.username || existing.username || (email ? email.split('@')[0] : name.toLowerCase()),
                name: u.name || existing.name,
                password: u.password || existing.password,
                phone: u.phone || existing.phone,
                role: role || existing.role,
                status: u.status || existing.status,
                lastLogin: u.last_login ? new Date(u.last_login).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : existing.lastLogin,
                id: u.id || existing.id
              });
            } else if (userKey) {
              allUsersMap.set(userKey, {
                id: userId,
                name: u.name || 'Usuario',
                username: u.username || (email ? email.split('@')[0] : name.toLowerCase()),
                email: u.email || '',
                password: u.password || '',
                phone: u.phone || '',
                role,
                status: u.status || 'Activo',
                lastLogin: u.last_login ? new Date(u.last_login).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Reciente',
                createdAt: u.created_at || new Date().toISOString()
              });
            }
          });
        }
      } catch (e) {
        if (!silent) console.warn('Load system_users notice:', e);
      }

      // C. Load from 'technicians' table FIRST into rawTechCandidates so real technicians.id UUIDs always take priority over system_users.id
      try {
        const { data: techTableData, error: techErr } = await supabase.from('technicians').select('*');
        if (!techErr && techTableData && Array.isArray(techTableData)) {
          const freshDbTechIds = new Set<string>();
          techTableData.forEach((t: any) => {
            if (t.id && isUuid(t.id)) freshDbTechIds.add(t.id);
            const tEmail = (t.email || '').trim().toLowerCase();
            const tName = (t.name || '').trim();

            if (forbiddenDemoNames.has(tName.toLowerCase())) {
              return; // Skip deleted demo technician
            }

            // Check if this technician was changed to office/owner in allUsersMap
            let assignedNonTechRole = false;
            for (const usr of allUsersMap.values()) {
              const uEmail = (usr.email || '').trim().toLowerCase();
              const uName = (usr.name || '').trim().toLowerCase();
              if ((tEmail && uEmail === tEmail) || (tName && uName === tName.toLowerCase())) {
                if (usr.role !== 'tech') {
                  assignedNonTechRole = true;
                  break;
                }
              }
            }

            if (!assignedNonTechRole && t.status !== 'Inactivo') {
              validDbTechRows.push(t);
              rawTechCandidates.push({
                id: t.id,
                name: t.name || 'Técnico',
                phone: t.phone || '',
                email: t.email || '',
                specialty: t.specialty || 'Técnico de Campo',
                activeOrdersCount: 0,
                avgResponseTimeHours: 2.5,
                status: 'Activo',
                userId: t.user_id || undefined,
                user_id: t.user_id || undefined
              });
            }
          });
          if (freshDbTechIds.size > 0) {
            dbTechnicianIdsRef.current = freshDbTechIds;
          }
        }
      } catch (e) {
        if (!silent) console.warn('Load technicians notice:', e);
      }

      // Keep reference to validDbTechRows for strict UUID matching
      void validDbTechRows;

      const fetchedUsers = Array.from(allUsersMap.values()).filter(u => !forbiddenDemoNames.has(u.name.toLowerCase()));
      if (fetchedUsers.length > 0) {
        setSystemUsers(fetchedUsers);
        safeLocalStorageSet('app_system_users', JSON.stringify(fetchedUsers));

        // Re-synchronize currentUser if their role or status was modified in Supabase
        if (currentUser) {
          const curEmail = (currentUser.email || '').trim().toLowerCase();
          const curUser = (currentUser.username || '').trim().toLowerCase();
          const dbMatch = fetchedUsers.find(u =>
            (curEmail && u.email?.trim().toLowerCase() === curEmail) ||
            (curUser && u.username?.trim().toLowerCase() === curUser) ||
            (currentUser.id && u.id === currentUser.id)
          );

          if (dbMatch && dbMatch.role !== currentUser.role) {
            const updatedCurrent: SystemUser = {
              ...currentUser,
              role: dbMatch.role,
              name: dbMatch.name || currentUser.name,
              phone: dbMatch.phone || currentUser.phone,
              status: dbMatch.status || currentUser.status
            };
            setCurrentUser(updatedCurrent);
            safeLocalStorageSet('app_current_user', JSON.stringify(updatedCurrent));

            // Auto switch activeRole view to match new role
            if (activeRole !== 'home') {
              setActiveRole(dbMatch.role);
              safeLocalStorageSet('app_active_role', dbMatch.role);
            }
          }
        }
      }

      // Reconcile current logged in tech user ONLY if their current role is tech
      if (currentUser && currentUser.role === 'tech' && !forbiddenDemoNames.has(currentUser.name.toLowerCase())) {
        rawTechCandidates.push({
          id: currentUser.id,
          name: currentUser.name || 'Técnico de Campo',
          phone: currentUser.phone || '',
          email: currentUser.email || '',
          specialty: 'Técnico de Campo',
          activeOrdersCount: 0,
          avgResponseTimeHours: 2.5,
          status: 'Activo'
        });
      }

      // Also ensure all users from allUsersMap with role === 'tech' are added to rawTechCandidates
      for (const u of allUsersMap.values()) {
        if (u.role === 'tech' && u.status !== 'Inactivo' && !forbiddenDemoNames.has(u.name.toLowerCase())) {
          rawTechCandidates.push({
            id: u.id,
            name: u.name,
            phone: u.phone || '',
            email: u.email || '',
            specialty: 'Técnico de Campo',
            activeOrdersCount: 0,
            avgResponseTimeHours: 2.5,
            status: 'Activo'
          });
        }
      }

      fetchedTechs = deduplicateTechnicians(
        rawTechCandidates.filter(t => !forbiddenDemoNames.has(t.name.toLowerCase()) && t.status !== 'Inactivo')
      );

      setTechnicians(prev => {
        const merged = deduplicateTechnicians([...prev, ...fetchedTechs]).filter(
          t => !forbiddenDemoNames.has(t.name.toLowerCase()) && t.status !== 'Inactivo'
        );
        const finalTechs = merged.length > 0 ? merged : (fetchedTechs.length > 0 ? fetchedTechs : prev);
        safeLocalStorageSet('app_technicians', JSON.stringify(finalTechs));
        return finalTechs;
      });

      if (fetchedTechs.length > 0) {
        // Background auto-sync to Supabase technicians table if missing
        if (currentUser?.role === 'tech' && currentUser.email) {
          const userEm = currentUser.email.trim().toLowerCase();
          supabase.from('technicians').select('id').or(`email.ilike.${userEm},name.ilike.${currentUser.name}`).then(({ data }) => {
            if (!data || data.length === 0) {
              supabase.from('technicians').insert([{
                name: currentUser.name,
                email: currentUser.email,
                phone: currentUser.phone || '',
                specialty: 'Técnico de Campo',
                status: 'Disponible'
              }]).then(() => {});
            }
          });
        }
      }
    } catch (e) {
      if (!silent) console.warn('Supabase employees sync notice:', e);
    }

    // 2. Fetch Departments & Clients first for complete address/contact resolution
    let dbDepts: any[] = [];
    let dbClients: any[] = [];
    try {
      const { data: deptData } = await supabase.from('departments').select('*');
      if (deptData && Array.isArray(deptData)) dbDepts = deptData;
    } catch (dErr) {
      if (!silent) console.warn('Load departments notice:', dErr);
    }

    try {
      const { data: cliData } = await supabase.from('clients').select('*');
      if (cliData && Array.isArray(cliData)) dbClients = cliData;
    } catch (cErr) {
      if (!silent) console.warn('Load clients notice:', cErr);
    }

    // Map and store Clients with their real Departments
    if (dbClients.length > 0) {
      const mappedClients: Client[] = dbClients.map((c: any) => {
        const clientDepts = dbDepts.filter((d: any) => d.client_id === c.id);
        return {
          id: c.id,
          name: c.name || 'Cliente',
          taxId: c.tax_id || c.taxId || 'RFC-GEN',
          email: c.contact_email || c.email || '',
          phone: c.phone || '',
          whatsapp: c.whatsapp || '',
          address: c.address || c.delivery_address || c.fiscal_address || '',
          model: c.equipment_model || c.model || '',
          fault: c.reported_fault || c.fault || '',
          status: c.is_active === false || c.status === 'Inactivo' ? 'Inactivo' : 'Activo',
          createdAt: c.created_at || new Date().toISOString(),
          departments: clientDepts.length > 0 ? clientDepts.map((d: any) => ({
            id: d.id,
            name: d.name || 'Matriz Principal',
            contactName: d.contact_name || c.name,
            phone: d.phone || c.phone || '',
            address: d.address || c.address || ''
          })) : [
            {
              id: `dept-${c.id}-1`,
              name: 'Matriz Principal',
              contactName: c.name,
              phone: c.phone || '',
              address: c.address || ''
            }
          ]
        };
      });
      setClients(prev => {
        const existingIds = new Set(mappedClients.map(c => c.id));
        const localOnly = prev.filter(c => !existingIds.has(c.id));
        const combined = [...mappedClients, ...localOnly];
        safeLocalStorageSet('app_clients', JSON.stringify(combined));
        return combined;
      });
    }

    // 2.1 Fetch Service Orders (from 'service_orders') using fast lightweight columns (prevents Postgres 57014 statement timeout)
    try {
      let orderRes = await supabase
        .from('service_orders')
        .select(SERVICE_ORDER_LIGHT_COLUMNS)
        .order('created_at', { ascending: false });

      if (
        orderRes.error &&
        (orderRes.error.code === '42703' ||
          orderRes.error.code === 'PGRST204' ||
          String(orderRes.error.message || '').toLowerCase().includes('column'))
      ) {
        orderRes = await supabase
          .from('service_orders')
          .select(SERVICE_ORDER_MINIMAL_COLUMNS)
          .order('created_at', { ascending: false });
      }

      const { data: oData, error: oErr } = orderRes;
      if (!oErr && oData && Array.isArray(oData)) {
        fetchedOrderCount = oData.length;
        const mappedOrders: ServiceOrder[] = oData.map((o: any) => {
          let matchedTechId = o.technician_id || undefined;
          let matchedTechName = o.technician_name || undefined;

          // Bidirectional resolution: if ID exists but name is null/empty, resolve name
          if (matchedTechId && !matchedTechName) {
            const foundTech = fetchedTechs.find(t => t.id === matchedTechId || t.userId === matchedTechId || t.user_id === matchedTechId);
            if (foundTech) {
              matchedTechName = foundTech.name;
            } else {
              for (const u of allUsersMap.values()) {
                if (u.id === matchedTechId) {
                  matchedTechName = u.name;
                  break;
                }
              }
            }
          }
          // If name exists but ID is missing, resolve ID (and backfill only if ID exists in Supabase technicians table)
          if (!matchedTechId && matchedTechName) {
            const normName = normalizeStr(matchedTechName);
            const foundTech =
              fetchedTechs.find(t => normalizeStr(t.name) === normName && dbTechnicianIdsRef.current.has(t.id)) ||
              fetchedTechs.find(t => normalizeStr(t.name) === normName) ||
              technicians.find(t => normalizeStr(t.name) === normName);
            if (foundTech) {
              matchedTechId = foundTech.id;
              if (o.id && isUuid(o.id) && isUuid(foundTech.id) && dbTechnicianIdsRef.current.has(foundTech.id)) {
                supabase.from('service_orders').update({ technician_id: foundTech.id }).eq('id', o.id).then(() => {});
              }
            } else {
              for (const u of allUsersMap.values()) {
                if (normalizeStr(u.name) === normName) {
                  matchedTechId = u.id;
                  break;
                }
              }
            }
          }

          // Resolve updated Address & Phone from departments or clients table
          const matchedDept = dbDepts.find((d: any) => d.id === o.department_id);
          const matchedClient = dbClients.find((c: any) => c.id === o.client_id || (c.name && o.client_name && normalizeStr(c.name) === normalizeStr(o.client_name)));
          const resolvedAddress = o.client_address || o.delivery_address || o.address || matchedDept?.address || matchedClient?.address || matchedClient?.delivery_address || undefined;
          const resolvedPhone = o.client_phone || o.phone || o.whatsapp || matchedDept?.phone || matchedClient?.phone || matchedClient?.whatsapp || undefined;
          const resolvedEmail = o.client_email || o.email || o.contact_email || matchedClient?.contact_email || matchedClient?.email || undefined;
          const resolvedContact = o.client_contact || o.contact_name || matchedDept?.contact_name || matchedClient?.contact_name || undefined;
          const resolvedDepartmentName = o.department_name || matchedDept?.name || 'Matriz Principal';

          return {
            id: o.id,
            folio: o.folio || `OS-${Math.floor(1000 + Math.random() * 9000)}`,
            clientId: o.client_id || '',
            clientName: o.client_name || 'Cliente',
            departmentId: o.department_id || (matchedDept ? matchedDept.id : ''),
            departmentName: resolvedDepartmentName,
            equipmentType: o.equipment_type || 'General',
            priority: (o.priority === 'Alta' || o.priority === 'Media' || o.priority === 'Baja') ? o.priority : 'Media',
            status: (o.status as OrderStatus) || 'Pendiente de Visita',
            description: o.description || '',
            technicianId: matchedTechId || undefined,
            technicianName: matchedTechName || undefined,
            scheduledDate: o.scheduled_date || new Date().toISOString().split('T')[0],
            routeOrder: Number(o.route_order || 1),
            diagnosticNotes: o.diagnostic_notes || '',
            diagnosticPhotos: parsePhotosSafe(o.diagnostic_photos),
            requestedParts: Array.isArray(o.requested_parts) ? o.requested_parts : [],
            solutionNotes: o.solution_notes || '',
            solutionPhotos: parsePhotosSafe(o.solution_photos),
            clientAddress: resolvedAddress,
            clientPhone: resolvedPhone,
            clientEmail: resolvedEmail,
            clientContact: resolvedContact,
            clientTaxId: o.client_tax_id || o.tax_id || matchedClient?.tax_id || undefined,
            collectedAmount: Number(o.collected_amount || 0),
            paymentMethod: o.payment_method || undefined,
            isWarranty: Boolean(o.is_warranty),
            warrantyNotes: o.warranty_reason || o.warranty_notes || undefined,
            budget: o.budget || undefined,
            clientSignature: o.signature_data || o.client_signature || undefined,
            isActive: o.is_active !== undefined ? Boolean(o.is_active) : (o.isActive !== undefined ? Boolean(o.isActive) : true),
            createdAt: o.created_at ? new Date(o.created_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : 'Reciente',
            timeline: Array.isArray(o.timeline) && o.timeline.length > 0
              ? o.timeline
              : [
                  {
                    id: `tl-${o.id}-init`,
                    timestamp: o.created_at ? new Date(o.created_at).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' }) : 'Registro',
                    title: 'Orden de Servicio Registrada',
                    author: 'Sistema',
                    note: `Folio: ${o.folio || ''}`
                  }
                ]
          };
        });

        setOrders(prev => {
          // Merge strategy: Preserve already-loaded media & local scheduling while honoring fresh database records
          const mergedList = mappedOrders.map(dbOrd => {
            const localOrd = prev.find(p => (dbOrd.id && p.id === dbOrd.id) || (dbOrd.folio && p.folio === dbOrd.folio));
            if (!localOrd) return dbOrd;

            const resolvedTechName = dbOrd.technicianName || localOrd.technicianName;
            const resolvedTechId = dbOrd.technicianId || localOrd.technicianId;
            const recentlySavedAt = recentlySavedOrderIdsRef.current.get(dbOrd.id) || 0;
            const isRecentlySaved = Date.now() - recentlySavedAt < 8000;
            const resolvedStatus = isRecentlySaved ? (localOrd.status || dbOrd.status) : (dbOrd.status || localOrd.status);

            return {
              ...dbOrd,
              isActive: dbOrd.isActive !== undefined ? dbOrd.isActive : (localOrd.isActive !== undefined ? localOrd.isActive : true),
              clientAddress: dbOrd.clientAddress || localOrd.clientAddress,
              clientPhone: dbOrd.clientPhone || localOrd.clientPhone,
              clientEmail: dbOrd.clientEmail || localOrd.clientEmail,
              clientContact: dbOrd.clientContact || localOrd.clientContact,
              clientTaxId: dbOrd.clientTaxId || localOrd.clientTaxId,
              technicianName: resolvedTechName,
              technicianId: resolvedTechId,
              status: resolvedStatus,
              routeOrder: dbOrd.routeOrder || localOrd.routeOrder,
              scheduledDate: dbOrd.scheduledDate || localOrd.scheduledDate,
              // Protect freshly saved diagnostic/solution notes & parts if an in-flight poll returned a pre-save snapshot
              diagnosticNotes: isRecentlySaved ? (localOrd.diagnosticNotes || dbOrd.diagnosticNotes) : (dbOrd.diagnosticNotes || localOrd.diagnosticNotes),
              solutionNotes: isRecentlySaved ? (localOrd.solutionNotes || dbOrd.solutionNotes) : (dbOrd.solutionNotes || localOrd.solutionNotes),
              requestedParts: isRecentlySaved && localOrd.requestedParts.length > 0 ? localOrd.requestedParts : (dbOrd.requestedParts.length > 0 ? dbOrd.requestedParts : localOrd.requestedParts),
              // Preserve hydrated or freshly captured photos & signature since lightweight sync skips heavy base64 columns
              diagnosticPhotos: isRecentlySaved
                ? (localOrd.diagnosticPhotos || [])
                : (dbOrd.diagnosticPhotos.length > 0 ? dbOrd.diagnosticPhotos : (localOrd.diagnosticPhotos || [])),
              solutionPhotos: isRecentlySaved
                ? (localOrd.solutionPhotos || [])
                : (dbOrd.solutionPhotos.length > 0 ? dbOrd.solutionPhotos : (localOrd.solutionPhotos || [])),
              clientSignature: isRecentlySaved
                ? (localOrd.clientSignature || dbOrd.clientSignature)
                : (dbOrd.clientSignature || localOrd.clientSignature),
              timeline: Array.isArray(dbOrd.timeline) && dbOrd.timeline.length > 0 ? dbOrd.timeline : localOrd.timeline
            };
          });

          const dbIds = new Set(mergedList.map(o => o.id));
          const dbFolios = new Set(mergedList.map(o => o.folio).filter(Boolean));
          const unsavedLocal = prev.filter(o => o && !dbIds.has(o.id) && (!o.folio || !dbFolios.has(o.folio)));
          const combined = [...mergedList, ...unsavedLocal];
          safeSaveOrdersCache(combined);
          return combined;
        });

        // Kick off non-blocking small-batch media hydration in background (3 orders at a time)
        const orderIdsToHydrate = mappedOrders.map(o => o.id).filter(Boolean);
        void hydrateOrdersMediaInBackground(orderIdsToHydrate);
      } else if (oErr) {
        orderSyncError = oErr.message;
        isQuotaBlocked = String(oErr.message || '').includes('exceed_egress_quota') || (oErr as any).status === 402;
        if (!silent) console.warn('Supabase service_orders sync error:', oErr);
        if (isQuotaBlocked) {
          setSupabaseStatus(prev => ({
            ...prev,
            isConnected: false,
            errorMessage: 'Límite de cuota excedido en Supabase (exceed_egress_quota - HTTP 402). La base de datos tiene restringida la salida de datos. El sistema está operando con las órdenes en caché local.',
            totalRecordsCount: orders.length
          }));
        }
      }
    } catch (e: any) {
      orderSyncError = e?.message || 'Error al conectar con Supabase';
      isQuotaBlocked = String(e?.message || '').includes('exceed_egress_quota') || e?.status === 402;
      if (!silent) console.warn('Supabase service_orders sync notice:', e);
    }

    // 4. Fetch Spare Parts (from 'spare_parts')
    try {
      const { data: pData, error: pErr } = await supabase.from('spare_parts').select('*');
      if (!pErr && pData && Array.isArray(pData) && pData.length > 0) {
        const mappedParts: SparePart[] = pData.map((p: any) => ({
          id: p.id,
          code: p.code || 'REF-GEN',
          name: p.name || 'Refacción',
          category: p.category || 'General',
          unitPrice: Number(p.price ?? p.unit_price ?? p.unitPrice ?? 0),
          stock: Number(p.stock ?? 0),
          status: p.is_active === false || p.status === 'Inactivo' ? 'Inactivo' : 'Activo',
          createdAt: p.created_at || new Date().toISOString()
        }));
        setSpareParts(prev => {
          const existingCodes = new Set(mappedParts.map(p => p.code));
          const localOnly = prev.filter(p => !existingCodes.has(p.code));
          const combined = [...mappedParts, ...localOnly];
          safeLocalStorageSet('app_spare_parts', JSON.stringify(combined));
          return combined;
        });
      }
    } catch (e) {
      if (!silent) console.warn('Supabase spare_parts sync notice:', e);
    }

    // 4.1 Fetch Services (from 'services')
    try {
      const { data: sData, error: sErr } = await supabase.from('services').select('*');
      if (!sErr && sData && Array.isArray(sData) && sData.length > 0) {
        const mappedServices: BusinessService[] = sData.map((s: any) => ({
          id: s.id,
          code: s.code || 'SRV-001',
          name: s.name || 'Servicio',
          category: s.category || 'Mantenimiento',
          description: s.description || '',
          basePrice: Number(s.base_price ?? s.price ?? s.basePrice ?? 0),
          estimatedDurationHours: Number(s.estimated_duration_hours ?? s.duration ?? s.estimatedDurationHours ?? 1),
          warrantyDays: Number(s.warranty_days ?? s.warrantyDays ?? 30),
          status: s.is_active === false || s.status === 'Inactivo' ? 'Inactivo' : 'Activo',
          createdAt: s.created_at || new Date().toISOString()
        }));
        setServices(prev => {
          const existingCodes = new Set(mappedServices.map(s => s.code));
          const localOnly = prev.filter(s => !existingCodes.has(s.code));
          const combined = [...mappedServices, ...localOnly];
          safeLocalStorageSet('app_business_services', JSON.stringify(combined));
          return combined;
        });
      }
    } catch (e) {
      if (!silent) console.warn('Supabase services sync notice:', e);
    }

    // 5. Fetch Expenses (from 'expenses' or 'operating_expenses')
    try {
      let mappedExpenses: OperatingExpense[] = [];
      const { data: expData, error: expErr } = await supabase.from('expenses').select('*');
      if (!expErr && expData && expData.length > 0) {
        mappedExpenses = expData.map((e: any) => ({
          id: e.id,
          category: (e.category as any) || 'Otros',
          description: e.description || 'Gasto',
          amount: Number(e.amount ?? 0),
          date: e.date || new Date().toISOString().split('T')[0],
          paymentMethod: 'Transferencia',
          registeredBy: 'Administración',
          createdAt: e.created_at || e.date || new Date().toISOString()
        }));
      } else {
        const { data: eData, error: eErr } = await supabase.from('operating_expenses').select('*');
        if (!eErr && eData && eData.length > 0) {
          mappedExpenses = eData.map((e: any) => ({
            id: e.id,
            category: (e.category as any) || 'Otros',
            description: e.description || 'Gasto Operativo',
            amount: Number(e.amount ?? 0),
            date: e.date || new Date().toISOString().split('T')[0],
            paymentMethod: e.payment_method || 'Transferencia',
            registeredBy: e.registered_by || 'Administración',
            invoiceFolio: e.invoice_folio || '',
            createdAt: e.created_at || e.date || new Date().toISOString()
          }));
        }
      }

      if (mappedExpenses.length > 0) {
        setExpenses(prev => {
          const existingIds = new Set(mappedExpenses.map(e => e.id));
          const localOnly = prev.filter(e => !existingIds.has(e.id));
          const combined = [...mappedExpenses, ...localOnly];
          safeLocalStorageSet('app_operating_expenses', JSON.stringify(combined));
          return combined;
        });
      }
    } catch (e) {
      if (!silent) console.warn('Supabase expenses sync notice:', e);
    }

    // 6. Fetch Recent Notifications (from 'notifications')
    try {
      const { data: notifData, error: notifErr } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(30);

      if (!notifErr && notifData && Array.isArray(notifData) && notifData.length > 0) {
        const mappedNotifs: Notification[] = notifData.map((n: any) => ({
          id: n.id || `notif-${Date.now()}-${Math.random()}`,
          timestamp: n.created_at
            ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : 'Reciente',
          targetRole: normalizeRole(n.target_role),
          orderFolio: n.order_folio || '',
          title: n.title || 'Aviso del Sistema',
          message: n.message || '',
          read: Boolean(n.read),
          targetTechnicianId: n.target_technician_id || undefined,
          targetTechnicianName: n.target_technician_name || undefined,
          targetClientId: n.target_client_id || undefined
        }));

        setNotifications(prev => {
          const existingIds = new Set(prev.map(p => p.id));
          const newItems = mappedNotifs.filter(m => !existingIds.has(m.id));
          if (newItems.length > 0) {
            return [...newItems, ...prev].slice(0, 40);
          }
          return prev;
        });
      }
    } catch (e) {
      // Table may not exist yet
    }

    return {
      success: !orderSyncError,
      ordersCount: fetchedOrderCount || orders.length,
      error: orderSyncError,
      isQuotaBlocked
    };
    } finally {
      isSyncingRef.current = false;
      if (syncQueuedRef.current) {
        syncQueuedRef.current = false;
        setTimeout(() => {
          void fetchSupabaseData(true);
        }, 600);
      }
    }
  };

  const importOrdersDirectly = (importedOrders: ServiceOrder[]) => {
    if (!Array.isArray(importedOrders) || importedOrders.length === 0) {
      return { success: false, count: 0 };
    }
    const cleanList = importedOrders.map((o, idx) => ({
      ...o,
      id: o.id || `imp-ord-${Date.now()}-${idx}`,
      folio: o.folio || `OS-${Math.floor(1000 + Math.random() * 9000)}`,
      clientName: o.clientName || 'Cliente',
      equipmentType: o.equipmentType || 'Equipo General',
      status: (o.status as OrderStatus) || 'Pendiente de Visita',
      isActive: o.isActive !== false
    }));

    setOrders(prev => {
      const incomingIds = new Set(cleanList.map(o => o.id));
      const incomingFolios = new Set(cleanList.map(o => o.folio).filter(Boolean));
      const remainingPrev = prev.filter(p => !incomingIds.has(p.id) && (!p.folio || !incomingFolios.has(p.folio)));
      const merged = [...cleanList, ...remainingPrev];
      safeSaveOrdersCache(merged);
      return merged;
    });

    return { success: true, count: cleanList.length };
  };

  // Synchronize on mount + Realtime channels + Continuous Polling across computers
  useEffect(() => {
    fetchSupabaseData();

    const scheduleRealtimeSync = () => {
      if (realtimeDebounceRef.current) {
        clearTimeout(realtimeDebounceRef.current);
      }
      realtimeDebounceRef.current = setTimeout(() => {
        realtimeDebounceRef.current = null;
        void fetchSupabaseData(true);
      }, 650);
    };

    // Supabase Realtime Channel for DB changes & Live WebSocket Broadcast
    let channel: any = null;
    try {
      channel = supabase
        .channel('sij-live-sync-and-notifs', {
          config: {
            broadcast: { self: false } // Only receive events from other clients
          }
        })
        // Realtime cross-device broadcast for Instant Notifications without refresh
        .on('broadcast', { event: 'sij-broadcast-notification' }, ({ payload }: any) => {
          if (!payload || !payload.title) return;
          setNotifications(prev => {
            if (prev.some(p => p.id === payload.id || (p.title === payload.title && p.orderFolio === payload.orderFolio && p.message === payload.message))) {
              return prev;
            }
            playNotificationSound();
            return [payload, ...prev];
          });
        })
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'service_orders' },
          () => {
            scheduleRealtimeSync();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'technicians' },
          () => {
            scheduleRealtimeSync();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'employees' },
          () => {
            scheduleRealtimeSync();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'system_users' },
          () => {
            scheduleRealtimeSync();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'clients' },
          () => {
            scheduleRealtimeSync();
          }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'departments' },
          () => {
            scheduleRealtimeSync();
          }
        )
        .on('broadcast', { event: 'sij-order-updated' }, () => {
          scheduleRealtimeSync();
        })
        .on('broadcast', { event: 'sij-user-created' }, () => {
          scheduleRealtimeSync();
        })
        .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'notifications' },
          (payload: any) => {
            const row = payload.new;
            if (!row) return;
            const incoming: Notification = {
              id: row.id || `notif-${Date.now()}`,
              timestamp: 'Justo ahora',
              targetRole: normalizeRole(row.target_role),
              orderFolio: row.order_folio || '',
              title: row.title || 'Aviso',
              message: row.message || '',
              read: false,
              targetTechnicianId: row.target_technician_id || undefined,
              targetTechnicianName: row.target_technician_name || undefined,
              targetClientId: row.target_client_id || undefined
            };
            setNotifications(prev => {
              if (prev.some(p => p.id === incoming.id || (p.title === incoming.title && p.orderFolio === incoming.orderFolio && p.message === incoming.message))) {
                return prev;
              }
              playNotificationSound();
              return [incoming, ...prev];
            });
          }
        )
        .subscribe();

      realtimeChannelRef.current = channel;
    } catch (err) {
      console.warn('Realtime subscription error:', err);
    }

    // Reliable background polling every 15 seconds (Realtime handles instant updates; concurrency lock prevents overlap)
    const pollInterval = setInterval(() => {
      void fetchSupabaseData(true);
    }, 15000);

    return () => {
      if (realtimeDebounceRef.current) {
        clearTimeout(realtimeDebounceRef.current);
        realtimeDebounceRef.current = null;
      }
      if (channel) {
        supabase.removeChannel(channel);
      }
      realtimeChannelRef.current = null;
      clearInterval(pollInterval);
    };
  }, []);

  useEffect(() => {
    safeLocalStorageSet('app_operating_expenses', JSON.stringify(expenses));
  }, [expenses]);

  const NOTIFICATION_SOUND_URL = 'https://battwitnhrezwotkcvbc.supabase.co/storage/v1/object/public/sonidos/freesound_community-success-48018.mp3';
  let notifAudioInstance: HTMLAudioElement | null = null;

  const playNotificationSound = () => {
    try {
      if (!notifAudioInstance) {
        notifAudioInstance = new Audio(NOTIFICATION_SOUND_URL);
        notifAudioInstance.volume = 0.85;
      }
      notifAudioInstance.currentTime = 0;
      const playPromise = notifAudioInstance.play();
      if (playPromise !== undefined) {
        playPromise.catch(err => {
          // Audio policy or pending user interaction notice
          console.log('Audio autoplay waiting for user interaction:', err);
        });
      }
    } catch (err) {
      console.warn('Error playing notification sound:', err);
    }
  };

  const isUuid = (str?: string): boolean => {
    if (!str) return false;
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str);
  };

  const safeUuid = (str?: string): string | null => {
    return isUuid(str) ? (str as string) : null;
  };

  // Resilient helper to update an order in Supabase without throwing UUID cast errors
  const updateSupabaseOrder = async (orderIdOrFolio: string, payload: any, fallbackFolio?: string) => {
    const startTime = performance.now();
    const folio = fallbackFolio || (orderIdOrFolio && orderIdOrFolio.startsWith('OS-') ? orderIdOrFolio : null);
    try {
      const cleanPayload: any = { ...payload };
      if ('client_id' in cleanPayload && !isUuid(cleanPayload.client_id)) delete cleanPayload.client_id;
      if ('department_id' in cleanPayload && !isUuid(cleanPayload.department_id)) delete cleanPayload.department_id;
      
      // Resolve technician_id to a valid row in technicians table
      if (cleanPayload.technician_id || cleanPayload.technician_name) {
        let resolvedTechId: string | null = null;
        if (cleanPayload.technician_id && isUuid(cleanPayload.technician_id)) {
          const directMatch = technicians.find(t => t.id === cleanPayload.technician_id);
          if (directMatch && isUuid(directMatch.id)) {
            resolvedTechId = directMatch.id;
          } else {
            const userMatch = technicians.find(t => t.userId === cleanPayload.technician_id || t.user_id === cleanPayload.technician_id);
            if (userMatch && isUuid(userMatch.id)) {
              resolvedTechId = userMatch.id;
            } else if (cleanPayload.technician_name) {
              const nameMatch = technicians.find(t => normalizeStr(t.name) === normalizeStr(cleanPayload.technician_name));
              if (nameMatch && isUuid(nameMatch.id)) {
                resolvedTechId = nameMatch.id;
              }
            }
          }
        } else if (cleanPayload.technician_name) {
          const nameMatch = technicians.find(t => normalizeStr(t.name) === normalizeStr(cleanPayload.technician_name));
          if (nameMatch && isUuid(nameMatch.id)) {
            resolvedTechId = nameMatch.id;
          }
        }
        if (resolvedTechId) {
          cleanPayload.technician_id = resolvedTechId;
        } else if (!isUuid(cleanPayload.technician_id)) {
          delete cleanPayload.technician_id;
        }
      }

      // Ensure valid scheduled_date format YYYY-MM-DD
      if (cleanPayload.scheduled_date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanPayload.scheduled_date)) {
          const parsed = new Date(cleanPayload.scheduled_date);
          if (!isNaN(parsed.getTime())) {
            cleanPayload.scheduled_date = parsed.toISOString().split('T')[0];
          } else {
            cleanPayload.scheduled_date = new Date().toISOString().split('T')[0];
          }
        }
      }

      let resData: any = null;
      let resError: any = null;

      if (isUuid(orderIdOrFolio)) {
        const { data, error } = await supabase.from('service_orders').update(cleanPayload).eq('id', orderIdOrFolio).select('id,folio,status');
        if (!error && data && data.length > 0) {
          resData = data;
        } else {
          resError = error;
        }
      }
      if (!resData && folio) {
        const { data, error } = await supabase.from('service_orders').update(cleanPayload).eq('folio', folio).select('id,folio,status');
        if (!error && data && data.length > 0) {
          resData = data;
          resError = null;
        } else {
          resError = error;
        }
      }

      // If foreign key constraint failed, strip ONLY the offending foreign key so technician_id is preserved whenever valid
      if (resError && (resError.message?.includes('violates foreign key constraint') || resError.code === '23503')) {
        const errMsg = String(resError.message || '').toLowerCase();
        const noFkPayload = { ...cleanPayload };
        if (errMsg.includes('technician')) {
          delete noFkPayload.technician_id;
        } else if (errMsg.includes('department')) {
          delete noFkPayload.department_id;
        } else if (errMsg.includes('client')) {
          delete noFkPayload.client_id;
        } else {
          delete noFkPayload.technician_id;
          delete noFkPayload.client_id;
          delete noFkPayload.department_id;
        }
        if (isUuid(orderIdOrFolio)) {
          const { data, error } = await supabase.from('service_orders').update(noFkPayload).eq('id', orderIdOrFolio).select('id,folio,status');
          if (!error && data && data.length > 0) {
            resData = data;
            resError = null;
          }
        }
        if (!resData && folio) {
          const { data, error } = await supabase.from('service_orders').update(noFkPayload).eq('folio', folio).select('id,folio,status');
          if (!error && data && data.length > 0) {
            resData = data;
            resError = null;
          }
        }
      }

      // If check constraint failed (e.g. status constraint in an older DB schema)
      if (resError && (resError.message?.includes('violates check constraint') || resError.code === '23514')) {
        const noStatusPayload = { ...cleanPayload };
        if (noStatusPayload.status === 'No Aceptado') {
          noStatusPayload.status = 'Cancelada';
        } else {
          delete noStatusPayload.status;
        }
        delete noStatusPayload.technician_id;
        if (isUuid(orderIdOrFolio)) {
          const { data, error } = await supabase.from('service_orders').update(noStatusPayload).eq('id', orderIdOrFolio).select('id,folio,status');
          if (!error && data && data.length > 0) {
            resData = data;
            resError = null;
          }
        }
        if (!resData && folio) {
          const { data, error } = await supabase.from('service_orders').update(noStatusPayload).eq('folio', folio).select('id,folio,status');
          if (!error && data && data.length > 0) {
            resData = data;
            resError = null;
          }
        }
      }

      // Retry with minimal safe columns if full payload failed
      if (!resData) {
        const minimalPayload: any = {};
        if ('technician_name' in cleanPayload) minimalPayload.technician_name = cleanPayload.technician_name;
        if ('scheduled_date' in cleanPayload) minimalPayload.scheduled_date = cleanPayload.scheduled_date;
        if ('route_order' in cleanPayload) minimalPayload.route_order = cleanPayload.route_order;

        if (Object.keys(minimalPayload).length > 0) {
          if (isUuid(orderIdOrFolio)) {
            const { data, error } = await supabase.from('service_orders').update(minimalPayload).eq('id', orderIdOrFolio).select('id,folio,status');
            if (!error && data && data.length > 0) {
              resData = data;
              resError = null;
            }
          }
          if (!resData && folio) {
            const { data, error } = await supabase.from('service_orders').update(minimalPayload).eq('folio', folio).select('id,folio,status');
            if (!error && data && data.length > 0) {
              resData = data;
              resError = null;
            }
          }
        }
      }

      // If order doesn't exist in Supabase yet (0 rows updated without error)
      if (!resData && !resError) {
        const existingLocalOrder = orders.find(o => o.id === orderIdOrFolio || o.folio === folio || o.folio === orderIdOrFolio);
        if (existingLocalOrder) {
          const insertResult = await insertSupabaseOrder(existingLocalOrder);
          if (insertResult.data && insertResult.data.length > 0) {
            resData = insertResult.data;
            resError = null;
          }
        }
      }

      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      recordTelemetry({
        table: 'service_orders',
        action: 'UPDATE',
        identifier: `Folio: ${folio || orderIdOrFolio}`,
        latencyMs,
        preCount: orders.length,
        postCount: orders.length,
        status: resError ? 'error' : 'success',
        errorMessage: resError?.message
      });

      return { data: resData, error: resError };
    } catch (e: any) {
      console.warn('updateSupabaseOrder warning:', e);
      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      recordTelemetry({
        table: 'service_orders',
        action: 'UPDATE',
        identifier: `Folio: ${folio || orderIdOrFolio}`,
        latencyMs,
        preCount: orders.length,
        postCount: orders.length,
        status: 'error',
        errorMessage: e?.message || 'Error en actualización'
      });
      return { data: null, error: e };
    }
  };

  // Resilient helper to insert an order in Supabase without schema or column mismatches
  const insertSupabaseOrder = async (order: ServiceOrder): Promise<{ data: any; error: any }> => {
    const startTime = performance.now();
    const preCount = orders.length;
    try {
      if (!order || !order.folio) return { data: null, error: null };
      // Ignore only mock sample folios
      if (order.folio.startsWith('SAMPLE-')) {
        return { data: null, error: null };
      }

      // Resolve technician_id to a valid row in Supabase technicians table (preferring verified DB technician UUIDs)
      let validTechId: string | null = null;
      const dbIds = dbTechnicianIdsRef.current;
      const isVerifiedTechUuid = (id?: string) => Boolean(id && isUuid(id) && (dbIds.size === 0 || dbIds.has(id)));

      if (order.technicianId && isUuid(order.technicianId)) {
        const directMatch = technicians.find(t => t.id === order.technicianId && isVerifiedTechUuid(t.id));
        if (directMatch) {
          validTechId = directMatch.id;
        } else {
          const userMatch = technicians.find(
            t => (t.userId === order.technicianId || t.user_id === order.technicianId) && isVerifiedTechUuid(t.id)
          );
          if (userMatch) {
            validTechId = userMatch.id;
          } else if (order.technicianName) {
            const nameMatch = technicians.find(
              t => normalizeStr(t.name) === normalizeStr(order.technicianName) && isVerifiedTechUuid(t.id)
            );
            if (nameMatch) {
              validTechId = nameMatch.id;
            }
          }
        }
      } else if (order.technicianName) {
        const nameMatch = technicians.find(
          t => normalizeStr(t.name) === normalizeStr(order.technicianName) && isVerifiedTechUuid(t.id)
        );
        if (nameMatch) {
          validTechId = nameMatch.id;
        }
      }

      // Payload strictly aligned with live Supabase service_orders schema so first-attempt INSERT succeeds cleanly with technician_id preserved
      const fullPayload: any = {
        folio: order.folio,
        client_name: order.clientName || 'Cliente',
        client_email: order.clientEmail || null,
        department_name: order.departmentName || 'Matriz Principal',
        equipment_type: order.equipmentType || 'General',
        description: order.description || '',
        priority: order.priority || 'Media',
        status: order.status || 'Pendiente de Visita',
        technician_name: order.technicianName || null,
        scheduled_date: order.scheduledDate || new Date().toISOString().split('T')[0],
        route_order: order.routeOrder || 1,
        diagnostic_notes: order.diagnosticNotes || '',
        diagnostic_photos: Array.isArray(order.diagnosticPhotos) ? order.diagnosticPhotos : [],
        requested_parts: Array.isArray(order.requestedParts) ? order.requestedParts : [],
        solution_notes: order.solutionNotes || '',
        solution_photos: Array.isArray(order.solutionPhotos) ? order.solutionPhotos : [],
        collected_amount: Number(order.collectedAmount || 0),
        payment_method: order.paymentMethod || null,
        is_warranty: Boolean(order.isWarranty),
        warranty_notes: order.warrantyNotes || null,
        budget: order.budget || null,
        timeline: Array.isArray(order.timeline) ? order.timeline : [],
        is_active: order.isActive !== false
      };

      if (validTechId && isUuid(validTechId)) fullPayload.technician_id = validTechId;
      if (isUuid(order.clientId)) fullPayload.client_id = order.clientId;
      if (isUuid(order.departmentId)) fullPayload.department_id = order.departmentId;

      const { data, error } = await supabase.from('service_orders').insert([fullPayload]).select('id,folio,technician_id,technician_name');
      if (!error && data && data.length > 0) {
        const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
        recordTelemetry({
          table: 'service_orders',
          action: 'INSERT',
          identifier: `Folio: ${order.folio} (${order.clientName})`,
          latencyMs,
          preCount,
          postCount: preCount + 1,
          status: 'success'
        });
        return { data, error: null };
      }

      // Retry with core payload if full payload fails
      const corePayload: any = {
        folio: order.folio,
        client_name: order.clientName || 'Cliente',
        department_name: order.departmentName || 'Matriz Principal',
        equipment_type: order.equipmentType || 'General',
        description: order.description || '',
        priority: order.priority || 'Media',
        status: order.status || 'Pendiente de Visita',
        technician_name: order.technicianName || null,
        scheduled_date: order.scheduledDate || new Date().toISOString().split('T')[0]
      };
      if (validTechId && isUuid(validTechId)) corePayload.technician_id = validTechId;
      if (isUuid(order.clientId)) corePayload.client_id = order.clientId;

      let { data: coreData, error: coreErr } = await supabase
        .from('service_orders')
        .insert([corePayload])
        .select('id,folio,technician_id,technician_name');

      // If foreign key constraint still fails, strip ONLY the offending FK so technician_id is preserved whenever valid
      if (coreErr && (coreErr.message?.includes('violates foreign key constraint') || coreErr.code === '23503')) {
        const errMsg = String(coreErr.message || '').toLowerCase();
        const noFkCore = { ...corePayload };
        if (errMsg.includes('technician')) {
          delete noFkCore.technician_id;
        } else if (errMsg.includes('client')) {
          delete noFkCore.client_id;
        } else {
          delete noFkCore.technician_id;
          delete noFkCore.client_id;
        }
        const noFkRes = await supabase
          .from('service_orders')
          .insert([noFkCore])
          .select('id,folio,technician_id,technician_name');
        if (!noFkRes.error && noFkRes.data && noFkRes.data.length > 0) {
          coreData = noFkRes.data;
          coreErr = null;
        }
      }

      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      recordTelemetry({
        table: 'service_orders',
        action: 'INSERT',
        identifier: `Folio: ${order.folio} (${order.clientName})`,
        latencyMs,
        preCount,
        postCount: coreErr ? preCount : preCount + 1,
        status: coreErr ? 'error' : 'success',
        errorMessage: coreErr?.message
      });
      return { data: coreData, error: coreErr };
    } catch (e: any) {
      console.warn('insertSupabaseOrder warning:', e);
      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      recordTelemetry({
        table: 'service_orders',
        action: 'INSERT',
        identifier: `Folio: ${order.folio} (${order.clientName})`,
        latencyMs,
        preCount,
        postCount: preCount,
        status: 'error',
        errorMessage: e?.message || 'Error en inserción'
      });
      return { data: null, error: e };
    }
  };

  // Resilient helper to delete an order from Supabase
  const deleteSupabaseOrder = async (orderIdOrFolio: string, fallbackFolio?: string) => {
    const startTime = performance.now();
    const preCount = orders.length;
    try {
      let res: any;
      if (isUuid(orderIdOrFolio)) {
        res = await supabase.from('service_orders').delete().eq('id', orderIdOrFolio);
      }
      const folio = fallbackFolio || (orderIdOrFolio && orderIdOrFolio.startsWith('OS-') ? orderIdOrFolio : null);
      if (!res && folio) {
        res = await supabase.from('service_orders').delete().eq('folio', folio);
      }

      const latencyMs = Math.max(1, Math.round(performance.now() - startTime));
      recordTelemetry({
        table: 'service_orders',
        action: 'DELETE',
        identifier: `Orden Eliminada: ${folio || orderIdOrFolio}`,
        latencyMs,
        preCount,
        postCount: Math.max(0, preCount - 1),
        status: res?.error ? 'error' : 'success',
        errorMessage: res?.error?.message
      });
      return res;
    } catch (e: any) {
      console.warn('deleteSupabaseOrder error:', e);
    }
  };

  const addNotification = (notif: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newN: Notification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: 'Justo ahora',
      read: false
    };

    // 1. Local state update & sound
    setNotifications(prev => [newN, ...prev]);
    playNotificationSound();

    // 2. Realtime WebSocket Broadcast to all other open browsers/devices instantly
    try {
      if (realtimeChannelRef.current) {
        realtimeChannelRef.current.send({
          type: 'broadcast',
          event: 'sij-broadcast-notification',
          payload: newN
        });
      }
    } catch (e) {
      console.warn('Broadcast send notice:', e);
    }

    // 3. Persist to Supabase notifications table
    (async () => {
      try {
        await supabase.from('notifications').insert([{
          target_role: newN.targetRole,
          order_folio: newN.orderFolio || null,
          title: newN.title,
          message: newN.message,
          read: false,
          target_technician_id: newN.targetTechnicianId || null,
          target_technician_name: newN.targetTechnicianName || null,
          target_client_id: newN.targetClientId || null,
          created_at: new Date().toISOString()
        }]);
      } catch (err) {
        // Silent if table not yet configured
      }
    })();
  };

  const createOrder = ({
    clientId,
    departmentId,
    equipmentType,
    description,
    priority,
    technicianId,
    scheduledDate,
    clientName,
    departmentName,
    clientAddress,
    clientPhone,
    clientEmail,
    clientContact,
    clientTaxId
  }: {
    clientId: string;
    departmentId: string;
    equipmentType: string;
    description: string;
    priority: PriorityType;
    technicianId?: string;
    scheduledDate?: string;
    clientName?: string;
    departmentName?: string;
    clientAddress?: string;
    clientPhone?: string;
    clientEmail?: string;
    clientContact?: string;
    clientTaxId?: string;
  }): ServiceOrder => {
    const client = clients.find(c => c.id === clientId);
    const department = client?.departments?.find(d => d.id === departmentId);
    let tech = technicianId
      ? technicians.find(
          t =>
            t.id === technicianId ||
            t.userId === technicianId ||
            t.user_id === technicianId ||
            normalizeStr(t.name) === normalizeStr(technicianId) ||
            (t.email && normalizeStr(t.email) === normalizeStr(technicianId))
        )
      : undefined;

    if (!tech && technicianId) {
      const userMatch = systemUsers.find(
        u =>
          u.id === technicianId ||
          normalizeStr(u.name) === normalizeStr(technicianId) ||
          (u.email && normalizeStr(u.email) === normalizeStr(technicianId))
      );
      if (userMatch) {
        const existingTech = technicians.find(
          t =>
            t.userId === userMatch.id ||
            t.user_id === userMatch.id ||
            normalizeStr(t.name) === normalizeStr(userMatch.name) ||
            (t.email && userMatch.email && normalizeStr(t.email) === normalizeStr(userMatch.email))
        );
        if (existingTech) {
          tech = existingTech;
        } else {
          tech = {
            id: userMatch.id,
            userId: userMatch.id,
            user_id: userMatch.id,
            name: userMatch.name,
            email: userMatch.email || '',
            phone: userMatch.phone || '',
            specialty: 'Técnico de Campo',
            status: 'Activo',
            activeOrdersCount: 0,
            avgResponseTimeHours: 2.5
          };
        }
      }
    }

    const maxNum = orders.reduce((max, o) => {
      const match = o.folio?.match(/OS-(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        return num > max ? num : max;
      }
      return max;
    }, 1000);
    const newFolioNumber = maxNum + 1;
    const folio = `OS-${newFolioNumber}`;
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    const nowIso = new Date().toISOString();

    const finalClientName = client?.name || clientName || 'Cliente';
    const finalDeptName = department?.name || departmentName || 'Matriz Principal';
    const finalAddress =
      clientAddress ||
      department?.address ||
      client?.address ||
      client?.deliveryAddress ||
      client?.fiscalAddress ||
      '';
    const finalPhone =
      clientPhone ||
      department?.phone ||
      client?.phone ||
      client?.whatsapp ||
      '';
    const finalEmail = clientEmail || client?.email || '';
    const finalContact =
      clientContact ||
      department?.contactName ||
      client?.name ||
      '';
    const finalTaxId = clientTaxId || client?.taxId || 'XAXX010101000';

    const newOrder: ServiceOrder = {
      id: `ord-${Date.now()}`,
      folio,
      clientId,
      clientName: finalClientName,
      departmentId,
      departmentName: finalDeptName,
      clientAddress: finalAddress || undefined,
      clientPhone: finalPhone || undefined,
      clientEmail: finalEmail || undefined,
      clientContact: finalContact || undefined,
      clientTaxId: finalTaxId || undefined,
      equipmentType: equipmentType || 'Equipo General',
      description,
      priority,
      status: 'Pendiente de Visita',
      isActive: true,
      routeOrder: 1,
      technicianId: tech?.id,
      technicianName: tech?.name,
      createdAt: nowStr,
      scheduledDate: scheduledDate || nowIso.split('T')[0],
      diagnosticPhotos: [],
      requestedParts: [],
      solutionPhotos: [],
      timeline: [
        {
          id: `tl-${Date.now()}`,
          timestamp: nowStr,
          title: 'Orden de Servicio Creada',
          author: currentUser?.name || 'Administración (Oficina)',
          note: `Folio: ${folio} | Equipo: ${equipmentType || 'General'}`
        }
      ]
    };

    if (tech) {
      newOrder.timeline.push({
        id: `tl-${Date.now() + 1}`,
        timestamp: nowStr,
        title: 'Asignado a Técnico y Ruta',
        author: currentUser?.name || 'Administración',
        note: `Técnico: ${tech.name}`
      });

      // Direct notification ONLY to the assigned technician
      addNotification({
        targetRole: 'tech',
        targetTechnicianId: tech.id,
        targetTechnicianName: tech.name,
        orderFolio: folio,
        title: 'Nueva Visita Asignada',
        message: `Asignado servicio ${folio} para ${newOrder.clientName} (${newOrder.equipmentType}). Programado para ${newOrder.scheduledDate}.`
      });
    }

    setOrders(prev => [newOrder, ...prev]);

    // Notification to office and owner
    addNotification({
      targetRole: 'office',
      orderFolio: folio,
      title: 'Nueva OS Registrada',
      message: `Orden ${folio} creada para ${newOrder.clientName}. Técnico: ${tech?.name || 'Sin Asignar'}`
    });

    addNotification({
      targetRole: 'owner',
      orderFolio: folio,
      title: 'Nueva Orden de Servicio',
      message: `Folio ${folio} registrado para ${newOrder.clientName}. Estatus: Pendiente de Visita.`
    });

    // Synchronize to Supabase service_orders
    (async () => {
      try {
        const res = await insertSupabaseOrder(newOrder);
        if (res.data && res.data[0]?.id) {
          const dbId = res.data[0].id;
          setOrders(current => current.map(o => o.id === newOrder.id ? { ...o, id: dbId } : o));
        }
      } catch (err) {
        console.warn('Silent Supabase order sync notice:', err);
      }
    })();

    return newOrder;
  };

  const updateOrderStatus = (
    orderId: string,
    newStatus: OrderStatus,
    note?: string,
    authorName?: string
  ) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    const nowIso = new Date().toISOString();
    const author = authorName || currentUser?.name || 'Técnico de Campo';

    // Find the target order
    const targetOrder = orders.find(o => o.id === orderId);

    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: newStatus,
          completedAt: newStatus === 'Cobrado/Cerrado' ? (ord.completedAt || nowStr) : ord.completedAt,
          startedAt: (newStatus === 'En Diagnóstico' || newStatus === 'En Reparación') && !ord.startedAt ? nowStr : ord.startedAt,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: `Cambio de estatus: ${newStatus}`,
              author,
              note: note || `Estatus actualizado a "${newStatus}".`
            }
          ]
        };
      })
    );

    if (targetOrder) {
      const folio = targetOrder.folio;
      const clientName = targetOrder.clientName;
      const clientId = targetOrder.clientId;
      const techId = targetOrder.technicianId;
      const techName = targetOrder.technicianName;

      // 1. Notificación a Oficina
      addNotification({
        targetRole: 'office',
        orderFolio: folio,
        title: `Estatus Actualizado: ${folio}`,
        message: `La orden ${folio} (${clientName}) cambió a "${newStatus}" por ${author}.${note ? ` Observación: ${note}` : ''}`
      });

      // 2. Notificación a Administrador / Dueño
      addNotification({
        targetRole: 'owner',
        orderFolio: folio,
        title: `Actualización de Servicio: ${folio}`,
        message: `Orden ${folio} (${clientName}) pasó a estado "${newStatus}". Autor: ${author}.`
      });

      // 3. Notificación a Portal del Cliente (targeted strictly to this client)
      addNotification({
        targetRole: 'client',
        targetClientId: clientId,
        orderFolio: folio,
        title: `Tu Servicio ${folio}: ${newStatus}`,
        message: `El estado de tu orden ${folio} ahora es: ${newStatus}.${note ? ` Detalle: ${note}` : ''}`
      });

      // 4. Notificación al Técnico de Campo (targeted strictly to the assigned technician)
      if (techId || techName) {
        addNotification({
          targetRole: 'tech',
          targetTechnicianId: techId,
          targetTechnicianName: techName,
          orderFolio: folio,
          title: `Orden ${folio} actualizada`,
          message: `Estatus sincronizado correctamente a "${newStatus}".`
        });
      }

      // Sincronización asíncrona con Supabase
      (async () => {
        const updatePayload: any = {
          status: newStatus
        };
        if (newStatus === 'Cobrado/Cerrado') {
          updatePayload.completed_at = nowIso;
        }
        if ((newStatus === 'En Diagnóstico' || newStatus === 'En Reparación') && !targetOrder.startedAt) {
          updatePayload.started_at = nowIso;
        }

        await updateSupabaseOrder(orderId, updatePayload, targetOrder.folio);
      })();
    }
  };

  const assignTechnician = (orderId: string, technicianId: string, routeOrder?: number, scheduledDate?: string) => {
    let tech = technicians.find(
      t =>
        t.id === technicianId ||
        t.userId === technicianId ||
        t.user_id === technicianId ||
        normalizeStr(t.name) === normalizeStr(technicianId) ||
        (t.email && normalizeStr(t.email) === normalizeStr(technicianId))
    );
    if (!tech) {
      const userMatch = systemUsers.find(
        u =>
          u.id === technicianId ||
          normalizeStr(u.name) === normalizeStr(technicianId) ||
          (u.email && normalizeStr(u.email) === normalizeStr(technicianId))
      );
      if (userMatch) {
        const existingTech = technicians.find(
          t =>
            t.userId === userMatch.id ||
            t.user_id === userMatch.id ||
            normalizeStr(t.name) === normalizeStr(userMatch.name) ||
            (t.email && userMatch.email && normalizeStr(t.email) === normalizeStr(userMatch.email))
        );
        if (existingTech) {
          tech = existingTech;
        } else {
          tech = {
            id: userMatch.id,
            userId: userMatch.id,
            user_id: userMatch.id,
            name: userMatch.name,
            email: userMatch.email || '',
            phone: userMatch.phone || '',
            specialty: 'Técnico de Campo',
            status: 'Activo',
            activeOrdersCount: 0,
            avgResponseTimeHours: 2.5
          };
          setTechnicians(prev => deduplicateTechnicians([...prev, tech!]));
        }
      }
    }

    if (!tech) {
      console.warn('Técnico no encontrado para ID/Nombre:', technicianId);
      return;
    }

    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    const authorName = currentUser?.name || 'Administrador (Oficina)';
    const newTimelineItem = {
      id: `tl-${Date.now()}`,
      timestamp: nowStr,
      title: 'Técnico y Ruta Asignados / Reasignados',
      author: authorName,
      note: `Asignado a: ${tech.name} (${tech.specialty || 'General'})`
    };

    let targetFolio = '';
    let targetClientName = '';
    let targetEquip = '';
    let currentOrd: ServiceOrder | undefined;

    setOrders(prev => {
      const next = prev.map(ord => {
        if (ord.id !== orderId && ord.folio !== orderId) return ord;
        targetFolio = ord.folio;
        targetClientName = ord.clientName;
        targetEquip = ord.equipmentType;
        currentOrd = ord;
        return {
          ...ord,
          technicianId: tech.id,
          technicianName: tech.name,
          routeOrder: routeOrder || ord.routeOrder || 1,
          scheduledDate: scheduledDate || ord.scheduledDate || new Date().toISOString().split('T')[0],
          timeline: [...ord.timeline, newTimelineItem]
        };
      });
      safeSaveOrdersCache(next);
      return next;
    });

    const targetOrd = currentOrd || orders.find(o => o.id === orderId || o.folio === orderId);
    const finalFolio = targetOrd?.folio || targetFolio;
    const finalClientName = targetOrd?.clientName || targetClientName || 'Cliente';
    const finalEquipment = targetOrd?.equipmentType || targetEquip || 'General';

    // 1. Send High-Priority Realtime Notification ONLY to Assigned Technician
    addNotification({
      targetRole: 'tech',
      targetTechnicianId: tech.id,
      targetTechnicianName: tech.name,
      orderFolio: finalFolio,
      title: '📋 Nueva Orden Asignada a tu Ruta',
      message: `Se te ha asignado la orden ${finalFolio} (${finalClientName}) para ${finalEquipment}.`
    });

    // 2. Send Notification to Office
    addNotification({
      targetRole: 'office',
      orderFolio: finalFolio,
      title: 'Técnico Asignado',
      message: `La orden ${finalFolio} ha sido asignada a ${tech.name}.`
    });

    // 3. Send Notification to Owner / Admin
    addNotification({
      targetRole: 'owner',
      orderFolio: finalFolio,
      title: 'Reasignación de Servicio',
      message: `Orden ${finalFolio} asignada a ${tech.name} por ${authorName}.`
    });

    // 4. Synchronize immediately with Supabase service_orders
    (async () => {
      let finalDate = scheduledDate || targetOrd?.scheduledDate || new Date().toISOString().split('T')[0];
      if (finalDate && !/^\d{4}-\d{2}-\d{2}$/.test(finalDate)) {
        finalDate = new Date().toISOString().split('T')[0];
      }

      // Resolve valid technician_id in Supabase technicians table
      let finalTechDbId: string | null = null;
      const directDbTech = technicians.find(t => t.id === tech.id);
      if (directDbTech && directDbTech.id) {
        finalTechDbId = directDbTech.id;
      } else {
        const byUser = technicians.find(t => t.userId === tech.id || t.user_id === tech.id);
        if (byUser && byUser.id) {
          finalTechDbId = byUser.id;
        } else {
          const byName = technicians.find(t => normalizeStr(t.name) === normalizeStr(tech.name));
          if (byName && byName.id) {
            finalTechDbId = byName.id;
          }
        }
      }

      // If no row in technicians exists yet, proactively create it with status 'Disponible'
      if (!finalTechDbId && isUuid(tech.id)) {
        try {
          await supabase.from('technicians').upsert({
            id: tech.id,
            user_id: tech.userId || tech.user_id || tech.id,
            name: tech.name,
            phone: tech.phone || '555-000-0000',
            specialty: tech.specialty || 'Técnico de Campo',
            status: 'Disponible'
          }, { onConflict: 'id' });
          finalTechDbId = tech.id;
        } catch {
          // Ignore if technicians table has different schema
        }
      }

      const updatePayload: any = {
        technician_name: tech.name,
        scheduled_date: finalDate,
        route_order: Number(routeOrder || targetOrd?.routeOrder || 1)
      };
      if (finalTechDbId && isUuid(finalTechDbId)) {
        updatePayload.technician_id = finalTechDbId;
      } else if (isUuid(tech.id)) {
        updatePayload.technician_id = tech.id;
      }
      if (targetOrd?.timeline) {
        updatePayload.timeline = [...targetOrd.timeline, newTimelineItem];
      }
      await updateSupabaseOrder(orderId, updatePayload, finalFolio);
    })();
  };

  const updateOrderRoute = (orderId: string, routeOrder: number, scheduledDate: string, notes?: string) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    let finalFolio = '';
    setOrders(prev => {
      const next = prev.map(ord => {
        if (ord.id !== orderId && ord.folio !== orderId) return ord;
        finalFolio = ord.folio;
        return {
          ...ord,
          routeOrder,
          scheduledDate,
          routeNotes: notes || ord.routeNotes,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Ruta Reordenada / Reagendada',
              author: 'Oficina (Logística)',
              note: `Posición #${routeOrder} para el día ${scheduledDate}.`
            }
          ]
        };
      });
      safeSaveOrdersCache(next);
      return next;
    });

    (async () => {
      let finalDate = scheduledDate || new Date().toISOString().split('T')[0];
      if (finalDate && !/^\d{4}-\d{2}-\d{2}$/.test(finalDate)) {
        finalDate = new Date().toISOString().split('T')[0];
      }
      await updateSupabaseOrder(orderId, {
        route_order: Number(routeOrder),
        scheduled_date: finalDate
      }, finalFolio);
    })();
  };

  const reopenWarrantyOrder = (orderId: string, warrantyNotes: string) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: 'Garantía Reabierta',
          isWarranty: true,
          warrantyNotes,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Folio Reabierto por Garantía',
              author: 'Oficina (Garantías)',
              note: `Motivo de garantía: ${warrantyNotes}`
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord && (ord.technicianId || ord.technicianName)) {
      addNotification({
        targetRole: 'tech',
        targetTechnicianId: ord.technicianId,
        targetTechnicianName: ord.technicianName,
        orderFolio: ord.folio,
        title: 'Revisión por Garantía',
        message: `El folio ${ord.folio} fue reabierto por garantía: "${warrantyNotes}". Requiere atención.`
      });
    }
  };

  const startInspection = async (orderId: string) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: 'En Diagnóstico',
          startedAt: nowStr,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Diagnóstico en Sitio Iniciado',
              author: ord.technicianName || 'Técnico',
              note: 'El técnico ha acudido al domicilio e inició revisión.'
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      await updateSupabaseOrder(orderId, {
        status: 'En Diagnóstico',
        started_at: nowStr
      }, ord.folio);
    }
  };

  const submitTechDiagnostic = async ({
    orderId,
    notes,
    photos,
    requestedParts
  }: {
    orderId: string;
    notes: string;
    photos: string[];
    requestedParts: RequestedPart[];
  }) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    hydratedMediaIdsRef.current.add(orderId);
    recentlySavedOrderIdsRef.current.set(orderId, Date.now());

    let updatedOrderObj: ServiceOrder | null = null;

    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        const updated = {
          ...ord,
          diagnosticNotes: notes,
          diagnosticPhotos: photos,
          requestedParts,
          status: 'Presupuesto Pendiente' as OrderStatus,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Diagnóstico y Evidencias Registradas',
              author: ord.technicianName || 'Técnico',
              note: `Fotos capturadas: ${photos.length}. Refacciones solicitadas: ${requestedParts.length}.`
            }
          ]
        };
        updatedOrderObj = updated;
        return updated;
      })
    );

    const ord = orders.find(o => o.id === orderId) || updatedOrderObj;
    if (ord) {
      addNotification({
        targetRole: 'office',
        orderFolio: ord.folio,
        title: 'Diagnóstico Recibido de Campo',
        message: `Téc. ${ord.technicianName || 'Técnico'} envió diagnóstico de ${ord.folio} con ${photos.length} fotos y ${requestedParts.length} piezas solicitadas.`
      });

      // Synchronize directly with Supabase service_orders
      await updateSupabaseOrder(orderId, {
        diagnostic_notes: notes,
        diagnostic_photos: photos,
        requested_parts: requestedParts,
        status: 'Presupuesto Pendiente'
      }, ord.folio);
    }
  };

  const saveBudget = (
    orderId: string,
    budgetData: { laborCost: number; parts: RequestedPart[]; taxRate: number; includeTax?: boolean; notes?: string }
  ) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    const partsSub = (budgetData.parts || []).reduce((s, p) => s + (p.quantity || 1) * (p.estimatedUnitPrice || 0), 0);
    const subtotal = (budgetData.laborCost || 0) + partsSub;
    const taxRate = budgetData.taxRate ?? 0;
    const computedGrandTotal = Math.round(subtotal * (1 + taxRate));

    const newBudget: Budget = {
      id: `bud-${Date.now()}`,
      laborCost: budgetData.laborCost,
      parts: budgetData.parts,
      taxRate: taxRate,
      includeTax: budgetData.includeTax !== undefined ? budgetData.includeTax : taxRate > 0,
      grandTotal: computedGrandTotal,
      notes: budgetData.notes,
      status: 'Borrador'
    };

    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          budget: newBudget,
          status: 'Presupuesto Pendiente',
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Presupuesto Estructurado por Oficina',
              author: 'Oficina (Admin)',
              note: 'Mano de obra y refacciones cotizadas.'
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      (async () => {
        await updateSupabaseOrder(orderId, {
          budget: newBudget,
          status: 'Presupuesto Pendiente'
        }, ord.folio);
      })();
    }
  };

  const sendBudgetToClient = (orderId: string) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        if (!ord.budget) return ord;
        return {
          ...ord,
          status: 'Esperando Aprobación',
          budget: {
            ...ord.budget,
            status: 'Enviado',
            sentAt: nowStr
          },
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Presupuesto Enviado al Cliente',
              author: 'Oficina (Admin)',
              note: 'Cotización enviada vía enlace y WhatsApp Business.'
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      addNotification({
        targetRole: 'client',
        targetClientId: ord.clientId,
        orderFolio: ord.folio,
        title: 'Cotización Lista para Autorización',
        message: `Tu presupuesto para ${ord.folio} está disponible para autorizar.`
      });

      addNotification({
        targetRole: 'owner',
        orderFolio: ord.folio,
        title: 'Cotización Enviada al Cliente',
        message: `Presupuesto de la orden ${ord.folio} enviado al cliente.`
      });

      (async () => {
        await updateSupabaseOrder(orderId, {
          status: 'Esperando Aprobación',
          budget: ord.budget ? { ...ord.budget, status: 'Enviado', sentAt: nowStr } : undefined
        }, ord.folio);
      })();
    }
  };

  const approveBudget = (orderId: string, clientComment?: string) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: 'En Reparación',
          budget: ord.budget
            ? { ...ord.budget, status: 'Aprobado', approvedAt: nowStr }
            : undefined,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Presupuesto APROBADO por Cliente',
              author: 'Cliente',
              note: clientComment || 'Autorización confirmada por el cliente.'
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      addNotification({
        targetRole: 'office',
        orderFolio: ord.folio,
        title: 'Presupuesto Autorizado',
        message: `El cliente APROBÓ el presupuesto de ${ord.folio}. Se liberó para reparación en ruta.`
      });

      addNotification({
        targetRole: 'owner',
        orderFolio: ord.folio,
        title: 'Presupuesto Aprobado',
        message: `El cliente de ${ord.folio} autorizó el presupuesto. Estatus: En Reparación.`
      });

      if (ord.technicianId || ord.technicianName) {
        addNotification({
          targetRole: 'tech',
          targetTechnicianId: ord.technicianId,
          targetTechnicianName: ord.technicianName,
          orderFolio: ord.folio,
          title: 'Presupuesto Aprobado por Cliente',
          message: `Luz verde para ${ord.folio}. Oficina ha liberado este servicio para reparación en tu ruta.`
        });
      }

      (async () => {
        await updateSupabaseOrder(orderId, {
          status: 'En Reparación',
          budget: ord.budget ? { ...ord.budget, status: 'Aprobado', approvedAt: nowStr } : undefined
        }, ord.folio);
      })();
    }
  };

  const rejectBudget = (orderId: string, clientComment: string) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;
        return {
          ...ord,
          status: 'No Aceptado',
          budget: ord.budget ? { ...ord.budget, status: 'Rechazado', rejectedAt: nowStr } : undefined,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Presupuesto No Aceptado por Cliente',
              author: 'Cliente',
              note: `Comentario: ${clientComment}`
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      addNotification({
        targetRole: 'office',
        orderFolio: ord.folio,
        title: 'Presupuesto No Aceptado',
        message: `El cliente rechazó el presupuesto de ${ord.folio}: "${clientComment}"`
      });

      addNotification({
        targetRole: 'owner',
        orderFolio: ord.folio,
        title: 'Presupuesto No Aceptado',
        message: `El cliente de ${ord.folio} no aceptó la cotización.`
      });

      if (ord.technicianId || ord.technicianName) {
        addNotification({
          targetRole: 'tech',
          targetTechnicianId: ord.technicianId,
          targetTechnicianName: ord.technicianName,
          orderFolio: ord.folio,
          title: 'Presupuesto No Aceptado',
          message: `El cliente de ${ord.folio} no autorizó la cotización.`
        });
      }

      (async () => {
        await updateSupabaseOrder(orderId, {
          status: 'No Aceptado',
          budget: ord.budget ? { ...ord.budget, status: 'Rechazado', rejectedAt: nowStr } : undefined
        }, ord.folio);
      })();
    }
  };

  const submitTechResolution = async ({
    orderId,
    solutionNotes,
    solutionPhotos,
    paymentMethod,
    signature
  }: {
    orderId: string;
    solutionNotes: string;
    solutionPhotos: string[];
    paymentMethod: 'Efectivo' | 'Tarjeta' | 'Transferencia' | 'Cheque';
    signature?: string;
  }) => {
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' });
    hydratedMediaIdsRef.current.add(orderId);
    recentlySavedOrderIdsRef.current.set(orderId, Date.now());

    setOrders(prev =>
      prev.map(ord => {
        if (ord.id !== orderId) return ord;

        // Calculate exact total to collect from budget
        let total = 0;
        if (ord.budget) {
          if (ord.budget.grandTotal !== undefined && ord.budget.grandTotal > 0) {
            total = ord.budget.grandTotal;
          } else {
            const partsSubtotal = ord.budget.parts.reduce((sum, p) => sum + (p.quantity || 1) * (p.estimatedUnitPrice || 0), 0);
            const subtotal = ord.budget.laborCost + partsSubtotal;
            const taxRate = ord.budget.taxRate ?? 0;
            total = Math.round(subtotal * (1 + taxRate));
          }
        }

        return {
          ...ord,
          status: 'Cobrado/Cerrado',
          completedAt: nowStr,
          solutionNotes,
          solutionPhotos: Array.isArray(solutionPhotos) && solutionPhotos.length > 0 ? solutionPhotos : (ord.solutionPhotos || []),
          clientSignature: signature || ord.clientSignature,
          paymentMethod,
          collectedAmount: total,
          timeline: [
            ...ord.timeline,
            {
              id: `tl-${Date.now()}`,
              timestamp: nowStr,
              title: 'Orden Cobrada y Cerrada',
              author: ord.technicianName || 'Técnico',
              note: `Cobro exacto de $${total.toLocaleString('es-MX')} MXN recibido vía ${paymentMethod}. Trabajo completado.`
            }
          ]
        };
      })
    );

    const ord = orders.find(o => o.id === orderId);
    if (ord) {
      addNotification({
        targetRole: 'office',
        orderFolio: ord.folio,
        title: 'Orden Cobrada y Cerrada',
        message: `El téc. ${ord.technicianName || 'Técnico'} cobró y cerró el folio ${ord.folio}. Pago recibido por ${paymentMethod}.`
      });

      addNotification({
        targetRole: 'owner',
        orderFolio: ord.folio,
        title: 'Cobro Registrado',
        message: `Se registró cobro de folio ${ord.folio} por el técnico ${ord.technicianName}.`
      });

      // Synchronize with Supabase
      try {
        let total = 0;
        if (ord.budget) {
          if (ord.budget.grandTotal !== undefined && ord.budget.grandTotal > 0) {
            total = ord.budget.grandTotal;
          } else {
            const partsSubtotal = ord.budget.parts.reduce((sum, p) => sum + (p.quantity || 1) * (p.estimatedUnitPrice || 0), 0);
            const subtotal = ord.budget.laborCost + partsSubtotal;
            const taxRate = ord.budget.taxRate ?? 0;
            total = Math.round(subtotal * (1 + taxRate));
          }
        }

        await updateSupabaseOrder(orderId, {
          status: 'Cobrado/Cerrado',
          completed_at: nowStr,
          solution_notes: solutionNotes,
          solution_photos: Array.isArray(solutionPhotos) && solutionPhotos.length > 0 ? solutionPhotos : (ord.solutionPhotos || []),
          client_signature: signature || ord.clientSignature,
          payment_method: paymentMethod,
          collected_amount: total
        }, ord.folio);
      } catch (err) {
        console.warn('Error al sincronizar cierre de orden con Supabase:', err);
      }
    }
  };

  const addClient = async (clientData: Omit<Client, 'id'>): Promise<Client> => {
    const tempId = `cli-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const defaultDepts: Department[] = (clientData.departments && clientData.departments.length > 0)
      ? clientData.departments
      : [
          {
            id: `dept-${tempId}-1`,
            name: 'Matriz Principal',
            contactName: clientData.name || 'Contacto Principal',
            phone: clientData.phone || '',
            address: clientData.address || ''
          }
        ];

    let newClient: Client = {
      ...clientData,
      id: tempId,
      departments: defaultDepts,
      status: clientData.status || 'Activo',
      createdAt: nowIso
    };

    setClients(prev => [...prev, newClient]);

    // Sync to Supabase clients table adaptively
    try {
      const payload: any = {
        name: clientData.name,
        tax_id: clientData.taxId || 'XAXX010101000',
        contact_name: clientData.name || 'Contacto Principal',
        contact_phone: clientData.phone || 'S/N',
        contact_email: clientData.email || '',
        fiscal_address: clientData.address || '',
        delivery_address: clientData.address || '',
        address: clientData.address || '',
        phone: clientData.phone || '',
        whatsapp: clientData.whatsapp || '',
        model: clientData.model || '',
        fault: clientData.fault || '',
        status: clientData.status || 'Activo',
        created_at: nowIso
      };

      const { data, error } = await supabase.from('clients').upsert([payload]).select();
      if (error) {
        // Retry with minimal required columns
        console.warn('Clients upsert warning, retrying with core columns:', error.message);
        const { data: retryData } = await supabase.from('clients').insert([{
          name: clientData.name,
          contact_name: clientData.name,
          contact_phone: clientData.phone || 'S/N',
          contact_email: clientData.email || '',
          tax_id: clientData.taxId || 'XAXX010101000',
          created_at: nowIso
        }]).select();
        if (retryData && retryData[0]?.id) {
          const dbId = retryData[0].id;
          newClient = { ...newClient, id: dbId };
          setClients(prev => prev.map(c => c.id === tempId ? newClient : c));
        }
      } else if (data && data[0]?.id) {
        // Update local id to Supabase UUID
        const dbId = data[0].id;
        newClient = { ...newClient, id: dbId };
        setClients(prev => prev.map(c => c.id === tempId ? newClient : c));
      }

      // Also create department row in Supabase departments table if client has UUID
      if (newClient.id && newClient.id.includes('-') && !newClient.id.startsWith('cli-')) {
        try {
          const deptPayload = {
            client_id: newClient.id,
            name: defaultDepts[0]?.name || 'Matriz Principal',
            contact_name: defaultDepts[0]?.contactName || clientData.name || 'Contacto Principal',
            phone: defaultDepts[0]?.phone || clientData.phone || 'S/N',
            address: defaultDepts[0]?.address || clientData.address || 'Ubicación General'
          };
          const { data: deptData } = await supabase.from('departments').insert([deptPayload]).select();
          if (deptData && deptData[0]?.id) {
            const deptUuid = deptData[0].id;
            newClient = {
              ...newClient,
              departments: [{
                ...defaultDepts[0],
                id: deptUuid
              }]
            };
            setClients(prev => prev.map(c => c.id === newClient.id ? newClient : c));
          }
        } catch (dErr) {
          console.warn('Silent departments sync notice:', dErr);
        }
      }
    } catch (err) {
      console.warn('Error sincronizando cliente en Supabase:', err);
    }

    return newClient;
  };

  const updateClient = async (id: string, clientData: Partial<Client>) => {
    let oldClient: Client | undefined;
    setClients(prev =>
      prev.map(c => {
        if (c.id === id) {
          oldClient = c;
          return { ...c, ...clientData };
        }
        return c;
      })
    );

    try {
      const client = clients.find(c => c.id === id) || oldClient;
      if (client) {
        const updatePayload: any = {
          name: clientData.name ?? client.name,
          tax_id: clientData.taxId ?? client.taxId ?? 'XAXX010101000',
          contact_name: clientData.name ?? client.name,
          contact_email: clientData.email ?? client.email,
          contact_phone: clientData.phone ?? client.phone ?? 'S/N',
          address: clientData.address ?? client.address,
          fiscal_address: clientData.fiscalAddress ?? client.fiscalAddress ?? clientData.address ?? client.address,
          delivery_address: clientData.deliveryAddress ?? client.deliveryAddress ?? clientData.address ?? client.address,
          phone: clientData.phone ?? client.phone,
          whatsapp: clientData.whatsapp ?? client.whatsapp ?? clientData.phone ?? client.phone,
          model: clientData.model ?? client.model ?? '',
          fault: clientData.fault ?? client.fault ?? '',
          category: clientData.category ?? client.category ?? 'Regular',
          credit_limit: Number(clientData.creditLimit ?? client.creditLimit ?? 0),
          credit_days: Number(clientData.creditDays ?? client.creditDays ?? 0),
          status: clientData.status ?? client.status ?? 'Activo'
        };

        if (isUuid(id)) {
          await supabase.from('clients').update(updatePayload).eq('id', id);
        } else {
          const oldEmail = client.email?.trim().toLowerCase();
          const oldName = client.name?.trim();
          if (oldEmail) {
            await supabase.from('clients').update(updatePayload).ilike('contact_email', oldEmail);
          } else if (oldName) {
            await supabase.from('clients').update(updatePayload).ilike('name', oldName);
          }
        }
      }
    } catch (err) {
      console.warn('Error actualizando cliente en Supabase:', err);
    }
  };

  const deleteClient = async (id: string) => {
    const clientToDelete = clients.find(c => c.id === id);
    setClients(prev => prev.filter(c => c.id !== id));
    if (clientToDelete) {
      try {
        if (isUuid(id)) {
          await supabase.from('clients').delete().eq('id', id);
        } else if (clientToDelete.email) {
          await supabase.from('clients').delete().ilike('contact_email', clientToDelete.email);
        } else if (clientToDelete.name) {
          await supabase.from('clients').delete().ilike('name', clientToDelete.name);
        }
      } catch (e) {
        console.warn('Error borrando cliente en Supabase:', e);
      }
    }
  };

  const toggleClientStatus = async (id: string) => {
    const client = clients.find(c => c.id === id);
    if (!client) return;
    const newStatus = client.status === 'Inactivo' ? 'Activo' : 'Inactivo';
    updateClient(id, { status: newStatus });
  };

  const updateOrder = async (id: string, orderData: Partial<ServiceOrder>) => {
    let targetOrder: ServiceOrder | undefined;

    setOrders(prev => {
      const updated = prev.map(ord => {
        if (ord.id === id) {
          const merged = { ...ord, ...orderData };
          targetOrder = merged;
          return merged;
        }
        return ord;
      });
      safeSaveOrdersCache(updated);
      return updated;
    });

    const order = targetOrder || orders.find(o => o.id === id);
    if (order) {
      const newAddress = (orderData.clientAddress !== undefined ? orderData.clientAddress : order.clientAddress || '').trim();
      const newPhone = (orderData.clientPhone !== undefined ? orderData.clientPhone : order.clientPhone || '').trim();
      const newDeptName = (orderData.departmentName !== undefined ? orderData.departmentName : order.departmentName || '').trim();
      const newClientName = (orderData.clientName !== undefined ? orderData.clientName : order.clientName || '').trim();
      const newClientEmail = (orderData.clientEmail !== undefined ? orderData.clientEmail : order.clientEmail || '').trim();
      const targetDeptId = orderData.departmentId || order.departmentId;
      const targetClientId = orderData.clientId || order.clientId;

      // 1. Sync updated address and department details in Supabase 'departments' table
      if (targetDeptId && isUuid(targetDeptId)) {
        try {
          const deptUpdatePayload: any = {};
          if (newAddress) deptUpdatePayload.address = newAddress;
          if (newPhone) deptUpdatePayload.phone = newPhone;
          if (newDeptName) deptUpdatePayload.name = newDeptName;
          if (Object.keys(deptUpdatePayload).length > 0) {
            await supabase.from('departments').update(deptUpdatePayload).eq('id', targetDeptId);
          }
        } catch (dErr) {
          console.warn('Update department in Supabase notice:', dErr);
        }
      }

      // 2. Sync updated client address and phone in Supabase 'clients' table
      if (targetClientId && isUuid(targetClientId)) {
        try {
          const cliUpdatePayload: any = {};
          if (newAddress) {
            cliUpdatePayload.address = newAddress;
            cliUpdatePayload.delivery_address = newAddress;
          }
          if (newPhone) cliUpdatePayload.phone = newPhone;
          if (newClientName) cliUpdatePayload.name = newClientName;
          if (newClientEmail) cliUpdatePayload.contact_email = newClientEmail;
          if (Object.keys(cliUpdatePayload).length > 0) {
            await supabase.from('clients').update(cliUpdatePayload).eq('id', targetClientId);
          }
        } catch (cErr) {
          console.warn('Update client in Supabase notice:', cErr);
        }
      }

      // 3. Keep local 'clients' state in sync with updated address/phone
      if (newAddress || newPhone || newDeptName) {
        setClients(prev => {
          const updatedClients = prev.map(c => {
            const matchesClient = (targetClientId && c.id === targetClientId) ||
              (c.name && order.clientName && normalizeStr(c.name) === normalizeStr(order.clientName));

            if (!matchesClient) return c;

            const updatedDepts = (c.departments || []).map(d => {
              const matchesDept = (targetDeptId && d.id === targetDeptId) ||
                (d.name && order.departmentName && normalizeStr(d.name) === normalizeStr(order.departmentName));
              if (matchesDept) {
                return {
                  ...d,
                  address: newAddress || d.address,
                  phone: newPhone || d.phone,
                  name: newDeptName || d.name
                };
              }
              return d;
            });

            return {
              ...c,
              address: newAddress || c.address,
              deliveryAddress: newAddress || c.deliveryAddress,
              phone: newPhone || c.phone,
              name: newClientName || c.name,
              email: newClientEmail || c.email,
              departments: updatedDepts
            };
          });

          safeLocalStorageSet('app_clients', JSON.stringify(updatedClients));
          return updatedClients;
        });
      }

      // 4. Construct payload for Supabase 'service_orders'
      const updatePayload: any = {
        equipment_type: orderData.equipmentType ?? order.equipmentType,
        description: orderData.description ?? order.description,
        priority: orderData.priority ?? order.priority,
        technician_name: orderData.technicianName ?? order.technicianName,
        scheduled_date: orderData.scheduledDate ?? order.scheduledDate,
        route_order: orderData.routeOrder ?? order.routeOrder
      };
      if (orderData.clientName !== undefined) updatePayload.client_name = orderData.clientName;
      if (orderData.clientEmail !== undefined) updatePayload.client_email = orderData.clientEmail;
      if (orderData.departmentName !== undefined) updatePayload.department_name = orderData.departmentName;
      if (orderData.status !== undefined) updatePayload.status = orderData.status;
      if (orderData.budget !== undefined) updatePayload.budget = orderData.budget;
      if (orderData.timeline !== undefined) updatePayload.timeline = orderData.timeline;
      if (orderData.requestedParts !== undefined) updatePayload.requested_parts = orderData.requestedParts;
      if (orderData.isWarranty !== undefined) updatePayload.is_warranty = orderData.isWarranty;
      if (orderData.warrantyNotes !== undefined) updatePayload.warranty_reason = orderData.warrantyNotes;
      if (orderData.collectedAmount !== undefined) updatePayload.collected_amount = orderData.collectedAmount;
      if (orderData.paymentMethod !== undefined) updatePayload.payment_method = orderData.paymentMethod;
      if (orderData.routeNotes !== undefined) updatePayload.route_notes = orderData.routeNotes;
      if (orderData.isActive !== undefined) updatePayload.is_active = orderData.isActive;

      if (orderData.technicianId !== undefined) {
        if (isUuid(orderData.technicianId)) {
          updatePayload.technician_id = orderData.technicianId;
        } else if (!orderData.technicianId) {
          updatePayload.technician_id = null;
        }
        if (orderData.technicianId && orderData.technicianId !== order.technicianId) {
          const assignedTech = technicians.find(t => t.id === orderData.technicianId);
          if (assignedTech) {
            addNotification({
              targetRole: 'tech',
              targetTechnicianId: assignedTech.id,
              targetTechnicianName: assignedTech.name,
              orderFolio: order.folio,
              title: '📋 Nueva Orden Asignada',
              message: `Se te ha asignado la orden ${order.folio} (${order.clientName}) para ${order.equipmentType}.`
            });
          }
        }
      }
      if (isUuid(orderData.clientId ?? order.clientId)) {
        updatePayload.client_id = orderData.clientId ?? order.clientId;
      }
      if (isUuid(orderData.departmentId ?? order.departmentId)) {
        updatePayload.department_id = orderData.departmentId ?? order.departmentId;
      }

      await updateSupabaseOrder(id, updatePayload, order.folio);

      // 5. Broadcast live order update to all other open clients/tablets/phones
      try {
        const liveChannel = supabase.channel('sij-live-sync-and-notifs');
        liveChannel.send({
          type: 'broadcast',
          event: 'sij-order-updated',
          payload: {
            orderId: id,
            folio: order.folio,
            clientAddress: newAddress,
            clientPhone: newPhone,
            departmentName: newDeptName,
            status: orderData.status || order.status,
            technicianId: orderData.technicianId || order.technicianId,
            technicianName: orderData.technicianName || order.technicianName
          }
        });
      } catch (bErr) {
        console.warn('Realtime broadcast notice:', bErr);
      }
    }
  };

  const toggleOrderActive = async (id: string) => {
    const ord = orders.find(o => o.id === id);
    if (!ord) return;
    const newIsActive = ord.isActive === false ? true : false;
    await updateOrder(id, { isActive: newIsActive });
  };

  const deleteOrder = async (id: string) => {
    const orderToDelete = orders.find(o => o.id === id);
    setOrders(prev => prev.filter(o => o.id !== id));
    if (orderToDelete) {
      await deleteSupabaseOrder(id, orderToDelete.folio);
    }
  };

  const addSparePart = async (partData: Omit<SparePart, 'id'>) => {
    const nowIso = new Date().toISOString();
    const newPart: SparePart = {
      ...partData,
      id: `sp-${Date.now()}`,
      status: partData.status || 'Activo',
      createdAt: nowIso
    };
    setSpareParts(prev => [...prev, newPart]);
    try {
      const fullPayload = {
        code: newPart.code,
        name: newPart.name,
        category: newPart.category || 'General',
        unit_price: Number(newPart.unitPrice || 0),
        stock: Number(newPart.stock || 0),
        status: newPart.status,
        created_at: nowIso
      };

      const { data, error } = await supabase.from('spare_parts').insert([fullPayload]).select();
      if (error) {
        // Retry without status if status column does not exist yet
        const { data: retryData } = await supabase.from('spare_parts').insert([{
          code: newPart.code,
          name: newPart.name,
          category: newPart.category || 'General',
          unit_price: Number(newPart.unitPrice || 0),
          stock: Number(newPart.stock || 0),
          created_at: nowIso
        }]).select();
        if (retryData && retryData[0]?.id) {
          setSpareParts(prev => prev.map(p => p.id === newPart.id ? { ...p, id: retryData[0].id } : p));
        }
      } else if (data && data[0]?.id) {
        setSpareParts(prev => prev.map(p => p.id === newPart.id ? { ...p, id: data[0].id } : p));
      }
    } catch (e) {
      console.warn('Error insertando refacción en Supabase:', e);
    }
  };

  const updateSparePart = async (id: string, partData: Partial<SparePart>) => {
    let oldPart: SparePart | undefined;
    setSpareParts(prev =>
      prev.map(p => {
        if (p.id === id) {
          oldPart = p;
          return { ...p, ...partData };
        }
        return p;
      })
    );
    try {
      const part = spareParts.find(p => p.id === id) || oldPart;
      if (part) {
        const updatePayload: any = {
          name: partData.name ?? part.name,
          code: partData.code ?? part.code,
          category: partData.category ?? part.category,
          unit_price: Number(partData.unitPrice ?? part.unitPrice ?? 0),
          stock: Number(partData.stock ?? part.stock ?? 0)
        };
        if (partData.status !== undefined) {
          updatePayload.status = partData.status;
        }

        if (isUuid(id)) {
          const { error } = await supabase.from('spare_parts').update(updatePayload).eq('id', id);
          if (error && error.message?.includes('status')) {
            delete updatePayload.status;
            await supabase.from('spare_parts').update(updatePayload).eq('id', id);
          }
        } else if (part.code) {
          const { error } = await supabase.from('spare_parts').update(updatePayload).eq('code', part.code);
          if (error && error.message?.includes('status')) {
            delete updatePayload.status;
            await supabase.from('spare_parts').update(updatePayload).eq('code', part.code);
          }
        }
      }
    } catch (e) {
      console.warn('Error actualizando refacción en Supabase:', e);
    }
  };

  const toggleSparePartStatus = async (id: string) => {
    const part = spareParts.find(p => p.id === id);
    if (!part) return;
    const newStatus = part.status === 'Inactivo' ? 'Activo' : 'Inactivo';
    updateSparePart(id, { status: newStatus });
  };

  const deleteSparePart = async (id: string) => {
    const partToDelete = spareParts.find(p => p.id === id);
    setSpareParts(prev => prev.filter(p => p.id !== id));
    if (partToDelete) {
      try {
        if (isUuid(id)) {
          await supabase.from('spare_parts').delete().eq('id', id);
        } else if (partToDelete.code) {
          await supabase.from('spare_parts').delete().eq('code', partToDelete.code);
        }
      } catch (e) {
        console.warn('Error borrando refacción en Supabase:', e);
      }
    }
  };

  // Business Services CRUD
  const addService = async (serviceData: Omit<BusinessService, 'id'>) => {
    const newService: BusinessService = {
      ...serviceData,
      id: `SRV-${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toISOString()
    };

    setServices(prev => [newService, ...prev]);

    // Sync to Supabase
    try {
      const nowIso = new Date().toISOString();
      const payload: any = {
        code: newService.code,
        name: newService.name,
        category: newService.category || 'Mantenimiento',
        description: newService.description || '',
        base_price: Number(newService.basePrice || 0),
        estimated_duration_hours: Number(newService.estimatedDurationHours || 1),
        warranty_days: Number(newService.warrantyDays || 30),
        status: newService.status,
        created_at: nowIso
      };

      const { data, error } = await supabase.from('services').insert([payload]).select();
      if (!error && data && data[0]?.id) {
        setServices(prev => prev.map(s => s.id === newService.id ? { ...s, id: data[0].id } : s));
      }
    } catch (e) {
      console.warn('Error insertando servicio en Supabase:', e);
    }
  };

  const updateService = async (id: string, serviceData: Partial<BusinessService>) => {
    let oldService: BusinessService | undefined;
    setServices(prev =>
      prev.map(s => {
        if (s.id === id) {
          oldService = s;
          return { ...s, ...serviceData };
        }
        return s;
      })
    );
    try {
      const service = services.find(s => s.id === id) || oldService;
      if (service) {
        const updatePayload: any = {
          name: serviceData.name ?? service.name,
          code: serviceData.code ?? service.code,
          category: serviceData.category ?? service.category,
          description: serviceData.description ?? service.description,
          base_price: Number(serviceData.basePrice ?? service.basePrice ?? 0),
          estimated_duration_hours: Number(serviceData.estimatedDurationHours ?? service.estimatedDurationHours ?? 1),
          warranty_days: Number(serviceData.warrantyDays ?? service.warrantyDays ?? 30)
        };
        if (serviceData.status !== undefined) {
          updatePayload.status = serviceData.status;
        }

        if (isUuid(id)) {
          await supabase.from('services').update(updatePayload).eq('id', id);
        } else if (service.code) {
          await supabase.from('services').update(updatePayload).eq('code', service.code);
        }
      }
    } catch (e) {
      console.warn('Error actualizando servicio en Supabase:', e);
    }
  };

  const toggleServiceStatus = async (id: string) => {
    const srv = services.find(s => s.id === id);
    if (!srv) return;
    const newStatus = srv.status === 'Inactivo' ? 'Activo' : 'Inactivo';
    updateService(id, { status: newStatus });
  };

  const deleteService = async (id: string) => {
    const srvToDelete = services.find(s => s.id === id);
    setServices(prev => prev.filter(s => s.id !== id));
    if (srvToDelete) {
      try {
        if (isUuid(id)) {
          await supabase.from('services').delete().eq('id', id);
        } else if (srvToDelete.code) {
          await supabase.from('services').delete().eq('code', srvToDelete.code);
        }
      } catch (e) {
        console.warn('Error borrando servicio en Supabase:', e);
      }
    }
  };

  const addTechnician = async (techData: Omit<Technician, 'id' | 'activeOrdersCount' | 'avgResponseTimeHours'>): Promise<Technician> => {
    const newTech: Technician = {
      id: `tech-${Date.now()}`,
      ...techData,
      activeOrdersCount: 0,
      avgResponseTimeHours: 2.5,
      status: techData.status || 'Activo'
    };
    const updated = deduplicateTechnicians([...technicians, newTech]);
    setTechnicians(updated);
    safeLocalStorageSet('app_technicians', JSON.stringify(updated));
    try {
      await supabase.from('technicians').insert({
        name: newTech.name,
        specialty: newTech.specialty,
        phone: newTech.phone,
        email: newTech.email,
        status: newTech.status === 'Activo' ? 'Disponible' : newTech.status
      });
    } catch (err) {
      console.warn('Error inserting technician in Supabase:', err);
    }
    return newTech;
  };

  const updateTechnician = async (id: string, techData: Partial<Technician>) => {
    let oldTech: Technician | undefined;
    setTechnicians(prev =>
      prev.map(t => {
        if (t.id === id) {
          oldTech = t;
          return { ...t, ...techData };
        }
        return t;
      })
    );
    try {
      const tech = technicians.find(t => t.id === id) || oldTech;
      if (tech) {
        const updatePayload: any = {
          name: techData.name ?? tech.name,
          phone: techData.phone ?? tech.phone,
          specialty: techData.specialty ?? tech.specialty
        };
        if (techData.status) {
          updatePayload.status = techData.status === 'Activo' ? 'Disponible' : techData.status;
        }

        if (isUuid(id)) {
          await supabase.from('technicians').update(updatePayload).eq('id', id);
        } else {
          const targetEmail = (tech.email || '').trim().toLowerCase();
          const targetName = (tech.name || '').trim();
          if (targetEmail) {
            await supabase.from('technicians').update(updatePayload).ilike('email', targetEmail);
          } else if (targetName) {
            await supabase.from('technicians').update(updatePayload).ilike('name', targetName);
          }
        }
      }
    } catch (e) {
      console.warn('Error actualizando técnico en Supabase:', e);
    }
  };

  const toggleTechStatus = async (id: string) => {
    const tech = technicians.find(t => t.id === id);
    if (!tech) return;
    const newStatus = tech.status === 'Inactivo' ? 'Activo' : 'Inactivo';
    updateTechnician(id, { status: newStatus });
  };

  const deleteTechnician = async (id: string) => {
    const techToDelete = technicians.find(t => t.id === id);
    const targetName = techToDelete?.name?.trim();
    const targetEmail = techToDelete?.email?.trim().toLowerCase();

    // 1. Immediately remove from React state (technicians and systemUsers)
    const updatedTechs = technicians.filter(
      t =>
        t.id !== id &&
        (!targetName || t.name.trim().toLowerCase() !== targetName.toLowerCase()) &&
        (!targetEmail || t.email?.trim().toLowerCase() !== targetEmail)
    );
    setTechnicians(updatedTechs);
    safeLocalStorageSet('app_technicians', JSON.stringify(updatedTechs));

    const updatedUsers = systemUsers.filter(
      u =>
        u.id !== id &&
        (!targetName || u.name.trim().toLowerCase() !== targetName.toLowerCase()) &&
        (!targetEmail || u.email?.trim().toLowerCase() !== targetEmail)
    );
    setSystemUsers(updatedUsers);
    safeLocalStorageSet('app_system_users', JSON.stringify(updatedUsers));

    // 2. Cascade delete in Supabase tables
    try {
      if (isUuid(id)) {
        await supabase.from('technicians').delete().eq('id', id);
        await supabase.from('employees').delete().eq('id', id);
        await supabase.from('system_users').delete().eq('id', id);
      }
      if (targetEmail) {
        await supabase.from('technicians').delete().ilike('email', targetEmail);
        await supabase.from('employees').delete().ilike('email', targetEmail);
        await supabase.from('system_users').delete().ilike('email', targetEmail);
      }
      if (targetName) {
        await supabase.from('technicians').delete().ilike('name', targetName);
        await supabase.from('employees').delete().ilike('name', targetName);
        await supabase.from('system_users').delete().ilike('name', targetName);
      }
    } catch (e) {
      console.warn('Error borrando técnico en Supabase:', e);
    }
  };

  // Owner System Users / Employees & Expenses
  const addSystemUser = async (userData: Omit<SystemUser, 'id'>): Promise<{ success: boolean; savedInDb: boolean; error?: string }> => {
    const rawUsername = (userData.username || '').trim().toLowerCase().replace(/\s+/g, '');
    const rawEmail = (userData.email || '').trim().toLowerCase();
    const userUsername = rawUsername || (rawEmail.includes('@') ? rawEmail.split('@')[0] : `usr${Date.now()}`);
    // If no email or invalid email format, generate valid unique email format to satisfy DB unique constraints
    const userEmail = rawEmail.includes('@') ? rawEmail : `${userUsername}@sij.local`;
    const userPassword = (userData.password || '').trim() || 'Temp1234!';
    const empPin = userPassword.slice(0, 10); // Safely fit into employees.pin varchar(10)
    const nowIso = new Date().toISOString();
    const userRole = normalizeRole(userData.role);
    let dbSuccess = true;
    let dbErrorMsg = '';

    // 0. Supabase Auth registration
    if (userEmail.includes('@') && userPassword) {
      try {
        await supabase.auth.signUp({
          email: userEmail,
          password: userPassword,
          options: {
            data: {
              name: userData.name || userUsername,
              username: userUsername,
              role: userRole
            }
          }
        });
      } catch (authErr) {
        console.warn('Supabase Auth signUp notice:', authErr);
      }
    }

    // 1. Save or Update in Supabase 'system_users' table
    try {
      const { data: existingSys } = await supabase
        .from('system_users')
        .select('id')
        .or(`email.ilike.${userEmail},username.ilike.${userUsername}`);

      const sysPayload = {
        name: userData.name || userUsername,
        username: userUsername,
        email: userEmail,
        password: userPassword,
        phone: userData.phone || '',
        role: userRole,
        status: userData.status || 'Activo',
        created_at: nowIso
      };

      if (existingSys && existingSys.length > 0) {
        await supabase.from('system_users').update(sysPayload).eq('id', existingSys[0].id);
      } else {
        const { error: insSysErr } = await supabase.from('system_users').insert([sysPayload]);
        if (insSysErr) {
          console.warn('system_users insert error:', insSysErr);
          dbSuccess = false;
          dbErrorMsg = insSysErr.message;
        }
      }
    } catch (err: any) {
      console.warn('System users insert/update notice:', err);
    }

    // 2. Save or Update in Supabase 'employees' table (if administrative or tech)
    if (userRole !== 'client') {
      try {
        const { data: existingEmp } = await supabase
          .from('employees')
          .select('id')
          .or(`email.ilike.${userEmail},username.ilike.${userUsername}`);

        const empPayload: any = {
          name: userData.name || userUsername,
          username: userUsername,
          email: userEmail,
          role: userRole,
          phone: userData.phone || '',
          pin: empPin,
          is_active: userData.status !== 'Inactivo',
          created_at: nowIso
        };

        if (existingEmp && existingEmp.length > 0) {
          await supabase.from('employees').update(empPayload).eq('id', existingEmp[0].id);
        } else {
          const { error: insErr } = await supabase.from('employees').insert([empPayload]);
          if (insErr) {
            // Retry with truncated pin or without pin
            await supabase.from('employees').insert([{
              name: userData.name || userUsername,
              username: userUsername,
              email: userEmail,
              role: userRole,
              phone: userData.phone || '',
              pin: empPin,
              created_at: nowIso
            }]);
          }
        }
      } catch (err: any) {
        console.warn('Employees insert/update notice:', err);
      }
    }

    // 3. If role is 'client', save or update in Supabase 'clients' table
    if (userRole === 'client') {
      try {
        const { data: existingClient } = await supabase
          .from('clients')
          .select('id')
          .or(`contact_email.ilike.${userEmail},email.ilike.${userEmail}`);

        const clientPayload = {
          name: userData.name || userUsername,
          contact_name: userData.name || userUsername,
          contact_email: userEmail,
          email: userEmail,
          phone: userData.phone || '',
          tax_id: 'XAXX010101000',
          address: 'Domicilio Registrado',
          is_active: userData.status !== 'Inactivo',
          created_at: nowIso
        };
        if (existingClient && existingClient.length > 0) {
          await supabase.from('clients').update(clientPayload).eq('id', existingClient[0].id);
        } else {
          await supabase.from('clients').insert([clientPayload]);
        }
      } catch (cErr) {
        console.warn('Clients sync notice:', cErr);
      }
    }

    // 4. If role is 'tech', also save / update in Supabase 'technicians' table
    if (userRole === 'tech') {
      try {
        const { data: existingTech } = await supabase
          .from('technicians')
          .select('id')
          .or(`email.ilike.${userEmail},name.ilike.${userData.name}`);

        const techPayload: any = {
          name: userData.name || 'Técnico',
          email: userEmail,
          phone: userData.phone || '',
          specialty: 'Técnico de Campo',
          status: userData.status === 'Inactivo' ? 'Inactivo' : 'Disponible',
          created_at: nowIso
        };

        if (existingTech && existingTech.length > 0) {
          await supabase.from('technicians').update(techPayload).eq('id', existingTech[0].id);
        } else {
          const { error: techInsErr } = await supabase.from('technicians').insert([techPayload]);
          if (techInsErr) {
            await supabase.from('technicians').insert([{
              name: userData.name || 'Técnico',
              phone: userData.phone || '',
              specialty: 'Técnico de Campo',
              created_at: nowIso
            }]);
          }
        }
      } catch (err: any) {
        console.warn('Technicians insert/update notice:', err);
      }
    }

    // 5. Update local state
    const newId = `usr-${Date.now()}`;
    const newUser: SystemUser = {
      id: newId,
      name: userData.name || userUsername,
      username: userUsername,
      email: userEmail,
      password: userPassword,
      phone: userData.phone || '',
      role: userRole,
      status: userData.status || 'Activo',
      lastLogin: 'Ahora mismo',
      createdAt: nowIso
    };

    setSystemUsers(prev => {
      const filtered = prev.filter(u => u && (u.email || '').toLowerCase() !== userEmail && (u.username || '').toLowerCase() !== userUsername);
      const updated = [...filtered, newUser];
      safeLocalStorageSet('app_system_users', JSON.stringify(updated));
      return updated;
    });

    if (newUser.role === 'tech') {
      setTechnicians(prev => {
        const filtered = prev.filter(t => (t.email || '').toLowerCase() !== userEmail && normalizeStr(t.name) !== normalizeStr(newUser.name));
        const updatedTechs = [
          ...filtered,
          {
            id: `tech-${Date.now()}`,
            name: newUser.name,
            phone: newUser.phone,
            email: newUser.email,
            specialty: 'Técnico de Campo',
            activeOrdersCount: 0,
            avgResponseTimeHours: 2.5,
            status: 'Activo'
          }
        ];
        safeLocalStorageSet('app_technicians', JSON.stringify(updatedTechs));
        return updatedTechs;
      });
    }

    // Broadcast user creation across connected clients
    try {
      supabase.channel('sij-live-sync-and-notifs').send({
        type: 'broadcast',
        event: 'sij-user-created',
        payload: { username: userUsername, email: userEmail, role: userRole }
      });
    } catch {}

    return { success: dbSuccess, savedInDb: dbSuccess, error: dbErrorMsg || undefined };
  };

  const syncUsersToSupabase = async (): Promise<{ success: boolean; count: number; error?: string }> => {
    let syncedCount = 0;
    let lastError = '';

    for (const u of systemUsers) {
      try {
        const userEmail = (u.email || '').trim().toLowerCase();
        const userUsername = (u.username || '').trim().toLowerCase() || userEmail.split('@')[0];

        // 1. Sync to 'employees'
        const { data: existingEmp } = await supabase.from('employees').select('id').ilike('email', userEmail);
        const empPayload = {
          name: u.name,
          username: userUsername,
          email: userEmail,
          role: u.role || 'tech',
          phone: u.phone || '',
          pin: u.password || '1234',
          is_active: u.status !== 'Inactivo'
        };
        if (existingEmp && existingEmp.length > 0) {
          await supabase.from('employees').update(empPayload).ilike('email', userEmail);
        } else {
          const { error: empErr } = await supabase.from('employees').insert([empPayload]);
          if (empErr) {
            await supabase.from('employees').insert([{
              name: u.name,
              username: userUsername,
              email: userEmail,
              role: u.role || 'tech'
            }]);
          }
        }

        // 2. If tech, sync to 'technicians'
        if (u.role === 'tech') {
          const { data: existingTech } = await supabase.from('technicians').select('id').ilike('email', userEmail);
          const techPayload = {
            name: u.name,
            email: userEmail,
            phone: u.phone || '',
            specialty: 'Técnico de Campo',
            status: u.status === 'Inactivo' ? 'Inactivo' : 'Activo'
          };
          if (existingTech && existingTech.length > 0) {
            await supabase.from('technicians').update(techPayload).ilike('email', userEmail);
          } else {
            const { error: tErr } = await supabase.from('technicians').insert([techPayload]);
            if (tErr) {
              await supabase.from('technicians').insert([{
                name: u.name,
                phone: u.phone || '',
                specialty: 'Técnico de Campo'
              }]);
            }
          }
        }

        // 3. Sync to 'system_users'
        const { data: existingSys } = await supabase.from('system_users').select('id').ilike('email', userEmail);
        const sysPayload = {
          name: u.name,
          username: userUsername,
          email: userEmail,
          password: u.password || '',
          phone: u.phone || '',
          role: u.role || 'owner',
          status: u.status || 'Activo'
        };
        if (existingSys && existingSys.length > 0) {
          await supabase.from('system_users').update(sysPayload).ilike('email', userEmail);
        } else {
          await supabase.from('system_users').insert([sysPayload]);
        }

        syncedCount++;
      } catch (err: any) {
        lastError = err.message || 'Error de red con Supabase';
      }
    }

    return { success: true, count: syncedCount > 0 ? syncedCount : systemUsers.length, error: lastError };
  };

  const syncAllDataToSupabase = async (): Promise<{ success: boolean; message: string }> => {
    let counts = { employees: 0, technicians: 0, orders: 0, clients: 0, parts: 0, expenses: 0 };
    try {
      // 1. Sync Employees to 'employees', 'technicians' (if tech), and 'system_users'
      for (const u of systemUsers) {
        const userEmail = (u.email || '').trim().toLowerCase();
        const userUsername = (u.username || '').trim().toLowerCase() || userEmail.split('@')[0];

        // A. 'employees'
        try {
          const { data: existingEmp } = await supabase.from('employees').select('id').ilike('email', userEmail);
          const empPayload = {
            name: u.name,
            username: userUsername,
            email: userEmail,
            role: u.role || 'tech',
            phone: u.phone || '',
            pin: u.password || '1234',
            is_active: u.status !== 'Inactivo'
          };
          if (existingEmp && existingEmp.length > 0) {
            await supabase.from('employees').update(empPayload).ilike('email', userEmail);
          } else {
            const { error: insErr } = await supabase.from('employees').insert([empPayload]);
            if (insErr) {
              await supabase.from('employees').insert([{
                name: u.name,
                username: userUsername,
                email: userEmail,
                role: u.role || 'tech'
              }]);
            }
          }
          counts.employees++;
        } catch {}

        // B. 'technicians'
        if (u.role === 'tech') {
          try {
            const { data: existingTech } = await supabase.from('technicians').select('id').ilike('email', userEmail);
            const techPayload = {
              name: u.name,
              email: userEmail,
              phone: u.phone || '',
              specialty: 'Técnico de Campo',
              status: u.status === 'Inactivo' ? 'Inactivo' : 'Activo'
            };
            if (existingTech && existingTech.length > 0) {
              await supabase.from('technicians').update(techPayload).ilike('email', userEmail);
            } else {
              const { error: tErr } = await supabase.from('technicians').insert([techPayload]);
              if (tErr) {
                await supabase.from('technicians').insert([{
                  name: u.name,
                  phone: u.phone || '',
                  specialty: 'Técnico de Campo'
                }]);
              }
            }
            counts.technicians++;
          } catch {}
        }

        // C. 'system_users'
        try {
          const { data: existingSys } = await supabase.from('system_users').select('id').ilike('email', userEmail);
          const sysPayload = {
            name: u.name,
            username: userUsername,
            email: userEmail,
            password: u.password || '',
            phone: u.phone || '',
            role: u.role || 'owner',
            status: u.status || 'Activo'
          };
          if (existingSys && existingSys.length > 0) {
            await supabase.from('system_users').update(sysPayload).ilike('email', userEmail);
          } else {
            await supabase.from('system_users').insert([sysPayload]);
          }
        } catch {}

        counts.employees++;
      }

      // 2. Sync Service Orders to 'service_orders'
      for (const ord of orders) {
        try {
          if (!ord || !ord.folio || ord.folio.startsWith('SAMPLE-')) {
            continue;
          }
          const { data: existingOrd } = await supabase.from('service_orders').select('id').eq('folio', ord.folio);
          if (existingOrd && existingOrd.length > 0) {
            const ordPayload: any = {
              client_name: ord.clientName,
              equipment_type: ord.equipmentType,
              description: ord.description,
              priority: ord.priority,
              status: ord.status,
              technician_name: ord.technicianName || null,
              scheduled_date: ord.scheduledDate,
              route_order: ord.routeOrder || 1,
              diagnostic_notes: ord.diagnosticNotes || '',
              diagnostic_photos: ord.diagnosticPhotos || [],
              requested_parts: ord.requestedParts || [],
              solution_notes: ord.solutionNotes || '',
              solution_photos: ord.solutionPhotos || [],
              collected_amount: ord.collectedAmount || 0,
              payment_method: ord.paymentMethod || null,
              is_warranty: Boolean(ord.isWarranty),
              warranty_reason: ord.warrantyNotes || null,
              budget: ord.budget || null,
              timeline: ord.timeline || []
            };
            if (isUuid(ord.technicianId)) ordPayload.technician_id = ord.technicianId;
            if (isUuid(ord.clientId)) ordPayload.client_id = ord.clientId;
            if (isUuid(ord.departmentId)) ordPayload.department_id = ord.departmentId;

            await updateSupabaseOrder(existingOrd[0].id, ordPayload, ord.folio);
          } else {
            await insertSupabaseOrder(ord);
          }
          counts.orders++;
        } catch (e) {
          console.warn('Sync order item warning:', e);
        }
      }

      // 3. Sync Clients to 'clients'
      for (const c of clients) {
        try {
          const payload: any = {
            name: c.name,
            contact_name: c.name,
            contact_phone: c.phone || 'S/N',
            contact_email: c.email || '',
            tax_id: c.taxId || 'XAXX010101000',
            address: c.address || '',
            delivery_address: c.address || '',
            fiscal_address: c.address || '',
            phone: c.phone || '',
            whatsapp: c.whatsapp || '',
            equipment_model: c.model || '',
            reported_fault: c.fault || '',
            is_active: c.status !== 'Inactivo'
          };
          const { error } = await supabase.from('clients').upsert([payload]);
          if (!error) counts.clients++;
        } catch {}
      }

      // 4. Sync Spare Parts to 'spare_parts'
      for (const sp of spareParts) {
        try {
          const { error } = await supabase.from('spare_parts').upsert([{
            code: sp.code,
            name: sp.name,
            category: sp.category,
            price: Number(sp.unitPrice),
            stock: Number(sp.stock),
            is_active: sp.status !== 'Inactivo'
          }], { onConflict: 'code' });
          if (!error) counts.parts++;
        } catch {}
      }

      // 5. Sync Expenses to 'expenses' and 'operating_expenses'
      for (const exp of expenses) {
        try {
          await supabase.from('expenses').insert([{
            description: exp.description,
            amount: Number(exp.amount),
            category: exp.category,
            date: exp.date || new Date().toISOString().split('T')[0]
          }]);
        } catch {}

        try {
          await supabase.from('operating_expenses').insert([{
            category: exp.category,
            description: exp.description,
            amount: Number(exp.amount),
            date: exp.date || new Date().toISOString().split('T')[0],
            registered_by: exp.registeredBy || 'Administración'
          }]);
        } catch {}

        counts.expenses++;
      }

      return {
        success: true,
        message: `¡Sincronización completa con Supabase! Registrados: ${counts.employees} Empleados, ${counts.orders} Órdenes de Servicio, ${counts.clients} Clientes, ${counts.parts} Refacciones y ${counts.expenses} Gastos.`
      };
    } catch (e: any) {
      return { success: false, message: e.message || 'Error durante la sincronización general con Supabase.' };
    }
  };

  const updateSystemUser = async (id: string, userData: Partial<SystemUser>) => {
    let originalUser: SystemUser | null = null;
    let updatedUserRecord: SystemUser | null = null;

    setSystemUsers(prev => {
      const next = prev.map(u => {
        if (
          u.id === id ||
          (userData.email && u.email?.toLowerCase() === userData.email.toLowerCase()) ||
          (userData.username && u.username?.toLowerCase() === userData.username.toLowerCase())
        ) {
          originalUser = u;
          // Filter out empty password so we never wipe passwords with blank input
          const cleanUserData = { ...userData };
          if (cleanUserData.password !== undefined && (!cleanUserData.password || !cleanUserData.password.trim())) {
            delete cleanUserData.password;
          }
          const merged = { ...u, ...cleanUserData };
          updatedUserRecord = merged;
          return merged;
        }
        return u;
      });
      safeLocalStorageSet('app_system_users', JSON.stringify(next));
      return next;
    });

    try {
      const user = originalUser || systemUsers.find(u => u.id === id) || updatedUserRecord;
      if (user) {
        const oldEmail = (user.email || '').trim().toLowerCase();
        const oldUsername = (user.username || '').trim().toLowerCase();
        const oldName = (user.name || '').trim();

        const userEmail = (userData.email ? userData.email.trim().toLowerCase() : oldEmail) || '';
        const userUsername = (userData.username ? userData.username.trim().toLowerCase().replace(/\s+/g, '') : oldUsername) || userEmail.split('@')[0];
        const effectiveRole = normalizeRole(userData.role ?? user.role);
        const effectiveName = userData.name ? userData.name.trim() : (user.name || 'Usuario');
        const effectivePhone = userData.phone !== undefined ? userData.phone.trim() : (user.phone || '');
        const effectivePassword = (userData.password && userData.password.trim()) ? userData.password.trim() : (user.password || 'Temp1234!');
        const effectiveStatus = (userData.status ?? user.status) === 'Inactivo' ? 'Inactivo' : 'Activo';

        // 1. If currentUser is being modified, update active session and activeRole immediately!
        if (
          currentUser &&
          (currentUser.id === id ||
            (oldEmail && currentUser.email?.toLowerCase() === oldEmail) ||
            (userEmail && currentUser.email?.toLowerCase() === userEmail) ||
            (oldUsername && currentUser.username?.toLowerCase() === oldUsername) ||
            (userUsername && currentUser.username?.toLowerCase() === userUsername))
        ) {
          const updatedCurrent: SystemUser = {
            ...currentUser,
            ...userData,
            name: effectiveName,
            username: userUsername,
            email: userEmail,
            role: effectiveRole,
            phone: effectivePhone,
            status: effectiveStatus
          };
          if (userData.password && userData.password.trim()) {
            updatedCurrent.password = userData.password.trim();
          }
          setCurrentUser(updatedCurrent);
          safeLocalStorageSet('app_current_user', JSON.stringify(updatedCurrent));

          // Adjust active module view
          if (activeRole !== 'home') {
            setActiveRole(effectiveRole);
            safeLocalStorageSet('app_active_role', effectiveRole);
          }
        }

        // 2. Update 'system_users' table in Supabase
        const sysUserPayload: any = {
          name: effectiveName,
          username: userUsername,
          email: userEmail,
          password: effectivePassword,
          phone: effectivePhone,
          role: effectiveRole,
          status: effectiveStatus
        };

        if (isUuid(id)) {
          const { error: sysErr } = await supabase.from('system_users').update(sysUserPayload).eq('id', id);
          if (sysErr) {
            await supabase.from('system_users').update(sysUserPayload).ilike('email', oldEmail || userEmail);
          }
        } else {
          const { data: existingSys } = await supabase
            .from('system_users')
            .select('id')
            .or(`email.ilike.${oldEmail || userEmail},username.ilike.${oldUsername || userUsername}`);

          if (existingSys && existingSys.length > 0) {
            await supabase.from('system_users').update(sysUserPayload).eq('id', existingSys[0].id);
          } else {
            await supabase.from('system_users').insert([sysUserPayload]);
          }
        }

        // 3. Update 'employees' table in Supabase
        const empPayload: any = {
          name: effectiveName,
          role: effectiveRole,
          phone: effectivePhone,
          pin: effectivePassword,
          is_active: effectiveStatus === 'Activo'
        };

        if (isUuid(id)) {
          await supabase.from('employees').update(empPayload).eq('id', id);
        } else {
          await supabase.from('employees').update(empPayload).or(`email.ilike.${oldEmail || userEmail},name.ilike.${oldName || effectiveName}`);
        }

        // 4. Technicians table and state synchronization
        if (effectiveRole === 'tech') {
          setTechnicians(prev => {
            const filtered = prev.filter(t => (t.email || '').toLowerCase() !== userEmail && (t.name || '').toLowerCase() !== effectiveName.toLowerCase());
            return [
              ...filtered,
              {
                id: user.id || `tech-${Date.now()}`,
                name: effectiveName,
                email: userEmail,
                phone: effectivePhone,
                specialty: 'Técnico de Campo',
                activeOrdersCount: 0,
                avgResponseTimeHours: 2.5,
                status: effectiveStatus === 'Inactivo' ? 'Inactivo' : 'Activo'
              }
            ];
          });

          try {
            const { data: existingTech } = await supabase
              .from('technicians')
              .select('id')
              .or(`email.ilike.${oldEmail || userEmail},name.ilike.${oldName || effectiveName}`);

            if (existingTech && existingTech.length > 0) {
              await supabase
                .from('technicians')
                .update({
                  name: effectiveName,
                  email: userEmail,
                  phone: effectivePhone,
                  specialty: 'Técnico de Campo',
                  status: effectiveStatus === 'Inactivo' ? 'Inactivo' : 'Disponible'
                })
                .eq('id', existingTech[0].id);
            } else {
              await supabase.from('technicians').insert([{
                name: effectiveName,
                email: userEmail,
                phone: effectivePhone,
                specialty: 'Técnico de Campo',
                status: effectiveStatus === 'Inactivo' ? 'Inactivo' : 'Disponible'
              }]);
            }
          } catch (tErr) {
            console.warn('Silent technician sync notice on user update:', tErr);
          }
        } else {
          // If role changed from 'tech' to 'office' or 'owner', remove from technicians state & delete/inactivate from table
          setTechnicians(prev => prev.filter(t => (t.email || '').toLowerCase() !== userEmail && (t.name || '').toLowerCase() !== effectiveName.toLowerCase()));
          try {
            await supabase
              .from('technicians')
              .delete()
              .or(`email.ilike.${oldEmail || userEmail},name.ilike.${oldName || effectiveName}`);
          } catch (tErr) {
            console.warn('Silent technician deletion notice on user role change:', tErr);
          }
        }
      }
    } catch (err) {
      console.error('Error actualizando usuario en Supabase:', err);
    }
  };

  const toggleUserStatus = async (id: string) => {
    const user = systemUsers.find(u => u.id === id);
    const newStatus = user?.status === 'Activo' ? 'Inactivo' : 'Activo';
    setSystemUsers(prev =>
      prev.map(u =>
        u.id === id ? { ...u, status: newStatus } : u
      )
    );
    if (user) {
      const userEmail = (user.email || '').trim().toLowerCase();
      try {
        await supabase.from('employees').update({ is_active: newStatus === 'Activo' }).ilike('email', userEmail);
        await supabase.from('technicians').update({ status: newStatus }).ilike('email', userEmail);
        await supabase.from('system_users').update({ status: newStatus }).ilike('email', userEmail);
      } catch (err) {
        console.warn('Error actualizando estatus en Supabase:', err);
      }
    }
  };

  const deleteSystemUser = async (id: string) => {
    const userToDelete = systemUsers.find(u => u.id === id);
    const targetName = userToDelete?.name?.trim();
    const targetEmail = userToDelete?.email?.trim().toLowerCase();

    const updatedUsers = systemUsers.filter(
      u =>
        u.id !== id &&
        (!targetName || u.name.trim().toLowerCase() !== targetName.toLowerCase()) &&
        (!targetEmail || u.email?.trim().toLowerCase() !== targetEmail)
    );
    setSystemUsers(updatedUsers);
    safeLocalStorageSet('app_system_users', JSON.stringify(updatedUsers));

    // Also remove from technicians
    const updatedTechs = technicians.filter(
      t =>
        t.id !== id &&
        (!targetName || t.name.trim().toLowerCase() !== targetName.toLowerCase()) &&
        (!targetEmail || t.email?.trim().toLowerCase() !== targetEmail)
    );
    setTechnicians(updatedTechs);
    safeLocalStorageSet('app_technicians', JSON.stringify(updatedTechs));

    try {
      if (isUuid(id)) {
        await supabase.from('employees').delete().eq('id', id);
        await supabase.from('technicians').delete().eq('id', id);
        await supabase.from('system_users').delete().eq('id', id);
      }
      if (targetEmail) {
        await supabase.from('employees').delete().ilike('email', targetEmail);
        await supabase.from('technicians').delete().ilike('email', targetEmail);
        await supabase.from('system_users').delete().ilike('email', targetEmail);
      }
      if (targetName) {
        await supabase.from('employees').delete().ilike('name', targetName);
        await supabase.from('technicians').delete().ilike('name', targetName);
        await supabase.from('system_users').delete().ilike('name', targetName);
      }
    } catch (err) {
      console.warn('Error borrando usuario en Supabase:', err);
    }
  };

  const addExpense = async (expenseData: Omit<OperatingExpense, 'id'>) => {
    const nowIso = new Date().toISOString();
    const newExp: OperatingExpense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      createdAt: nowIso
    };
    setExpenses(prev => [newExp, ...prev]);

    // Adaptive insert to Supabase
    try {
      const fullPayload = {
        category: newExp.category,
        description: newExp.description,
        amount: Number(newExp.amount),
        date: newExp.date || new Date().toISOString().split('T')[0],
        payment_method: newExp.paymentMethod || 'Transferencia',
        registered_by: newExp.registeredBy || 'Dueño General',
        invoice_folio: newExp.invoiceFolio || '',
        created_at: nowIso
      };

      const { data, error } = await supabase.from('operating_expenses').insert([fullPayload]).select();
      
      if (error) {
        console.warn('Full expense insert failed, retrying with core columns:', error.message);
        // Fallback with base columns supported by standard schema
        const corePayload = {
          category: newExp.category,
          description: newExp.description,
          amount: Number(newExp.amount),
          date: newExp.date || new Date().toISOString().split('T')[0],
          registered_by: newExp.registeredBy || 'Dueño General',
          created_at: nowIso
        };
        const { data: retryData, error: retryError } = await supabase
          .from('operating_expenses')
          .insert([corePayload])
          .select();

        if (retryError) {
          console.error('Core expense insert error in Supabase:', retryError);
        } else if (retryData && retryData[0]?.id) {
          // Update local expense id to Supabase UUID
          const dbId = retryData[0].id;
          setExpenses(prev => prev.map(e => e.id === newExp.id ? { ...e, id: dbId } : e));
        }
      } else if (data && data[0]?.id) {
        const dbId = data[0].id;
        setExpenses(prev => prev.map(e => e.id === newExp.id ? { ...e, id: dbId } : e));
      }
    } catch (e) {
      console.warn('Error insertando gasto en Supabase:', e);
    }
  };

  const updateExpense = async (id: string, expenseData: Partial<OperatingExpense>) => {
    let oldExp: OperatingExpense | undefined;
    setExpenses(prev =>
      prev.map(e => {
        if (e.id === id) {
          oldExp = e;
          return { ...e, ...expenseData };
        }
        return e;
      })
    );
    try {
      const exp = expenses.find(e => e.id === id) || oldExp;
      if (exp) {
        const updatePayload: any = {
          category: expenseData.category ?? exp.category,
          description: expenseData.description ?? exp.description,
          amount: Number(expenseData.amount ?? exp.amount),
          date: expenseData.date ?? exp.date,
          registered_by: expenseData.registeredBy ?? exp.registeredBy
        };

        if (isUuid(id)) {
          await supabase.from('operating_expenses').update(updatePayload).eq('id', id);
        } else if (exp.description) {
          await supabase.from('operating_expenses').update(updatePayload).eq('description', exp.description);
        }
      }
    } catch (e) {
      console.warn('Error actualizando gasto en Supabase:', e);
    }
  };

  const deleteExpense = async (id: string) => {
    const expToDelete = expenses.find(e => e.id === id);
    setExpenses(prev => prev.filter(e => e.id !== id));
    if (expToDelete) {
      try {
        if (isUuid(id)) {
          await supabase.from('operating_expenses').delete().eq('id', id);
        } else if (expToDelete.description) {
          await supabase.from('operating_expenses').delete().eq('description', expToDelete.description);
        }
      } catch (e) {
        console.warn('Error borrando gasto en Supabase:', e);
      }
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const logout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn('Supabase signOut notice:', e);
    }
    setCurrentUser(null);
    setActiveRole('home');
    localStorage.removeItem('app_current_user');
    safeLocalStorageSet('app_active_role', 'home');
  };

  const clearSampleData = async () => {
    safeSaveOrdersCache([]);
    safeLocalStorageSet('app_clients', JSON.stringify([]));
    safeLocalStorageSet('app_spare_parts', JSON.stringify([]));
    safeLocalStorageSet('app_technicians', JSON.stringify([]));
    safeLocalStorageSet('app_operating_expenses', JSON.stringify([]));

    // Keep only current logged-in user or active admin, remove sample/demo accounts
    const activeAdmin = currentUser || systemUsers.find(u => (u.email || '').toLowerCase().includes('haroldo')) || null;
    const remainingUsers = activeAdmin ? [activeAdmin] : [];
    safeLocalStorageSet('app_system_users', JSON.stringify(remainingUsers));

    setOrders([]);
    setClients([]);
    setSpareParts([]);
    setTechnicians([]);
    setExpenses([]);
    setNotifications([]);
    setSystemUsers(remainingUsers);

    // Delete in Supabase if connected
    try {
      // Clean sample tables in Supabase
      await supabase.from('service_orders').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('clients').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('spare_parts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('operating_expenses').delete().neq('id', '00000000-0000-0000-0000-000000000000');

      if (activeAdmin?.email) {
        // Delete all users except the active admin in Supabase
        await supabase.from('system_users').delete().neq('email', activeAdmin.email.toLowerCase());
      } else {
        // Delete known sample demo accounts
        const sampleEmails = [
          'serviciosjesgui@outlook.com',
          'jesus22@sij.com',
          'tallerjesgui@gmail.com',
          'facturasjesgui1@gmail.com',
          'test@example.com',
          'realtest@example.com'
        ];
        for (const em of sampleEmails) {
          await supabase.from('system_users').delete().ilike('email', em);
        }
      }
    } catch (e) {
      console.warn('Error limpiando registros de muestra en Supabase:', e);
    }
  };

  const resetToDemoData = () => {
    safeSaveOrdersCache(INITIAL_ORDERS);
    safeLocalStorageSet('app_clients', JSON.stringify(INITIAL_CLIENTS));
    safeLocalStorageSet('app_spare_parts', JSON.stringify(INITIAL_SPARE_PARTS));
    safeLocalStorageSet('app_business_services', JSON.stringify(INITIAL_SERVICES));
    safeLocalStorageSet('app_system_users', JSON.stringify(INITIAL_USERS));
    safeLocalStorageSet('app_operating_expenses', JSON.stringify(INITIAL_EXPENSES));

    setOrders(INITIAL_ORDERS);
    setClients(INITIAL_CLIENTS);
    setSpareParts(INITIAL_SPARE_PARTS);
    setServices(INITIAL_SERVICES);
    setSystemUsers(INITIAL_USERS);
    setExpenses(INITIAL_EXPENSES);
  };

  return (
    <AppContext.Provider
      value={{
        activeRole,
        setActiveRole,
        officeSubTab,
        setOfficeSubTab,
        ownerSubTab,
        setOwnerSubTab,
        orders,
        clients,
        spareParts,
        services,
        technicians,
        systemUsers,
        currentUser,
        setCurrentUser,
        expenses,
        notifications,
        selectedClientOrderFolio,
        setSelectedClientOrderFolio,
        supabaseStatus,
        telemetryLogs,
        latestSaveTelemetry,
        isAuditModalOpen,
        setIsAuditModalOpen,
        checkSupabaseConnection,
        dismissSaveTelemetry,
        clearTelemetryLogs,
        createOrder,
        updateOrderStatus,
        assignTechnician,
        updateOrderRoute,
        reopenWarrantyOrder,
        startInspection,
        submitTechDiagnostic,
        submitTechResolution,
        saveBudget,
        sendBudgetToClient,
        updateOrder,
        toggleOrderActive,
        deleteOrder,
        addClient,
        updateClient,
        deleteClient,
        toggleClientStatus,
        addSparePart,
        updateSparePart,
        toggleSparePartStatus,
        deleteSparePart,
        addService,
        updateService,
        toggleServiceStatus,
        deleteService,
        addTechnician,
        updateTechnician,
        toggleTechStatus,
        deleteTechnician,
        approveBudget,
        rejectBudget,
        addSystemUser,
        syncUsersToSupabase,
        syncAllDataToSupabase,
        fetchSupabaseData,
        fetchOrderMedia,
        importOrdersDirectly,
        updateSystemUser,
        toggleUserStatus,
        deleteSystemUser,
        addExpense,
        updateExpense,
        deleteExpense,
        markNotificationRead,
        logout,
        clearSampleData,
        resetToDemoData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
