import React, { useState, useEffect, useMemo } from 'react';
import { useApp, deduplicateTechnicians, normalizeStr, getOrderClientInfo } from '../../context/AppContext';
import { ServiceOrder, OrderStatus, normalizeRole } from '../../types';
import { InspectionDiagnosticsModal } from './InspectionDiagnosticsModal';
import { ExecutionAndCloseModal } from './ExecutionAndCloseModal';
import {
  Wrench,
  Smartphone,
  MapPin,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Camera,
  PlayCircle,
  FileCheck,
  ChevronRight,
  ShieldAlert,
  UserCheck,
  Trash2,
  Activity,
  Send,
  CheckCircle,
  Hourglass,
  Calendar,
  Layers,
  ArrowRight,
  MessageSquareText,
  Radio,
  FileSpreadsheet,
  Users,
  Briefcase,
  Zap,
  Phone,
  Mail,
  MessageCircle,
  ExternalLink,
  Building,
  User,
  DollarSign,
  Truck,
  PackageCheck,
  Receipt,
  Lock,
  Eye,
  Image as ImageIcon,
  X
} from 'lucide-react';

export const TechMobileView: React.FC = () => {
  const {
    orders,
    technicians,
    systemUsers,
    notifications,
    clients,
    currentUser,
    updateOrderStatus,
    assignTechnician,
    clearSampleData,
    fetchOrderMedia
  } = useApp();

  const isTechUser = normalizeRole(currentUser?.role) === 'tech';

  // Identify logged in technician if user role is 'tech' (STRICT exact match only)
  const loggedInTech = useMemo(() => {
    if (!currentUser || normalizeRole(currentUser.role) !== 'tech') return null;
    const curEmail = normalizeStr(currentUser.email);
    const curName = normalizeStr(currentUser.name);
    const curUser = normalizeStr(currentUser.username);
    const curId = currentUser.id;

    return (
      technicians.find(
        t =>
          (curId && (t.id === curId || t.userId === curId || t.user_id === curId)) ||
          (curEmail && t.email && normalizeStr(t.email) === curEmail) ||
          (curName && t.name && normalizeStr(t.name) === curName) ||
          (curUser && t.name && normalizeStr(t.name) === curUser)
      ) || null
    );
  }, [currentUser, technicians]);

  // Collect all valid IDs and exact name variations for the logged in technician to strictly prevent leaking other folios
  const myTechIds = useMemo(() => {
    const ids: string[] = [];
    if (currentUser?.id) ids.push(currentUser.id);
    if (loggedInTech?.id && !ids.includes(loggedInTech.id)) ids.push(loggedInTech.id);
    if (loggedInTech?.userId && !ids.includes(loggedInTech.userId)) ids.push(loggedInTech.userId);
    if (loggedInTech?.user_id && !ids.includes(loggedInTech.user_id)) ids.push(loggedInTech.user_id);

    const curEmail = normalizeStr(currentUser?.email);
    const curName = normalizeStr(currentUser?.name);
    const curUser = normalizeStr(currentUser?.username);
    const curId = currentUser?.id;
    const loggedInName = normalizeStr(loggedInTech?.name);

    technicians.forEach(t => {
      const tName = normalizeStr(t.name);
      const tEmail = normalizeStr(t.email);
      const match =
        (curId && (t.id === curId || t.userId === curId || t.user_id === curId)) ||
        (curEmail && tEmail && tEmail === curEmail) ||
        (curName && tName && tName === curName) ||
        (loggedInName && tName && tName === loggedInName) ||
        (curUser && tName && tName === curUser);

      if (match) {
        if (!ids.includes(t.id)) ids.push(t.id);
        if (t.userId && !ids.includes(t.userId)) ids.push(t.userId);
        if (t.user_id && !ids.includes(t.user_id)) ids.push(t.user_id);
      }
    });

    systemUsers.forEach(u => {
      const uName = normalizeStr(u.name);
      const uEmail = normalizeStr(u.email);
      const uUser = normalizeStr(u.username);
      const match =
        (curId && u.id === curId) ||
        (curEmail && uEmail && uEmail === curEmail) ||
        (curUser && uUser && uUser === curUser) ||
        (curName && uName && uName === curName) ||
        (loggedInName && uName && uName === loggedInName);

      if (match && !ids.includes(u.id)) {
        ids.push(u.id);
      }
    });

    return ids;
  }, [currentUser, loggedInTech, technicians, systemUsers]);

  const myTechNames = useMemo(() => {
    const names: string[] = [];
    if (currentUser?.name) names.push(normalizeStr(currentUser.name));
    if (currentUser?.username) names.push(normalizeStr(currentUser.username));
    if (loggedInTech?.name) {
      const ltName = normalizeStr(loggedInTech.name);
      if (!names.includes(ltName)) names.push(ltName);
    }

    technicians.forEach(t => {
      if (myTechIds.includes(t.id) || (t.userId && myTechIds.includes(t.userId)) || (t.user_id && myTechIds.includes(t.user_id))) {
        const n = normalizeStr(t.name);
        if (n && !names.includes(n)) names.push(n);
      }
    });

    systemUsers.forEach(u => {
      if (
        myTechIds.includes(u.id) ||
        (currentUser?.email && u.email && normalizeStr(u.email) === normalizeStr(currentUser.email))
      ) {
        const n = normalizeStr(u.name);
        if (n && !names.includes(n)) names.push(n);
        const un = normalizeStr(u.username);
        if (un && !names.includes(un)) names.push(un);
      }
    });

    return names.filter(Boolean);
  }, [currentUser, loggedInTech, technicians, systemUsers, myTechIds]);

  // Persistent activeTechId (locked if technician)
  const [activeTechId, setActiveTechId] = useState<string>(() => {
    if (normalizeRole(currentUser?.role) === 'tech') {
      return loggedInTech?.id || currentUser?.id || 'tech_current';
    }
    const saved = localStorage.getItem('sij_tech_active_filter');
    if (saved && saved !== 'all') return saved;
    return 'all';
  });

  useEffect(() => {
    if (isTechUser) {
      const myId = loggedInTech?.id || currentUser?.id || 'tech_current';
      setActiveTechId(myId);
      setTechMainTab('assigned');
    }
  }, [isTechUser, currentUser, loggedInTech]);

  const handleSelectTechView = (val: string) => {
    if (isTechUser) return; // Strict lock: field technicians cannot inspect other technicians
    setActiveTechId(val);
    try {
      localStorage.setItem('sij_tech_active_filter', val);
    } catch {}
  };

  // Main Tab in Tech View: 'assigned' (Mis Trabajos) or 'unassigned' (Bolsa de Órdenes Disponibles)
  const [techMainTab, setTechMainTab] = useState<'assigned' | 'unassigned'>('assigned');
  const [sortBy, setSortBy] = useState<'priority' | 'date'>('date');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');

  // Status Change Confirmation Modal State
  const [statusModalOrder, setStatusModalOrder] = useState<ServiceOrder | null>(null);
  const [targetNewStatus, setTargetNewStatus] = useState<OrderStatus>('En Reparación');
  const [statusNote, setStatusNote] = useState<string>('');
  const [statusFeedbackMsg, setStatusFeedbackMsg] = useState<string | null>(null);

  const currentTech = useMemo(() => {
    if (activeTechId === 'all') return null;
    return technicians.find(t => t.id === activeTechId) || (loggedInTech && activeTechId === loggedInTech.id ? loggedInTech : null);
  }, [activeTechId, technicians, loggedInTech]);

  // Modals state
  const [diagOrder, setDiagOrder] = useState<ServiceOrder | null>(null);
  const [execOrder, setExecOrder] = useState<ServiceOrder | null>(null);
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (diagOrder?.id) {
      void fetchOrderMedia(diagOrder.id);
    }
  }, [diagOrder?.id]);

  useEffect(() => {
    if (execOrder?.id) {
      void fetchOrderMedia(execOrder.id);
    }
  }, [execOrder?.id]);

  // Strict check whether an order belongs to the current logged-in technician (NO loose token/substring matching)
  const isOrderAssignedToMe = useMemo(() => {
    const curEmailNorm = normalizeStr(currentUser?.email);

    return (o: ServiceOrder): boolean => {
      const orderTechId = (o.technicianId || '').trim();
      const orderTechName = normalizeStr(o.technicianName);

      // Check for explicit unassigned markers
      const isUnassignedName =
        !orderTechName ||
        [
          'sin asignar',
          'sin asignar por ahora',
          'disponible',
          'pendiente',
          'por asignar',
          'none',
          'unassigned',
          'null',
          'undefined'
        ].includes(orderTechName);

      const isUnassignedId =
        !orderTechId ||
        ['sin asignar', 'unassigned', 'none', 'null', 'undefined', '0'].includes(orderTechId.toLowerCase());

      // If both ID and name indicate unassigned, it does not belong to me
      if (isUnassignedId && isUnassignedName) {
        return false;
      }

      // 1. Strict ID check when the order has a valid technicianId
      if (!isUnassignedId) {
        if (myTechIds.includes(orderTechId)) {
          return true;
        }
        // Check if this technicianId belongs to a known technician profile
        const linkedTech = technicians.find(
          t => t.id === orderTechId || t.userId === orderTechId || t.user_id === orderTechId
        );
        if (linkedTech) {
          const ltNameNorm = normalizeStr(linkedTech.name);
          const ltEmailNorm = normalizeStr(linkedTech.email);
          const isMe =
            myTechIds.includes(linkedTech.id) ||
            Boolean(linkedTech.userId && myTechIds.includes(linkedTech.userId)) ||
            Boolean(linkedTech.user_id && myTechIds.includes(linkedTech.user_id)) ||
            Boolean(curEmailNorm && ltEmailNorm && ltEmailNorm === curEmailNorm) ||
            Boolean(ltNameNorm && myTechNames.includes(ltNameNorm));
          // Strictly honor the resolved technician profile (reject immediately if it belongs to someone else)
          return isMe;
        }
      }

      // 2. Exact normalized full-name match (handles legacy rows where technician_id was null)
      if (!isUnassignedName && myTechNames.includes(orderTechName)) {
        return true;
      }

      // 3. Exact email match fallback
      if (
        curEmailNorm &&
        (o as any).technicianEmail &&
        normalizeStr((o as any).technicianEmail) === curEmailNorm
      ) {
        return true;
      }

      return false;
    };
  }, [myTechIds, myTechNames, currentUser, technicians]);

  // Assigned orders for selected technician (STRICT ISOLATION)
  const assignedOrders = useMemo(() => {
    // If the logged in user is a field technician: STRICT DATA ISOLATION
    if (isTechUser) {
      return orders.filter(isOrderAssignedToMe);
    }

    // For Office / Admin / Owner supervising the field module:
    if (activeTechId !== 'all') {
      const targetTech =
        currentTech ||
        technicians.find(t => t.id === activeTechId || t.userId === activeTechId || t.user_id === activeTechId);
      const targetNameNorm = targetTech ? normalizeStr(targetTech.name) : '';
      const targetEmailNorm = targetTech ? normalizeStr(targetTech.email) : '';

      const targetIds: string[] = [activeTechId];
      if (targetTech) {
        if (targetTech.id && !targetIds.includes(targetTech.id)) targetIds.push(targetTech.id);
        if (targetTech.userId && !targetIds.includes(targetTech.userId)) targetIds.push(targetTech.userId);
        if (targetTech.user_id && !targetIds.includes(targetTech.user_id)) targetIds.push(targetTech.user_id);
      }
      // Include duplicate DB rows that share the exact same technician name or email
      technicians.forEach(t => {
        const tName = normalizeStr(t.name);
        const tEmail = normalizeStr(t.email);
        if (
          (targetNameNorm && tName === targetNameNorm) ||
          (targetEmailNorm && tEmail === targetEmailNorm)
        ) {
          if (t.id && !targetIds.includes(t.id)) targetIds.push(t.id);
          if (t.userId && !targetIds.includes(t.userId)) targetIds.push(t.userId);
          if (t.user_id && !targetIds.includes(t.user_id)) targetIds.push(t.user_id);
        }
      });

      return orders.filter(o => {
        const orderTechId = (o.technicianId || '').trim();
        const orderTechName = normalizeStr(o.technicianName);
        const isUnassignedId =
          !orderTechId ||
          ['sin asignar', 'unassigned', 'none', 'null', 'undefined', '0'].includes(orderTechId.toLowerCase());

        if (!isUnassignedId) {
          if (targetIds.includes(orderTechId)) return true;
          const linkedTech = technicians.find(
            t => t.id === orderTechId || t.userId === orderTechId || t.user_id === orderTechId
          );
          if (linkedTech) {
            return Boolean(
              (targetNameNorm && normalizeStr(linkedTech.name) === targetNameNorm) ||
              (targetEmailNorm && linkedTech.email && normalizeStr(linkedTech.email) === targetEmailNorm)
            );
          }
        }

        // Exact normalized full-name match only (no substring or partial word matching)
        if (targetNameNorm && orderTechName && orderTechName === targetNameNorm) {
          return true;
        }
        return false;
      });
    }

    // Global view for Office / Admin
    return orders;
  }, [orders, isTechUser, isOrderAssignedToMe, activeTechId, currentTech, technicians]);

  // Unassigned / Available pool of orders (Órdenes pendientes de asignación)
  const unassignedOrders = useMemo(() => {
    return orders.filter(o => {
      if (o.status === 'Cobrado/Cerrado' || o.status === 'Cancelada' || o.status === 'No Aceptado') return false;
      const tId = (o.technicianId || '').trim();
      const tNameNorm = normalizeStr(o.technicianName);
      const hasValidTech = Boolean(
        tId ||
        (tNameNorm &&
          tNameNorm !== 'sin asignar' &&
          tNameNorm !== 'sin asignar por ahora' &&
          tNameNorm !== 'disponible' &&
          tNameNorm !== 'pendiente' &&
          tNameNorm !== 'por asignar')
      );
      // STRICT: Only orders with NO assigned technician
      return !hasValidTech;
    });
  }, [orders]);

  // Helper to categorize status into the 3 core pillars: Pendiente, En Proceso, Terminado
  const getStatusGroup = (status: OrderStatus): 'pending' | 'in_progress' | 'completed' => {
    if (status === 'Cobrado/Cerrado' || status === 'No Aceptado' || status === 'Cancelada') return 'completed';
    if (status === 'En Diagnóstico' || status === 'En Reparación' || status === 'Pendiente de Entrega') return 'in_progress';
    return 'pending';
  };

  const effectiveOrders = assignedOrders;

  // Filter by lifecycle category (Pendiente, En Proceso, Terminado/Cerrado/No Aceptado)
  const filteredByStatus = effectiveOrders.filter(o => {
    if (statusFilter === 'all') return true;
    return getStatusGroup(o.status) === statusFilter;
  });

  // Sort orders: Newest & Active (Non-closed) orders strictly in primer plano (top)
  const sortedOrders = [...filteredByStatus].sort((a, b) => {
    // 1. Put active orders before closed orders
    const aClosed = a.status === 'Cobrado/Cerrado' || a.status === 'No Aceptado' || a.status === 'Cancelada' ? 1 : 0;
    const bClosed = b.status === 'Cobrado/Cerrado' || b.status === 'No Aceptado' || b.status === 'Cancelada' ? 1 : 0;
    if (aClosed !== bClosed) return aClosed - bClosed;

    // 2. Custom sort
    if (sortBy === 'priority') {
      const pMap = { Alta: 1, Media: 2, Baja: 3 };
      return pMap[a.priority] - pMap[b.priority];
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const techNotifs = notifications.filter(n => {
    if (n.targetRole !== 'tech') return false;

    if (activeTechId !== 'all') {
      const targetTech = currentTech || technicians.find(t => t.id === activeTechId);
      const targetId = targetTech ? targetTech.id : activeTechId;
      const targetNameNorm = targetTech ? normalizeStr(targetTech.name) : normalizeStr(currentUser?.name);

      if (!n.targetTechnicianId && !n.targetTechnicianName) return true;
      if (n.targetTechnicianId && (n.targetTechnicianId === targetId || (targetTech && n.targetTechnicianId === targetTech.id))) return true;
      const notifNameNorm = normalizeStr(n.targetTechnicianName);
      if (targetNameNorm && notifNameNorm && (notifNameNorm === targetNameNorm || (targetTech && notifNameNorm === normalizeStr(targetTech.name)))) return true;
      return false;
    }

    if (normalizeRole(currentUser?.role) === 'tech' && loggedInTech) {
      const myId = loggedInTech.id;
      const myNameNorm = normalizeStr(loggedInTech.name);
      if (!n.targetTechnicianId && !n.targetTechnicianName) return true;
      if (n.targetTechnicianId && n.targetTechnicianId === myId) return true;
      const notifNameNorm = normalizeStr(n.targetTechnicianName);
      if (myNameNorm && notifNameNorm && notifNameNorm === myNameNorm) return true;
      return false;
    }

    return true;
  });

  // Open modal to confirm status change
  const handleOpenStatusModal = (order: ServiceOrder, newSt: OrderStatus) => {
    setStatusModalOrder(order);
    setTargetNewStatus(newSt);
    setStatusNote('');
  };

  // Execute status change
  const handleConfirmStatusChange = () => {
    if (!statusModalOrder) return;

    const author = currentTech ? `${currentTech.name} (Técnico de Campo)` : (currentUser?.name || 'Técnico de Campo');
    updateOrderStatus(statusModalOrder.id, targetNewStatus, statusNote.trim() || undefined, author);

    setStatusFeedbackMsg(`¡Estatus de orden ${statusModalOrder.folio} actualizado a "${targetNewStatus}"! Se notificó a Admin, Oficina y Cliente.`);
    setTimeout(() => setStatusFeedbackMsg(null), 5000);

    setStatusModalOrder(null);
    setStatusNote('');
  };

  // Direct quick switch for the 3 main buttons
  const handleQuickStatusPillClick = (order: ServiceOrder, group: 'pending' | 'in_progress' | 'completed') => {
    let newSt: OrderStatus = 'Pendiente de Visita';
    if (group === 'pending') {
      newSt = 'Pendiente de Visita';
    } else if (group === 'in_progress') {
      newSt = order.status === 'Pendiente de Entrega' ? 'Pendiente de Entrega' : order.budget?.status === 'Aprobado' ? 'En Reparación' : 'En Diagnóstico';
    } else if (group === 'completed') {
      newSt = 'Cobrado/Cerrado';
    }

    if (order.status === newSt) return;
    handleOpenStatusModal(order, newSt);
  };

  const ALL_STATUSES: OrderStatus[] = [
    'Pendiente de Visita',
    'En Diagnóstico',
    'Presupuesto Pendiente',
    'Esperando Aprobación',
    'No Aceptado',
    'En Reparación',
    'Pendiente de Entrega',
    'Cobrado/Cerrado',
    'Garantía Reabierta'
  ];

  return (
    <div id="tech-module" className="w-full px-4 sm:px-6 py-4 space-y-5">
      
      {/* Feedback Toast */}
      {statusFeedbackMsg && (
        <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-emerald-500/30 flex items-center justify-between animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center space-x-3 text-xs sm:text-sm font-bold">
            <div className="w-7 h-7 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle className="w-4 h-4" />
            </div>
            <span>{statusFeedbackMsg}</span>
          </div>
          <button
            onClick={() => setStatusFeedbackMsg(null)}
            className="text-slate-400 hover:text-white text-xs font-bold px-2 py-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Banner & Technician Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Active Tech Info */}
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
            <Wrench className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center space-x-2">
              <span>Módulo Técnico de Campo</span>
              {currentUser && (
                <span className="text-[10px] text-emerald-700 bg-emerald-100 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                  Usuario: {currentUser.name}
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {currentTech ? `${currentTech.name} (${currentTech.specialty})` : 'Técnico de Campo'}
            </h2>
          </div>
        </div>

        {/* Technician Selector & Sorting */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
          {isTechUser ? (
            <div className="flex items-center space-x-1.5 bg-emerald-50 text-emerald-900 border border-emerald-300 px-3 py-1.5 rounded-xl text-xs font-bold shadow-xs">
              <Lock className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>Mis Folios Exclusivos ({assignedOrders.length})</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <label className="text-xs font-semibold text-slate-600 whitespace-nowrap">Vista Técnico:</label>
              <select
                value={activeTechId}
                onChange={e => handleSelectTechView(e.target.value)}
                className="bg-slate-50 border border-slate-300 text-slate-900 text-xs font-bold rounded-xl px-3 py-2 focus:ring-2 focus:ring-emerald-500 outline-hidden cursor-pointer"
              >
                <option value="all">🌐 Ver Todas las Órdenes ({orders.length})</option>
                {deduplicateTechnicians(technicians)
                  .filter(
                    t =>
                      t.status !== 'Inactivo' &&
                      !['tecnico 1', 'tecnico 2', 'técnico 1', 'técnico 2'].includes(t.name.toLowerCase().trim())
                  )
                  .map(t => {
                    const count = orders.filter(
                      o =>
                        o.technicianId === t.id ||
                        (t.userId && o.technicianId === t.userId) ||
                        (t.user_id && o.technicianId === t.user_id) ||
                        (o.technicianName && normalizeStr(o.technicianName) === normalizeStr(t.name))
                    ).length;
                    return (
                      <option key={t.id} value={t.id}>
                        👨‍🔧 {t.name} ({count} asignadas)
                      </option>
                    );
                  })}
              </select>
            </div>
          )}

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setSortBy('priority')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                sortBy === 'priority' ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-600'
              }`}
            >
              Por Prioridad
            </button>
            <button
              onClick={() => setSortBy('date')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                sortBy === 'date' ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-600'
              }`}
            >
              Por Fecha
            </button>
          </div>
        </div>

      </div>

      {/* Notification Banner */}
      {techNotifs.length > 0 && (
        <div className="bg-amber-500 text-slate-950 px-4 py-3 rounded-xl text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2">
            <Bell className="w-4 h-4 shrink-0 animate-bounce" />
            <span>Alerta de Campo: {techNotifs[0].title} — {techNotifs[0].message}</span>
          </div>
        </div>
      )}

      {/* If logged in user is a Field Tech: show dedicated assigned header; if Admin/Office: show selector */}
      {isTechUser ? (
        <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-emerald-950">Mis Órdenes de Trabajo Asignadas</h3>
              <p className="text-xs text-emerald-700 font-semibold flex items-center space-x-1">
                <Lock className="w-3.5 h-3.5 text-emerald-600 inline mr-0.5" />
                <span>Acceso exclusivo para {currentUser?.name || 'Técnico de Campo'} ({assignedOrders.length} folios)</span>
              </p>
            </div>
          </div>
          <span className="self-start sm:self-center bg-emerald-600 text-white text-xs font-black px-3 py-1 rounded-full shadow-xs">
            {assignedOrders.length} {assignedOrders.length === 1 ? 'orden asignada' : 'órdenes asignadas'}
          </span>
        </div>
      ) : (
        /* Main Mode Segmented Control: Mis Asignadas vs Bolsa de Disponibles for Office / Admin */
        <div className="grid grid-cols-2 gap-2 bg-slate-200/70 p-1.5 rounded-2xl border border-slate-300/80">
          <button
            onClick={() => setTechMainTab('assigned')}
            className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
              techMainTab === 'assigned'
                ? 'bg-white text-emerald-800 shadow-md ring-1 ring-black/5'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
            }`}
          >
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <span>
              {activeTechId === 'all' ? `Todas las Órdenes (${assignedOrders.length})` : `Órdenes Asignadas (${assignedOrders.length})`}
            </span>
          </button>

          <button
            onClick={() => setTechMainTab('unassigned')}
            className={`flex items-center justify-center space-x-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer relative ${
              techMainTab === 'unassigned'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/40'
            }`}
          >
            <Zap className={`w-4 h-4 ${techMainTab === 'unassigned' ? 'text-amber-300 fill-amber-300' : 'text-amber-500'}`} />
            <span>Bolsa de Disponibles</span>
            {unassignedOrders.length > 0 && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                techMainTab === 'unassigned' ? 'bg-white text-emerald-800' : 'bg-amber-500 text-slate-950 animate-pulse'
              }`}>
                {unassignedOrders.length}
              </span>
            )}
          </button>
        </div>
      )}

      {techMainTab === 'assigned' || isTechUser ? (
        <>
          {/* Status Filter Tabs (Todos, Pendientes, En Proceso, Terminados) */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  statusFilter === 'all'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Todos ({assignedOrders.length})</span>
              </button>

              <button
                onClick={() => setStatusFilter('pending')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  statusFilter === 'pending'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-amber-800 hover:bg-amber-50 bg-amber-50/50'
                }`}
              >
                <Hourglass className="w-3.5 h-3.5" />
                <span>
                  Pendientes ({assignedOrders.filter(o => getStatusGroup(o.status) === 'pending').length})
                </span>
              </button>

              <button
                onClick={() => setStatusFilter('in_progress')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  statusFilter === 'in_progress'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-blue-800 hover:bg-blue-50 bg-blue-50/50'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>
                  En Proceso ({assignedOrders.filter(o => getStatusGroup(o.status) === 'in_progress').length})
                </span>
              </button>

              <button
                onClick={() => setStatusFilter('completed')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  statusFilter === 'completed'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-emerald-800 hover:bg-emerald-50 bg-emerald-50/50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Terminados ({assignedOrders.filter(o => getStatusGroup(o.status) === 'completed').length})
                </span>
              </button>
            </div>

            <div className="text-xs font-bold text-slate-500 px-2 flex items-center space-x-1">
              <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
              <span>Sincronización en tiempo real con Admin, Oficina y Cliente</span>
            </div>
          </div>

          {/* Orders List View */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <span className="font-bold text-slate-800 uppercase tracking-wider text-sm">
                Mis Trabajos Asignados ({sortedOrders.length})
              </span>
            </div>

            {sortedOrders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl text-center py-12 px-6 text-slate-400 space-y-4 shadow-xs">
                <CheckCircle2 className="w-12 h-12 text-slate-300 mx-auto" />
                <div className="space-y-1 max-w-md mx-auto">
                  <p className="font-bold text-slate-800 text-base">
                    {orders.length > 0
                      ? `No hay órdenes asignadas a "${currentTech?.name || currentUser?.name || 'este técnico'}" en esta vista.`
                      : 'No hay órdenes de servicio en el sistema actualmente.'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isTechUser
                      ? 'Comunícate con la oficina de administración para que te asignen nuevos folios de trabajo.'
                      : unassignedOrders.length > 0
                      ? `Hay ${unassignedOrders.length} orden(es) disponible(s) en la Bolsa de Trabajo esperando técnico.`
                      : orders.length > 0
                      ? `Existen ${orders.length} orden(es) en el sistema.`
                      : 'El administrador u oficina pueden crear una orden desde el panel de Oficina.'}
                  </p>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                  {!isTechUser && unassignedOrders.length > 0 && (
                    <button
                      onClick={() => setTechMainTab('unassigned')}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
                    >
                      <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                      <span>⚡ Ver Bolsa de Disponibles ({unassignedOrders.length})</span>
                    </button>
                  )}

                  {!isTechUser && orders.length > 0 && (
                    <button
                      onClick={() => {
                        handleSelectTechView('all');
                        setStatusFilter('all');
                      }}
                      className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer flex items-center space-x-1.5"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>🌐 Ver Todas las Órdenes ({orders.length})</span>
                    </button>
                  )}

                  {!isTechUser && technicians
                    .filter(
                      t =>
                        t.id !== activeTechId &&
                        t.status !== 'Inactivo' &&
                        !['tecnico 1', 'tecnico 2', 'técnico 1', 'técnico 2'].includes(t.name.toLowerCase().trim())
                    )
                    .map(t => {
                    const tOrdersCount = orders.filter(o => o.technicianId === t.id || (o.technicianName && normalizeStr(o.technicianName) === normalizeStr(t.name))).length;
                    if (tOrdersCount === 0) return null;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          handleSelectTechView(t.id);
                          setStatusFilter('all');
                        }}
                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-1.5"
                      >
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Ver órdenes de {t.name} ({tOrdersCount})</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
          <div className="space-y-5">
            {sortedOrders.map(ord => {
              const isApproved = ord.budget?.status === 'Aprobado';
              const currentGroup = getStatusGroup(ord.status);
              const clientInfo = getOrderClientInfo(ord, clients);

              return (
                <div
                  key={ord.id}
                  className={`bg-white border rounded-2xl p-5 sm:p-6 shadow-xs space-y-5 transition-all ${
                    ord.status === 'Cobrado/Cerrado'
                      ? 'border-emerald-200 bg-emerald-50/10'
                      : ord.status === 'En Reparación' || ord.status === 'En Diagnóstico'
                      ? 'border-blue-300 ring-2 ring-blue-500/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {/* Header: Folio, Priority & Detailed Status Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-sm sm:text-base text-emerald-900 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
                        {ord.folio}
                      </span>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          ord.priority === 'Alta'
                            ? 'bg-rose-100 text-rose-800'
                            : ord.priority === 'Media'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        Prioridad {ord.priority}
                      </span>

                      {ord.scheduledDate && (
                        <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg flex items-center space-x-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{ord.scheduledDate} (Turno #{ord.routeOrder || 1})</span>
                        </span>
                      )}
                    </div>

                    {/* Detailed Stage Dropdown Selector */}
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider hidden sm:inline">
                        Estatus Detallado:
                      </span>
                      <select
                        value={ord.status}
                        onChange={e => handleOpenStatusModal(ord, e.target.value as OrderStatus)}
                        className={`text-xs font-bold rounded-xl px-3 py-1.5 border cursor-pointer outline-hidden transition-all shadow-2xs ${
                          ord.status === 'Pendiente de Entrega'
                            ? 'bg-amber-400 text-slate-950 font-black border-amber-500 ring-2 ring-amber-400/50 shadow-md animate-pulse'
                            : ord.status === 'Cobrado/Cerrado'
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : ord.status === 'No Aceptado'
                            ? 'bg-rose-100 text-rose-900 border-rose-300 font-black'
                            : ord.status === 'En Reparación'
                            ? 'bg-blue-100 text-blue-900 border-blue-300'
                            : ord.status === 'En Diagnóstico'
                            ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                            : ord.status === 'Esperando Aprobación'
                            ? 'bg-purple-100 text-purple-900 border-purple-300'
                            : 'bg-amber-100 text-amber-900 border-amber-300'
                        }`}
                      >
                        {ALL_STATUSES.map(st => (
                          <option key={st} value={st} className="bg-white text-slate-900 font-medium">
                            {st === 'Pendiente de Entrega' ? '📦 Pendiente de Entrega (Cobro Activo)' : st === 'No Aceptado' ? '❌ No Aceptado' : st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Client & Fault Description */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-900 text-lg">{clientInfo.name}</h4>
                        <div className="text-xs font-semibold text-slate-500 flex items-center space-x-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{clientInfo.departmentName}</span>
                        </div>
                      </div>

                      {ord.equipmentType && (
                        <span className="text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-xl">
                          ⚙️ {ord.equipmentType}
                        </span>
                      )}
                    </div>

                    {/* Ficha Completa de Datos del Cliente Registrado */}
                    <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center space-x-1.5">
                          <Building className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>Datos Completos del Cliente</span>
                        </span>
                        {clientInfo.taxId && clientInfo.taxId !== 'XAXX010101000' && (
                          <span className="text-[10px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                            RFC: {clientInfo.taxId}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {/* Dirección con acceso a Mapas */}
                        <div className="flex items-start space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0 mt-0.5">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <span className="font-bold text-slate-500 uppercase text-[10px] block">Dirección / Ubicación:</span>
                            <p className="font-bold text-slate-900 text-xs sm:text-sm leading-snug break-words">
                              {clientInfo.address}
                            </p>
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clientInfo.address)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-lg transition-all"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Abrir en Google Maps / Waze</span>
                            </a>
                          </div>
                        </div>

                        {/* Teléfono & WhatsApp con llamada y mensaje en 1 clic */}
                        <div className="flex items-start space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                            <Phone className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <span className="font-bold text-slate-500 uppercase text-[10px] block">Teléfono / WhatsApp:</span>
                            <p className="font-black text-slate-900 text-xs sm:text-sm">
                              {clientInfo.phone || 'Sin número registrado'}
                            </p>
                            {clientInfo.phone && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                <a
                                  href={`tel:${clientInfo.phone.replace(/[^0-9+]/g, '')}`}
                                  className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-lg transition-all"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>Llamar</span>
                                </a>
                                <a
                                  href={`https://wa.me/${clientInfo.whatsapp.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Hola, soy el técnico asignado a su orden ${ord.folio}.`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center space-x-1 text-[11px] font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 px-2 py-0.5 rounded-lg transition-all"
                                >
                                  <MessageCircle className="w-3 h-3 text-emerald-700" />
                                  <span>WhatsApp</span>
                                </a>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Contacto en sitio */}
                        <div className="flex items-start space-x-2.5">
                          <div className="w-7 h-7 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                            <User className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-bold text-slate-500 uppercase text-[10px] block">Contacto en Sitio:</span>
                            <p className="font-bold text-slate-800 text-xs">
                              {clientInfo.contactName}
                            </p>
                            <span className="text-[11px] text-slate-500 font-medium block">
                              Sucursal: {clientInfo.departmentName}
                            </span>
                          </div>
                        </div>

                        {/* Correo Electrónico */}
                        {clientInfo.email && (
                          <div className="flex items-start space-x-2.5">
                            <div className="w-7 h-7 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
                              <Mail className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <span className="font-bold text-slate-500 uppercase text-[10px] block">Correo Electrónico:</span>
                              <p className="font-medium text-slate-700 text-xs break-all">
                                {clientInfo.email}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Assigned Tech Attribution & Quick Claim */}
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="text-slate-500 font-bold">👨‍🔧 Técnico Responsable:</span>
                        <span className="font-bold text-slate-800 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                          {ord.technicianName || '⚠️ Sin Asignar'}
                        </span>
                      </div>

                      {currentTech && ord.technicianName !== currentTech.name && (
                        <button
                          onClick={() => {
                            assignTechnician(ord.id, currentTech.id, ord.routeOrder || 1, ord.scheduledDate);
                            setStatusFeedbackMsg(`¡Orden ${ord.folio} reasignada a ti (${currentTech.name})!`);
                            setTimeout(() => setStatusFeedbackMsg(null), 4000);
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-2.5 py-1 rounded-lg shadow-2xs transition-all cursor-pointer flex items-center space-x-1"
                        >
                          <Wrench className="w-3 h-3" />
                          <span>⚡ Reasignar a mí ({currentTech.name})</span>
                        </button>
                      )}
                    </div>

                    {/* Description box */}
                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                      <span className="font-bold text-slate-400 uppercase text-[10px] block mb-0.5">Descripción de la Falla:</span>
                      {ord.description}
                    </div>

                    {/* Budget approval alert */}
                    {isApproved && ord.status !== 'Cobrado/Cerrado' && ord.status !== 'Pendiente de Entrega' && (
                      <div className="bg-emerald-600 text-white p-3.5 rounded-xl text-xs sm:text-sm font-bold flex items-center space-x-2.5 shadow-xs">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <span>¡Presupuesto APROBADO por el Cliente! Puedes iniciar la reparación o concluir la orden.</span>
                      </div>
                    )}

                    {/* ================= SECCIÓN EXCLUSIVA: CUÁNTO COBRAR AL CLIENTE (ÚNICAMENTE CUANDO ESTÁ EN PENDIENTE DE ENTREGA) ================= */}
                    {ord.status === 'Pendiente de Entrega' && (() => {
                      const partsSub = (ord.budget?.parts || []).reduce((s, p) => s + (p.quantity || 1) * (p.estimatedUnitPrice || 0), 0);
                      const labor = ord.budget?.laborCost || 0;
                      const subtotal = labor + partsSub;
                      const taxRate = ord.budget?.taxRate !== undefined ? ord.budget.taxRate : 0;
                      const hasTax = taxRate > 0;
                      const tax = subtotal * taxRate;
                      const grandTotal = ord.budget?.grandTotal !== undefined && ord.budget.grandTotal > 0
                        ? ord.budget.grandTotal
                        : (subtotal > 0 ? subtotal + tax : ord.collectedAmount || 0);

                      return (
                        <div className="bg-gradient-to-br from-amber-500 via-amber-400 to-yellow-500 text-slate-950 p-4 sm:p-5 rounded-2xl border-2 border-amber-600 shadow-md space-y-3 animate-in fade-in slide-in-from-top-2">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-600/30 pb-2.5">
                            <div className="flex items-center space-x-2.5">
                              <div className="w-10 h-10 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center font-black shadow-xs shrink-0">
                                <DollarSign className="w-6 h-6" />
                              </div>
                              <div>
                                <div className="text-[10px] uppercase font-black tracking-wider text-slate-900 flex items-center space-x-1">
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Estatus: Pendiente de Entrega</span>
                                </div>
                                <h4 className="text-base sm:text-lg font-black text-slate-950 leading-tight">
                                  💵 Cobro Requerido al Entregar
                                </h4>
                              </div>
                            </div>
                            <span className="inline-flex items-center space-x-1.5 bg-slate-950 text-emerald-400 text-xs font-black px-3 py-1.5 rounded-xl border border-amber-400/40 shadow-xs">
                              <Receipt className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Cobro en Entrega</span>
                            </span>
                          </div>

                          {/* Monto Total Único a Cobrar - Sin desglose de mano de obra ni refacciones */}
                          <div className="bg-slate-950 text-amber-300 p-4 sm:p-5 rounded-xl border border-amber-400/40 shadow-inner flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <span className="text-[11px] font-black block text-amber-200 uppercase tracking-wider">
                                {hasTax ? 'Total a Cobrar al Cliente (IVA Incluido):' : 'Total a Cobrar al Cliente:'}
                              </span>
                              <span className="text-xs text-amber-400/90 font-medium">
                                Importe total final autorizado para liquidación
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-2xl sm:text-3xl font-black tracking-tight text-amber-300">
                                ${grandTotal.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <span className="text-xs font-black text-amber-400 ml-1.5">MXN</span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 text-xs font-bold text-slate-950 pt-0.5">
                            <PackageCheck className="w-4 h-4 text-slate-900 shrink-0" />
                            <span>Equipo reparado listo para entrega. Cobra este monto total único al cliente y registra la entrega.</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* ================= PRIMARY STATUS CONTROL BAR (PENDIENTE, EN PROCESO, TERMINADO) ================= */}
                  <div className="bg-slate-100/80 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-slate-600 flex items-center space-x-1.5">
                        <Activity className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Cambiar Estatus del Servicio (Sincronizado con Todos los Roles)</span>
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">
                        Estatus actual: <span className="text-slate-800 font-black">{ord.status}</span>
                      </span>
                    </div>

                    {/* The 3 Main Interactive Buttons: Pendiente | En Proceso | Terminado */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {/* 1. Pendiente */}
                      <button
                        onClick={() => handleQuickStatusPillClick(ord, 'pending')}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer border ${
                          currentGroup === 'pending'
                            ? 'bg-amber-500 text-white border-amber-600 shadow-sm ring-2 ring-amber-400/30'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-amber-50 hover:border-amber-400 hover:text-amber-900'
                        }`}
                      >
                        <Hourglass className={`w-4 h-4 ${currentGroup === 'pending' ? 'text-white' : 'text-amber-500'}`} />
                        <span>1. Pendiente</span>
                        {currentGroup === 'pending' && <CheckCircle className="w-3.5 h-3.5 ml-1 text-white" />}
                      </button>

                      {/* 2. En Proceso */}
                      <button
                        onClick={() => handleQuickStatusPillClick(ord, 'in_progress')}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer border ${
                          currentGroup === 'in_progress'
                            ? 'bg-blue-600 text-white border-blue-700 shadow-sm ring-2 ring-blue-400/30'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-900'
                        }`}
                      >
                        <Activity className={`w-4 h-4 ${currentGroup === 'in_progress' ? 'text-white' : 'text-blue-600 animate-spin'}`} />
                        <span>2. En Proceso</span>
                        {currentGroup === 'in_progress' && <CheckCircle className="w-3.5 h-3.5 ml-1 text-white" />}
                      </button>

                      {/* 3. Terminado */}
                      <button
                        onClick={() => handleQuickStatusPillClick(ord, 'completed')}
                        className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition-all cursor-pointer border ${
                          currentGroup === 'completed'
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm ring-2 ring-emerald-400/30'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50 hover:border-emerald-400 hover:text-emerald-900'
                        }`}
                      >
                        <CheckCircle2 className={`w-4 h-4 ${currentGroup === 'completed' ? 'text-white' : 'text-emerald-600'}`} />
                        <span>3. Terminado</span>
                        {currentGroup === 'completed' && <CheckCircle className="w-3.5 h-3.5 ml-1 text-white" />}
                      </button>
                    </div>
                  </div>

                  {/* Actions Bar: Diagnostic / Inspection & Execution / Close */}
                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="flex items-center space-x-2 w-full sm:w-auto">
                      {ord.status === 'Cobrado/Cerrado' ? (
                        <div className="w-full sm:w-auto bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center space-x-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>Trabajo Concluido y Cobrado (${(ord.collectedAmount || 0).toLocaleString('es-MX')} MXN)</span>
                        </div>
                      ) : (
                        <div className="text-xs font-semibold text-slate-500">
                          {ord.diagnosticPhotos?.length > 0 && (
                            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg mr-2 font-bold">
                              📸 {ord.diagnosticPhotos.length} foto(s) capturadas
                            </span>
                          )}
                          {ord.requestedParts?.length > 0 && (
                            <span className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg font-bold">
                              ⚙️ {ord.requestedParts.length} refacción(es) solicitada(s)
                            </span>
                          )}
                        </div>
                      )}

                      {/* Photo Thumbnail Gallery on Card */}
                      {((ord.diagnosticPhotos && ord.diagnosticPhotos.length > 0) || (ord.solutionPhotos && ord.solutionPhotos.length > 0)) && (
                        <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-100">
                          {ord.diagnosticPhotos?.slice(0, 4).map((photo, pIdx) => (
                            <button
                              key={`diag-thumb-${pIdx}`}
                              type="button"
                              onClick={() => setPreviewPhoto(photo)}
                              className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-300 hover:ring-2 hover:ring-blue-500 transition-all cursor-pointer group shrink-0"
                              title="Ver foto de diagnóstico"
                            >
                              <img src={photo} alt={`Diagnóstico ${pIdx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                              <span className="absolute bottom-0 right-0 bg-blue-600 text-white text-[7px] font-bold px-1 rounded-tl">Diag</span>
                            </button>
                          ))}
                          {ord.solutionPhotos?.slice(0, 4).map((photo, pIdx) => (
                            <button
                              key={`sol-thumb-${pIdx}`}
                              type="button"
                              onClick={() => setPreviewPhoto(photo)}
                              className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-300 hover:ring-2 hover:ring-emerald-500 transition-all cursor-pointer group shrink-0"
                              title="Ver foto de solución"
                            >
                              <img src={photo} alt={`Solución ${pIdx + 1}`} className="w-full h-full object-cover" loading="lazy" />
                              <span className="absolute bottom-0 right-0 bg-emerald-600 text-white text-[7px] font-bold px-1 rounded-tl">Sol</span>
                            </button>
                          ))}
                          {((ord.diagnosticPhotos?.length || 0) + (ord.solutionPhotos?.length || 0)) > 8 && (
                            <span className="text-[10px] font-bold text-slate-500 self-center">
                              +{((ord.diagnosticPhotos?.length || 0) + (ord.solutionPhotos?.length || 0)) - 8} más
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
                      {/* Diagnostic Modal Button */}
                      <button
                        onClick={() => setDiagOrder(ord)}
                        className="flex-1 sm:flex-initial bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
                        title="Capturar fotos y refacciones requeridas"
                      >
                        <Camera className="w-4 h-4" />
                        <span>Diagnóstico e Inspección</span>
                      </button>

                      {/* Execution & Close Modal Button */}
                      <button
                        onClick={() => setExecOrder(ord)}
                        className={`flex-1 sm:flex-initial text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition-colors flex items-center justify-center space-x-1.5 cursor-pointer ${
                          ord.status === 'Cobrado/Cerrado'
                            ? 'bg-slate-800 hover:bg-slate-900'
                            : 'bg-emerald-600 hover:bg-emerald-700'
                        }`}
                        title="Registrar evidencia de solución, firma y cobro"
                      >
                        <FileCheck className="w-4 h-4" />
                        <span>{ord.status === 'Cobrado/Cerrado' ? 'Ver / Editar Cierre' : 'Ejecución y Cierre (Evidencia)'}</span>
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>
      </>
      ) : (
        /* ================= UNASSIGNED ORDERS POOL / BOLSA DE TRABAJO ================= */
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="space-y-0.5">
              <span className="font-bold text-slate-900 text-base flex items-center space-x-2">
                <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>Bolsa de Órdenes Disponibles ({unassignedOrders.length})</span>
              </span>
              <p className="text-xs text-slate-500">
                Órdenes registradas en Oficina sin técnico asignado. Puedes tomar cualquier orden para agregarla a tu jornada.
              </p>
            </div>
          </div>

          {unassignedOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl text-center py-12 px-6 text-slate-400 space-y-3 shadow-xs">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <p className="font-bold text-slate-800 text-base">
                ¡Todas las órdenes del sistema ya tienen técnico asignado!
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No hay órdenes pendientes en la bolsa de trabajo. Revisa tu pestaña "Mis Trabajos Asignados".
              </p>
              <button
                onClick={() => setTechMainTab('assigned')}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-xs transition-all cursor-pointer inline-flex items-center space-x-2 mt-2"
              >
                <Briefcase className="w-4 h-4" />
                <span>Volver a Mis Trabajos Asignados</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {unassignedOrders.map(ord => {
                const clientInfo = getOrderClientInfo(ord, clients);

                return (
                <div
                  key={ord.id}
                  className="bg-white border border-amber-200 rounded-2xl p-5 shadow-xs space-y-4 hover:border-amber-400 transition-all ring-1 ring-amber-400/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-black text-sm text-emerald-900 bg-emerald-50 px-3 py-1 rounded-xl border border-emerald-200">
                        {ord.folio}
                      </span>
                      <span
                        className={`text-xs font-bold px-3 py-1 rounded-full ${
                          ord.priority === 'Alta'
                            ? 'bg-rose-100 text-rose-800'
                            : ord.priority === 'Media'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        Prioridad {ord.priority}
                      </span>
                      {ord.scheduledDate && (
                        <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg flex items-center space-x-1">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>Programada: {ord.scheduledDate}</span>
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                      ⚠️ Disponible / Sin Asignar
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-900 text-lg">{clientInfo.name}</h4>
                        <div className="text-xs font-semibold text-slate-500 flex items-center space-x-1 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{clientInfo.departmentName}</span>
                        </div>
                      </div>
                      {ord.equipmentType && (
                        <span className="text-xs font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-xl">
                          ⚙️ {ord.equipmentType}
                        </span>
                      )}
                    </div>

                    {/* Ficha Completa del Cliente */}
                    <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between pb-1 border-b border-amber-200/60">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 flex items-center space-x-1">
                          <Building className="w-3 h-3 text-amber-700" />
                          <span>Datos de Contacto y Ubicación</span>
                        </span>
                        {clientInfo.taxId && clientInfo.taxId !== 'XAXX010101000' && (
                          <span className="text-[10px] font-bold text-slate-600">RFC: {clientInfo.taxId}</span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="flex items-start space-x-2">
                          <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-700 text-[11px] block">Dirección:</span>
                            <span className="text-slate-800 font-medium block leading-tight">{clientInfo.address}</span>
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-700 text-[11px] block">Teléfono:</span>
                            <span className="text-slate-900 font-bold block">{clientInfo.phone || 'S/N'}</span>
                          </div>
                        </div>

                        <div className="flex items-start space-x-2">
                          <User className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-700 text-[11px] block">Contacto en Sitio:</span>
                            <span className="text-slate-800 font-medium block">{clientInfo.contactName}</span>
                          </div>
                        </div>

                        {clientInfo.email && (
                          <div className="flex items-start space-x-2">
                            <Mail className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <span className="font-bold text-slate-700 text-[11px] block">Correo:</span>
                              <span className="text-slate-600 truncate block">{clientInfo.email}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 text-xs sm:text-sm text-slate-800 font-medium leading-relaxed">
                      <span className="font-bold text-slate-400 uppercase text-[10px] block mb-0.5">Descripción de la Falla:</span>
                      {ord.description}
                    </div>
                  </div>

                  {/* Claim Button */}
                  <div className="pt-2 flex items-center justify-end">
                    <button
                      onClick={() => {
                        const targetTechId = currentTech?.id || loggedInTech?.id || (activeTechId !== 'all' ? activeTechId : undefined);
                        if (!targetTechId) {
                          const firstTech = deduplicateTechnicians(technicians).find(t => t.status !== 'Inactivo');
                          if (firstTech) {
                            assignTechnician(ord.id, firstTech.id, ord.routeOrder || 1, ord.scheduledDate);
                            setStatusFeedbackMsg(`¡Orden ${ord.folio} asignada a ${firstTech.name}!`);
                          }
                        } else {
                          assignTechnician(ord.id, targetTechId, ord.routeOrder || 1, ord.scheduledDate);
                          const myName = currentTech?.name || loggedInTech?.name || 'ti';
                          setStatusFeedbackMsg(`¡Orden ${ord.folio} tomada y auto-asignada con éxito a ${myName}!`);
                          setTechMainTab('assigned');
                        }
                        setTimeout(() => setStatusFeedbackMsg(null), 5000);
                      }}
                      className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 py-3 rounded-xl shadow-md transition-all cursor-pointer flex items-center justify-center space-x-2"
                    >
                      <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                      <span>⚡ Tomar esta Orden / Auto-asignarme a mi ruta</span>
                    </button>
                  </div>
                </div>
              );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= MODAL: CAMBIO DE ESTATUS CON NOTA Y CONFIRMACIÓN ================= */}
      {statusModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-in zoom-in-95">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-black text-sm text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-lg border border-emerald-200">
                    {statusModalOrder.folio}
                  </span>
                  <span className="text-xs font-bold text-slate-500">{statusModalOrder.clientName}</span>
                </div>
                <h3 className="text-lg font-black text-slate-900">Confirmar Cambio de Estatus</h3>
              </div>
              <button
                onClick={() => setStatusModalOrder(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold p-1"
              >
                ✕
              </button>
            </div>

            {/* Status Transition Visualizer */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Estatus Actual:</span>
                <span className="font-bold text-slate-800 text-sm">{statusModalOrder.status}</span>
              </div>
              <ArrowRight className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="text-right">
                <span className="text-[10px] font-bold text-emerald-600 uppercase block">Nuevo Estatus:</span>
                <span className="font-black text-emerald-700 text-sm">{targetNewStatus}</span>
              </div>
            </div>

            {/* Selector to change target status if desired */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 block">Seleccionar Estatus de Destino:</label>
              <select
                value={targetNewStatus}
                onChange={e => setTargetNewStatus(e.target.value as OrderStatus)}
                className={`w-full border text-xs font-black rounded-xl p-3 focus:ring-2 focus:ring-emerald-500 outline-hidden transition-all ${
                  targetNewStatus === 'Pendiente de Entrega'
                    ? 'bg-amber-400 text-slate-950 border-amber-500 ring-2 ring-amber-400/40 shadow-sm'
                    : targetNewStatus === 'No Aceptado'
                    ? 'bg-rose-50 border-rose-300 text-rose-900 ring-2 ring-rose-400/30'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              >
                {ALL_STATUSES.map(st => (
                  <option key={st} value={st} className="bg-white text-slate-900 font-medium">
                    {st === 'Pendiente de Entrega' ? '📦 Pendiente de Entrega (Cobro Activo)' : st === 'No Aceptado' ? '❌ No Aceptado' : st}
                  </option>
                ))}
              </select>
            </div>

            {/* PREVISUALIZACIÓN DE CUÁNTO COBRAR AL SELECCIONAR PENDIENTE DE ENTREGA */}
            {targetNewStatus === 'Pendiente de Entrega' && (() => {
              const partsSub = (statusModalOrder.budget?.parts || []).reduce((s, p) => s + (p.quantity || 1) * (p.estimatedUnitPrice || 0), 0);
              const labor = statusModalOrder.budget?.laborCost || 0;
              const subtotal = labor + partsSub;
              const taxRate = statusModalOrder.budget?.taxRate !== undefined ? statusModalOrder.budget.taxRate : 0;
              const hasTax = taxRate > 0;
              const tax = subtotal * taxRate;
              const grandTotal = statusModalOrder.budget?.grandTotal !== undefined && statusModalOrder.budget.grandTotal > 0
                ? statusModalOrder.budget.grandTotal
                : (subtotal > 0 ? subtotal + tax : statusModalOrder.collectedAmount || 0);

              return (
                <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-slate-950 p-3.5 rounded-2xl border border-amber-600 shadow-sm space-y-1.5 animate-in zoom-in-95">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <DollarSign className="w-5 h-5 text-slate-950 shrink-0" />
                      <span className="font-black text-xs uppercase tracking-wider">
                        {hasTax ? 'Monto a Cobrar (IVA Incluido):' : 'Monto a Cobrar:'}
                      </span>
                    </div>
                    <span className="font-black text-lg text-slate-950 bg-white/90 px-3 py-1 rounded-xl border border-amber-600/30">
                      ${grandTotal.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
                    </span>
                  </div>
                  <p className="text-[11px] font-bold text-slate-900 px-1">
                    Cobra este importe total autorizado al cliente al entregar el equipo reparado.
                  </p>
                </div>
              );
            })()}

            {/* Optional Note / Observaciones */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                <MessageSquareText className="w-3.5 h-3.5 text-slate-400" />
                <span>Observación o Nota de Campo (Opcional):</span>
              </label>
              <textarea
                rows={3}
                value={statusNote}
                onChange={e => setStatusNote(e.target.value)}
                placeholder="Ej. Llegué a las instalaciones del cliente e inicié revisión del equipo / Reparación concluida satisfactoriamente."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-900 font-medium focus:ring-2 focus:ring-emerald-500 outline-hidden resize-none"
              />
            </div>

            {/* Broadcast Notice Alert */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start space-x-3 text-xs text-emerald-900">
              <Radio className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 animate-pulse" />
              <div className="space-y-0.5">
                <span className="font-bold block">Notificación Multirrol Instantánea</span>
                <p className="text-[11px] text-emerald-800">
                  Al confirmar, se actualizará el estatus en tiempo real en la base de datos y se notificará automáticamente al <strong>Administrador</strong>, <strong>Oficina</strong>, y al <strong>Cliente</strong>.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 pt-2">
              <button
                type="button"
                onClick={() => setStatusModalOrder(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleConfirmStatusChange}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-2 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Confirmar y Notificar a Todos</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* DIAGNOSTIC MODAL */}
      {diagOrder && (
        <InspectionDiagnosticsModal
          order={orders.find(o => o.id === diagOrder.id) || diagOrder}
          isOpen={!!diagOrder}
          onClose={() => setDiagOrder(null)}
        />
      )}

      {/* EXECUTION & CLOSE MODAL */}
      {execOrder && (
        <ExecutionAndCloseModal
          order={orders.find(o => o.id === execOrder.id) || execOrder}
          isOpen={!!execOrder}
          onClose={() => setExecOrder(null)}
        />
      )}

      {/* FULL-SIZE PHOTO PREVIEW MODAL */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute -top-12 right-0 bg-white/20 hover:bg-white/40 text-white p-2 rounded-full transition-colors cursor-pointer"
              title="Cerrar vista previa"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={previewPhoto}
              alt="Evidencia fotográfica"
              className="max-h-[80vh] max-w-full rounded-2xl object-contain shadow-2xl border border-white/20"
            />
          </div>
        </div>
      )}

    </div>
  );
};
