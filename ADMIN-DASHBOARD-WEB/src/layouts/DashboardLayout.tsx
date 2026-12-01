import { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, Navigate, Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { NetworkStatusBanner } from '../components/common/NetworkStatusBanner';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  TrendingUp,
  Users,
  FileText,
  Bell,
  LifeBuoy,
  Settings,
  Search,
  ChevronDown,
  Smartphone,
  Paintbrush,
  HeartHandshake,
  Package,
  Briefcase,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  UserCheck,
  Ticket,
  LogOut,
  Activity,
  Megaphone,
} from 'lucide-react';

const Sidebar = ({
  collapsed,
  mobileOpen,
  onCloseMobile,
  unreadCount,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadCount: number;
}) => {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const mainNav = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Sanctuary Management', path: '/temples', icon: Building2 },
    { name: 'Devotees (App Users)', path: '/devotees', icon: Users },
    { name: 'Announcements (Live Web)', path: '/announcements', icon: Megaphone },
    { name: 'Push Notifications (FCM)', path: '/notifications', icon: Bell, badge: unreadCount > 0 ? unreadCount : undefined },
    { name: 'App Management', path: '/apps', icon: Smartphone },
    { name: 'White Label & Branding', path: '/white-label', icon: Paintbrush },
    { name: 'Subscriptions', path: '/subscriptions', icon: CreditCard },
    { name: 'Revenue Analytics', path: '/revenue', icon: TrendingUp },
    { name: 'Platform Reports', path: '/reports', icon: FileText },
  ];

  const bottomNav = [
    { name: 'Helpdesk & Support', path: '/support', icon: LifeBuoy },
  ];

  const NavItem = ({ item }: { item: any }) => (
    <NavLink
      to={item.path}
      onClick={onCloseMobile}
      title={collapsed ? item.name : undefined}
      className={({ isActive }) =>
        `flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-3.5'} py-2.5 rounded-xl text-sm transition-all border-l-4 ${isActive
          ? 'bg-[#FAF7EF] text-[#652D27] font-bold border-[#C69A45] shadow-sm'
          : 'text-[#FAF7EF]/85 hover:bg-[#FFFFFF]/10 hover:text-[#FFFFFF] border-transparent font-medium'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <div className="flex items-center gap-3 min-w-0">
            <item.icon size={18} className={isActive ? 'text-[#652D27] shrink-0' : 'text-[#C69A45] shrink-0'} />
            {!collapsed && <span className="truncate">{item.name}</span>}
          </div>
          {!collapsed && item.badge !== undefined && (
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold ${isActive ? 'bg-[#652D27] text-[#FAF7EF]' : 'bg-[#FFFFFF]/15 text-[#FAF7EF]'
                }`}
            >
              {item.badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={onCloseMobile} />
      )}
      <aside
        className={`${collapsed ? 'w-[72px]' : 'w-[250px]'
          } h-screen bg-[#652D27] text-[#FAF7EF] border-r border-[#C69A45]/30 flex flex-col fixed left-0 top-0 z-40 shadow-xl transition-all duration-200 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
      >
        {/* Brand Header */}
        <div className={`h-16 flex items-center ${collapsed ? 'justify-center px-0' : 'px-4 justify-between'} border-b border-[#C69A45]/30 bg-[#49332C]/50 shrink-0 transition-all`}>
          <div className={`flex items-center ${collapsed ? 'justify-center w-full' : 'gap-3 min-w-0'}`}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FAF7EF] to-[#EDE2CF] border border-[#C69A45] flex items-center justify-center shrink-0 shadow-sm overflow-hidden p-1 transition-transform hover:scale-105">
              <img src="/tirtha-logo.png" alt="TIRTHA" className="w-full h-full object-contain" />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex flex-col justify-center">
                <span className="text-sm font-black tracking-[0.16em] text-[#FAF7EF] leading-tight">
                  TIRTHA
                </span>
                <span className="inline-flex items-center text-[9px] font-bold text-[#C69A45] tracking-widest uppercase mt-0.5 leading-none px-1.5 py-0.5 rounded bg-[#C69A45]/15 border border-[#C69A45]/30 w-fit">
                  {user?.role?.name || 'SUPER ADMIN'}
                </span>
              </div>
            )}
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#FAF7EF]/80 hover:text-[#FFFFFF] hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto py-3.5 px-2.5 flex flex-col gap-4 custom-scrollbar">
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 text-[10px] font-bold text-[#C69A45] uppercase tracking-[0.16em] mb-2 opacity-90">
                Platform Navigation
              </p>
            )}
            {mainNav.map((item) => (
              <NavItem key={item.name} item={item} />
            ))}
          </div>

          <div className="space-y-1 mt-auto pt-3 border-t border-[#C69A45]/20">
            {bottomNav.map((item) => (
              <NavItem key={item.name} item={item} />
            ))}
            <button
              onClick={logout}
              title={collapsed ? 'Sign Out' : undefined}
              className={`w-full flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                } py-2.5 rounded-xl text-sm font-bold text-red-200 hover:bg-red-900/40 hover:text-white transition-all cursor-pointer mt-2 border border-red-500/20`}
            >
              <LogOut size={18} className="text-red-400 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

