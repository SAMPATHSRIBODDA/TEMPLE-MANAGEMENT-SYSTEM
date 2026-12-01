import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import {
  TrendingUp,
  Search,
  Users,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  RefreshCw,
  Download,
} from 'lucide-react';
import { CardSkeleton } from '../components/common/CardSkeleton';
import { EmptyState } from '../components/common/EmptyState';

const StatCard = ({ title, value, icon: Icon, subtitle }: any) => (
  <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-5 rounded-2xl border border-[#EDE2CF] border-t-2 border-t-[#C69A45] dark:border-[#C69A45]/30 shadow-sm flex flex-col hover:border-[#C69A45] transition-all">
    <div className="flex justify-between items-start mb-3">
      <div className="p-2.5 rounded-xl bg-[#FAF7EF] dark:bg-[#2B1815] border border-[#EDE2CF] dark:border-[#C69A45]/25">
        <Icon size={18} className="text-[#652D27] dark:text-[#C69A45]" />
      </div>
      <span className="flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] uppercase tracking-wider">
        Live DB
      </span>
    </div>
    <div>
      <h3 className="text-2xl font-bold text-[#49332C] dark:text-[#FAF7EF] tracking-tight mb-1">{value}</h3>
      <p className="text-[#49332C]/70 dark:text-[#FAF7EF]/75 text-xs font-semibold uppercase tracking-wide">{title}</p>
      {subtitle && <p className="text-[#49332C]/55 text-[10px] mt-1">{subtitle}</p>}
    </div>
  </div>
);

const SectionHeading = ({ title }: { title: string }) => (
  <h2 className="text-xs font-bold text-[#C69A45] uppercase tracking-[0.16em] mb-4 mt-8">{title}</h2>
);

export const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const [activitySearch, setActivitySearch] = useState('');

  const {
    data: stats,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return res.data.data;
    },
    enabled: !!user,
  });

  const { data: healthData } = useQuery({
    queryKey: ['system-health-mini'],
    queryFn: async () => {
      const res = await api.get('/system/health');
      return res.data.data;
    },
    enabled: !!user && user?.role?.name === 'Super Admin',
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['system-notifications-mini'],
    queryFn: async () => {
      const res = await api.get('/system/notifications');
      return res.data.data || [];
    },
    enabled: !!user,
  });

  const handleExportCsv = () => {
    if (!stats) return;
    const rows = [
      ['Metric', 'Value'],
      ['Todays Revenue (INR)', String(stats.todaysRevenue || 0)],
      ['Todays Visitors', String(stats.todaysVisitors || 0)],
      ['Laddus Sold', String(stats.laddusSold || 0)],
      ['Donation Revenue (INR)', String(stats.donationRevenue || 0)],
      ['Total Temples', String(stats.totalTemples || 0)],
      ['Total Devotees', String(stats.totalDevotees || 0)],
      ['Total Lifetime Revenue (INR)', String(stats.totalRevenue || 0)],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `tirtha-dashboard-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 pb-12 animate-in fade-in duration-300">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="h-7 w-48 bg-[#EDE2CF] dark:bg-[#49332C]/60 rounded-lg animate-pulse" />
            <div className="h-4 w-72 bg-[#FAF7EF] dark:bg-[#361E1A] rounded mt-2 animate-pulse" />
          </div>
        </div>
        <CardSkeleton count={4} />
        <CardSkeleton count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-72 rounded-2xl bg-white dark:bg-[#2B1815] border border-[#EDE2CF] animate-pulse p-6" />
          <div className="h-72 rounded-2xl bg-white dark:bg-[#2B1815] border border-[#EDE2CF] animate-pulse p-6" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="py-8">
        <EmptyState
          title="Unable to load dashboard metrics"
          description="Could not retrieve real-time analytics from backend. Please check your network connection and retry."
          actionLabel="Retry Loading"
          onAction={() => refetch()}
        />
      </div>
    );
  }

  const recentActivities = (stats.recentActivities || []).filter((act: any) =>
    !activitySearch ||
    String(act.temple || '').toLowerCase().includes(activitySearch.toLowerCase()) ||
    String(act.type || '').toLowerCase().includes(activitySearch.toLowerCase())
  );

  const collectionData = stats.collectionData || [];
  const totalCollectedSplit = collectionData.reduce((sum: number, c: any) => sum + (Number(c.value) || 0), 0);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="rounded-2xl bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/40 p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#C69A45]">TIRTHA Overview</span>
          <h1 className="text-2xl font-bold text-[#FAF7EF] tracking-tight mt-0.5">
            {user?.role?.name === 'Super Admin' ? 'Super Admin Dashboard' : 'Temple Dashboard'}
          </h1>
          <p className="text-[#FAF7EF]/80 text-sm mt-0.5">
            Live database overview of temple network operations today.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => refetch()}
            className="px-3.5 py-2.5 bg-[#49332C] text-[#FAF7EF] border border-[#C69A45]/40 text-sm font-semibold rounded-xl hover:bg-[#FAF7EF]/10 transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
          <button
            onClick={handleExportCsv}
            className="px-4 py-2.5 bg-[#C69A45] text-[#49332C] text-sm font-bold rounded-xl hover:bg-[#FAF7EF] transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      <SectionHeading title="Today's Overview" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Today's Revenue"
          value={`₹${(stats.todaysRevenue || 0).toLocaleString()}`}
          icon={TrendingUp}
          subtitle={`Lifetime: ₹${(stats.totalRevenue || 0).toLocaleString()}`}
        />
        <StatCard
          title="Visitors Today"
          value={(stats.todaysVisitors || 0).toLocaleString()}
          icon={Users}
          subtitle={`Total Devotees: ${(stats.totalDevotees || 0).toLocaleString()}`}
        />
        <StatCard
          title="Laddus Sold"
          value={(stats.laddusSold || 0).toLocaleString()}
          icon={CheckCircle2}
          subtitle={`Temples Active: ${stats.activeTemples || 0} / ${stats.totalTemples || 0}`}
        />
        <StatCard
          title="Donations Today"
          value={`₹${(stats.donationRevenue || 0).toLocaleString()}`}
          icon={HeartHandshake}
          subtitle={`Total Donations: ₹${(stats.totalDonations || 0).toLocaleString()}`}
        />
      </div>

      <SectionHeading title="Analytics" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/25 shadow-sm p-6 lg:col-span-2">
          <div className="mb-6">
            <h3 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF]">Revenue Today (Hourly)</h3>
            <p className="text-sm text-[#49332C]/65 dark:text-[#FAF7EF]/65">Hourly collection across all modules</p>
          </div>
          <div className="h-[260px] w-full">
            {(stats.hourlyData || []).length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#49332C]/55">
                No hourly collection records for today yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.hourlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#652D27" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#652D27" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE2CF" />
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{ fill: '#49332C', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#49332C', fontSize: 12 }} tickFormatter={(val) => `₹${val}`} />
                  <RechartsTooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid #EDE2CF', backgroundColor: '#FFFFFF' }}
                    itemStyle={{ color: '#49332C', fontWeight: 600 }}
                  />
                  <Area type="monotone" dataKey="amount" stroke="#652D27" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/25 shadow-sm p-6">
          <div className="mb-6">
            <h3 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF]">Collection Breakdown</h3>
            <p className="text-sm text-[#49332C]/65 dark:text-[#FAF7EF]/65">Cash vs Online</p>
          </div>
          <div className="h-[260px] w-full flex flex-col items-center justify-center">
            {totalCollectedSplit === 0 ? (
              <p className="text-sm text-[#49332C]/55">No captured payments today.</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={collectionData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                      {collectionData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={entry.color || '#652D27'} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      contentStyle={{ borderRadius: '12px', border: '1px solid #EDE2CF', backgroundColor: '#FFFFFF' }}
                      itemStyle={{ color: '#49332C', fontWeight: 600 }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex gap-4 mt-2">
                  {collectionData.map((item: any) => (
                    <div key={item.name} className="flex items-center gap-1.5">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color || '#652D27' }} />
                      <span className="text-xs font-medium text-[#49332C] dark:text-[#FAF7EF]/80">{item.name}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <SectionHeading title="Operations & Health" />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/25 shadow-sm overflow-hidden lg:col-span-2 flex flex-col">
          <div className="p-5 border-b border-[#EDE2CF] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF]">Recent Activities</h3>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C69A45]" />
              <input
                type="text"
                value={activitySearch}
                onChange={(e) => setActivitySearch(e.target.value)}
                placeholder="Search temple or type..."
                className="pl-8 pr-3 py-1.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg text-sm focus:outline-none focus:border-[#652D27] w-52"
              />
            </div>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-xs uppercase tracking-wider text-[#49332C]/70 font-semibold">
                  <th className="px-5 py-3">Temple</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/60">
                {recentActivities.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-sm text-[#49332C]/60">
                      No recent transactions found.
                    </td>
                  </tr>
                ) : (
                  recentActivities.map((activity: any) => (
                    <tr key={activity.id} className="hover:bg-[#FAF7EF]/70 transition-colors text-sm">
                      <td className="px-5 py-3 font-semibold text-[#49332C] dark:text-[#FAF7EF]">{activity.temple}</td>
                      <td className="px-5 py-3 text-[#49332C]/80 font-medium">{activity.type}</td>
                      <td className="px-5 py-3 font-semibold text-[#49332C] dark:text-[#FAF7EF]">
                        ₹{(activity.amount || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            activity.status === 'Completed'
                              ? 'bg-[#FAF7EF] text-[#652D27] border-[#C69A45]/40'
                              : 'bg-[#EDE2CF]/50 text-[#49332C] border-[#EDE2CF]'
                          }`}
                        >
                          {activity.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/25 shadow-sm p-5">
            <h3 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF] mb-4">System Health</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-[#652D27]" />
                  <span className="text-sm font-medium text-[#49332C]">MongoDB Cluster</span>
                </div>
                <span className="text-xs font-semibold text-[#652D27]">
                  {healthData?.services?.database || 'Connected'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-[#C69A45]" />
                  <span className="text-sm font-medium text-[#49332C]">Active Sessions</span>
                </div>
                <span className="text-xs font-semibold text-[#49332C]">
                  {healthData?.activeUsers ?? 0} online
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-[#652D27]" />
                  <span className="text-sm font-medium text-[#49332C]">Subscriptions</span>
                </div>
                <span className="text-xs font-semibold text-[#49332C]">
                  {stats.activeSubscriptions || 0} active / {stats.pendingPayments || 0} pending
                </span>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/25 shadow-sm p-5 flex-1">
            <h3 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF] mb-4">Notifications</h3>
            <div className="space-y-3">
              {notifications.length === 0 ? (
                <p className="text-sm text-[#49332C]/60">No notifications found.</p>
              ) : (
                notifications.slice(0, 4).map((note: any) => (
                  <div key={note._id} className="flex gap-3">
                    <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 bg-[#C69A45]" />
                    <div>
                      <p className="text-sm font-medium text-[#49332C] leading-tight">{note.title}</p>
                      <p className="text-xs text-[#49332C]/60 mt-0.5">
                        {new Date(note.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
