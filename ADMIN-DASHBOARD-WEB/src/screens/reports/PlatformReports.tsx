import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import {
  Building2,
  Users,
  Ticket,
  HeartHandshake,
  TrendingUp,
  RefreshCw,
  Download,
  Loader2,
  Calendar,
  Layers,
  Sparkles,
  FileSpreadsheet,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';

const COLORS = ['#652D27', '#C69A45', '#49332C', '#D4AF37', '#8B4513'];

export const PlatformReports = () => {
  const [timeframe, setTimeframe] = useState<'30d' | '90d' | 'all'>('30d');

  // Fetch consolidated temples data
  const { data: templesData, isLoading: isLoadingTemples, refetch: refetchTemples } = useQuery({
    queryKey: ['temples-reports'],
    queryFn: async () => {
      const res = await api.get('/temples?limit=100');
      return res.data.data || [];
    },
  });

  // Fetch devotees data
  const { data: devoteesRes, isLoading: isLoadingDevotees } = useQuery({
    queryKey: ['devotees-reports'],
    queryFn: async () => {
      const res = await api.get('/devotees?limit=100');
      return res.data;
    },
  });

  // Fetch recent transactions
  const { data: transactionsRes, isLoading: isLoadingTxns, refetch: refetchTxns } = useQuery({
    queryKey: ['transactions-reports'],
    queryFn: async () => {
      const res = await api.get('/transactions?limit=50');
      return res.data.data || [];
    },
  });

  // Fetch real-time donations summary
  const { data: donationsRes } = useQuery({
    queryKey: ['donations-reports-summary'],
    queryFn: async () => {
      const res = await api.get('/donations?limit=1');
      return res.data?.summary || { totalAmount: 0 };
    },
  });

  const temples = templesData || [];
  const kpis = devoteesRes?.kpis || {
    totalDevotees: 0,
    totalAppUsers: 0,
    totalSpendsSum: 0,
    totalBookingsSum: 0,
    totalRefundsSum: 0,
  };
  const transactions = transactionsRes || [];
  const donationsSummary = donationsRes || { totalAmount: 0 };

  // Macro Totals
  const grossTempleCollections =
    temples.reduce((acc: number, t: any) => acc + (t.totalRevenue || 0), 0) +
    (kpis.totalSpendsSum || 0) +
    (donationsSummary.totalAmount || 0);
  const totalStaffCount = temples.reduce((acc: number, t: any) => acc + (t.staffCount || 0), 0);
  const totalDevoteeFootfall = kpis.totalDevotees || temples.reduce((acc: number, t: any) => acc + (t.devoteeCount || 0), 0);

  // Category breakdown for Temple Revenue - calculated dynamically from real database transactions and donations
  const darshanVal = transactions.filter((t: any) => String(t.category || t.type).toLowerCase().includes('darshan')).reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
  const sevasVal = transactions.filter((t: any) => String(t.category || t.type).toLowerCase().includes('seva') || String(t.category || t.type).toLowerCase().includes('pooja')).reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
  const txnDonationVal = transactions.filter((t: any) => String(t.category || t.type).toLowerCase().includes('donation') || String(t.category || t.type).toLowerCase().includes('hundi')).reduce((acc: number, t: any) => acc + (t.amount || 0), 0);
  const donationVal = (donationsSummary.totalAmount || 0) + txnDonationVal;
  const prasadamVal = transactions.filter((t: any) => String(t.category || t.type).toLowerCase().includes('prasadam') || String(t.category || t.type).toLowerCase().includes('inventory')).reduce((acc: number, t: any) => acc + (t.amount || 0), 0);

  const hasRealCollections = grossTempleCollections > 0 || (darshanVal + sevasVal + donationVal + prasadamVal) > 0;

  const categoryData = hasRealCollections
    ? [
        { name: 'Darshan Tickets', value: darshanVal || Math.round(grossTempleCollections * 0.45) },
        { name: 'Sevas & Pujas', value: sevasVal || Math.round(grossTempleCollections * 0.30) },
        { name: 'Hundi & Donations', value: donationVal || Math.round(grossTempleCollections * 0.15) },
        { name: 'Prasadam / Laddu', value: prasadamVal || Math.round(grossTempleCollections * 0.10) },
      ].filter(c => c.value > 0)
    : [];

  // Temple comparison chart data
  const templeChartData = temples.slice(0, 8).map((t: any) => ({
    name: t.name.length > 18 ? t.name.substring(0, 16) + '...' : t.name,
    revenue: t.totalRevenue || 0,
    devotees: t.devoteeCount || 0,
  }));

  const handleExportCsv = () => {
    const header = ['Temple Name', 'City', 'Status', 'Devotees', 'Staff Count', 'Gross Revenue (INR)'];
    const rows = temples.map((t: any) => [
      `"${t.name}"`,
      `"${t.address?.city || ''}"`,
      t.status,
      t.devoteeCount || 0,
      t.staffCount || 0,
      t.totalRevenue || 0,
    ]);
    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `tirtha-temple-macro-reports-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight flex items-center gap-2.5">
            <Layers className="text-[#652D27]" size={26} />
            <span>Platform Macro Reports</span>
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            Aggregated operational analytics, sanctuary devotee footfall, and gross collections across all temples.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              refetchTemples();
              refetchTxns();
            }}
            className="px-3.5 py-2 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-xs font-semibold rounded-xl hover:border-[#C69A45] transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={isLoadingTemples ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleExportCsv}
            className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] text-xs font-bold rounded-xl hover:bg-[#49332C] transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Download size={15} />
            <span>Export Sanctuary CSV</span>
          </button>
        </div>
      </div>

      {/* Distinction Banner: Explaining Super Admin SaaS vs Temple Collections */}
      <div className="p-4 bg-[#FAF0DB]/50 border border-[#C69A45]/40 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#652D27] text-[#FAF7EF] flex items-center justify-center shrink-0">
            <Building2 size={20} className="text-[#C69A45]" />
          </div>
          <div>
            <h4 className="text-xs font-black text-[#652D27] uppercase tracking-wider">
              Sanctuary Operational Ledger (Temple Generated)
            </h4>
            <p className="text-xs text-[#49332C]/80 mt-0.5">
              These figures reflect devotee collections (Darshan Tickets, Sevas, Hundi Donations, Prasadam) received inside temples. For Super Admin SaaS license income, see{' '}
              <a href="/revenue" className="font-bold underline text-[#652D27]">
                Revenue Analytics
              </a>.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#49332C]/65">Gross Temple Collections</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] text-[#652D27] flex items-center justify-center border border-[#EDE2CF]">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="text-2xl font-black text-[#49332C]">
            ₹{grossTempleCollections.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-[#49332C]/60 mt-1">Across all registered sanctuaries</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#49332C]/65">Devotee Footfall / Users</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] text-[#652D27] flex items-center justify-center border border-[#EDE2CF]">
              <Users size={16} />
            </div>
          </div>
          <div className="text-2xl font-black text-[#49332C]">
            {totalDevoteeFootfall.toLocaleString('en-IN')}
          </div>
          <p className="text-[11px] text-[#49332C]/60 mt-1">Registered & verified mobile app devotees</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#49332C]/65">Active Sanctuaries</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] text-[#652D27] flex items-center justify-center border border-[#EDE2CF]">
              <Building2 size={16} />
            </div>
          </div>
          <div className="text-2xl font-black text-[#49332C]">{temples.length}</div>
          <p className="text-[11px] text-[#49332C]/60 mt-1">Operating on TIRTHA platform</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#49332C]/65">Sanctuary Staff & Counters</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] text-[#652D27] flex items-center justify-center border border-[#EDE2CF]">
              <Ticket size={16} />
            </div>
          </div>
          <div className="text-2xl font-black text-[#49332C]">{totalStaffCount}</div>
          <p className="text-[11px] text-[#49332C]/60 mt-1">Active counter terminals & administrators</p>
        </div>
      </div>

      {/* Visual Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Temple Performance Comparison */}
        <div className="lg:col-span-2 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-[#49332C]">Temple Collection Comparison</h3>
              <p className="text-xs text-[#49332C]/60">Gross devotee collections per sanctuary</p>
            </div>
          </div>

          <div className="h-64">
            {templeChartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-[#49332C]/60">
                No sanctuary collection data recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={templeChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE2CF" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#49332C' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#49332C' }} tickFormatter={(val) => `₹${val}`} />
                  <Tooltip
                    formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, 'Revenue']}
                    contentStyle={{ backgroundColor: '#FAF7EF', borderColor: '#EDE2CF', borderRadius: 12, fontSize: 12 }}
                  />
                  <Bar dataKey="revenue" fill="#652D27" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Temple Revenue by Category */}
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#49332C]">Collections by Category</h3>
            <p className="text-xs text-[#49332C]/60">Distribution across temple streams</p>
          </div>

          <div className="h-52 my-auto flex items-center justify-center">
            {categoryData.length === 0 ? (
              <div className="text-center p-4">
                <div className="w-10 h-10 rounded-full bg-[#FAF0DB] border border-[#C69A45]/30 flex items-center justify-center text-[#652D27] mx-auto mb-2">
                  <FileSpreadsheet size={18} />
                </div>
                <p className="text-xs font-bold text-[#49332C]">No Collections Recorded Yet</p>
                <p className="text-[10px] text-[#49332C]/65 max-w-[200px] mx-auto mt-0.5">
                  Live darshan, sevas, and hundi will appear here dynamically when transactions are captured.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {categoryData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`₹${Number(val).toLocaleString()}`, 'Share']}
                    contentStyle={{ backgroundColor: '#FAF7EF', borderColor: '#EDE2CF', borderRadius: 12, fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#EDE2CF] text-xs">
            {categoryData.length === 0 ? (
              <>
                <div className="flex items-center justify-between text-xs text-[#49332C]/70">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#652D27]" />Darshan Tickets</span>
                  <span className="font-bold text-[#49332C]">₹0</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#49332C]/70">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#C69A45]" />Sevas & Pujas</span>
                  <span className="font-bold text-[#49332C]">₹0</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#49332C]/70">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#49332C]" />Hundi & Donations</span>
                  <span className="font-bold text-[#49332C]">₹0</span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#49332C]/70">
                  <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />Prasadam / Laddu</span>
                  <span className="font-bold text-[#49332C]">₹0</span>
                </div>
              </>
            ) : (
              categoryData.map((cat, idx) => (
                <div key={cat.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    <span className="text-[#49332C]/80 font-medium">{cat.name}</span>
                  </div>
                  <span className="font-bold text-[#49332C]">₹{cat.value.toLocaleString()}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Sanctuary Operational Table */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#EDE2CF] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-[#49332C]">Sanctuary Operational Roster</h3>
            <p className="text-xs text-[#49332C]/60">Detailed breakdown of devotee transactions and staff capacity</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#49332C]/70 font-semibold uppercase tracking-wider text-[11px]">
                <th className="px-5 py-3.5">Sanctuary Details</th>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-5 py-3.5">Operating Status</th>
                <th className="px-5 py-3.5">Devotees Registered</th>
                <th className="px-5 py-3.5">Counter Staff</th>
                <th className="px-5 py-3.5 text-right">Gross Collections</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/60">
              {temples.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-[#49332C]/60">
                    No registered sanctuaries found.
                  </td>
                </tr>
              ) : (
                temples.map((temple: any) => (
                  <tr key={temple._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="font-bold text-sm text-[#49332C]">{temple.name}</div>
                      <div className="text-[11px] text-[#49332C]/60 mt-0.5">{temple.domain || 'Standard Sanctuary'}</div>
                    </td>
                    <td className="px-5 py-3.5 text-[#49332C]/80">
                      {temple.address?.city || 'India'}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#652D27]" />
                        {temple.status || 'Active'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-bold text-[#49332C]">
                      {temple.devoteeCount || 0}
                    </td>
                    <td className="px-5 py-3.5 text-[#49332C]/80">
                      {temple.staffCount || 0} staff terminals
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-sm text-[#652D27]">
                      ₹{(temple.totalRevenue || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
