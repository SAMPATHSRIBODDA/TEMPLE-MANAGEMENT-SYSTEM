import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import {
  IndianRupee,
  Store,
  Smartphone,
  Calendar,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  Filter,
  Download,
  Printer,
  RefreshCw,
  Search,
  User,
  Phone,
  FileText,
  X,
  CreditCard,
  Building2,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import Pagination from '../../components/common/Pagination';

export interface UnifiedTransactionItem {
  id: string;
  transactionId: string;
  date: string;
  category: 'Tickets' | 'Poojas' | 'Donations' | 'Halls';
  categoryBadge: string;
  itemTitle: string;
  channel: 'Counter' | 'Mobile App';
  customerName: string;
  customerPhone: string;
  counterStaffName?: string;
  counterNotes?: string;
  totalAmount: number;
  isHallBooking?: boolean;
  hallAdvancePaid?: number;
  hallBalanceDue?: number;
  paymentMode: string;
  paymentStatus: 'Received' | 'Pending Cash' | 'Advance Paid' | 'Fully Paid' | string;
  isCash: boolean;
  cashReceived: boolean;
  rawId: string;
  rawModel: 'Ticket' | 'PoojaBooking' | 'Donation' | 'FunctionBooking';
  additionalMeta?: any;
}

interface MasterRevenueRegisterProps {
  dynamicCategories?: any[];
}

export default function MasterRevenueRegister({ dynamicCategories = [] }: MasterRevenueRegisterProps) {
  // Filter States
  const [category, setCategory] = useState<string>('All');
  const [channel, setChannel] = useState<string>('All');
  const [paymentMode, setPaymentMode] = useState<string>('All');
  const [cashStatus, setCashStatus] = useState<string>('All');
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('today');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const deferredSearch = useDeferredValue(search);

  // Pagination
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(25);

  // Data
  const [transactions, setTransactions] = useState<UnifiedTransactionItem[]>([]);
  const [totalRows, setTotalRows] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [summary, setSummary] = useState<any>({
    totalRevenue: 0,
    totalCash: 0,
    totalOnline: 0,
    pendingCash: 0,
    categoryTotals: {
      Tickets: { total: 0, cash: 0, online: 0, count: 0 },
      Poojas: { total: 0, cash: 0, online: 0, count: 0 },
      Donations: { total: 0, cash: 0, online: 0, count: 0 },
      Halls: { total: 0, advance: 0, balance: 0, cash: 0, online: 0, count: 0 },
    },
    channelTotals: {
      Counter: { total: 0, cash: 0, online: 0, count: 0 },
      'Mobile App': { total: 0, cash: 0, online: 0, count: 0 },
    },
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedTxn, setSelectedTxn] = useState<UnifiedTransactionItem | null>(null);
  const [confirmingTxn, setConfirmingTxn] = useState<UnifiedTransactionItem | null>(null);
  const [cashNotes, setCashNotes] = useState<string>('');
  const [isSubmittingCash, setIsSubmittingCash] = useState<boolean>(false);

  const fetchUnifiedTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: String(limit),
        category,
        channel,
        paymentMode,
        cashStatus,
        period,
      };

      if (period === 'custom') {
        if (startDate) params.startDate = startDate;
        if (endDate) params.endDate = endDate;
      }
      if (deferredSearch.trim()) {
        params.search = deferredSearch.trim();
      }

      const res = await api.get('/transactions/unified', { params });
      if (res.data?.success) {
        setTransactions(res.data.data || []);
        setTotalRows(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err) {
      console.error('Failed to fetch unified transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [page, limit, category, channel, paymentMode, cashStatus, period, startDate, endDate, deferredSearch]);

  useEffect(() => {
    fetchUnifiedTransactions();
  }, [fetchUnifiedTransactions]);

  useRealtimeSync(fetchUnifiedTransactions, ['transactions', 'tickets', 'donations', 'shifts', 'bookings']);

  // Reset page when filters change
  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    setPage(1);
  };
  const handleChannelChange = (ch: string) => {
    setChannel(ch);
    setPage(1);
  };
  const handlePaymentModeChange = (pm: string) => {
    setPaymentMode(pm);
    setPage(1);
  };
  const handleCashStatusChange = (cs: string) => {
    setCashStatus(cs);
    setPage(1);
  };
  const handlePeriodChange = (p: 'today' | 'yesterday' | 'week' | 'month' | 'custom') => {
    setPeriod(p);
    setPage(1);
  };

  // Confirm Cash Payment Action
  const handleConfirmCash = async () => {
    if (!confirmingTxn) return;
    setIsSubmittingCash(true);
    try {
      const res = await api.post('/transactions/confirm-cash-payment', {
        rawModel: confirmingTxn.rawModel,
        rawId: confirmingTxn.rawId,
        notes: cashNotes.trim() || 'Payment received at counter desk',
      });
      if (res.data?.success) {
        setConfirmingTxn(null);
        setCashNotes('');
        fetchUnifiedTransactions();
        alert(res.data.message || 'Cash payment confirmed successfully.');
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to confirm cash payment.');
    } finally {
      setIsSubmittingCash(false);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (transactions.length === 0) {
      alert('No transactions to export.');
      return;
    }
    const headers = [
      'Transaction ID',
      'Date & Time',
      'Category',
      'Item Description',
      'Channel',
      'Devotee / Customer Name',
      'Phone Number',
      'Payment Mode',
      'Status',
      'Total Amount (INR)',
      'Hall Advance Paid (INR)',
      'Hall Balance Due (INR)',
      'Handled By / Notes',
    ];

    const rows = transactions.map((t) => [
      t.transactionId,
      new Date(t.date).toLocaleString('en-IN'),
      t.category,
      `"${t.itemTitle.replace(/"/g, '""')}"`,
      t.channel,
      `"${t.customerName.replace(/"/g, '""')}"`,
      t.customerPhone,
      t.paymentMode,
      t.paymentStatus,
      t.totalAmount,
      t.hallAdvancePaid || 0,
      t.hallBalanceDue || 0,
      `"${(t.counterStaffName || t.counterNotes || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Temple_Revenue_Register_${period}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Format Indian Currency
  const formatINR = (val?: number) => {
    return (val || 0).toLocaleString('en-IN');
  };

  return (
    <div className="space-y-4">
      {/* 1. FINANCIAL SUMMARY KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Gross Total Revenue */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE2CF] shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#49332C]/70 uppercase tracking-wider">Gross Total Revenue</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
              <IndianRupee className="w-4 h-4 text-[#C69A45]" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-[#652D27]">₹{formatINR(summary.totalRevenue)}</span>
            <span className="text-[11px] font-semibold text-[#49332C]/60">({totalRows} entries)</span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#EDE2CF]/60 flex items-center justify-between text-[11px]">
            <span className="text-[#49332C]/70">Counter POS: ₹{formatINR(summary.channelTotals?.Counter?.total)}</span>
            <span className="text-[#652D27] font-bold">App: ₹{formatINR(summary.channelTotals?.['Mobile App']?.total)}</span>
          </div>
        </div>

        {/* Card 2: Cash In Hand / Collected */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE2CF] shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Cash Collected (Vault)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <Store className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-700">₹{formatINR(summary.totalCash)}</span>
            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
              Received ✓
            </span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#EDE2CF]/60 text-[11px] text-[#49332C]/70">
            Physical cash settled & recorded at temple counter
          </div>
        </div>

        {/* Card 3: Online & UPI Digital */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE2CF] shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-blue-800 uppercase tracking-wider">Digital / UPI / Online</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
              <Smartphone className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-blue-700">₹{formatINR(summary.totalOnline)}</span>
            <span className="text-[11px] font-bold text-blue-800 bg-blue-100 px-2 py-0.5 rounded-full">
              Instant Bank
            </span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#EDE2CF]/60 text-[11px] text-[#49332C]/70">
            Razorpay, UPI QR & Devotee App digital checkouts
          </div>
        </div>

        {/* Card 4: Pending Cash & Balance Due */}
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE2CF] shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">Pending Cash / Balance</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-amber-700">₹{formatINR(summary.pendingCash)}</span>
            <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
              To Collect
            </span>
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#EDE2CF]/60 text-[11px] text-[#49332C]/70">
            Pooja counter cash pending & Hall balance dues
          </div>
        </div>
      </div>

      {/* 2. CATEGORY BREAKDOWN TELEMETRY STRIP */}
      <div className="bg-white p-3.5 rounded-xl border border-[#EDE2CF] shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-[#652D27] mr-1">Category Revenues:</span>

          <button
            onClick={() => handleCategoryChange('All')}
            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              category === 'All'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'bg-[#FAF7EF] text-[#49332C] border border-[#EDE2CF] hover:bg-[#F3EDE2]'
            }`}
          >
            All Sections ({totalRows})
          </button>

          <button
            onClick={() => handleCategoryChange('Tickets')}
            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              category === 'Tickets'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'bg-[#FAF7EF] text-[#49332C] border border-[#EDE2CF] hover:bg-[#F3EDE2]'
            }`}
          >
            🎟️ Darshan Tickets: ₹{formatINR(summary.categoryTotals?.Tickets?.total)}
          </button>

          <button
            onClick={() => handleCategoryChange('Poojas')}
            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              category === 'Poojas'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'bg-[#FAF7EF] text-[#49332C] border border-[#EDE2CF] hover:bg-[#F3EDE2]'
            }`}
          >
            🙏 Sacred Poojas: ₹{formatINR(summary.categoryTotals?.Poojas?.total)}
          </button>

          <button
            onClick={() => handleCategoryChange('Donations')}
            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              category === 'Donations'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'bg-[#FAF7EF] text-[#49332C] border border-[#EDE2CF] hover:bg-[#F3EDE2]'
            }`}
          >
            🪙 Donations: ₹{formatINR(summary.categoryTotals?.Donations?.total)}
          </button>

          <button
            onClick={() => handleCategoryChange('Halls')}
            className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
              category === 'Halls'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'bg-[#FAF7EF] text-[#49332C] border border-[#EDE2CF] hover:bg-[#F3EDE2]'
            }`}
          >
            🏛️ Hall Bookings: ₹{formatINR(summary.categoryTotals?.Halls?.total)}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] hover:bg-[#F3EDE2] text-[#49332C] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            title="Download CSV statement"
          >
            <Download className="w-3.5 h-3.5 text-[#C69A45]" /> Export CSV
          </button>

          <button
            onClick={fetchUnifiedTransactions}
            className="px-3 py-1.5 rounded-lg bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* 3. COMPREHENSIVE FILTER TOOLBAR */}
      <div className="bg-white p-3.5 rounded-xl border border-[#EDE2CF] shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Time Period Selector */}
          <div className="flex items-center gap-1.5 bg-[#FAF7EF] p-1 rounded-lg border border-[#EDE2CF] text-xs font-semibold">
            {(['today', 'yesterday', 'week', 'month', 'custom'] as const).map((p) => (
              <button
                key={p}
                onClick={() => handlePeriodChange(p)}
                className={`px-3 py-1 rounded-md transition-all cursor-pointer capitalize ${
                  period === p ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs font-bold' : 'text-[#49332C]/70 hover:text-[#652D27]'
                }`}
              >
                {p === 'today'
                  ? "Today"
                  : p === 'yesterday'
                  ? 'Yesterday'
                  : p === 'week'
                  ? 'This Week'
                  : p === 'month'
                  ? 'This Month'
                  : 'Custom Dates'}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative min-w-[260px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#49332C]/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search devotee, phone, ID, hall, pooja..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg text-[#49332C] placeholder-[#49332C]/40 outline-none focus:border-[#652D27]"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#49332C]/40 hover:text-[#652D27]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Secondary Filter Row: Channel, Payment Mode, Cash Status */}
        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EDE2CF]/60 text-xs">
          {/* Channel Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[#49332C]/70">Channel:</span>
            <select
              value={channel}
              onChange={(e) => handleChannelChange(e.target.value)}
              className="bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] font-semibold rounded-lg px-2.5 py-1 outline-none cursor-pointer"
            >
              <option value="All">All Channels (Counter & App)</option>
              <option value="Counter">🏪 Counter (POS)</option>
              <option value="Mobile App">📱 Mobile App</option>
            </select>
          </div>

          {/* Payment Mode Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[#49332C]/70">Mode:</span>
            <select
              value={paymentMode}
              onChange={(e) => handlePaymentModeChange(e.target.value)}
              className="bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] font-semibold rounded-lg px-2.5 py-1 outline-none cursor-pointer"
            >
              <option value="All">All Payment Modes</option>
              <option value="Cash">💵 Cash</option>
              <option value="Online">⚡ Online / UPI / Card</option>
              <option value="UPI">UPI Only</option>
              <option value="Card">Card Only</option>
            </select>
          </div>

          {/* Cash Status Filter */}
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[#49332C]/70">Payment Status:</span>
            <select
              value={cashStatus}
              onChange={(e) => handleCashStatusChange(e.target.value)}
              className="bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] font-semibold rounded-lg px-2.5 py-1 outline-none cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="Received">✅ Received / Captured</option>
              <option value="Pending">⏳ Pending Cash / Balance Due</option>
            </select>
          </div>

          {/* Custom Date Pickers */}
          {period === 'custom' && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="font-bold text-[#49332C]/70">Range:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] rounded-lg px-2 py-1 text-xs outline-none"
              />
              <span className="text-[#49332C]/60">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] rounded-lg px-2 py-1 text-xs outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* 4. MASTER TRANSACTIONS TABLE */}
      <div className="bg-white rounded-xl border border-[#EDE2CF] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
            <thead className="bg-[#FAF7EF]">
              <tr>
                <th className="px-3.5 py-3 text-left font-bold text-[#652D27]">Date & Time</th>
                <th className="px-3.5 py-3 text-left font-bold text-[#652D27]">Transaction ID</th>
                <th className="px-3.5 py-3 text-left font-bold text-[#652D27]">Category & Item</th>
                <th className="px-3.5 py-3 text-left font-bold text-[#652D27]">Channel</th>
                <th className="px-3.5 py-3 text-left font-bold text-[#652D27]">Devotee / Customer</th>
                <th className="px-3.5 py-3 text-right font-bold text-[#652D27]">Total Amount</th>
                <th className="px-3.5 py-3 text-center font-bold text-[#652D27]">Payment Mode</th>
                <th className="px-3.5 py-3 text-center font-bold text-[#652D27]">Status</th>
                <th className="px-3.5 py-3 text-center font-bold text-[#652D27]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/60 bg-white">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#49332C]/60">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <RefreshCw className="w-6 h-6 animate-spin text-[#C69A45]" />
                      <span>Loading unified revenue ledger...</span>
                    </div>
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-[#49332C]/60">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <FileText className="w-8 h-8 text-[#C69A45]/60" />
                      <span className="font-bold text-sm text-[#49332C]">No transactions found</span>
                      <span className="text-xs text-[#49332C]/60">
                        Try adjusting your category, date, or channel filter.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                transactions.map((t) => {
                  const isPending = !t.cashReceived || t.paymentStatus === 'Pending Cash' || (t.isHallBooking && (t.hallBalanceDue || 0) > 0);

                  return (
                    <tr key={t.id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                      {/* Date & Time */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="font-semibold text-[#49332C]">
                          {new Date(t.date).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                        <div className="text-[10px] text-[#49332C]/60">
                          {new Date(t.date).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </td>

                      {/* Transaction ID */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono font-bold text-[#652D27]">
                        {t.transactionId}
                      </td>

                      {/* Category & Item */}
                      <td className="px-3.5 py-2.5 max-w-[220px]">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mb-0.5 ${
                            t.category === 'Poojas'
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : t.category === 'Halls'
                              ? 'bg-purple-100 text-purple-900 border border-purple-300'
                              : t.category === 'Tickets'
                              ? 'bg-blue-100 text-blue-900 border border-blue-300'
                              : 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                          }`}
                        >
                          {t.categoryBadge}
                        </span>
                        <div className="font-semibold text-[#49332C] truncate" title={t.itemTitle}>
                          {t.itemTitle}
                        </div>
                      </td>

                      {/* Channel */}
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        {t.channel === 'Counter' ? (
                          <div className="flex items-center gap-1.5 text-emerald-800">
                            <Store className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="font-semibold text-[11px]">Counter POS</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-blue-800">
                            <Smartphone className="w-3.5 h-3.5 text-blue-600" />
                            <span className="font-semibold text-[11px]">Mobile App</span>
                          </div>
                        )}
                        <div className="text-[10px] text-[#49332C]/50 truncate max-w-[120px]">
                          {t.counterStaffName || 'Devotee Gateway'}
                        </div>
                      </td>

                      {/* Devotee / Customer */}
                      <td className="px-3.5 py-2.5 max-w-[180px]">
                        <div className="font-bold text-[#49332C] truncate">{t.customerName}</div>
                        <div className="text-[10px] text-[#49332C]/60 flex items-center gap-1">
                          <Phone className="w-2.5 h-2.5 text-[#C69A45]" />
                          {t.customerPhone}
                        </div>
                      </td>

                      {/* Total Amount & Hall Breakdown */}
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        <div className="font-bold text-sm text-[#652D27] font-mono">₹{formatINR(t.totalAmount)}</div>
                        {t.isHallBooking && (
                          <div className="text-[10px] space-y-0.5 mt-0.5">
                            <div className="text-emerald-700 font-medium">Adv: ₹{formatINR(t.hallAdvancePaid)}</div>
                            {(t.hallBalanceDue || 0) > 0 ? (
                              <div className="text-amber-800 font-bold">Due: ₹{formatINR(t.hallBalanceDue)}</div>
                            ) : (
                              <div className="text-emerald-800 font-bold">Balance: ₹0</div>
                            )}
                          </div>
                        )}
                      </td>

                      {/* Payment Mode */}
                      <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.isCash
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              : 'bg-blue-50 text-blue-800 border border-blue-300'
                          }`}
                        >
                          {t.paymentMode}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                        {t.paymentStatus === 'Received' || t.paymentStatus === 'Fully Paid' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            ✓ {t.paymentStatus}
                          </span>
                        ) : t.paymentStatus === 'Advance Paid' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                            ● Advance Paid
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                            ⏳ Pending Cash
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setSelectedTxn(t)}
                            className="p-1 rounded bg-[#FAF7EF] border border-[#EDE2CF] hover:bg-[#F3EDE2] text-[#652D27] cursor-pointer"
                            title="View Full Devotee & Transaction Audit Voucher"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {isPending && (t.rawModel === 'PoojaBooking' || t.rawModel === 'FunctionBooking' || t.rawModel === 'Ticket') && (
                            <button
                              onClick={() => {
                                setConfirmingTxn(t);
                                setCashNotes(`Cash received at Counter Desk by ${t.counterStaffName || 'Staff'}`);
                              }}
                              className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[10px] cursor-pointer shadow-xs inline-flex items-center gap-1"
                              title="Record cash received and finalize booking pass"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Receive
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Strip */}
        <div className="p-3 bg-[#FAF7EF] border-t border-[#EDE2CF] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-[#49332C]/70 font-medium">
            Showing <span className="font-bold text-[#652D27]">{transactions.length}</span> of{' '}
            <span className="font-bold text-[#652D27]">{totalRows}</span> unified transactions
          </div>

          <Pagination
            currentPage={page}
            totalItems={totalRows}
            itemsPerPage={limit}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>

      {/* 5. MODAL: DETAILED TRANSACTION AUDIT VOUCHER (EYE ICON) */}
      {selectedTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-[#EDE2CF] shadow-xl max-w-xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-[#652D27] text-[#FAF7EF] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#C69A45]" />
                <div>
                  <h3 className="font-bold text-sm">Official Transaction Voucher</h3>
                  <p className="text-[10px] text-[#FAF7EF]/80 font-mono">{selectedTxn.transactionId}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTxn(null)}
                className="p-1 rounded-lg text-[#FAF7EF]/70 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs text-[#49332C]">
              {/* Category & Status Banner */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF]">
                <div>
                  <span className="text-[10px] font-bold text-[#49332C]/60 uppercase">Category</span>
                  <div className="font-bold text-sm text-[#652D27]">{selectedTxn.categoryBadge}</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-[#49332C]/60 uppercase">Status</span>
                  <div>
                    <span className="inline-flex px-2 py-0.5 rounded-full font-bold text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-300">
                      {selectedTxn.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Devotee / Customer Information */}
              <div className="p-3.5 rounded-xl border border-[#EDE2CF] space-y-2">
                <div className="font-bold text-[#652D27] flex items-center gap-1.5 border-b border-[#EDE2CF]/60 pb-1.5">
                  <User className="w-4 h-4 text-[#C69A45]" /> Devotee Information
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[#49332C]/60">Full Name:</span>
                    <p className="font-bold text-[#49332C]">{selectedTxn.customerName}</p>
                  </div>
                  <div>
                    <span className="text-[#49332C]/60">Contact Phone:</span>
                    <p className="font-bold text-[#49332C]">{selectedTxn.customerPhone}</p>
                  </div>
                  {selectedTxn.additionalMeta?.gotra && (
                    <div>
                      <span className="text-[#49332C]/60">Gotram:</span>
                      <p className="font-semibold">{selectedTxn.additionalMeta.gotra}</p>
                    </div>
                  )}
                  {selectedTxn.additionalMeta?.sankalpam && (
                    <div>
                      <span className="text-[#49332C]/60">Sankalpam:</span>
                      <p className="font-semibold">{selectedTxn.additionalMeta.sankalpam}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Booking & Service Item Details */}
              <div className="p-3.5 rounded-xl border border-[#EDE2CF] space-y-2">
                <div className="font-bold text-[#652D27] flex items-center gap-1.5 border-b border-[#EDE2CF]/60 pb-1.5">
                  <Sparkles className="w-4 h-4 text-[#C69A45]" /> Service / Ceremony Details
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2">
                    <span className="text-[#49332C]/60">Description:</span>
                    <p className="font-bold text-[#49332C]">{selectedTxn.itemTitle}</p>
                  </div>
                  <div>
                    <span className="text-[#49332C]/60">Transaction Date:</span>
                    <p className="font-semibold">{new Date(selectedTxn.date).toLocaleString('en-IN')}</p>
                  </div>
                  <div>
                    <span className="text-[#49332C]/60">Channel / Origin:</span>
                    <p className="font-semibold">{selectedTxn.channel} ({selectedTxn.counterStaffName || 'Staff'})</p>
                  </div>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="p-3.5 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] space-y-2">
                <div className="font-bold text-[#652D27] flex items-center gap-1.5 border-b border-[#EDE2CF]/60 pb-1.5">
                  <IndianRupee className="w-4 h-4 text-[#C69A45]" /> Financial Audit
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-[#49332C]/70">Total Scheduled Amount:</span>
                    <span className="font-mono font-bold text-base text-[#652D27]">₹{formatINR(selectedTxn.totalAmount)}</span>
                  </div>

                  {selectedTxn.isHallBooking && (
                    <>
                      <div className="flex justify-between items-center text-emerald-700">
                        <span>Advance Paid:</span>
                        <span className="font-mono font-bold">₹{formatINR(selectedTxn.hallAdvancePaid)}</span>
                      </div>
                      <div className="flex justify-between items-center text-amber-800">
                        <span>Balance Due:</span>
                        <span className="font-mono font-bold">₹{formatINR(selectedTxn.hallBalanceDue)}</span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between items-center pt-1 border-t border-[#EDE2CF]/60">
                    <span className="text-[#49332C]/70">Payment Mode:</span>
                    <span className="font-bold">{selectedTxn.paymentMode}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 bg-[#FAF7EF] border-t border-[#EDE2CF] flex items-center justify-between">
              <button
                onClick={() => window.print()}
                className="px-3.5 py-1.5 bg-white border border-[#EDE2CF] hover:bg-[#F3EDE2] text-[#49332C] font-bold rounded-lg text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Printer className="w-3.5 h-3.5 text-[#C69A45]" /> Print Voucher
              </button>

              <button
                onClick={() => setSelectedTxn(null)}
                className="px-4 py-1.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-lg text-xs cursor-pointer shadow-xs"
              >
                Close Voucher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL: CONFIRM CASH PAYMENT */}
      {confirmingTxn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl border border-[#EDE2CF] shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 bg-emerald-800 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
                <h3 className="font-bold text-sm">Confirm Cash Collection</h3>
              </div>
              <button onClick={() => setConfirmingTxn(null)} className="text-white/70 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-3.5 text-xs text-[#49332C]">
              <p className="text-xs text-[#49332C]/80">
                You are recording cash payment received at the counter for this booking:
              </p>

              <div className="p-3 bg-[#FAF7EF] rounded-xl border border-[#EDE2CF] space-y-1">
                <div className="flex justify-between">
                  <span className="font-semibold">Transaction ID:</span>
                  <span className="font-mono font-bold text-[#652D27]">{confirmingTxn.transactionId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Devotee Name:</span>
                  <span className="font-bold">{confirmingTxn.customerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold">Item:</span>
                  <span className="font-medium truncate max-w-[200px]">{confirmingTxn.itemTitle}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#EDE2CF] text-sm">
                  <span className="font-bold text-[#652D27]">Amount to Receive:</span>
                  <span className="font-bold font-mono text-emerald-700">
                    ₹{formatINR(confirmingTxn.isHallBooking && (confirmingTxn.hallBalanceDue || 0) > 0 ? confirmingTxn.hallBalanceDue : confirmingTxn.totalAmount)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#652D27] mb-1">Receipt / Audit Remarks</label>
                <textarea
                  rows={2}
                  value={cashNotes}
                  onChange={(e) => setCashNotes(e.target.value)}
                  placeholder="e.g. Received full balance cash from host at temple office desk."
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg text-[#49332C] outline-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmingTxn(null)}
                  className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCash}
                  disabled={isSubmittingCash}
                  className="flex-1 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingCash ? 'Recording...' : 'Confirm Cash Received'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
