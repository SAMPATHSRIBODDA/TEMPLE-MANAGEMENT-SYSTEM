import React, { useEffect } from 'react';
import { 
  IndianRupee, 
  CreditCard, 
  Banknote, 
  TrendingUp, 
  Download,
  Calendar,
  Ticket,
  Package,
  HeartHandshake,
  RotateCcw,
  Activity
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useDashboardStore } from '../../store/dashboardStore';
import FinancialBreakdownSection from '../../components/dashboard/FinancialBreakdownSection';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';

const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export default function AccountantDashboard() {
  const { user } = useAuthStore();
  const { stats, isLoading, lastUpdated, fetchStats, initializeRealtime, cleanupRealtime } = useDashboardStore();

  useEffect(() => {
    initializeRealtime();
    return () => cleanupRealtime();
  }, []);

  const metrics = [
    { label: "Today's Revenue",       value: isLoading ? '...' : fmt(stats.todaysRevenue),    icon: IndianRupee,    color: "bg-emerald-100 text-emerald-700" },
    { label: "Cash Collection",        value: isLoading ? '...' : fmt(stats.cashCollection),   icon: Banknote,       color: "bg-green-100 text-green-700" },
    { label: "Online/UPI Collection",  value: isLoading ? '...' : fmt(stats.onlineCollection), icon: CreditCard,     color: "bg-blue-100 text-blue-700" },
    { label: "Today's Donations",      value: isLoading ? '...' : fmt(stats.donationRevenue),  icon: HeartHandshake, color: "bg-rose-100 text-rose-700" },
    { label: "Laddu Sales Revenue",    value: isLoading ? '...' : fmt(stats.ladduRevenue),     icon: Package,        color: "bg-orange-100 text-orange-700" },
    { label: "Darshan Revenue",        value: isLoading ? '...' : fmt(stats.darshanRevenue),   icon: Calendar,       color: "bg-purple-100 text-purple-700" },
    { label: "Entry Ticket Revenue",   value: isLoading ? '...' : fmt(stats.entryRevenue),     icon: Ticket,         color: "bg-sky-100 text-sky-700" },
    { label: "Today's Visitors",       value: isLoading ? '...' : stats.todaysVisitors.toLocaleString('en-IN'), icon: Activity, color: "bg-amber-100 text-amber-700" },
    { label: "Donations Count",        value: isLoading ? '...' : String(stats.donationCount), icon: RotateCcw,      color: "bg-red-100 text-red-700" },
    { label: "Monthly Revenue",        value: isLoading ? '...' : fmt(stats.monthlyRevenue),   icon: TrendingUp,     color: "bg-teal-100 text-teal-700" },
  ];

  const collectionData = stats.collectionData?.length ? stats.collectionData : [
    { name: 'Cash', value: 0, color: '#652D27' },
    { name: 'Online/UPI', value: 0, color: '#C69A45' },
  ];
  const moduleRevenueData = stats.moduleRevenueData || [];
  const hourlyData = stats.hourlyData || [];
  const recentReceipts = stats.recentReceipts || [];
  const totalRevenue = stats.todaysRevenue || 1;

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 pb-6 space-y-4">
      {/* Compact Treasury Header Banner */}
      <div className="rounded-xl bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/40 p-4 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#C69A45]">
            <IndianRupee className="h-3 w-3" /> Treasury & Live Math {lastUpdated ? `• Synced ${lastUpdated.toLocaleTimeString()}` : ''}
          </span>
          <h2 className="text-lg font-bold text-[#FAF7EF] mt-0.5">Accountant Dashboard</h2>
          <p className="text-[#FAF7EF]/80 text-xs">
            Auto-recalculates via Socket when counters or ledgers update.
            {isLoading && <span className="ml-2 text-[#C69A45] animate-pulse">Syncing...</span>}
          </p>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => fetchStats()}
            className="px-3 py-1.5 bg-[#FFFFFF]/10 text-[#FAF7EF] hover:bg-[#FFFFFF]/20 border border-[#C69A45]/40 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className={`w-3.5 h-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button className="flex items-center justify-center px-3.5 py-1.5 bg-[#C69A45] text-[#49332C] hover:bg-[#FAF7EF] rounded-lg text-xs font-bold shadow-xs transition-colors">
            <Download className="w-3.5 h-3.5 mr-1.5" /> Export
          </button>
        </div>
      </div>

      {/* Compact Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {metrics.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div key={index} className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xs border border-[#EDE2CF] border-t-2 border-t-[#C69A45] dark:border-[#C69A45]/30 p-3.5 flex flex-col justify-between hover:border-[#C69A45] transition-all">
              <div className="flex justify-between items-start mb-2">
                <div className="h-8 w-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center">
                  <Icon className="h-4 w-4 text-[#652D27]" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-black text-[#49332C] dark:text-[#FAF7EF] leading-tight truncate">{stat.value}</h3>
                <p className="text-[10px] font-bold text-[#49332C]/70 dark:text-[#FAF7EF]/70 uppercase tracking-wider mt-0.5 truncate">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Accountant Multi-Category Financial Ledgers & Reconciliation */}
      <FinancialBreakdownSection variant="accountant" />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Daily Revenue Trend */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 lg:col-span-2">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">
            Today's Hourly Revenue Trend
          </h3>
          <div className="h-[300px]">
            {hourlyData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                {isLoading ? 'Loading chart data...' : 'No transactions recorded today yet.'}
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#652D27" stopOpacity={0.22}/>
                      <stop offset="95%" stopColor="#652D27" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#49332C', fontSize: 11}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#49332C', fontSize: 11}} tickFormatter={(v) => `₹${v/1000}k`} />
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE2CF" />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: '1px solid #EDE2CF', backgroundColor: '#FFFFFF', boxShadow: '0 4px 6px -1px rgb(101 45 39 / 0.08)' }}
                    formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#652D27" strokeWidth={3} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Collection Breakdown */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Collection Breakdown</h3>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={collectionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {collectionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Amount']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-4">
            {collectionData.map((entry) => (
              <div key={entry.name} className="flex items-center text-sm font-bold text-gray-700 dark:text-gray-300">
                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: entry.color }}></span>
                {entry.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Revenue by Module */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Revenue by Module</h3>
          <div className="space-y-5">
            {moduleRevenueData.map((module) => {
              const percentage = (module.value / totalRevenue) * 100;
              return (
                <div key={module.name}>
                  <div className="flex justify-between items-end mb-1">
                    <span className="font-bold text-gray-700 dark:text-gray-300">{module.name}</span>
                    <span className="font-black text-gray-900 dark:text-white">{fmt(module.value)}</span>
                  </div>
                  <div className="w-full bg-gray-100 dark:bg-gray-700 rounded-full h-2.5 overflow-hidden">
                    <div 
                      className="h-2.5 rounded-full transition-all duration-700" 
                      style={{ width: `${Math.min(100, percentage)}%`, backgroundColor: module.color }}
                    ></div>
                  </div>
                </div>
              );
            })}
            {moduleRevenueData.length === 0 && (
              <p className="text-gray-400 text-center py-8 text-sm">{isLoading ? 'Loading...' : 'No transactions today.'}</p>
            )}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Recent Transactions</h3>
            <span className="text-xs text-gray-400">Live</span>
          </div>
          <div className="space-y-3 overflow-y-auto max-h-72">
            {recentReceipts.length === 0 && (
              <p className="text-gray-400 text-center py-8 text-sm">{isLoading ? 'Loading...' : 'No transactions today.'}</p>
            )}
            {recentReceipts.map((r: any) => (
              <div key={r._id} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-900/50 rounded-lg transition-colors border border-transparent hover:border-gray-100 dark:hover:border-gray-700">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white text-sm">
                    {r.items?.[0]?.itemType || 'Transaction'}
                  </p>
                  <div className="flex items-center text-xs text-gray-500 mt-1">
                    <span className="mr-2">{r.receiptNumber}</span>
                    <span className="px-1 bg-gray-100 dark:bg-gray-700 rounded text-gray-600 dark:text-gray-400">{r.paymentMethod}</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900 dark:text-white">{fmt(r.totalAmount)}</p>
                  <p className="text-[10px] font-bold uppercase text-green-600">Captured</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Refund Requests (static placeholder) */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
           <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center">
              <RotateCcw className="w-5 h-5 mr-2 text-red-500" /> Refund Requests
            </h3>
          </div>
          <p className="text-gray-500 text-center py-4 font-medium text-sm">No pending refunds.</p>
        </div>

      </div>
    </div>
  );
}