const Header = ({
  collapsed,
  onToggleCollapse,
  onOpenMobile,
  unreadCount,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  unreadCount: number;
}) => {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
  };

  const roleName = user?.role?.name || 'Super Admin';
  const initials =
    ((user?.firstName?.[0] || 'A') + (user?.lastName?.[0] || 'D')).toUpperCase();

  return (
    <header className="h-16 bg-[#FFFFFF] border-b border-[#EDE2CF] flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30 shadow-xs">
      {/* Left Section: Sidebar Toggle + Global Search + Sanctuary Badge */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          onClick={onOpenMobile}
          className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] hover:bg-[#FAF0DB] hover:border-[#C69A45] transition-all"
          title="Open Menu"
        >
          <Menu size={18} />
        </button>

        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex w-9 h-9 items-center justify-center rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] hover:bg-[#FAF0DB] hover:border-[#C69A45] transition-all cursor-pointer"
          title={collapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>

        {/* Clean Global Search Bar */}
        <div className="relative w-full max-w-sm hidden sm:block">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#C69A45]" />
          <input
            type="text"
            placeholder="Search sanctuaries, devotees, subscriptions..."
            className="w-full h-9 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl pl-9 pr-9 text-xs text-[#49332C] focus:bg-[#FFFFFF] focus:outline-none focus:border-[#652D27] focus:ring-1 focus:ring-[#652D27]/15 transition-all placeholder:text-[#49332C]/50"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-[#49332C]/50 bg-[#FFFFFF] border border-[#EDE2CF] px-1.5 py-0.5 rounded shadow-2xs">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right Section: Clean Notifications + Executive Profile */}
      <div className="flex items-center gap-3">
        {/* Notifications Button */}
        <Link
          to="/notifications"
          className="w-9 h-9 flex items-center justify-center rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] hover:bg-[#FAF0DB] hover:border-[#C69A45] transition-all relative cursor-pointer"
          title="Push Notifications"
        >
          <Bell size={17} />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-[#9E2A2B] text-[#FAF7EF] text-[10px] font-bold rounded-full flex items-center justify-center border border-[#FFFFFF]">
              {unreadCount}
            </span>
          )}
        </Link>

        {/* Executive Profile Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2.5 bg-[#FAF7EF] border border-[#EDE2CF] hover:border-[#C69A45] hover:bg-[#FAF0DB]/40 rounded-xl pl-1.5 pr-3 py-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <div className="relative">
              <div className="w-8 h-8 rounded-lg bg-[#652D27] text-[#FAF7EF] flex items-center justify-center font-extrabold text-xs border border-[#C69A45]/40 shadow-xs">
                {initials}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" title="Online" />
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-bold text-[#49332C] leading-none">
                {user?.firstName} {user?.lastName || ''}
              </p>
              <p className="text-[10px] font-semibold text-[#C69A45] tracking-wide mt-0.5">
                {roleName}
              </p>
            </div>
            <ChevronDown
              size={14}
              className={`text-[#49332C]/60 transition-transform duration-150 ${
                dropdownOpen ? 'rotate-180 text-[#652D27]' : ''
              }`}
            />
          </button>

          {/* Polished Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
              {/* User Info Header */}
              <div className="p-3.5 bg-[#FAF7EF] border-b border-[#EDE2CF]">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-[#652D27] text-[#FAF7EF] flex items-center justify-center font-extrabold text-xs border border-[#C69A45]/50 shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#49332C] truncate">
                      {user?.firstName} {user?.lastName || ''}
                    </p>
                    <p className="text-[11px] text-[#49332C]/70 truncate">
                      {user?.email || 'admin@tirtha.live'}
                    </p>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className="inline-block text-[10px] font-bold text-[#652D27] bg-[#FAF0DB] border border-[#C69A45]/40 px-2 py-0.5 rounded">
                    {roleName.toUpperCase()}
                  </span>
                </div>
              </div>

              {/* Menu Actions */}
              <div className="p-1.5 text-xs text-[#49332C]">
                <Link
                  to="/account"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#FAF7EF] hover:text-[#652D27] font-medium transition-colors"
                >
                  <UserCheck size={15} className="text-[#C69A45]" />
                  <span>My Profile & Security</span>
                </Link>

                <Link
                  to="/settings"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#FAF7EF] hover:text-[#652D27] font-medium transition-colors"
                >
                  <Settings size={15} className="text-[#C69A45]" />
                  <span>Platform Settings</span>
                </Link>

                <Link
                  to="/support"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[#FAF7EF] hover:text-[#652D27] font-medium transition-colors"
                >
                  <Activity size={15} className="text-[#C69A45]" />
                  <span>System Diagnostics</span>
                </Link>
              </div>

              {/* Sign Out Button */}
              <div className="p-1.5 border-t border-[#EDE2CF] bg-[#FAF7EF]/40">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-[#9E2A2B] hover:bg-[#FDECEA] transition-colors cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Sign Out of Dashboard</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export const DashboardLayout = () => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifications = [] } = useQuery({
    queryKey: ['system-notifications-mini'],
    queryFn: async () => {
      const res = await api.get('/system/notifications');
      return res.data.data || [];
    },
    enabled: isAuthenticated,
  });

  if (!isAuthenticated) {
    return <Navigate to="/splash" replace />;
  }

  const unreadCount = notifications.filter((n: any) => !n.isRead).length;

  return (
    <div className="h-screen w-screen bg-[#FAF7EF] text-[#49332C] flex font-sans overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        unreadCount={unreadCount}
      />
      <div
        className={`flex-1 flex flex-col h-screen min-w-0 overflow-hidden transition-all duration-200 ${collapsed ? 'lg:ml-[72px]' : 'lg:ml-[250px]'
          }`}
      >
        <Header
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          onOpenMobile={() => setMobileOpen(true)}
          unreadCount={unreadCount}
        />
        <NetworkStatusBanner />
        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-4 md:p-6 custom-scrollbar">
          <div className="max-w-7xl mx-auto min-w-0">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
