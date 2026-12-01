import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Banknote,
  Search,
  Eye,
  CheckCircle2,
  Clock,
  Filter,
  RefreshCw,
  Building2,
  Sparkles,
  Phone,
  Calendar,
  X,
  CreditCard,
  User,
  Users,
  AlertCircle,
  FileText,
  Printer,
  Receipt,
  Layers,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/common/ToastContext';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useAuthStore } from '../../store/authStore';

export interface UnifiedCashItem {
  id: string;
  sourceType: 'Pooja' | 'FunctionHall';
  bookingNumber: string;
  customerName: string;
  customerPhone: string;
  customerGotra?: string;
  customerNakshatra?: string;
  customerRashi?: string;
  serviceTitle: string;
  serviceSubtext: string;
  eventDate: string;
  bookingDate: string;
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  paymentMode: string;
  isPendingCash: boolean;
  isFullyPaid: boolean;
  familyMembers?: Array<{ name: string; relationship: string; nakshatra?: string; gotram?: string }>;
  primaryPersons?: string;
  guestCount?: number;
  venueName?: string;
  slotTimings?: string;
  specialRequests?: string;
  collectedBy?: string;
  collectedAt?: string;
  rawPooja?: any;
  rawHall?: any;
}

export default function OfflineCashDesk() {
  const { user } = useAuthStore();
  const { showSuccess, showError } = useToast();

  const [loading, setLoading] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'pooja' | 'hall'>('all');
  const [statusFilter, setStatusFilter] = useState<'pending' | 'received' | 'all'>('pending');
  const [searchQuery, setSearchQuery] = useState('');

  const [poojaItems, setPoojaItems] = useState<UnifiedCashItem[]>([]);
  const [hallItems, setHallItems] = useState<UnifiedCashItem[]>([]);

  // Modals
  const [detailItem, setDetailItem] = useState<UnifiedCashItem | null>(null);
  const [confirmCashItem, setConfirmCashItem] = useState<UnifiedCashItem | null>(null);
  const [collectAmount, setCollectAmount] = useState<number>(0);
  const [collectMode, setCollectMode] = useState<'Cash' | 'UPI'>('Cash');
  const [collectNotes, setCollectNotes] = useState('Collected at Temple Cash Desk');
  const [isSubmittingCash, setIsSubmittingCash] = useState(false);

  const fetchAllCashBookings = useCallback(async () => {
    try {
      setLoading(true);
      const [poojaRes, hallRes] = await Promise.all([
        api.get('/pooja-bookings?limit=150').catch(() => ({ data: { success: false, data: [] } })),
        api.get('/function-bookings?limit=150').catch(() => ({ data: { success: false, data: [] } })),
      ]);

      // Normalize Pooja bookings
      const poojas: UnifiedCashItem[] = [];
      if (poojaRes.data?.success && Array.isArray(poojaRes.data.data)) {
        poojaRes.data.data.forEach((p: any) => {
          const isPending = p.paymentStatus === 'pending_counter_payment' || p.bookingStatus === 'pending_cash';
          const isPaid = p.paymentStatus === 'completed' || p.bookingStatus === 'confirmed';

          poojas.push({
            id: p._id,
            sourceType: 'Pooja',
            bookingNumber: p.uniqueBookingCode || `PJ-${p._id.slice(-6).toUpperCase()}`,
            customerName: p.devoteeName,
            customerPhone: p.devoteePhone,
            customerGotra: p.devoteeGotra,
            customerNakshatra: p.devoteeNakshatra,
            customerRashi: p.devoteeRashi,
            serviceTitle: p.poojaName,
            serviceSubtext: `${p.duration || 'Single Day'} • ${p.deityName || 'Moolavirat Sannidhi'}`,
            eventDate: p.startDate ? new Date(p.startDate).toLocaleDateString('en-IN') : 'Scheduled',
            bookingDate: p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : '',
            totalAmount: p.amount || 0,
            paidAmount: isPaid ? (p.amount || 0) : 0,
            pendingAmount: isPending ? (p.amount || 0) : 0,
            paymentMode: p.paymentMode || 'Cash',
            isPendingCash: isPending,
            isFullyPaid: isPaid,
            familyMembers: p.familyMembers || [],
            collectedBy: p.cashCollectedBy?.name || p.cashCollectedBy?.firstName || undefined,
            collectedAt: p.cashCollectedAt,
            rawPooja: p,
          });
        });
      }
      setPoojaItems(poojas);

      // Normalize Function Hall bookings
      const halls: UnifiedCashItem[] = [];
      if (hallRes.data?.success && Array.isArray(hallRes.data.data)) {
        hallRes.data.data.forEach((h: any) => {
          const isPending = h.paymentStatus === 'pending_cash' || h.balanceDue > 0;
          const isPaid = h.paymentStatus === 'fully_paid';

          halls.push({
            id: h._id,
            sourceType: 'FunctionHall',
            bookingNumber: h.bookingNumber || `FB-${h._id.slice(-6).toUpperCase()}`,
            customerName: h.devoteeName,
            customerPhone: h.devoteePhone,
            serviceTitle: h.venueName || 'Kalyana Mandapam',
            serviceSubtext: `${h.eventType || 'Sacred Event'} • ${h.slotTimings || 'Full Day'}`,
            eventDate: h.startDate ? new Date(h.startDate).toLocaleDateString('en-IN') : 'Scheduled',
            bookingDate: h.createdAt ? new Date(h.createdAt).toLocaleDateString('en-IN') : '',
            totalAmount: h.totalAmount || 0,
            paidAmount: h.advancePaid || 0,
            pendingAmount: h.balanceDue || (h.totalAmount - (h.advancePaid || 0)),
            paymentMode: h.paymentMode || 'Cash',
            isPendingCash: isPending,
            isFullyPaid: isPaid,
            primaryPersons: h.primaryPersons,
            guestCount: h.guestCount,
            venueName: h.venueName,
            slotTimings: h.slotTimings,
            specialRequests: h.specialRequests,
            collectedBy: h.advancePayment?.collectedByName || h.balancePayment?.collectedByName,
            collectedAt: h.balancePayment?.paidAt || h.advancePayment?.paidAt,
            rawHall: h,
          });
        });
      }
      setHallItems(halls);
    } catch (err) {
      console.error('Failed to load offline cash desk items:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllCashBookings();
  }, [fetchAllCashBookings]);

  useRealtimeSync(fetchAllCashBookings, ['pooja_bookings', 'function_bookings']);

  // Combined & Filtered Items
  const filteredItems = useMemo(() => {
    let combined: UnifiedCashItem[] = [];
    if (filterType === 'all') combined = [...poojaItems, ...hallItems];
    else if (filterType === 'pooja') combined = [...poojaItems];
    else combined = [...hallItems];

    return combined.filter((item) => {
      // Status filter
      if (statusFilter === 'pending' && !item.isPendingCash) return false;
      if (statusFilter === 'received' && item.isPendingCash) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.customerName.toLowerCase().includes(q);
        const matchesPhone = item.customerPhone.includes(q);
        const matchesCode = item.bookingNumber.toLowerCase().includes(q);
        const matchesService = item.serviceTitle.toLowerCase().includes(q);
        return matchesName || matchesPhone || matchesCode || matchesService;
      }
      return true;
    });
  }, [poojaItems, hallItems, filterType, statusFilter, searchQuery]);

  // Telemetry Summaries
  const telemetry = useMemo(() => {
    const all = [...poojaItems, ...hallItems];
    const pendingList = all.filter((i) => i.isPendingCash);
    const receivedList = all.filter((i) => !i.isPendingCash);

    return {
      pendingCount: pendingList.length,
      pendingTotalAmount: pendingList.reduce((acc, i) => acc + i.pendingAmount, 0),
      receivedCount: receivedList.length,
      receivedTotalAmount: receivedList.reduce((acc, i) => acc + i.paidAmount, 0),
    };
  }, [poojaItems, hallItems]);

  // Open Cash Collection Modal
  const handleOpenCollectModal = (item: UnifiedCashItem) => {
    setConfirmCashItem(item);
    setCollectAmount(item.pendingAmount);
    setCollectMode('Cash');
    setCollectNotes('Cash verified and collected at Temple Counter');
  };

  // Submit Cash Collection
  const handleSubmitCollection = async () => {
    if (!confirmCashItem) return;
    setIsSubmittingCash(true);
    try {
      if (confirmCashItem.sourceType === 'Pooja') {
        // Collect Pooja Cash
        const res = await api.post('/pooja-bookings/collect-cash', {
          bookingId: confirmCashItem.id,
          amount: collectAmount,
          paymentMode: collectMode,
        });
        if (res.data?.success) {
          showSuccess(`Cash ₹${collectAmount.toLocaleString('en-IN')} received for Pooja ${confirmCashItem.bookingNumber}!`);
        }
      } else {
        // Collect Function Hall Cash / Balance
        const res = await api.post(`/function-bookings/${confirmCashItem.id}/settle-balance`, {
          amount: collectAmount,
          paymentMode: collectMode,
          notes: collectNotes,
        });
        if (res.data?.success) {
          showSuccess(`Cash payment ₹${collectAmount.toLocaleString('en-IN')} recorded for Hall ${confirmCashItem.bookingNumber}!`);
        }
      }

      setConfirmCashItem(null);
      await fetchAllCashBookings();
    } catch (err: any) {
      console.error('Collection failed:', err);
      showError(err.response?.data?.message || 'Failed to update payment status.');
    } finally {
      setIsSubmittingCash(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#FAF7EF] dark:bg-[#2B1815] animate-in fade-in duration-300 overflow-hidden">
      {/* Top Header & Telemetry Banner */}
      <div className="p-4 sm:p-5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 bg-[#FFFFFF] dark:bg-[#361E1A] shrink-0 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-[#652D27] text-[#FAF7EF] shadow-xs">
                <Banknote className="w-5 h-5 text-[#C69A45]" />
              </span>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-[#652D27] dark:text-[#FAF7EF]">
                  Offline Cash Desk & Verification
                </h2>
                <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-0.5">
                  Counter cash payments for Sacred Poojas and Function Halls. Review booking details and confirm received status.
                </p>
              </div>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-3">
            <div className="bg-[#FAF7EF] dark:bg-[#2B1815] px-4 py-2 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-400 block uppercase tracking-wider">
                Pending Cash Due
              </span>
              <span className="text-lg font-black text-[#652D27] dark:text-[#E5C07B]">
                ₹{telemetry.pendingTotalAmount.toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-[#49332C]/60 block">({telemetry.pendingCount} bookings)</span>
            </div>

            <div className="bg-[#FAF7EF] dark:bg-[#2B1815] px-4 py-2 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
              <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-400 block uppercase tracking-wider">
                Received & Confirmed
              </span>
              <span className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                ₹{telemetry.receivedTotalAmount.toLocaleString('en-IN')}
              </span>
              <span className="text-[10px] text-[#49332C]/60 block">({telemetry.receivedCount} settled)</span>
            </div>

            <button
              onClick={fetchAllCashBookings}
              title="Refresh Records"
              className="p-2.5 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-[#652D27] hover:bg-[#EDE2CF] transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Filters & Search Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-4 pt-3 border-t border-[#EDE2CF] dark:border-[#C69A45]/20">
          {/* Service Category Switcher */}
          <div className="flex items-center bg-[#FAF7EF] dark:bg-[#2B1815] p-1 rounded-xl border border-[#EDE2CF]">
            <button
              onClick={() => setFilterType('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-[#652D27] text-white shadow-xs'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              All Services ({poojaItems.length + hallItems.length})
            </button>
            <button
              onClick={() => setFilterType('pooja')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'pooja'
                  ? 'bg-[#652D27] text-white shadow-xs'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              Sacred Poojas ({poojaItems.length})
            </button>
            <button
              onClick={() => setFilterType('hall')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                filterType === 'hall'
                  ? 'bg-[#652D27] text-white shadow-xs'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              Halls & Mandapams ({hallItems.length})
            </button>
          </div>

          {/* Status & Search */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-[#FAF7EF] dark:bg-[#2B1815] p-1 rounded-xl border border-[#EDE2CF]">
              <button
                onClick={() => setStatusFilter('pending')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'pending'
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'text-[#49332C]/70'
                }`}
              >
                Cash Pending
              </button>
              <button
                onClick={() => setStatusFilter('received')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'received'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-[#49332C]/70'
                }`}
              >
                Received
              </button>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'all'
                    ? 'bg-[#652D27] text-white shadow-xs'
                    : 'text-[#49332C]/70'
                }`}
              >
                All
              </button>
            </div>

            <div className="relative w-48 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#49332C]/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, code, phone..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#2B1815] border border-[#EDE2CF] rounded-lg text-[#49332C] dark:text-[#FAF7EF] focus:outline-none focus:border-[#652D27]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="flex-1 overflow-auto p-4 sm:p-5">
        <div className="bg-white dark:bg-[#361E1A] rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/25 overflow-hidden shadow-xs">
          <table className="w-full text-left text-xs text-[#49332C] dark:text-[#FAF7EF]">
            <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] dark:border-[#C69A45]/25 text-[11px] font-bold text-[#652D27] dark:text-[#E5C07B] uppercase tracking-wider">
              <tr>
                <th className="py-3.5 px-4">Booking Reference</th>
                <th className="py-3.5 px-4">Customer / Devotee</th>
                <th className="py-3.5 px-4">Service Booked</th>
                <th className="py-3.5 px-4">Event Date</th>
                <th className="py-3.5 px-4 text-right">Total / Paid</th>
                <th className="py-3.5 px-4 text-right">Cash Pending</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF] dark:divide-[#C69A45]/20">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#49332C]/60">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-[#C69A45]" />
                    <p className="font-semibold">Loading offline cash desk records...</p>
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-14 text-center text-[#49332C]/60">
                    <Banknote className="w-10 h-10 text-[#C69A45]/40 mx-auto mb-2" />
                    <p className="font-bold text-sm text-[#652D27]">No cash booking records match your filter.</p>
                    <p className="text-xs mt-1">Pending poojas or hall bookings will appear here instantly.</p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={`${item.sourceType}_${item.id}`} className="hover:bg-[#FAF7EF]/40 dark:hover:bg-[#2B1815]/40 transition-colors">
                    {/* Booking Number */}
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-[#652D27] dark:text-[#E5C07B] text-sm">
                        {item.bookingNumber}
                      </div>
                      <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        item.sourceType === 'Pooja'
                          ? 'bg-purple-100 text-purple-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}>
                        {item.sourceType === 'Pooja' ? 'POOJA PASS' : 'HALL BOOKING'}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#49332C] dark:text-[#FAF7EF] text-sm">
                        {item.customerName}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-[#49332C]/70 mt-0.5">
                        <Phone className="w-3 h-3 text-[#C69A45]" />
                        <span>{item.customerPhone}</span>
                      </div>
                      {item.customerGotra && (
                        <span className="text-[10px] text-[#49332C]/60 block mt-0.5">
                          Gotra: {item.customerGotra}
                        </span>
                      )}
                    </td>

                    {/* Service */}
                    <td className="py-3.5 px-4 max-w-xs">
                      <div className="font-semibold text-[#652D27] dark:text-[#FAF7EF] line-clamp-1">
                        {item.serviceTitle}
                      </div>
                      <div className="text-[11px] text-[#49332C]/70 line-clamp-1 mt-0.5">
                        {item.serviceSubtext}
                      </div>
                    </td>

                    {/* Date */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1 text-xs font-semibold text-[#49332C]">
                        <Calendar className="w-3 h-3 text-[#C69A45]" />
                        <span>{item.eventDate}</span>
                      </div>
                      <span className="text-[10px] text-[#49332C]/50 block mt-0.5">
                        Booked: {item.bookingDate}
                      </span>
                    </td>

                    {/* Total / Paid */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="font-bold text-[#49332C]">₹{item.totalAmount.toLocaleString('en-IN')}</div>
                      <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                        Paid: ₹{item.paidAmount.toLocaleString('en-IN')}
                      </div>
                      <span className="text-[9px] text-[#49332C]/60">Mode: {item.paymentMode}</span>
                    </td>

                    {/* Pending Cash */}
                    <td className="py-3.5 px-4 text-right">
                      {item.isPendingCash ? (
                        <div>
                          <span className="inline-block px-2.5 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-800 border border-amber-200">
                            ₹{item.pendingAmount.toLocaleString('en-IN')}
                          </span>
                          <span className="block text-[9px] text-amber-900/70 font-bold mt-0.5 uppercase">
                            Cash Due
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Received
                        </span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3.5 px-4 text-center">
                      {item.isPendingCash ? (
                        <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                          ● PENDING CASH
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          ● RECEIVED ✓
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {/* Eye Icon Button for Full Details */}
                        <button
                          onClick={() => setDetailItem(item)}
                          title="View Full Booking & Sankalpam Details"
                          className="p-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:bg-[#EDE2CF] transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* Received / Update Status Button */}
                        {item.isPendingCash ? (
                          <button
                            onClick={() => handleOpenCollectModal(item)}
                            title="Confirm Cash Payment Received"
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                          >
                            <Banknote className="w-3.5 h-3.5" />
                            <span>Received</span>
                          </button>
                        ) : (
                          <span className="px-2 py-1 rounded-lg bg-gray-100 text-gray-500 text-[10px] font-semibold">
                            Collected
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL 1: FULL BOOKING DETAILS MODAL (Eye Icon) */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#361E1A] rounded-2xl max-w-lg w-full border border-[#EDE2CF] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-[#652D27] text-white p-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-[#C69A45] font-black uppercase tracking-widest block">
                  {detailItem.sourceType === 'Pooja' ? 'Vedic Pooja Pass Reservation' : 'Mandapam & Venue Booking'}
                </span>
                <h3 className="font-bold text-base">Booking #{detailItem.bookingNumber}</h3>
              </div>
              <button
                onClick={() => setDetailItem(null)}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 space-y-4 text-xs text-[#49332C] dark:text-[#FAF7EF] overflow-y-auto">
              {/* Devotee Info */}
              <div className="bg-[#FAF7EF] dark:bg-[#2B1815] p-3.5 rounded-xl border border-[#EDE2CF] space-y-1">
                <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider block">Devotee Information</span>
                <div className="text-base font-extrabold text-[#652D27]">{detailItem.customerName}</div>
                <div className="flex items-center gap-2 text-xs">
                  <Phone className="w-3.5 h-3.5 text-[#C69A45]" />
                  <span>{detailItem.customerPhone}</span>
                </div>
                {detailItem.customerGotra && (
                  <div className="text-xs">
                    Gotram: <span className="font-bold text-[#652D27]">{detailItem.customerGotra}</span>
                    {detailItem.customerNakshatra ? ` • Nakshatra: ${detailItem.customerNakshatra}` : ''}
                    {detailItem.customerRashi ? ` • Rashi: ${detailItem.customerRashi}` : ''}
                  </div>
                )}
              </div>

              {/* Service Info */}
              <div className="bg-white dark:bg-[#2B1815] p-3.5 rounded-xl border border-[#EDE2CF] space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider block">Reserved Service</span>
                <div className="text-sm font-bold text-[#49332C]">{detailItem.serviceTitle}</div>
                <div className="text-xs text-[#49332C]/80">{detailItem.serviceSubtext}</div>
                <div className="text-xs">
                  Event Date: <span className="font-bold">{detailItem.eventDate}</span>
                </div>
                {detailItem.primaryPersons && (
                  <div className="text-xs font-semibold text-[#652D27]">
                    Honoring / Bride & Groom: {detailItem.primaryPersons}
                  </div>
                )}
                {detailItem.guestCount && (
                  <div className="text-xs">
                    Expected Devotee Guests: <span className="font-bold">{detailItem.guestCount}</span>
                  </div>
                )}
              </div>

              {/* Family Members (if Pooja) */}
              {detailItem.familyMembers && detailItem.familyMembers.length > 0 && (
                <div className="bg-[#FAF7EF] dark:bg-[#2B1815] p-3.5 rounded-xl border border-[#EDE2CF] space-y-2">
                  <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider block">
                    Family Members Included in Sankalpam ({detailItem.familyMembers.length})
                  </span>
                  <div className="space-y-1.5">
                    {detailItem.familyMembers.map((m, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs bg-white dark:bg-[#361E1A] p-2 rounded-lg border border-[#EDE2CF]">
                        <span className="font-bold text-[#49332C]">{m.name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF7EF] text-[#652D27]">
                          {m.relationship}
                          {m.nakshatra ? ` (${m.nakshatra})` : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Financial Breakdown */}
              <div className="bg-[#FAF7EF] dark:bg-[#2B1815] p-3.5 rounded-xl border border-[#EDE2CF] space-y-2">
                <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider block">Financial Audit</span>
                <div className="flex justify-between">
                  <span>Total Amount:</span>
                  <span className="font-bold">₹{detailItem.totalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Paid Amount:</span>
                  <span className="font-bold">₹{detailItem.paidAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-[#EDE2CF] font-black text-sm">
                  <span className="text-[#652D27]">Pending Cash Due:</span>
                  <span className="text-[#652D27]">₹{detailItem.pendingAmount.toLocaleString('en-IN')}</span>
                </div>

                {detailItem.collectedBy && (
                  <div className="text-[10px] text-[#49332C]/70 pt-1 border-t border-[#EDE2CF]">
                    Payment Verified by: <span className="font-bold">{detailItem.collectedBy}</span>{' '}
                    {detailItem.collectedAt ? `on ${new Date(detailItem.collectedAt).toLocaleString()}` : ''}
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-[#FAF7EF] dark:bg-[#2B1815] border-t border-[#EDE2CF] flex gap-2">
              {detailItem.isPendingCash && (
                <button
                  onClick={() => {
                    const it = detailItem;
                    setDetailItem(null);
                    handleOpenCollectModal(it);
                  }}
                  className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                >
                  <Banknote className="w-4 h-4" />
                  <span>Receive Cash (₹{detailItem.pendingAmount})</span>
                </button>
              )}
              <button
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 border border-[#EDE2CF] text-[#49332C] text-xs font-bold rounded-xl hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: CONFIRM CASH RECEIVED DIALOG */}
      {confirmCashItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#361E1A] rounded-2xl max-w-sm w-full border border-[#EDE2CF] shadow-2xl p-5 space-y-4 animate-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2">
              <div>
                <h3 className="font-bold text-sm text-[#49332C]">Confirm Cash Collection</h3>
                <span className="text-[10px] text-[#652D27] font-bold">{confirmCashItem.bookingNumber}</span>
              </div>
              <button
                onClick={() => setConfirmCashItem(null)}
                className="text-[#49332C]/60 hover:text-[#49332C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#49332C]/70 block mb-0.5">Devotee / Customer:</span>
                <span className="font-bold text-[#49332C]">{confirmCashItem.customerName}</span>
              </div>

              <div>
                <span className="text-[#49332C]/70 block mb-0.5">Service:</span>
                <span className="font-semibold text-[#652D27]">{confirmCashItem.serviceTitle}</span>
              </div>

              <div>
                <span className="text-[#49332C]/70 block mb-0.5">Cash Amount Due:</span>
                <span className="text-xl font-black text-[#652D27]">
                  ₹{confirmCashItem.pendingAmount.toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={confirmCashItem.pendingAmount}
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(Number(e.target.value))}
                  className="w-full p-2 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg font-black text-[#652D27] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                  Payment Mode *
                </label>
                <select
                  value={collectMode}
                  onChange={(e) => setCollectMode(e.target.value as any)}
                  className="w-full p-2 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg font-semibold text-[#49332C] focus:outline-none"
                >
                  <option value="Cash">Cash at Counter</option>
                  <option value="UPI">Counter QR / UPI Scan</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                  Notes / Receipt Ref
                </label>
                <input
                  type="text"
                  value={collectNotes}
                  onChange={(e) => setCollectNotes(e.target.value)}
                  className="w-full p-2 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg text-[#49332C] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmCashItem(null)}
                className="flex-1 py-2 border border-[#EDE2CF] text-xs font-bold text-[#49332C] rounded-xl hover:bg-[#FAF7EF]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingCash}
                onClick={handleSubmitCollection}
                className="flex-1 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors shadow-xs disabled:opacity-50"
              >
                {isSubmittingCash ? 'Confirming...' : 'Confirm Received'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
