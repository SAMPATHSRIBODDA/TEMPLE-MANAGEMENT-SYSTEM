import React, { useState, useEffect, useCallback } from 'react';
import {
  IndianRupee, Ticket, Flame, Building2, Heart, Package,
  TrendingUp, ArrowDownRight, ArrowUpRight, Clock, ShieldCheck,
  Calendar, RefreshCw, Download, ChevronRight, Store, AlertTriangle
} from 'lucide-react';
import api from '../../services/api';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { exportToCSV } from '../../utils/exportUtils';
import { useNavigate } from 'react-router-dom';

interface FinancialBreakdownProps {
  variant?: 'admin' | 'accountant';
}

export default function FinancialBreakdownSection({ variant = 'admin' }: FinancialBreakdownProps) {
  const navigate = useNavigate();
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('today');
  const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: any = { period };
      if (period === 'custom') {
        params.fromDate = fromDate;
        params.toDate = toDate;
      }
      const res = await api.get('/dashboard/financial-analytics', { params });
      if (res.data?.success) {
        setData(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load financial analytics:', err);
    } finally {
      setIsLoading(false);
    }
  }, [period, fromDate, toDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  useRealtimeSync(fetchAnalytics, ['tickets', 'poojas', 'donations', 'functions', 'laddus', 'expenses', 'accounting']);

  const kpis = data?.kpis || {};
  const sections = data?.sections || {};
  const expenses = data?.expenses || {};
  const counters = data?.counters || [];

  const handleExport = () => {
    if (!data) return;
    const exportRows: any[] = [];

    // Tickets
    (sections.tickets || []).forEach((t: any) => {
      exportRows.push({
        Section: 'Tickets',
        Category: t.sectionName,
        DevoteeHeadcount: t.headcount,
        CashRevenue: t.cashRevenue,
        OnlineRevenue: t.onlineRevenue,
        TotalRevenue: t.totalRevenue
      });
    });

    // Poojas
    (sections.poojas || []).forEach((p: any) => {
      exportRows.push({
        Section: 'Poojas',
        Category: p.poojaName,
        DevoteeHeadcount: p.bookingCount,
        CashRevenue: p.cashAmount,
        OnlineRevenue: p.onlineAmount,
        TotalRevenue: p.totalAmount
      });
    });

    // Functions
    (sections.functions || []).forEach((f: any) => {
      exportRows.push({
        Section: 'Functions',
        Category: f.venueName,
        DevoteeHeadcount: f.totalBookings,
        CashRevenue: f.advanceCollected,
        OnlineRevenue: f.balanceCollected,
        TotalRevenue: f.totalRealized
      });
    });

    // Donations
    (sections.donations || []).forEach((d: any) => {
      exportRows.push({
        Section: 'Donations',
        Category: d.category,
        DevoteeHeadcount: d.donorCount,
        CashRevenue: d.cashAmount,
        OnlineRevenue: d.onlineAmount,
        TotalRevenue: d.totalAmount
      });
    });

    exportToCSV(`tirtha-financial-breakdown-${period}-${new Date().toISOString().slice(0, 10)}`, exportRows);
  };

  return (
    <div className="space-y-4">
      {/* Period Filter Bar */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-4 rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/30 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-[#49332C]/70 uppercase mr-1">Period:</span>
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'week', label: 'This Week' },
            { id: 'month', label: 'This Month' },
            { id: 'custom', label: 'Custom Range' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setPeriod(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                period === tab.id
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'bg-[#FAF7EF] text-[#49332C] hover:border-[#C69A45] border border-[#EDE2CF]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          {period === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="h-8 text-xs border border-[#EDE2CF] rounded-lg px-2 bg-white"
              />
              <span className="text-xs text-gray-500">to</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="h-8 text-xs border border-[#EDE2CF] rounded-lg px-2 bg-white"
              />
            </div>
          )}

          <button
            type="button"
            onClick={fetchAnalytics}
            className="p-2 bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] rounded-xl hover:border-[#C69A45] transition-all cursor-pointer"
            title="Refresh Financial Breakdown"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={handleExport}
            className="flex items-center px-3 py-1.5 bg-[#C69A45] hover:bg-[#b08739] text-[#49332C] font-bold rounded-xl text-xs shadow-xs transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 mr-1" /> Export Detailed CSV
          </button>
        </div>
      </div>

      {/* Admin Pending Expense Alert Banner */}
      {variant === 'admin' && expenses.pendingCount > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-xl">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-amber-900">
                Action Required: {expenses.pendingCount} Expense Voucher{expenses.pendingCount > 1 ? 's' : ''} Pending Your Approval
              </h4>
              <p className="text-xs text-amber-800/80">
                Total ₹{expenses.pendingAmount.toLocaleString('en-IN')} submitted by Accountant. Unapproved vouchers are not deducted from net balance.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/accounting?tab=approvals')}
            className="px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-white rounded-xl text-xs font-bold shadow-xs whitespace-nowrap transition-all cursor-pointer flex items-center gap-1"
          >
            Review & Approve Vouchers <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* High-Level Grand Totals KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Gross Revenue */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3.5 rounded-2xl border border-[#EDE2CF] border-t-4 border-t-[#652D27] shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">
            Gross Collections
          </span>
          <h3 className="text-lg font-black text-[#652D27] mt-0.5">
            ₹{(kpis.grossRevenue || 0).toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-gray-500 mt-1">All modules combined</p>
        </div>

        {/* Tickets Revenue */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3.5 rounded-2xl border border-[#EDE2CF] border-t-4 border-t-blue-500 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">
            Tickets & Darshan
          </span>
          <h3 className="text-lg font-black text-blue-700 mt-0.5">
            ₹{(kpis.totalTicketRev || 0).toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-gray-500 mt-1">
            {(sections.tickets || []).reduce((s: number, t: any) => s + (t.headcount || 0), 0).toLocaleString('en-IN')} pilgrims
          </p>
        </div>

        {/* Individual Poojas */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3.5 rounded-2xl border border-[#EDE2CF] border-t-4 border-t-amber-500 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">
            All Poojas Total
          </span>
          <h3 className="text-lg font-black text-amber-700 mt-0.5">
            ₹{(kpis.totalPoojaRev || 0).toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-gray-500 mt-1">
            {(sections.poojas || []).reduce((s: number, p: any) => s + (p.bookingCount || 0), 0)} sevas booked
          </p>
        </div>

        {/* Function Hall Bookings */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3.5 rounded-2xl border border-[#EDE2CF] border-t-4 border-t-purple-500 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">
            Mandapam & Halls
          </span>
          <h3 className="text-lg font-black text-purple-700 mt-0.5">
            ₹{(kpis.totalFunctionRev || 0).toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-gray-500 mt-1">Advance + balance realized</p>
        </div>

        {/* Approved Expenses */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3.5 rounded-2xl border border-[#EDE2CF] border-t-4 border-t-red-500 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">
            Approved Expenses
          </span>
          <h3 className="text-lg font-black text-red-700 mt-0.5">
            -₹{(expenses.approvedAmount || 0).toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-red-600 mt-1">
            {expenses.pendingCount > 0 ? `(${expenses.pendingCount} pending admin)` : 'All vouchers authorized'}
          </p>
        </div>

        {/* Net Operating Treasury */}
        <div className="bg-[#652D27] text-white p-3.5 rounded-2xl border border-[#C69A45]/40 border-t-4 border-t-[#C69A45] shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#C69A45]">
            Net Operating Income
          </span>
          <h3 className="text-lg font-black mt-0.5">
            ₹{(kpis.netOperatingIncome || 0).toLocaleString('en-IN')}
          </h3>
          <p className="text-[10px] text-white/80 mt-1">Gross - Approved Expenses</p>
        </div>
      </div>

      {/* SECTION 1: TICKETS CATEGORY & HEADCOUNT BREAKDOWN */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#EDE2CF] flex justify-between items-center bg-[#FAF7EF]/60">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-[#652D27]" />
            <h3 className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Tickets & Darshan: Section-by-Section Revenue Breakdown
            </h3>
          </div>
          <span className="text-xs font-bold text-[#652D27]">
            Total: ₹{(kpis.totalTicketRev || 0).toLocaleString('en-IN')}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#652D27] font-bold">
              <tr>
                <th className="px-4 py-2.5">Ticket Section / Category</th>
                <th className="px-4 py-2.5 text-center">Devotee Headcount</th>
                <th className="px-4 py-2.5 text-right">Cash Revenue</th>
                <th className="px-4 py-2.5 text-right">Online / UPI Revenue</th>
                <th className="px-4 py-2.5 text-right font-black">Total Section Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/60">
              {(sections.tickets || []).length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                    No tickets issued in the selected period.
                  </td>
                </tr>
              ) : (
                (sections.tickets || []).map((t: any, idx: number) => (
                  <tr key={idx} className="hover:bg-[#FAF7EF]/50">
                    <td className="px-4 py-2.5 font-bold text-[#49332C] dark:text-[#FAF7EF]">
                      {t.sectionName}
                    </td>
                    <td className="px-4 py-2.5 text-center font-semibold text-[#49332C]">
                      {(t.headcount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-emerald-800">
                      ₹{(t.cashRevenue || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-blue-800">
                      ₹{(t.onlineRevenue || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-black text-[#652D27]">
                      ₹{(t.totalRevenue || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 2: INDIVIDUAL POOJAS BREAKDOWN (Listing each separate pooja) */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#EDE2CF] flex justify-between items-center bg-[#FAF7EF]/60">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-600" />
            <h3 className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Individual Poojas & Sevas: Separate Collection Totals
            </h3>
          </div>
          <span className="text-xs font-bold text-amber-700">
            Total Poojas: ₹{(kpis.totalPoojaRev || 0).toLocaleString('en-IN')}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#652D27] font-bold">
              <tr>
                <th className="px-4 py-2.5">Pooja Ritual Name</th>
                <th className="px-4 py-2.5">Deity / Sanctuary</th>
                <th className="px-4 py-2.5 text-center">Bookings Count</th>
                <th className="px-4 py-2.5 text-right">Cash Collected</th>
                <th className="px-4 py-2.5 text-right">Online Collected</th>
                <th className="px-4 py-2.5 text-right font-black">Total Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/60">
              {(sections.poojas || []).length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-gray-400">
                    No pooja bookings in the selected period.
                  </td>
                </tr>
              ) : (
                (sections.poojas || []).map((p: any, idx: number) => (
                  <tr key={idx} className="hover:bg-[#FAF7EF]/50">
                    <td className="px-4 py-2.5 font-bold text-[#49332C] dark:text-[#FAF7EF]">
                      {p.poojaName}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600">
                      {p.deityName || 'Main Sanctum'}
                    </td>
                    <td className="px-4 py-2.5 text-center font-bold text-[#49332C]">
                      {p.bookingCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-emerald-800">
                      ₹{(p.cashAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-blue-800">
                      ₹{(p.onlineAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-black text-amber-800">
                      ₹{(p.totalAmount || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION 3 & 4: FUNCTIONS & DONATIONS DUAL GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Function Hall Venues */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#EDE2CF] flex justify-between items-center bg-[#FAF7EF]/60">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-purple-600" />
              <h3 className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">
                Function & Mandapam Venues
              </h3>
            </div>
            <span className="text-xs font-bold text-purple-700">
              ₹{(kpis.totalFunctionRev || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#652D27] font-bold">
                <tr>
                  <th className="px-3.5 py-2.5">Venue Name</th>
                  <th className="px-3.5 py-2.5 text-center">Bookings</th>
                  <th className="px-3.5 py-2.5 text-right">Advance Paid</th>
                  <th className="px-3.5 py-2.5 text-right font-black">Realized Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/60">
                {(sections.functions || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-gray-400">
                      No function bookings in this period.
                    </td>
                  </tr>
                ) : (
                  (sections.functions || []).map((f: any, idx: number) => (
                    <tr key={idx} className="hover:bg-[#FAF7EF]/50">
                      <td className="px-3.5 py-2.5 font-bold text-[#49332C]">
                        {f.venueName}
                      </td>
                      <td className="px-3.5 py-2.5 text-center font-semibold">
                        {f.totalBookings}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-emerald-800 font-medium">
                        ₹{(f.advanceCollected || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-black text-purple-800">
                        ₹{(f.totalRealized || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Donations by Scheme */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl shadow-xs overflow-hidden flex flex-col">
          <div className="p-4 border-b border-[#EDE2CF] flex justify-between items-center bg-[#FAF7EF]/60">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-600" />
              <h3 className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">
                Donations by Purpose / Scheme
              </h3>
            </div>
            <span className="text-xs font-bold text-rose-700">
              ₹{(kpis.totalDonationRev || 0).toLocaleString('en-IN')}
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#652D27] font-bold">
                <tr>
                  <th className="px-3.5 py-2.5">Category</th>
                  <th className="px-3.5 py-2.5 text-center">Donors</th>
                  <th className="px-3.5 py-2.5 text-right">Cash</th>
                  <th className="px-3.5 py-2.5 text-right font-black">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/60">
                {(sections.donations || []).length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-gray-400">
                      No donations recorded in this period.
                    </td>
                  </tr>
                ) : (
                  (sections.donations || []).map((d: any, idx: number) => (
                    <tr key={idx} className="hover:bg-[#FAF7EF]/50">
                      <td className="px-3.5 py-2.5 font-bold text-[#49332C]">
                        {d.category}
                      </td>
                      <td className="px-3.5 py-2.5 text-center font-semibold">
                        {d.donorCount}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-emerald-800 font-medium">
                        ₹{(d.cashAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-black text-rose-800">
                        ₹{(d.totalAmount || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 5: TERMINAL & COUNTER POS AUDIT */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-[#EDE2CF] flex justify-between items-center bg-[#FAF7EF]/60">
          <div className="flex items-center gap-2">
            <Store className="w-4 h-4 text-[#652D27]" />
            <h3 className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Physical Counter Terminals Collection Audit
            </h3>
          </div>
          <span className="text-xs text-gray-500 font-medium">
            Cash in hand vs digital settlement by terminal
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#652D27] font-bold">
              <tr>
                <th className="px-4 py-2.5">Counter / Terminal</th>
                <th className="px-4 py-2.5 text-center">Receipts Count</th>
                <th className="px-4 py-2.5 text-right">Physical Cash Collected</th>
                <th className="px-4 py-2.5 text-right">Online / POS Card</th>
                <th className="px-4 py-2.5 text-right font-black">Total Terminal Settlement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/60">
              {counters.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                    No terminal collections logged for this period.
                  </td>
                </tr>
              ) : (
                counters.map((c: any, idx: number) => (
                  <tr key={idx} className="hover:bg-[#FAF7EF]/50">
                    <td className="px-4 py-2.5 font-bold text-[#49332C]">
                      {c.counterName}
                    </td>
                    <td className="px-4 py-2.5 text-center font-semibold">
                      {c.receiptsCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-emerald-800">
                      ₹{(c.cashAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-medium text-blue-800">
                      ₹{(c.onlineAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 text-right font-black text-[#652D27]">
                      ₹{(c.totalAmount || 0).toLocaleString('en-IN')}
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
}
