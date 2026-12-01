import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertCircle,
  Eye,
  Banknote,
  Calendar,
  User,
  Phone,
  RefreshCw,
  X,
  CreditCard,
  Building,
  Check,
} from 'lucide-react';
import api from '../../services/api';

interface RefundItem {
  id: string;
  rawId: string;
  rawModel: string;
  bookingRef: string;
  category: string;
  serviceName: string;
  customerName: string;
  customerPhone: string;
  originalAmount: number;
  originalPaymentMode: string;
  requestedDate: string;
  reason: string;
  refundStatus: 'pending' | 'settled' | 'rejected';
  refundAmount: number;
  refundDate?: string;
  settledBy?: string;
  refundMode?: string;
  refundRef?: string;
  notes?: string;
}

interface RefundStats {
  totalCount: number;
  pendingCount: number;
  settledCount: number;
  totalRefundedAmount: number;
}

export const RefundsManagement: React.FC = () => {
  const [refunds, setRefunds] = useState<RefundItem[]>([]);
  const [stats, setStats] = useState<RefundStats>({
    totalCount: 0,
    pendingCount: 0,
    settledCount: 0,
    totalRefundedAmount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Settlement Modal State
  const [settleModalOpen, setSettleModalOpen] = useState(false);
  const [selectedRefund, setSelectedRefund] = useState<RefundItem | null>(null);
  const [settleAmount, setSettleAmount] = useState<number>(0);
  const [settleMode, setSettleMode] = useState<'Cash' | 'Bank Transfer' | 'UPI' | 'Card'>('Cash');
  const [settleRef, setSettleRef] = useState('');
  const [settleNotes, setSettleNotes] = useState('');
  const [submittingSettle, setSubmittingSettle] = useState(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Detail Modal State
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [inspectRefund, setInspectRefund] = useState<RefundItem | null>(null);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const fetchRefunds = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/transactions/refunds', {
        params: {
          category: categoryFilter,
          status: statusFilter,
          search: searchQuery,
        },
      });

      if (res.data?.success) {
        setRefunds(res.data.data || []);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      }
    } catch (err: any) {
      console.error('Failed to load refunds:', err);
      showToast(err.response?.data?.message || 'Failed to load refund records', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [categoryFilter, statusFilter, searchQuery]);

  useEffect(() => {
    fetchRefunds();
  }, [fetchRefunds]);

  const handleOpenSettle = (item: RefundItem) => {
    setSelectedRefund(item);
    setSettleAmount(item.refundAmount || item.originalAmount);
    setSettleMode(item.originalPaymentMode?.toLowerCase().includes('cash') ? 'Cash' : 'Bank Transfer');
    setSettleRef(`RFD-${Date.now().toString().slice(-6)}`);
    setSettleNotes(`Refund processed & handed over on ${new Date().toLocaleDateString('en-IN')}`);
    setSettleModalOpen(true);
  };

  const handleExecuteSettle = async () => {
    if (!selectedRefund) return;
    try {
      setSubmittingSettle(true);
      const res = await api.post('/transactions/settle-refund', {
        rawModel: selectedRefund.rawModel,
        rawId: selectedRefund.rawId,
        refundAmount: settleAmount,
        refundMode: settleMode,
        refundRef: settleRef,
        notes: settleNotes,
      });

      if (res.data?.success) {
        showToast(res.data.message || 'Refund successfully settled!');
        setSettleModalOpen(false);
        fetchRefunds();
      }
    } catch (err: any) {
      console.error('Settlement error:', err);
      showToast(err.response?.data?.message || 'Failed to settle refund', 'error');
    } finally {
      setSubmittingSettle(false);
    }
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '-';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-xl text-sm font-semibold transition-all duration-300 ${
            toastMessage.type === 'success'
              ? 'bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]'
              : 'bg-[#9E2A2B] text-white'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-[#C69A45]" />
          ) : (
            <AlertCircle className="w-5 h-5 text-white" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#652D27] flex items-center justify-center text-[#FAF7EF] shadow-inner">
            <RotateCcw className="w-7 h-7 text-[#C69A45]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#652D27]">Refunds & Cancellations Ledger</h1>
              <span className="text-xs bg-[#652D27]/10 text-[#652D27] px-2.5 py-0.5 rounded-full font-semibold border border-[#652D27]/20">
                Audit Registry
              </span>
            </div>
            <p className="text-sm text-[#49332C]/80 mt-1">
              Track, audit, and disburse devotee refunds across Sacred Poojas, Hall Bookings, Darshan Tickets, and Donations.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto">
          <button
            onClick={() => {
              setRefreshing(true);
              fetchRefunds();
            }}
            disabled={refreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#EDE2CF] bg-white text-[#49332C] hover:bg-[#FDFBF7] font-medium text-sm transition shadow-sm active:scale-95"
          >
            <RefreshCw className={`w-4 h-4 text-[#C69A45] ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Records */}
        <div className="bg-white border border-[#EDE2CF] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#49332C]/70">
              Total Refund Cases
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] flex items-center justify-center text-[#652D27]">
              <RotateCcw className="w-4 h-4 text-[#C69A45]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#652D27]">{stats.totalCount}</span>
            <span className="text-xs text-[#49332C]/70">all time</span>
          </div>
        </div>

        {/* Pending Settlement */}
        <div className="bg-white border border-[#EDE2CF] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#49332C]/70">
              Pending Settlements
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-700">
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-amber-700">{stats.pendingCount}</span>
            <span className="text-xs text-amber-600 font-medium">Action Required</span>
          </div>
        </div>

        {/* Settled Refunds */}
        <div className="bg-white border border-[#EDE2CF] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#49332C]/70">
              Settled & Refunded
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-700">{stats.settledCount}</span>
            <span className="text-xs text-emerald-600 font-medium">Reconciled</span>
          </div>
        </div>

        {/* Total Value Refunded */}
        <div className="bg-white border border-[#EDE2CF] rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#49332C]/70">
              Total Disbursed Value
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] flex items-center justify-center text-[#652D27]">
              <Banknote className="w-4 h-4 text-[#C69A45]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-[#652D27]">
              ₹{stats.totalRefundedAmount.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-[#49332C]/70">settled to devotees</span>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-white border border-[#EDE2CF] rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#49332C]/50" />
          <input
            type="text"
            placeholder="Search by Reference ID, Devotee Name, Phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#FAF7EF]/60 border border-[#EDE2CF] rounded-xl focus:outline-none focus:border-[#C69A45] focus:bg-white text-[#49332C] transition"
          />
        </div>

        {/* Filter Badges */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Tabs */}
          <div className="flex items-center bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF] text-xs">
            {['All', 'Poojas', 'Halls', 'Tickets'].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  categoryFilter === cat
                    ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                    : 'text-[#49332C] hover:text-[#652D27]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Status Tabs */}
          <div className="flex items-center bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF] text-xs">
            {['All', 'pending', 'settled'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition ${
                  statusFilter === st
                    ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                    : 'text-[#49332C] hover:text-[#652D27]'
                }`}
              >
                {st === 'All' ? 'All Status' : st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Refunds Table */}
      <div className="bg-white border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#C69A45] animate-spin" />
            <p className="text-sm font-semibold text-[#49332C]">Loading refunds and cancellations...</p>
          </div>
        ) : refunds.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center mx-auto text-[#652D27]">
              <CheckCircle2 className="w-8 h-8 text-[#C69A45]" />
            </div>
            <h3 className="text-lg font-bold text-[#652D27]">No Refund Cases Found</h3>
            <p className="text-sm text-[#49332C]/70 max-w-md mx-auto">
              There are currently no cancellation or refund records matching the selected filter criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-xs font-bold text-[#652D27] uppercase tracking-wider">
                  <th className="py-3.5 px-4">Booking Ref</th>
                  <th className="py-3.5 px-4">Devotee / Customer</th>
                  <th className="py-3.5 px-4">Service Booked</th>
                  <th className="py-3.5 px-4">Original Amount</th>
                  <th className="py-3.5 px-4">Refund Amount</th>
                  <th className="py-3.5 px-4">Status & Details</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/60 text-sm">
                {refunds.map((item) => {
                  const isSettled = item.refundStatus === 'settled';
                  return (
                    <tr key={item.id} className="hover:bg-[#FAF7EF]/40 transition group">
                      {/* Booking Ref */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-bold text-[#652D27]">{item.bookingRef}</div>
                        <div className="text-xs text-[#49332C]/60 flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-[#C69A45]" />
                          {formatDate(item.requestedDate)}
                        </div>
                      </td>

                      {/* Devotee */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#49332C] flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-[#C69A45]" />
                          {item.customerName}
                        </div>
                        <div className="text-xs text-[#49332C]/70 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-[#49332C]/40" />
                          {item.customerPhone}
                        </div>
                      </td>

                      {/* Service Booked */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-[#49332C]">{item.serviceName}</div>
                        <span className="inline-block mt-1 text-[11px] px-2 py-0.5 rounded font-semibold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                          {item.category}
                        </span>
                      </td>

                      {/* Original Amount */}
                      <td className="py-3.5 px-4 font-semibold text-[#49332C]">
                        ₹{item.originalAmount.toLocaleString('en-IN')}
                        <div className="text-xs font-normal text-[#49332C]/60 mt-0.5">
                          via {item.originalPaymentMode}
                        </div>
                      </td>

                      {/* Refund Amount */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-[#9E2A2B] text-base">
                          ₹{item.refundAmount.toLocaleString('en-IN')}
                        </span>
                        {item.refundMode && item.refundMode !== '-' && (
                          <div className="text-xs text-[#49332C]/70 mt-0.5">
                            via {item.refundMode}
                          </div>
                        )}
                      </td>

                      {/* Status & Details */}
                      <td className="py-3.5 px-4">
                        {isSettled ? (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Settled & Refunded
                            </span>
                            <div className="text-xs text-emerald-800 font-medium mt-1">
                              Refunded on {formatDate(item.refundDate)}
                            </div>
                            {item.settledBy && (
                              <div className="text-[11px] text-[#49332C]/60">
                                Staff: {item.settledBy}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              Pending Settlement
                            </span>
                            <div className="text-xs text-[#49332C]/70 mt-1 line-clamp-1">
                              Reason: {item.reason}
                            </div>
                          </div>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setInspectRefund(item);
                              setDetailModalOpen(true);
                            }}
                            className="p-2 rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] hover:bg-white text-[#652D27] transition"
                            title="Inspect Details"
                          >
                            <Eye className="w-4 h-4 text-[#C69A45]" />
                          </button>

                          {!isSettled && (
                            <button
                              onClick={() => handleOpenSettle(item)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] text-xs font-bold transition shadow-sm active:scale-95"
                            >
                              <Banknote className="w-3.5 h-3.5 text-[#C69A45]" />
                              <span>Settle & Refund</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Settle Refund Action Modal */}
      {settleModalOpen && selectedRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#EDE2CF] max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setSettleModalOpen(false)}
              className="absolute top-5 right-5 p-1 rounded-lg text-[#49332C]/60 hover:text-[#652D27] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
                <Banknote className="w-6 h-6 text-[#C69A45]" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#652D27]">Settle Devotee Refund</h3>
                <p className="text-xs text-[#49332C]/70">
                  Record disbursement for {selectedRefund.bookingRef}
                </p>
              </div>
            </div>

            {/* Devotee Summary Card */}
            <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Devotee Name:</span>
                <span className="font-bold text-[#49332C]">{selectedRefund.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Service Booked:</span>
                <span className="font-bold text-[#49332C]">{selectedRefund.serviceName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Original Paid Amount:</span>
                <span className="font-bold text-[#49332C]">
                  ₹{selectedRefund.originalAmount} ({selectedRefund.originalPaymentMode})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Cancellation Reason:</span>
                <span className="font-semibold text-[#9E2A2B]">{selectedRefund.reason}</span>
              </div>
            </div>

            {/* Input Form */}
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-[#652D27] uppercase tracking-wider mb-1.5">
                  Refund Disbursement Amount (₹) *
                </label>
                <input
                  type="number"
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(Number(e.target.value))}
                  className="w-full px-4 py-2.5 font-bold text-lg bg-[#FAF7EF]/60 border border-[#EDE2CF] rounded-xl focus:outline-none focus:border-[#C69A45] focus:bg-white text-[#652D27]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#652D27] uppercase tracking-wider mb-1.5">
                  Disbursement Mode *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Cash', 'Bank Transfer', 'UPI', 'Card'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setSettleMode(mode)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        settleMode === mode
                          ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27]'
                          : 'bg-[#FAF7EF]/50 text-[#49332C] border-[#EDE2CF] hover:bg-white'
                      }`}
                    >
                      {settleMode === mode && <Check className="w-3.5 h-3.5 text-[#C69A45]" />}
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#652D27] uppercase tracking-wider mb-1.5">
                  Disbursement Reference / Voucher No.
                </label>
                <input
                  type="text"
                  value={settleRef}
                  onChange={(e) => setSettleRef(e.target.value)}
                  placeholder="e.g. CASH-VOUCHER-01, UPI-RR-19348..."
                  className="w-full px-4 py-2 text-sm bg-[#FAF7EF]/60 border border-[#EDE2CF] rounded-xl focus:outline-none focus:border-[#C69A45] focus:bg-white text-[#49332C]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#652D27] uppercase tracking-wider mb-1.5">
                  Audit Notes & Handover Remarks
                </label>
                <textarea
                  rows={2}
                  value={settleNotes}
                  onChange={(e) => setSettleNotes(e.target.value)}
                  className="w-full px-4 py-2 text-sm bg-[#FAF7EF]/60 border border-[#EDE2CF] rounded-xl focus:outline-none focus:border-[#C69A45] focus:bg-white text-[#49332C]"
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSettleModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-[#EDE2CF] text-[#49332C] hover:bg-[#FAF7EF] text-sm font-semibold transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteSettle}
                disabled={submittingSettle}
                className="px-6 py-2.5 rounded-xl bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] text-sm font-bold flex items-center gap-2 shadow-md transition active:scale-95 disabled:opacity-50"
              >
                {submittingSettle ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[#C69A45]" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#C69A45]" />
                )}
                <span>Confirm & Settle Refund</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Detail Modal */}
      {detailModalOpen && inspectRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-2xl border border-[#EDE2CF] max-w-lg w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setDetailModalOpen(false)}
              className="absolute top-5 right-5 p-1 rounded-lg text-[#49332C]/60 hover:text-[#652D27] transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
                <Eye className="w-6 h-6 text-[#C69A45]" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#652D27]">Refund Audit Record</h3>
                <p className="text-xs text-[#49332C]/70">{inspectRefund.bookingRef}</p>
              </div>
            </div>

            <div className="space-y-3 text-sm divide-y divide-[#EDE2CF]/60">
              <div className="pt-2 flex justify-between">
                <span className="text-[#49332C]/70">Devotee Name:</span>
                <span className="font-bold text-[#49332C]">{inspectRefund.customerName}</span>
              </div>
              <div className="pt-2 flex justify-between">
                <span className="text-[#49332C]/70">Phone Number:</span>
                <span className="font-medium text-[#49332C]">{inspectRefund.customerPhone}</span>
              </div>
              <div className="pt-2 flex justify-between">
                <span className="text-[#49332C]/70">Offering / Service:</span>
                <span className="font-medium text-[#49332C]">{inspectRefund.serviceName}</span>
              </div>
              <div className="pt-2 flex justify-between">
                <span className="text-[#49332C]/70">Original Payment:</span>
                <span className="font-bold text-[#49332C]">
                  ₹{inspectRefund.originalAmount} ({inspectRefund.originalPaymentMode})
                </span>
              </div>
              <div className="pt-2 flex justify-between">
                <span className="text-[#49332C]/70">Refund Amount:</span>
                <span className="font-bold text-[#9E2A2B] text-base">
                  ₹{inspectRefund.refundAmount}
                </span>
              </div>
              <div className="pt-2 flex justify-between">
                <span className="text-[#49332C]/70">Settlement Status:</span>
                <span
                  className={`font-bold capitalize ${
                    inspectRefund.refundStatus === 'settled' ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {inspectRefund.refundStatus}
                </span>
              </div>
              {inspectRefund.refundDate && (
                <div className="pt-2 flex justify-between">
                  <span className="text-[#49332C]/70">Refunded Date:</span>
                  <span className="font-medium text-[#49332C]">{formatDate(inspectRefund.refundDate)}</span>
                </div>
              )}
              {inspectRefund.settledBy && (
                <div className="pt-2 flex justify-between">
                  <span className="text-[#49332C]/70">Processed By:</span>
                  <span className="font-medium text-[#49332C]">{inspectRefund.settledBy}</span>
                </div>
              )}
              {inspectRefund.refundRef && inspectRefund.refundRef !== '-' && (
                <div className="pt-2 flex justify-between">
                  <span className="text-[#49332C]/70">Refund Reference:</span>
                  <span className="font-mono text-[#652D27]">{inspectRefund.refundRef}</span>
                </div>
              )}
              <div className="pt-2 space-y-1">
                <span className="text-[#49332C]/70 text-xs">Reason / Audit Remarks:</span>
                <p className="text-xs text-[#49332C] bg-[#FAF7EF] p-2.5 rounded-lg border border-[#EDE2CF]">
                  {inspectRefund.reason || inspectRefund.notes || 'No remarks recorded.'}
                </p>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setDetailModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-[#652D27] text-[#FAF7EF] text-sm font-bold hover:bg-[#49332C] transition"
              >
                Close Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
