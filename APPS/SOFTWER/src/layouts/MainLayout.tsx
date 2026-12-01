import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  History,
  LayoutDashboard,
  LogOut,
  Package,
  Printer,
  Smartphone,
  Ticket,
  Users,
  Utensils,
  Wifi,
  WifiOff,
  Bell,
  RefreshCw,
  Wallet,
  FileSpreadsheet,
  Banknote,
  Settings2,
  Database,
  Heart,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Radio,
  Clock,
  Building2,
  RotateCcw,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useSyncStore } from '../store/syncStore';
import { useSettingsStore } from '../store/settingsStore';
import { usePermissionsStore } from '../store/permissionsStore';
import { useDashboardStore } from '../store/dashboardStore';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { triggerGlobalRefresh, useRealtimeSync } from '../hooks/useRealtimeSync';
import api from '../services/api';

export default function MainLayout() {
  const { user, shift, counterNumber, logout } = useAuthStore();
  const { queue } = useSyncStore();
  const { defaultPrinter } = useSettingsStore();
  const { hasPermission } = usePermissionsStore();
  const { socketConnected, isLoading: isGlobalSyncing, initializeRealtime, cleanupRealtime } = useDashboardStore();

  const location = useLocation();
  const navigate = useNavigate();

  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showNotifications, setShowNotifications] = useState(false);
  const [templeData, setTempleData] = useState<any>(null);
  const [dynamicSections, setDynamicSections] = useState<string[]>([]);
  const [hasOpenShift, setHasOpenShift] = useState<boolean | null>(null);
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);

  // Collapsible Sidebar States (desktop icon-rail + mobile drawer)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tirtha_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useKeyboardShortcuts();

  useEffect(() => {
    initializeRealtime();
    return () => cleanupRealtime();
  }, [initializeRealtime, cleanupRealtime]);

  const toggleDesktopSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('tirtha_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  };

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setIsMobileSidebarOpen(false);
  }, [location.pathname]);

  const handleGlobalRefresh = () => {
    setIsManualRefreshing(true);
    triggerGlobalRefresh();
    setTimeout(() => setIsManualRefreshing(false), 600);
  };

  const handleLogout = async () => {
    if (user?.role === 'Counter') {
      try {
        const res = await api.get('/shifts/current');
        if (res.data.success && res.data.data?.status === 'Open') {
          alert('You must submit your closing report before logging out.');
          navigate('/shift');
          return;
        }
      } catch (err) {
        console.error('Failed to check shift status during logout:', err);
      }
    }
    logout();
  };

  useEffect(() => {
    const checkShift = async () => {
      if (user?.role === 'Counter') {
        try {
          const res = await api.get('/shifts/current');
          if (res.data.success && res.data.data?.status === 'Open') {
            setHasOpenShift(true);
          } else {
            setHasOpenShift(false);
            if (location.pathname !== '/shift') {
              navigate('/shift');
            }
          }
        } catch (err) {
          console.error('Failed to check shift:', err);
          setHasOpenShift(false);
          if (location.pathname !== '/shift') navigate('/shift');
        }
      } else {
        setHasOpenShift(true);
      }
    };
    checkShift();

    const handleShiftUpdate = () => checkShift();
    window.addEventListener('shiftUpdated', handleShiftUpdate);
    return () => window.removeEventListener('shiftUpdated', handleShiftUpdate);
  }, [user, location.pathname, navigate]);

  const fetchCoreAndSections = useCallback(() => {
    api
      .get('/temple/core-data')
      .then((res) => {
        if (res.data?.success && res.data?.data) setTempleData(res.data.data);
      })
      .catch(console.error);

    api
      .get('/ticket-categories')
      .then((res) => {
        if (res.data?.success && res.data?.data) {
          const sections = Array.from(new Set(res.data.data.map((t: any) => t.sectionName)));
          setDynamicSections(sections as string[]);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchCoreAndSections();
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [fetchCoreAndSections]);

  // Keep dynamic sections & temple branding live via Socket.IO + Refresh button
  useRealtimeSync(fetchCoreAndSections, ['pricing', 'temple']);

  const counterNav = useMemo(() => {
    return [
      { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, perm: 'Dashboard' },
      { name: 'Counter POS', path: '/entry', icon: Ticket, perm: 'Tickets' },
      { name: 'Offline Cash Desk', path: '/offline-cash', icon: Banknote, perm: 'Tickets' },
      { name: 'Poojas & Sevas', path: '/pooja', icon: Calendar, perm: 'Poojas' },
      { name: 'Hall Bookings', path: '/function-bookings', icon: Building2, perm: 'Tickets' },
      { name: 'Donations', path: '/donations', icon: Heart, perm: 'Donations' },
      { name: 'QR Scanner', path: '/scanner', icon: Smartphone, perm: 'Tickets' },
      { name: 'Shift & Cash', path: '/shift', icon: Wallet, perm: 'Tickets' },
      { name: 'Printer & Tickets', path: '/settings/printer', icon: Printer, perm: 'Tickets' },
    ];
  }, []);

  const accountantNav = [
    { name: 'Financial Dashboard', path: '/dashboard', icon: LayoutDashboard, perm: 'Dashboard' },
    { name: 'Refunds & Ledger', path: '/refunds', icon: RotateCcw, perm: 'Reports' },
    { name: 'Function Bookings', path: '/function-bookings', icon: Building2, perm: 'Dashboard' },
    { name: 'Offline Cash Desk', path: '/offline-cash', icon: Banknote, perm: 'Reports' },
    { name: 'Staff Attendance', path: '/attendance', icon: Clock, perm: 'Dashboard' },
    { name: 'Ledgers & Expenses', path: '/expenses', icon: Wallet, perm: 'Reports' },
    { name: 'Transactions', path: '/transactions', icon: History, perm: 'Reports' },
    { name: 'Reports', path: '/reports', icon: BarChart3, perm: 'Reports' },
    { name: 'Shift Audits', path: '/reports/closing', icon: FileSpreadsheet, perm: 'Reports' },
    { name: 'Ticket Design & Printer', path: '/settings/printer', icon: Printer, perm: 'Settings' },
    { name: 'Inventory', path: '/inventory', icon: Package, perm: 'Inventory' },
    { name: 'Financial Settings', path: '/accountant-settings', icon: Banknote, perm: 'Settings' },
  ];

  const adminNav = [
    { name: 'Admin Console', path: '/dashboard', icon: LayoutDashboard, perm: 'Dashboard' },
    { name: 'Refunds & Ledger', path: '/refunds', icon: RotateCcw, perm: 'Reports' },
    { name: 'Function Bookings', path: '/function-bookings', icon: Building2, perm: 'Dashboard' },
    { name: 'Offline Cash Desk', path: '/offline-cash', icon: Banknote, perm: 'Reports' },
    { name: 'Ledgers & Expenses', path: '/expenses', icon: Wallet, perm: 'Reports' },
    { name: 'Transactions', path: '/transactions', icon: History, perm: 'Reports' },
    { name: 'Reports', path: '/reports', icon: BarChart3, perm: 'Reports' },
    { name: 'Pricing & Tickets', path: '/pricing', icon: Ticket, perm: 'Settings' },
    { name: 'Ticket Design & Printer', path: '/settings/printer', icon: Printer, perm: 'Settings' },
    { name: 'Master Data', path: '/masters', icon: Database, perm: 'Settings' },
    { name: 'Staff Management', path: '/staff', icon: Users, perm: 'Settings' },
    { name: 'Advanced Settings', path: '/admin-settings', icon: Settings2, perm: 'Settings' },
  ];

  const getNavItems = () => {
    switch (user?.role) {
      case 'Admin':
        return adminNav;
      case 'Accountant':
        return accountantNav;
      case 'Counter':
      default:
        return counterNav;
    }
  };

  const navItems = useMemo(() => {
    let aclRole = 'Counter Staff';
    if (user?.role === 'Admin') aclRole = 'Temple Admin';
    if (user?.role === 'Accountant') aclRole = 'Accountant';
    return getNavItems().filter((item) => hasPermission(aclRole, item.perm));
  }, [user, hasPermission, counterNav]);

  const roleSectionTitle =
    user?.role === 'Admin'
      ? 'Temple Admin'
      : user?.role === 'Accountant'
      ? 'Accounting'
      : 'Counter POS';

  const currentNavItem = useMemo(() => {
    const matched = navItems.find((item) =>
      item.path === '/dashboard'
        ? location.pathname === '/dashboard'
        : location.pathname.startsWith(item.path)
    );
    if (matched) return matched.name;
    if (location.pathname.startsWith('/sync')) return 'Sync Queue';
    return roleSectionTitle;
  }, [navItems, location.pathname, roleSectionTitle]);

  const sidebarContent = (collapsed: boolean, mobile: boolean) => (
    <div className="flex flex-col h-full">
      {/* Compact Brand Header aligned to Header h-13 */}
      <div className={`h-13 flex items-center ${collapsed && !mobile ? 'justify-center px-2' : 'justify-between px-3'} border-b border-[#C69A45]/25 shrink-0 bg-[#49332C]/35`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-8 px-1.5 rounded-lg bg-[#FAF7EF] border border-[#C69A45]/60 flex items-center justify-center shrink-0 shadow-xs">
            <img src="/tirtha-logo.png" alt="TIRTHA" className="h-5.5 w-auto object-contain" />
          </div>
          {(!collapsed || mobile) && (
            <div className="min-w-0">
              <div className="text-xs font-bold tracking-[0.14em] text-[#FAF7EF] leading-tight">TIRTHA</div>
              <div className="text-[10px] font-medium text-[#C69A45] truncate max-w-[125px] leading-tight">
                {templeData?.name || 'Temple System'}
              </div>
            </div>
          )}
        </div>

        {mobile ? (
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(false)}
            className="p-1.5 rounded-lg text-[#FAF7EF]/80 hover:bg-[#FFFFFF]/10 hover:text-[#FFFFFF]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={toggleDesktopSidebar}
              className="hidden lg:flex p-1.5 rounded-lg text-[#C69A45] hover:bg-[#FFFFFF]/10 hover:text-[#FAF7EF] transition-colors cursor-pointer"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed on desktop */}
      {collapsed && !mobile && (
        <div className="hidden lg:flex justify-center pt-2">
          <button
            type="button"
            onClick={toggleDesktopSidebar}
            className="p-1.5 rounded-lg text-[#C69A45] hover:bg-[#FFFFFF]/10 hover:text-[#FAF7EF] transition-colors cursor-pointer"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto py-3 px-2">
        {(!collapsed || mobile) && (
          <div className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-[#C69A45]/90">
            {roleSectionTitle}
          </div>
        )}
        <nav className="space-y-1">
          {hasOpenShift === false && user?.role === 'Counter' ? (
            <div className="px-3 py-2 text-xs font-medium text-[#49332C] bg-[#FAF7EF] border border-[#C69A45] rounded-lg shadow-xs">
              <Wallet className="inline-block mr-1.5 w-4 h-4 text-[#652D27]" />
              {(!collapsed || mobile) && 'Please start shift'}
            </div>
          ) : (
            navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                (location.pathname.startsWith(item.path) && item.path !== '/dashboard') ||
                (item.path === '/dashboard' && location.pathname === '/dashboard');

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  title={collapsed && !mobile ? item.name : undefined}
                  className={`flex items-center ${
                    collapsed && !mobile ? 'justify-center px-2 py-2' : 'px-3 py-2'
                  } text-[13px] rounded-lg transition-all border-l-[3px] ${
                    isActive
                      ? 'bg-[#FAF7EF] text-[#652D27] font-bold border-[#C69A45] shadow-sm'
                      : 'text-[#FAF7EF]/85 hover:bg-[#FFFFFF]/10 hover:text-[#FFFFFF] border-transparent font-medium'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${collapsed && !mobile ? '' : 'mr-2.5'} ${isActive ? 'text-[#652D27]' : 'text-[#C69A45]'}`} />
                  {(!collapsed || mobile) && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })
          )}
        </nav>
      </div>

      {/* Bottom End Session */}
      <div className="p-2.5 border-t border-[#C69A45]/25 bg-[#49332C]/45">
        <button
          onClick={handleLogout}
          title={collapsed && !mobile ? 'End Session' : undefined}
          className={`flex items-center justify-center w-full ${
            collapsed && !mobile ? 'px-2 py-2' : 'px-3 py-2'
          } text-xs font-semibold text-[#FAF7EF] bg-[#FFFFFF]/10 hover:bg-[#C69A45] hover:text-[#49332C] border border-[#C69A45]/40 rounded-lg transition-all cursor-pointer`}
        >
          <LogOut className={`h-4 w-4 shrink-0 ${collapsed && !mobile ? '' : 'mr-2'}`} />
          {(!collapsed || mobile) && 'End Session'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-[#FAF7EF] dark:bg-[#2B1815] overflow-hidden text-[#49332C] dark:text-[#FAF7EF]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-[#652D27] text-[#FAF7EF] border-r border-[#C69A45]/30 shadow-lg shrink-0 transition-all duration-200 ${
          isSidebarCollapsed ? 'w-16' : 'w-56'
        }`}
      >
        {sidebarContent(isSidebarCollapsed, false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer Sidebar */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#2B1815]/60 backdrop-blur-xs"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className="relative z-10 w-60 max-w-[80vw] bg-[#652D27] text-[#FAF7EF] border-r border-[#C69A45]/30 shadow-2xl h-full animate-in slide-in-from-left duration-200">
            {sidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        {/* Compact Unified Header */}
        <header className="h-13 bg-[#FFFFFF] dark:bg-[#361E1A] border-b border-[#EDE2CF] dark:border-[#C69A45]/25 flex items-center justify-between px-3 sm:px-5 shadow-xs shrink-0 z-10 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:border-[#C69A45]"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <h1 className="text-sm sm:text-base font-bold text-[#49332C] dark:text-[#FAF7EF] tracking-tight truncate">
              {currentNavItem}
            </h1>

            <div className="hidden md:flex items-center gap-1.5">
              {user?.role === 'Counter' ? (
                <>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C69A45]" />
                    {shift}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FAF7EF] text-[#49332C] border border-[#EDE2CF]">
                    {counterNumber}
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C69A45]" />
                  {user?.role} Mode
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Refresh Button */}
            <button
              type="button"
              onClick={handleGlobalRefresh}
              className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF] hover:bg-[#49332C] border border-[#C69A45]/40 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
              title="Refresh active screen and live math"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#C69A45] ${isManualRefreshing || isGlobalSyncing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            {/* Live Status Strip */}
            <div className="flex items-center gap-2 bg-[#FAF7EF] dark:bg-[#2B1815] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg px-2.5 py-1">
              <div
                className="flex items-center gap-1 text-[11px] font-bold text-[#652D27] dark:text-[#C69A45]"
                title={socketConnected ? 'Real-time Socket Connected' : 'Socket Connecting...'}
              >
                <Radio className={`h-3.5 w-3.5 ${socketConnected ? 'text-[#C69A45] animate-pulse' : 'text-[#49332C]/40'}`} />
                <span className="hidden xl:inline">{socketConnected ? 'Live' : 'Sync'}</span>
              </div>

              <span className="h-3.5 w-px bg-[#EDE2CF]" />

              <Link to="/sync" className="relative p-0.5 rounded hover:bg-[#EDE2CF]/50" title="Sync Queue">
                <Database className={`h-3.5 w-3.5 ${queue.length > 0 ? 'text-[#652D27]' : 'text-[#49332C]/65'}`} />
                {queue.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 bg-[#652D27] text-[#FAF7EF] text-[9px] font-bold rounded-full flex items-center justify-center">
                    {queue.length}
                  </span>
                )}
              </Link>

              <span className="hidden sm:inline-block h-3.5 w-px bg-[#EDE2CF]" />

              <div className="hidden sm:flex items-center" title={defaultPrinter ? `Printer: ${defaultPrinter}` : 'No Printer Configured'}>
                <Printer className={`h-3.5 w-3.5 ${defaultPrinter ? 'text-[#652D27]' : 'text-[#49332C]/60'}`} />
              </div>

              <span className="h-3.5 w-px bg-[#EDE2CF]" />

              <div title={isOnline ? 'Online' : 'Offline'}>
                {isOnline ? <Wifi className="h-3.5 w-3.5 text-[#C69A45]" /> : <WifiOff className="h-3.5 w-3.5 text-[#652D27] animate-pulse" />}
              </div>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="h-8 w-8 flex items-center justify-center text-[#49332C] dark:text-[#FAF7EF] bg-[#FAF7EF] dark:bg-[#2B1815] border border-[#EDE2CF] dark:border-[#C69A45]/30 hover:border-[#C69A45] rounded-lg transition-colors cursor-pointer"
                title="Notifications"
              >
                <Bell className="h-3.5 w-3.5" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 z-50 overflow-hidden animate-in fade-in zoom-in-95">
                  <div className="px-3.5 py-2.5 bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] font-bold text-xs text-[#652D27] dark:text-[#FAF7EF]">
                    Notifications
                  </div>
                  <div className="p-6 text-center text-[#49332C]/70 dark:text-[#FAF7EF]/70">
                    <Bell className="h-6 w-6 mx-auto mb-2 opacity-30 text-[#C69A45]" />
                    <p className="text-xs font-medium">No new notifications</p>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Chip */}
            <div className="flex items-center gap-2 bg-[#FAF7EF] dark:bg-[#2B1815] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg pl-1 pr-2.5 py-1">
              <div className="h-6 w-6 rounded-md bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/50 flex items-center justify-center font-bold text-[11px]">
                {user?.name.charAt(0)}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-[11px] font-bold text-[#49332C] dark:text-[#FAF7EF]">{user?.name}</div>
                <div className="text-[9px] font-semibold text-[#C69A45] uppercase tracking-wider">{user?.role}</div>
              </div>
            </div>
          </div>
        </header>

        {/* Compact Responsive Workspace Area */}
        {location.pathname.startsWith('/entry') ||
        location.pathname.startsWith('/pos') ||
        location.pathname.startsWith('/darshan') ||
        location.pathname.startsWith('/laddu') ? (
          <main className="flex-1 overflow-hidden bg-[#FAF7EF] dark:bg-[#2B1815] p-2 sm:p-2.5 flex flex-col min-w-0 min-h-0">
            <div className="w-full flex-1 flex flex-col min-h-0 min-w-0">
              <Outlet />
            </div>
          </main>
        ) : (
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-[#FAF7EF] dark:bg-[#2B1815] p-3 sm:p-4 lg:p-5">
            <div className="max-w-7xl mx-auto">
              <Outlet />
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
