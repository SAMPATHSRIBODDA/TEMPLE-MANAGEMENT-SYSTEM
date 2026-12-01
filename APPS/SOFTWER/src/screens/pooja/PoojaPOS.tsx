import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Search,
  Plus,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Receipt as ReceiptIcon,
  Sparkles,
  Banknote,
  Smartphone,
  Calendar,
  Layers,
  Check,
  RefreshCw,
  X,
} from 'lucide-react';
import api from '../../services/api';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useToast } from '../../components/common/ToastContext';

interface DailyAttendance {
  dayNumber: number;
  date: string;
  ritualName: string;
  status: 'pending' | 'attended' | 'missed' | 'expired';
  attendedAt?: string;
}

interface PoojaBooking {
  _id: string;
  uniqueBookingCode: string;
  devoteeName: string;
  devoteePhone: string;
  devoteeGotra?: string;
  devoteeNakshatra?: string;
  poojaName: string;
  deityName?: string;
  duration: string;
  totalDays: number;
  startDate: string;
  endDate: string;
  timing: string;
  amount: number;
  paymentMode: 'Cash' | 'Razorpay' | 'Online' | 'UPI';
  paymentStatus: 'completed' | 'pending_counter_payment';
  bookingStatus: 'confirmed' | 'pending_cash' | 'completed' | 'cancelled';
  dailyAttendance: DailyAttendance[];
  receiptNumber?: string;
  createdAt: string;
}

interface SummaryData {
  totalBookings: number;
  activeSubscribers: number;
  totalCollectedRevenue: number;
  cashRevenue: number;
  onlineRevenue: number;
  pendingCashAmount: number;
}

