import React, { useState, useEffect, useCallback } from 'react';
import {
  IndianRupee,
  Users,
  Ticket,
  Clock,
  AlertCircle,
  Printer,
  Wifi,
  WifiOff,
  Activity,
  Bell,
  RefreshCw,
  Heart,
  Download,
} from 'lucide-react';
import { useDashboardStore } from '../../store/dashboardStore';
import { triggerGlobalRefresh } from '../../hooks/useRealtimeSync';
import { exportToCSV } from '../../utils/exportUtils';
import FinancialBreakdownSection from '../../components/dashboard/FinancialBreakdownSection';
import api from '../../services/api';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  Legend,
} from 'recharts';

export default function AdminDashboard() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lowStockItems, setLowStockItems] = useState<any[]>([]);
  const { stats, isLoading, lastUpdated, fetchStats, initializeRealtime, cleanupRealtime } = useDashboardStore();

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await api.get('/inventory', { params: { limit: 100 } });
      if (res.data?.success && Array.isArray(res.data.data)) {
        const low = res.data.data.filter(
          (item: any) => (item.stock ?? item.quantity ?? 0) <= (item.minStock ?? item.minThreshold ?? 10)
        );
        setLowStockItems(low);
      }
    } catch {
      setLowStockItems([]);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    initializeRealtime();
    fetchAlerts();

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      cleanupRealtime();
    };
  }, [fetchAlerts]);

  const topCards = [
    { label: "Today's Revenue", value: isLoading ? '...' : `₹${(stats.todaysRevenue || 0).toLocaleString('en-IN')}`, icon: IndianRupee },
    { label: "Today's Visitors", value: isLoading ? '...' : (stats.todaysVisitors || 0).toLocaleString('en-IN'), icon: Users },
    ...(stats.dynamicSectionsData
      ? Object.keys(stats.dynamicSectionsData).map((sec) => ({
          label: sec,
          value: isLoading ? '...' : stats.dynamicSectionsData![sec].count.toLocaleString('en-IN'),
          icon: Ticket,
        }))
      : []),
    { label: 'Donations', value: isLoading ? '...' : `₹${(stats.donationRevenue || 0).toLocaleString('en-IN')}`, icon: Heart },
    { label: 'Pending Poojas', value: isLoading ? '...' : String(stats.pendingPoojas || 0), icon: Clock },
    { label: 'Cash Today', value: isLoading ? '...' : `₹${(stats.cashCollection || 0).toLocaleString('en-IN')}`, icon: IndianRupee },
    { label: 'Online Today', value: isLoading ? '...' : `₹${(stats.onlineCollection || 0).toLocaleString('en-IN')}`, icon: IndianRupee },
    { label: 'Laddus Sold', value: isLoading ? '...' : (stats.laddusSold || 0).toLocaleString('en-IN'), icon: Users },
    { label: 'Printer', value: 'Ready', icon: Printer },
    { label: 'Network', value: isOnline ? 'Online' : 'Offline', icon: isOnline ? Wifi : WifiOff },
  ];

  const revenueData = stats.hourlyData || [];
  const moduleRevenueData = (stats.moduleRevenueData || []).filter((m) => m.value > 0);
  const weeklyData = (stats.weeklyRevenue || []).map((w) => ({
    name: w._id,
    Revenue: w.amount,
  }));

  const handleExport = () => {
    exportToCSV(`tirtha-admin-summary-${new Date().toISOString().slice(0, 10)}`, [
      {
        TodaysRevenue: stats.todaysRevenue,
        TodaysVisitors: stats.todaysVisitors,
        LaddusSold: stats.laddusSold,
        DonationRevenue: stats.donationRevenue,
        CashCollection: stats.cashCollection,
        OnlineCollection: stats.onlineCollection,
        MonthlyRevenue: stats.monthlyRevenue,
      },
    ]);
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 pb-6 space-y-4">
      <div className="rounded-xl bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/40 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#C69A45]">
            <Activity className="h-3 w-3" /> Live Socket Telemetry {lastUpdated ? `• Synced ${lastUpdated.toLocaleTimeString()}` : ''}
          </span>
          <h2 className="text-lg font-bold text-[#FAF7EF] mt-0.5">Temple Admin Console</h2>
          <p className="text-[#FAF7EF]/80 text-xs">Real-time database metrics, ticket counts, and module performance.</p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => {
              fetchStats();
              fetchAlerts();
              triggerGlobalRefresh();
            }}
            className="px-3 py-1.5 bg-[#FFFFFF]/10 text-[#FAF7EF] hover:bg-[#FFFFFF]/20 border border-[#C69A45]/40 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button
            onClick={handleExport}
            className="px-3.5 py-1.5 bg-[#C69A45] text-[#49332C] hover:bg-[#FAF7EF] rounded-lg text-xs font-bold transition shadow-xs inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {topCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div key={idx} className="bg-[#FFFFFF] rounded-xl p-3 border border-[#EDE2CF] border-t-2 border-t-[#C69A45] shadow-xs flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] shrink-0">
                <Icon className="h-4 w-4 text-[#652D27]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-[#49332C]/70 uppercase tracking-wide truncate">{card.label}</p>
                <h3 className="text-base font-black text-[#49332C] truncate">{card.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Comprehensive Multi-Category Financial Breakdown (Tickets, Poojas, Functions, Expenses) */}
      <FinancialBreakdownSection variant="admin" />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#EDE2CF] p-5">
          <h3 className="text-sm font-bold text-[#49332C] mb-3">Today's Revenue Trend (Hourly)</h3>
          <div className="h-64 w-full">
            {revenueData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#49332C]/60">
                No hourly collection records for today yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#652D27" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#652D27" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE2CF" />
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#49332C', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#49332C', fontSize: 11 }} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']} />
                  <Area type="monotone" dataKey="amount" stroke="#652D27" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#EDE2CF] p-5">
          <h3 className="text-sm font-bold text-[#49332C] mb-3">Module Revenue Split</h3>
          <div className="h-64 w-full flex flex-col items-center justify-center">
            {moduleRevenueData.length === 0 ? (
              <p className="text-xs text-[#49332C]/60">No module revenue recorded today.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={moduleRevenueData} innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value" stroke="none">
                    {moduleRevenueData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || '#652D27'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => `₹${Number(value).toLocaleString('en-IN')}`} />
                  <Legend verticalAlign="bottom" height={32} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#EDE2CF] p-5">
          <h3 className="text-sm font-bold text-[#49332C] mb-3">7-Day Revenue History</h3>
          <div className="h-64 w-full">
            {weeklyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#49332C]/60">
                No transactions recorded in the past 7 days.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklyData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE2CF" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#49332C', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#49332C', fontSize: 11 }} />
                  <Tooltip formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']} />
                  <Bar dataKey="Revenue" fill="#652D27" radius={[4, 4, 0, 0]} barSize={24} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-[#FFFFFF] rounded-2xl shadow-sm border border-[#EDE2CF] p-5 flex flex-col">
          <h3 className="text-sm font-bold text-[#49332C] flex items-center gap-2 pb-3 mb-3 border-b border-[#EDE2CF]">
            <Bell className="h-4 w-4 text-[#C69A45]" /> Live Inventory & Recent Activity
          </h3>
          <div className="flex-1 overflow-y-auto space-y-2.5 max-h-64">
            {lowStockItems.map((item: any) => (
              <div key={item._id} className="p-3 bg-[#FAF7EF] border border-[#652D27]/30 rounded-xl flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-[#652D27] mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-bold text-[#652D27] text-xs">Low Stock: {item.name}</h4>
                  <p className="text-[11px] text-[#49332C]/80">
                    Current: {item.stock ?? 0} {item.unit || 'units'} (Threshold: {item.minStock ?? 10})
                  </p>
                </div>
              </div>
            ))}

            {(stats.recentReceipts || []).slice(0, 5).map((r: any) => (
              <div key={r._id} className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex items-center justify-between text-xs">
                <div>
                  <span className="font-mono font-bold text-[#652D27]">{r.receiptNumber}</span>
                  <span className="text-[#49332C]/70 ml-2">{r.paymentMethod}</span>
                </div>
                <span className="font-bold text-[#49332C]">₹{(r.totalAmount || 0).toLocaleString('en-IN')}</span>
              </div>
            ))}

            {lowStockItems.length === 0 && (stats.recentReceipts || []).length === 0 && (
              <div className="py-10 text-center text-xs text-[#49332C]/60">No alerts or recent receipts found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