export default function PoojaPOS() {
  const { showSuccess, showInfo, showError } = useToast();

  const [activeTab, setActiveTab] = useState<'roster' | 'counter_pos'>('roster');

  // Roster State
  const [bookings, setBookings] = useState<PoojaBooking[]>([]);
  const [summary, setSummary] = useState<SummaryData>({
    totalBookings: 0,
    activeSubscribers: 0,
    totalCollectedRevenue: 0,
    cashRevenue: 0,
    onlineRevenue: 0,
    pendingCashAmount: 0,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);

  // Cash Collection Modal
  const [cashModalBooking, setCashModalBooking] = useState<PoojaBooking | null>(null);
  const [isCollectingCash, setIsCollectingCash] = useState(false);

  // Manual Attendance Modal
  const [attendanceModalBooking, setAttendanceModalBooking] = useState<PoojaBooking | null>(null);
  const [isMarkingAttendance, setIsMarkingAttendance] = useState(false);

  // Quick Counter Booking State
  const [poojasList, setPoojasList] = useState<any[]>([]);
  const [selectedPoojaForBooking, setSelectedPoojaForBooking] = useState<any | null>(null);
  const [walkinName, setWalkinName] = useState('');
  const [walkinPhone, setWalkinPhone] = useState('');
  const [walkinGotra, setWalkinGotra] = useState('');
  const [walkinNakshatra, setWalkinNakshatra] = useState('');
  const [walkinPaymentMode, setWalkinPaymentMode] = useState<'Cash' | 'UPI'>('Cash');
  const [isSubmittingWalkin, setIsSubmittingWalkin] = useState(false);

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/pooja-bookings?limit=100');
      if (res.data?.success) {
        setBookings(res.data.data || []);
        if (res.data.summary) {
          setSummary(res.data.summary);
        }
      }
    } catch (err) {
      console.error('Error fetching pooja bookings:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPoojasMaster = useCallback(async () => {
    try {
      const res = await api.get('/pujas?limit=50');
      if (res.data?.success) {
        setPoojasList(res.data.data.filter((p: any) => p.status === 'active'));
      }
    } catch (err) {
      console.error('Error fetching pooja master list:', err);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
    fetchPoojasMaster();
  }, [fetchBookings, fetchPoojasMaster]);

  useRealtimeSync(fetchBookings, ['pooja_bookings', 'pujas']);

  // Cash Collection Handler
  const handleConfirmCollectCash = async () => {
    if (!cashModalBooking) return;
    setIsCollectingCash(true);
    try {
      const res = await api.post('/pooja-bookings/collect-cash', {
        bookingId: cashModalBooking._id,
      });
      if (res.data?.success) {
        showSuccess(`Cash ₹${cashModalBooking.amount} collected! Pooja pass activated.`);
        setCashModalBooking(null);
        fetchBookings();
      }
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to collect cash.');
    } finally {
      setIsCollectingCash(false);
    }
  };

  // Manual Attendance Handler
  const handleConfirmMarkAttendance = async () => {
    if (!attendanceModalBooking) return;
    setIsMarkingAttendance(true);
    try {
      const res = await api.post('/pooja-bookings/scan-attendance', {
        code: attendanceModalBooking.uniqueBookingCode,
      });
      if (res.data?.success) {
        showSuccess(`Attendance verified for ${attendanceModalBooking.devoteeName}! Completed Today.`);
        setAttendanceModalBooking(null);
        fetchBookings();
      }
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to mark attendance.');
    } finally {
      setIsMarkingAttendance(false);
    }
  };

  // Walk-in Direct Counter Booking
  const handleWalkinBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPoojaForBooking) {
      showError('Please select a Pooja from the catalog.');
      return;
    }
    if (!walkinName.trim() || !walkinPhone.trim()) {
      showError('Devotee Name and Mobile number are required.');
      return;
    }

    setIsSubmittingWalkin(true);
    try {
      const res = await api.post('/pooja-bookings/book', {
        poojaId: selectedPoojaForBooking._id,
        devoteeName: walkinName.trim(),
        devoteePhone: walkinPhone.trim(),
        devoteeGotra: walkinGotra.trim(),
        devoteeNakshatra: walkinNakshatra.trim(),
        paymentMode: walkinPaymentMode,
        startDate: new Date().toISOString(),
      });

      if (res.data?.success) {
        // If cash, automatically confirm at counter
        if (walkinPaymentMode === 'Cash') {
          await api.post('/pooja-bookings/collect-cash', {
            bookingId: res.data.data._id,
          });
        }
        showSuccess(`Pooja booked successfully for ${walkinName}! Pass Code: ${res.data.data.uniqueBookingCode}`);
        setWalkinName('');
        setWalkinPhone('');
        setWalkinGotra('');
        setWalkinNakshatra('');
        setSelectedPoojaForBooking(null);
        fetchBookings();
        setActiveTab('roster');
      }
    } catch (err: any) {
      showError(err.response?.data?.message || 'Failed to create booking.');
    } finally {
      setIsSubmittingWalkin(false);
    }
  };

  // Filtered Bookings
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const matchSearch =
        b.devoteeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.devoteePhone?.includes(searchQuery) ||
        b.poojaName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        b.uniqueBookingCode?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchStatus = statusFilter === 'all' || b.bookingStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [bookings, searchQuery, statusFilter]);

  return (
    <div className="flex flex-col h-full bg-[#FAF7EF] dark:bg-[#2B1815] animate-in fade-in duration-300 overflow-hidden">
      {/* Top Banner & Primary Switcher */}
      <div className="p-4 sm:p-5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 bg-[#FFFFFF] dark:bg-[#361E1A] shrink-0 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF]">
                <Sparkles className="w-5 h-5 text-[#C69A45]" />
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#49332C] dark:text-[#FAF7EF]">
                Pooja Subscriptions & Devotee Attendance Ledger
              </h2>
            </div>
            <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-1">
              Live tracking of multi-day pooja subscribers, daily attendance scans, cash collections, and walk-in reservations.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('roster')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'roster'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'bg-[#FAF7EF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] border border-[#EDE2CF]'
              }`}
            >
              <Users className="w-4 h-4 text-[#C69A45]" />
              Active Devotees Ledger ({bookings.length})
            </button>

            <button
              onClick={() => setActiveTab('counter_pos')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'counter_pos'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'bg-[#FAF7EF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] border border-[#EDE2CF]'
              }`}
            >
              <Plus className="w-4 h-4 text-[#C69A45]" />
              Walk-in Counter Booking
            </button>

            <button
              onClick={fetchBookings}
              className="p-1.5 rounded-lg bg-[#FAF7EF] dark:bg-[#2B1815] border border-[#EDE2CF] text-[#652D27] dark:text-[#C69A45] hover:bg-[#EDE2CF]/40 cursor-pointer"
              title="Refresh Ledger"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Live Telemetry Summary Cards */}
        {activeTab === 'roster' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-3 border-t border-[#EDE2CF]/60 dark:border-[#C69A45]/20">
            <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
              <span className="text-[10px] font-bold text-[#49332C]/70 uppercase">Active Subscribers</span>
              <p className="text-xl font-bold text-[#652D27] dark:text-[#C69A45] mt-0.5">
                {summary.activeSubscribers}
              </p>
            </div>

            <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
              <span className="text-[10px] font-bold text-[#49332C]/70 uppercase">Total Collected</span>
              <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                ₹{summary.totalCollectedRevenue.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#49332C]/60">
                Cash: ₹{summary.cashRevenue} • Online: ₹{summary.onlineRevenue}
              </span>
            </div>

            <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
              <span className="text-[10px] font-bold text-[#49332C]/70 uppercase">Pending at Counter</span>
              <p className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-0.5">
                ₹{summary.pendingCashAmount.toLocaleString()}
              </p>
              <span className="text-[10px] text-[#49332C]/60">Awaiting Cash Collection</span>
            </div>

            <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
              <span className="text-[10px] font-bold text-[#49332C]/70 uppercase">Total Reservations</span>
              <p className="text-xl font-bold text-[#49332C] dark:text-[#FAF7EF] mt-0.5">
                {summary.totalBookings}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* TAB 1: ACTIVE DEVOTEES & SUBSCRIPTIONS ROSTER */}
      {activeTab === 'roster' && (
        <div className="flex-1 overflow-hidden flex flex-col p-4 sm:p-5">
          {/* Search & Filter Strip */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-3">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#49332C]/50" />
              <input
                type="text"
                placeholder="Search devotee, mobile, or PJ code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8.5 pr-3 py-1.5 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg text-xs text-[#49332C] dark:text-[#FAF7EF] focus:ring-1 focus:ring-[#C69A45] outline-none"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-[#49332C] dark:text-[#FAF7EF]">Status:</span>
              {['all', 'confirmed', 'pending_cash', 'completed'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-full font-semibold transition-all ${
                    statusFilter === st
                      ? 'bg-[#652D27] text-[#FAF7EF]'
                      : 'bg-[#FFFFFF] dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF]/80 border border-[#EDE2CF]'
                  }`}
                >
                  {st === 'all'
                    ? 'All'
                    : st === 'pending_cash'
                    ? 'Pending Cash'
                    : st === 'confirmed'
                    ? 'Active Pass'
                    : 'Completed'}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings Table / Roster */}
          <div className="flex-1 overflow-y-auto bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25 shadow-xs">
            {filteredBookings.length === 0 ? (
              <div className="p-12 text-center text-[#49332C]/60 dark:text-[#FAF7EF]/60">
                <Users className="w-12 h-12 text-[#C69A45] mx-auto mb-2 opacity-50" />
                <h4 className="font-bold text-base text-[#49332C] dark:text-[#FAF7EF]">No Pooja Bookings Found</h4>
                <p className="text-xs mt-1">Bookings from the Devotee Mobile App and Counter POS will display here in real time.</p>
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] font-bold sticky top-0 z-10 border-b border-[#EDE2CF]">
                  <tr>
                    <th className="p-3">Devotee Details</th>
                    <th className="p-3">Pooja & Shrine</th>
                    <th className="p-3">Duration & Dates</th>
                    <th className="p-3">Attendance Progress</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Counter Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/60 dark:divide-[#C69A45]/15">
                  {filteredBookings.map((b) => {
                    const attendedCount = b.dailyAttendance?.filter((d) => d.status === 'attended').length || 0;
                    const progressPercent = Math.round((attendedCount / (b.totalDays || 1)) * 100);
                    const isPendingCash = b.bookingStatus === 'pending_cash';

                    return (
                      <tr key={b._id} className="hover:bg-[#FAF7EF]/50 dark:hover:bg-[#2B1815]/50 transition-colors">
                        <td className="p-3">
                          <div className="font-bold text-[#49332C] dark:text-[#FAF7EF]">{b.devoteeName}</div>
                          <div className="text-[11px] text-[#652D27] dark:text-[#C69A45] font-semibold">{b.devoteePhone}</div>
                          <div className="text-[10px] text-[#49332C]/60">
                            Code: <span className="font-mono font-bold text-[#652D27]">{b.uniqueBookingCode}</span>
                          </div>
                        </td>

                        <td className="p-3">
                          <div className="font-bold text-[#49332C] dark:text-[#FAF7EF]">{b.poojaName}</div>
                          <div className="text-[10px] text-[#C69A45] font-medium">🏛️ {b.deityName || 'Moolavirat Sannidhi'}</div>
                          <div className="text-[10px] text-[#49332C]/70">⏰ {b.timing}</div>
                        </td>

                        <td className="p-3">
                          <div className="font-semibold text-[#49332C] dark:text-[#FAF7EF]">{b.duration}</div>
                          <div className="text-[11px] text-[#49332C]/70">
                            {new Date(b.startDate).toLocaleDateString()} — {new Date(b.endDate).toLocaleDateString()}
                          </div>
                        </td>

                        <td className="p-3">
                          <div className="flex items-center justify-between mb-1 font-bold text-[11px] text-[#652D27] dark:text-[#C69A45]">
                            <span>{attendedCount} / {b.totalDays} Days</span>
                            <span>{progressPercent}%</span>
                          </div>
                          <div className="w-28 bg-[#EDE2CF] rounded-full h-1.5 overflow-hidden">
                            <div
                              className="bg-[#2E7D32] h-full rounded-full transition-all duration-300"
                              style={{ width: `${progressPercent}%` }}
                            />
                          </div>
                        </td>

                        <td className="p-3">
                          <div className="font-bold text-[#49332C] dark:text-[#FAF7EF]">₹{b.amount}</div>
                          <div className="text-[10px] font-semibold text-[#652D27]">Mode: {b.paymentMode}</div>
                          {b.receiptNumber && (
                            <div className="text-[9px] text-[#49332C]/60">Ref: {b.receiptNumber}</div>
                          )}
                        </td>

                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              isPendingCash
                                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                                : b.bookingStatus === 'confirmed'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {isPendingCash ? 'Pending Cash' : b.bookingStatus}
                          </span>
                        </td>

                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isPendingCash ? (
                              <button
                                onClick={() => setCashModalBooking(b)}
                                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[11px] font-bold shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                              >
                                <Banknote className="w-3.5 h-3.5" />
                                Collect ₹{b.amount}
                              </button>
                            ) : (
                              <button
                                onClick={() => setAttendanceModalBooking(b)}
                                className="px-2.5 py-1 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded text-[11px] font-bold shadow-xs transition-colors flex items-center gap-1 cursor-pointer"
                                title="Mark attendance manually if devotee phone is not with them"
                              >
                                <Check className="w-3.5 h-3.5 text-[#C69A45]" />
                                Mark Attended
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: QUICK COUNTER BOOKING (POS) */}
      {activeTab === 'counter_pos' && (
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Catalog Selector */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-bold text-sm text-[#49332C] dark:text-[#FAF7EF]">
              Select Pooja / Seva from Temple Master Catalog
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
              {poojasList.map((pooja) => {
                const isSelected = selectedPoojaForBooking?._id === pooja._id;
                return (
                  <div
                    key={pooja._id}
                    onClick={() => setSelectedPoojaForBooking(pooja)}
                    className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-[#652D27] bg-[#FFF8F6] shadow-sm'
                        : 'border-[#EDE2CF] bg-[#FFFFFF] dark:bg-[#361E1A] hover:border-[#C69A45]'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-sm text-[#49332C] dark:text-[#FAF7EF]">{pooja.name}</h4>
                        <span className="text-[10px] text-[#C69A45] font-semibold">
                          🏛️ {pooja.deityName || 'Moolavirat Sannidhi'}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-xs font-black bg-[#652D27] text-[#FAF7EF]">
                        ₹{pooja.price}
                      </span>
                    </div>

                    <div className="mt-2 text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/70 flex items-center justify-between">
                      <span>{pooja.duration} ({pooja.durationDays || 1} Days)</span>
                      <span>⏰ {pooja.timing}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Checkout & Devotee Details Card */}
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-5 rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/30 shadow-xs flex flex-col justify-between">
            <form onSubmit={handleWalkinBookingSubmit} className="space-y-3.5 text-xs">
              <h3 className="font-bold text-sm text-[#49332C] dark:text-[#FAF7EF] pb-2 border-b border-[#EDE2CF]">
                Devotee Registration & Billing
              </h3>

              {selectedPoojaForBooking ? (
                <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#C69A45]/40 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] text-[#C69A45] font-bold">Selected Seva</span>
                    <p className="font-bold text-[#652D27] text-xs">{selectedPoojaForBooking.name}</p>
                    <span className="text-[10px] text-[#49332C]/70">{selectedPoojaForBooking.duration}</span>
                  </div>
                  <span className="text-base font-black text-[#652D27]">₹{selectedPoojaForBooking.price}</span>
                </div>
              ) : (
                <div className="p-4 border border-dashed border-[#C69A45]/60 rounded-xl text-center text-[#49332C]/60 text-xs">
                  Please select a Pooja from the left catalog.
                </div>
              )}

              <div>
                <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Devotee Full Name *</label>
                <input
                  required
                  type="text"
                  placeholder="Enter devotee name"
                  value={walkinName}
                  onChange={(e) => setWalkinName(e.target.value)}
                  className="w-full border rounded-lg p-2 bg-[#FAF7EF] dark:bg-[#2B1815]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">WhatsApp / Phone *</label>
                <input
                  required
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={walkinPhone}
                  onChange={(e) => setWalkinPhone(e.target.value)}
                  className="w-full border rounded-lg p-2 bg-[#FAF7EF] dark:bg-[#2B1815]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Gotra</label>
                  <input
                    type="text"
                    placeholder="e.g. Kashyapa"
                    value={walkinGotra}
                    onChange={(e) => setWalkinGotra(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-[#FAF7EF] dark:bg-[#2B1815]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Nakshatra</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohini"
                    value={walkinNakshatra}
                    onChange={(e) => setWalkinNakshatra(e.target.value)}
                    className="w-full border rounded-lg p-2 bg-[#FAF7EF] dark:bg-[#2B1815]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWalkinPaymentMode('Cash')}
                    className={`py-2 rounded-lg font-bold border transition-colors ${
                      walkinPaymentMode === 'Cash'
                        ? 'bg-[#652D27] text-white border-[#652D27]'
                        : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF]'
                    }`}
                  >
                    💵 Cash Received
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalkinPaymentMode('UPI')}
                    className={`py-2 rounded-lg font-bold border transition-colors ${
                      walkinPaymentMode === 'UPI'
                        ? 'bg-[#652D27] text-white border-[#652D27]'
                        : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF]'
                    }`}
                  >
                    📱 UPI / QR Scan
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmittingWalkin || !selectedPoojaForBooking}
                className="w-full py-3 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl shadow-md transition-colors disabled:opacity-50 cursor-pointer mt-4 flex items-center justify-center gap-2"
              >
                {isSubmittingWalkin ? 'Generating Pass...' : `Confirm & Issue Pass (₹${selectedPoojaForBooking?.price || 0})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: COLLECT CASH AT COUNTER */}
      {cashModalBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#361E1A] rounded-2xl p-6 w-full max-w-md border border-[#EDE2CF] shadow-2xl text-xs space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-base text-[#49332C] dark:text-[#FAF7EF]">
                  Confirm Cash Collection at Counter
                </h3>
              </div>
              <button onClick={() => setCashModalBooking(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#C69A45]/30 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Devotee:</span>
                <span className="font-bold text-[#49332C] dark:text-[#FAF7EF]">{cashModalBooking.devoteeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Phone:</span>
                <span className="font-semibold text-[#652D27]">{cashModalBooking.devoteePhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Pooja:</span>
                <span className="font-semibold text-[#49332C]">{cashModalBooking.poojaName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#49332C]/70">Booking Code:</span>
                <span className="font-mono font-bold text-[#652D27]">{cashModalBooking.uniqueBookingCode}</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#EDE2CF] text-sm">
                <span className="font-bold text-[#49332C]">Amount to Collect:</span>
                <span className="font-black text-[#652D27]">₹{cashModalBooking.amount}</span>
              </div>
            </div>

            <p className="text-[11px] text-[#49332C]/80">
              Confirming cash collection will immediately activate the devotee's daily dynamic attendance pass and generate an official receipt.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCashModalBooking(null)}
                className="px-4 py-2 border rounded-lg bg-gray-50 text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isCollectingCash}
                onClick={handleConfirmCollectCash}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold shadow-md"
              >
                {isCollectingCash ? 'Collecting...' : `Receive ₹${cashModalBooking.amount} Cash`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MANUAL ATTENDANCE VERIFICATION */}
      {attendanceModalBooking && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#361E1A] rounded-2xl p-6 w-full max-w-md border border-[#EDE2CF] shadow-2xl text-xs space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-base text-[#49332C] dark:text-[#FAF7EF]">
                  Mark Today's Seva Attendance
                </h3>
              </div>
              <button onClick={() => setAttendanceModalBooking(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-300 space-y-1">
              <p className="font-bold text-emerald-900 dark:text-emerald-300">{attendanceModalBooking.devoteeName}</p>
              <p className="text-emerald-800 text-[11px]">{attendanceModalBooking.poojaName} ({attendanceModalBooking.duration})</p>
              <p className="text-emerald-700 text-[10px]">Pass Code: {attendanceModalBooking.uniqueBookingCode}</p>
            </div>

            <p className="text-[#49332C]/80">
              Are you sure you want to mark today's attendance for this devotee? Their pass will show <b>"Completed Today"</b> on their phone.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAttendanceModalBooking(null)}
                className="px-4 py-2 border rounded-lg bg-gray-50 text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMarkingAttendance}
                onClick={handleConfirmMarkAttendance}
                className="px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold shadow-md"
              >
                {isMarkingAttendance ? 'Marking...' : 'Confirm Attendance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
