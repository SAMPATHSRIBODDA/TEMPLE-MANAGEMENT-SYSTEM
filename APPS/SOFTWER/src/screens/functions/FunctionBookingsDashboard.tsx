import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Building2,
  Calendar,
  Clock,
  Users,
  CheckCircle2,
  XCircle,
  AlertCircle,
  IndianRupee,
  Plus,
  Search,
  Printer,
  QrCode,
  Eye,
  Filter,
  Sparkles,
  Phone,
  MapPin,
  Image as ImageIcon,
  DollarSign,
  FileText,
  X,
  CreditCard,
  Check,
} from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useToast } from '../../components/common/ToastContext';

interface AllowedSlot {
  slotId: string;
  label: string;
  timings: string;
  rateMultiplier: number;
}

interface VenueImage {
  url: string;
  caption?: string;
  isCover?: boolean;
}

interface Venue {
  _id: string;
  name: string;
  description: string;
  venueType: string;
  supportedEvents: string[];
  seatingCapacity: number;
  floatingCapacity: number;
  diningCapacity: number;
  hasAirConditioning: boolean;
  hasKitchenFacility: boolean;
  hasDiningHall: boolean;
  hasPriestRooms: boolean;
  inclusions: string[];
  rulesAndGuidelines: string[];
  totalPricePerDay: number;
  advanceAmountRequired: number;
  cautionDeposit: number;
  cleaningFee: number;
  allowedSlots: AllowedSlot[];
  images: VenueImage[];
  isActive: boolean;
}

interface Booking {
  _id: string;
  bookingNumber: string;
  venueId: string;
  venueName: string;
  devoteeName: string;
  devoteePhone: string;
  devoteeEmail?: string;
  eventType: string;
  eventTitle?: string;
  primaryPersons?: string;
  guestCount: number;
  startDate: string;
  endDate: string;
  slot: string;
  slotTimings: string;
  totalDays: number;
  totalAmount: number;
  advancePaid: number;
  balanceDue: number;
  cautionDeposit: number;
  cleaningFee: number;
  paymentStatus: 'advance_paid' | 'fully_paid' | 'pending' | 'refunded';
  paymentMode: string;
  bookingStatus: 'confirmed' | 'completed' | 'cancelled';
  bookingChannel: string;
  qrCodeData?: string;
  specialRequests?: string;
  createdAt: string;
  advancePayment?: {
    amount: number;
    mode: string;
    paidAt: string;
    collectedByName: string;
  };
  balancePayment?: {
    amount: number;
    mode: string;
    paidAt: string;
    collectedByName: string;
    notes?: string;
  };
}

export default function FunctionBookingsDashboard() {
  const { user } = useAuthStore();
  const { showSuccess, showError } = useToast();
  const isAdmin = user?.role === 'Admin' || user?.backendRole === 'Temple Admin' || user?.backendRole === 'Super Admin';
  const isAccountant = user?.role === 'Accountant' || user?.backendRole === 'Accountant';

  const [activeTab, setActiveTab] = useState<'bookings' | 'venues' | 'new-booking'>('bookings');
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'overall'>('overall');
  const [venues, setVenues] = useState<Venue[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [telemetry, setTelemetry] = useState({
    totalBookings: 0,
    totalContractValue: 0,
    totalAdvanceCollected: 0,
    totalBalancePending: 0,
    totalBalanceCollected: 0,
    netRevenueRealized: 0,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [venueFilter, setVenueFilter] = useState('All');

  // Modals
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [voucherModalOpen, setVoucherModalOpen] = useState(false);
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState<number>(0);
  const [balanceMode, setBalanceMode] = useState<'Cash' | 'UPI'>('Cash');
  const [balanceNotes, setBalanceNotes] = useState('Collected at Temple Office');
  const [isSubmittingBalance, setIsSubmittingBalance] = useState(false);

  // New Booking Form State
  const [newBooking, setNewBooking] = useState({
    venueId: '',
    devoteeName: '',
    devoteePhone: '',
    devoteeEmail: '',
    eventType: 'Marriage',
    primaryPersons: '',
    guestCount: 250,
    startDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    endDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
    slot: 'full_day',
    paymentMode: 'Cash' as 'Cash' | 'UPI' | 'Online',
    paidAmount: 0,
    specialRequests: '',
  });
  const [availabilityResult, setAvailabilityResult] = useState<{ checked: boolean; available: boolean; message: string }>({
    checked: false,
    available: true,
    message: '',
  });
  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);

  // Fetch Venues
  const fetchVenues = useCallback(async () => {
    try {
      const res = await api.get('/function-venues');
      if (res.data?.success) {
        setVenues(res.data.data);
        if (!newBooking.venueId && res.data.data.length > 0) {
          setNewBooking((prev) => ({
            ...prev,
            venueId: res.data.data[0]._id,
            paidAmount: res.data.data[0].advanceAmountRequired,
          }));
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch venues:', err);
    }
  }, [newBooking.venueId]);

  // Fetch Bookings & Telemetry
  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: any = { period };
      if (statusFilter !== 'All') params.status = statusFilter;
      if (venueFilter !== 'All') params.venueId = venueFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await api.get('/function-bookings', { params });
      if (res.data?.success) {
        setBookings(res.data.data || []);
        if (res.data.telemetry) {
          setTelemetry(res.data.telemetry);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch function bookings:', err);
    } finally {
      setIsLoading(false);
    }
  }, [period, statusFilter, venueFilter, searchQuery]);

  useEffect(() => {
    fetchVenues();
  }, [fetchVenues]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useRealtimeSync(fetchBookings, ['function_bookings', 'revenue', 'payments']);

  // Selected Venue for New Booking calculation
  const selectedVenue = useMemo(() => {
    return venues.find((v) => v._id === newBooking.venueId) || venues[0];
  }, [venues, newBooking.venueId]);

  // Handle Venue Change in New Booking Form
  const handleVenueSelect = (vId: string) => {
    const v = venues.find((item) => item._id === vId);
    setNewBooking((prev) => ({
      ...prev,
      venueId: vId,
      paidAmount: v ? v.advanceAmountRequired : prev.paidAmount,
    }));
    setAvailabilityResult({ checked: false, available: true, message: '' });
  };

  // Check Slot Availability
  const handleCheckAvailability = async () => {
    if (!newBooking.venueId || !newBooking.startDate) return;
    try {
      const res = await api.get('/function-bookings/check-availability', {
        params: {
          venueId: newBooking.venueId,
          startDate: newBooking.startDate,
          endDate: newBooking.endDate || newBooking.startDate,
          slot: newBooking.slot,
        },
      });
      if (res.data?.success) {
        setAvailabilityResult({
          checked: true,
          available: res.data.available,
          message: res.data.message,
        });
      }
    } catch (err: any) {
      showError('Failed to check availability');
    }
  };

  // Submit Offline Booking
  const handleCreateBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!availabilityResult.available && availabilityResult.checked) {
      showError('Selected date/slot is unavailable. Please select another slot.');
      return;
    }
    setIsSubmittingBooking(true);
    try {
      const res = await api.post('/function-bookings', {
        ...newBooking,
        bookingChannel: isAccountant ? 'Accountant Desk' : 'Counter POS',
      });
      if (res.data?.success) {
        showSuccess(res.data.message || 'Function booking confirmed successfully!');
        setSelectedBooking(res.data.data);
        setVoucherModalOpen(true);
        setActiveTab('bookings');
        fetchBookings();
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to create booking');
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  // Settle Balance
  const handleCollectBalance = async () => {
    if (!selectedBooking) return;
    setIsSubmittingBalance(true);
    try {
      const res = await api.post(`/function-bookings/${selectedBooking._id}/settle-balance`, {
        amount: balanceAmount,
        paymentMode: balanceMode,
        notes: balanceNotes,
      });
      if (res.data?.success) {
        showSuccess(`Balance payment of ₹${balanceAmount.toLocaleString('en-IN')} recorded!`);
        setBalanceModalOpen(false);
        fetchBookings();
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to settle balance');
    } finally {
      setIsSubmittingBalance(false);
    }
  };

  // Filtered Bookings for Table
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'All' && b.bookingStatus !== statusFilter) return false;
      if (venueFilter !== 'All' && b.venueId !== venueFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNumber = b.bookingNumber.toLowerCase().includes(q);
        const matchDevotee = b.devoteeName.toLowerCase().includes(q);
        const matchPhone = b.devoteePhone.includes(q);
        const matchEvent = b.eventType.toLowerCase().includes(q);
        return matchNumber || matchDevotee || matchPhone || matchEvent;
      }
      return true;
    });
  }, [bookings, statusFilter, venueFilter, searchQuery]);

  return (
    <div className="flex flex-col h-full gap-4 animate-in fade-in duration-300 pb-12 overflow-y-auto">
      {/* Top Banner Header */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-2 bg-[#FAF7EF] rounded-xl text-[#652D27] border border-[#EDE2CF]">
                <Building2 className="w-5 h-5 text-[#C69A45]" />
              </span>
              <h1 className="text-xl font-bold text-[#49332C]">
                Function & Kalyana Mandapam Bookings
              </h1>
            </div>
            <p className="text-xs text-[#49332C]/70">
              Manage pre-booked marriages, birthdays, homams, halls, slot reservations, advance revenue, and balance settlements.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('new-booking')}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer ${
                activeTab === 'new-booking'
                  ? 'bg-[#652D27] text-white'
                  : 'bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] hover:bg-[#EDE2CF]/40'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>Book Event (Walk-in / Office)</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#EDE2CF] mt-4 pt-1 gap-2">
          <button
            onClick={() => setActiveTab('bookings')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'bookings'
                ? 'border-[#652D27] text-[#652D27]'
                : 'border-transparent text-[#49332C]/60 hover:text-[#49332C]'
            }`}
          >
            <Calendar className="w-4 h-4 text-[#C69A45]" />
            <span>Bookings & Revenue Roster ({bookings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('venues')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'venues'
                ? 'border-[#652D27] text-[#652D27]'
                : 'border-transparent text-[#49332C]/60 hover:text-[#49332C]'
            }`}
          >
            <Building2 className="w-4 h-4 text-[#C69A45]" />
            <span>Temple Mandapams & Halls ({venues.length})</span>
          </button>
        </div>
      </div>

      {/* Live Financial Telemetry Cards (Real-time Revenue Integration) */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-[#49332C]/70">Total Reservations</span>
            <Calendar className="w-4 h-4 text-[#C69A45]" />
          </div>
          <div className="text-xl font-black text-[#49332C]">{telemetry.totalBookings}</div>
          <div className="text-[10px] text-[#49332C]/60 mt-0.5">Active & Confirmed Events</div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-[#49332C]/70">Contracted Value</span>
            <IndianRupee className="w-4 h-4 text-[#C69A45]" />
          </div>
          <div className="text-xl font-black text-[#49332C]">
            ₹{telemetry.totalContractValue.toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] text-[#49332C]/60 mt-0.5">Total Rental Value</div>
        </div>

        <div className="bg-[#FAF7EF] border border-[#C69A45]/40 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-[#652D27]">Advance Collected</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-[#652D27]">
            ₹{telemetry.totalAdvanceCollected.toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">Realized in Temple Revenue</div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-amber-800">Balance Pending</span>
            <AlertCircle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-amber-900">
            ₹{telemetry.totalBalancePending.toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] text-amber-700 font-semibold mt-0.5">Due before check-in</div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold text-emerald-800">Net Realized Cash/Bank</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-emerald-900">
            ₹{telemetry.netRevenueRealized.toLocaleString('en-IN')}
          </div>
          <div className="text-[10px] text-[#49332C]/60 mt-0.5">Advance + Settled Balances</div>
        </div>
      </div>

      {/* TAB 1: BOOKINGS ROSTER & REVENUE */}
      {activeTab === 'bookings' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-xs flex flex-col gap-4">
          {/* Filters Bar */}
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 bg-[#FAF7EF]/60 p-3 rounded-xl border border-[#EDE2CF]">
            {/* Period Tabs */}
            <div className="flex items-center bg-[#FFFFFF] p-1 rounded-xl border border-[#EDE2CF]">
              {(['today', 'week', 'month', 'overall'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                    period === p ? 'bg-[#652D27] text-white shadow-xs' : 'text-[#49332C]/70 hover:text-[#49332C]'
                  }`}
                >
                  {p === 'today' ? 'Today' : p === 'week' ? 'This Week' : p === 'month' ? 'This Month' : 'All Time'}
                </button>
              ))}
            </div>

            {/* Venue & Status Filters & Search */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-60">
                <Search className="w-3.5 h-3.5 text-[#49332C]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search booking #, phone, name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#EDE2CF] rounded-lg text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>

              <select
                value={venueFilter}
                onChange={(e) => setVenueFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#EDE2CF] rounded-lg text-[#49332C] font-semibold focus:outline-none"
              >
                <option value="All">All Mandapams & Halls</option>
                {venues.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#EDE2CF] rounded-lg text-[#49332C] font-semibold focus:outline-none"
              >
                <option value="All">All Status</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-[#EDE2CF]">
            <table className="w-full text-left text-xs text-[#49332C]">
              <thead className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[11px] font-bold text-[#652D27] uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-3">Booking # / Date</th>
                  <th className="py-3 px-3">Event & Devotee</th>
                  <th className="py-3 px-3">Venue & Timings</th>
                  <th className="py-3 px-3 text-right">Rent / Advance</th>
                  <th className="py-3 px-3 text-right">Balance Due</th>
                  <th className="py-3 px-3 text-center">Payment Status</th>
                  <th className="py-3 px-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#49332C]/60">
                      Loading function reservations and revenue data...
                    </td>
                  </tr>
                ) : filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-[#49332C]/60">
                      <Building2 className="w-8 h-8 text-[#C69A45]/40 mx-auto mb-2" />
                      <p className="font-semibold">No function reservations found for this period.</p>
                      <p className="text-[11px] mt-0.5">Walk-in bookings or mobile bookings will appear here instantly.</p>
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => {
                    const startFormatted = new Date(b.startDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });
                    const hasBalance = b.balanceDue > 0;

                    return (
                      <tr key={b._id} className="hover:bg-[#FAF7EF]/40 transition-colors">
                        <td className="py-3 px-3">
                          <div className="font-mono font-bold text-[#652D27]">{b.bookingNumber}</div>
                          <div className="text-[10px] text-[#49332C]/60 flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3 text-[#C69A45]" />
                            <span>{startFormatted}</span>
                          </div>
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C]/70">
                            {b.bookingChannel}
                          </span>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-bold text-[#49332C]">{b.eventType}</div>
                          <div className="text-[11px] text-[#652D27] font-semibold">{b.primaryPersons}</div>
                          <div className="text-[10px] text-[#49332C]/70 flex items-center gap-1 mt-0.5">
                            <Phone className="w-2.5 h-2.5 text-[#C69A45]" />
                            <span>{b.devoteePhone}</span>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-semibold text-[#49332C]">{b.venueName}</div>
                          <div className="text-[10px] text-[#49332C]/60 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-[#C69A45]" />
                            <span>{b.slotTimings}</span>
                          </div>
                          <div className="text-[10px] text-[#49332C]/60 mt-0.5">
                            Guests: <span className="font-bold">{b.guestCount}</span>
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          <div className="font-bold text-[#49332C]">₹{b.totalAmount.toLocaleString('en-IN')}</div>
                          <div className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                            Paid: ₹{b.advancePaid.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[9px] text-[#49332C]/60 font-medium">
                            Mode: {b.paymentMode || 'Online'}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right">
                          {hasBalance ? (
                            <div>
                              <span className="inline-block px-2 py-0.5 rounded-full text-xs font-black bg-amber-50 text-amber-800 border border-amber-200">
                                ₹{b.balanceDue.toLocaleString('en-IN')}
                              </span>
                              <span className="block text-[9px] text-amber-900/70 font-semibold mt-0.5">
                                Pending
                              </span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Settled
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center">
                          {b.paymentStatus === 'fully_paid' ? (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              ● Fully Paid
                            </span>
                          ) : b.paymentStatus === 'advance_paid' ? (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                              ● Advance Paid
                            </span>
                          ) : b.paymentStatus === 'pending_cash' ? (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                              ● Cash Pending
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-800 border border-red-200">
                              ● {b.paymentStatus}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Eye Icon for Full Booking Details */}
                            <button
                              onClick={() => {
                                setSelectedBooking(b);
                                setDetailsModalOpen(true);
                              }}
                              title="View Full Booking Details"
                              className="p-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:bg-[#EDE2CF]/60 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => {
                                setSelectedBooking(b);
                                setVoucherModalOpen(true);
                              }}
                              title="View Pass & Agreement Voucher"
                              className="p-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] hover:bg-[#EDE2CF]/60 transition-colors cursor-pointer"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                            </button>

                            {hasBalance && (
                              <button
                                onClick={() => {
                                  setSelectedBooking(b);
                                  setBalanceAmount(b.balanceDue);
                                  setBalanceModalOpen(true);
                                }}
                                title={b.paymentStatus === 'pending_cash' ? 'Confirm & Receive Cash' : 'Collect Remaining Balance'}
                                className={`px-2.5 py-1 rounded-lg text-white font-bold text-[10px] transition-colors cursor-pointer shadow-2xs ${
                                  b.paymentStatus === 'pending_cash'
                                    ? 'bg-amber-600 hover:bg-amber-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700'
                                }`}
                              >
                                {b.paymentStatus === 'pending_cash' ? 'Receive Cash' : 'Collect Balance'}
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
        </div>
      )}

      {/* TAB 2: VENUES & HALLS DIRECTORY */}
      {activeTab === 'venues' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {venues.map((venue) => {
            const coverImage = venue.images?.find((img) => img.isCover)?.url || venue.images?.[0]?.url;
            return (
              <div
                key={venue._id}
                className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  {/* Image Header */}
                  {coverImage ? (
                    <div className="relative h-48 w-full bg-[#FAF7EF] overflow-hidden">
                      <img
                        src={coverImage}
                        alt={venue.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 right-3 bg-[#652D27]/90 text-white text-[11px] font-bold px-3 py-1 rounded-full backdrop-blur-xs">
                        {venue.venueType}
                      </div>
                      <div className="absolute bottom-3 left-3 bg-black/60 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded backdrop-blur-xs flex items-center gap-1">
                        <Users className="w-3 h-3 text-[#C69A45]" />
                        <span>Seating: {venue.seatingCapacity} | Dining: {venue.diningCapacity}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="h-28 bg-[#FAF7EF] flex items-center justify-center text-[#49332C]/40 border-b border-[#EDE2CF]">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}

                  {/* Body Content */}
                  <div className="p-4">
                    <h3 className="font-bold text-base text-[#49332C]">{venue.name}</h3>
                    <p className="text-xs text-[#49332C]/70 mt-1 line-clamp-2">{venue.description}</p>

                    {/* Supported Events Tags */}
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {venue.supportedEvents?.map((ev, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]"
                        >
                          {ev}
                        </span>
                      ))}
                    </div>

                    {/* Inclusions ("What We Provide") */}
                    <div className="mt-3 bg-[#FAF7EF]/60 p-2.5 rounded-xl border border-[#EDE2CF]">
                      <span className="text-[10px] font-bold text-[#652D27] uppercase tracking-wide block mb-1">
                        What the Temple Provides:
                      </span>
                      <ul className="text-[11px] text-[#49332C]/80 space-y-1">
                        {venue.inclusions?.slice(0, 4).map((inc, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <Check className="w-3 h-3 text-emerald-600 mt-0.5 shrink-0" />
                            <span>{inc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Guidelines */}
                    <div className="mt-2 text-[10px] text-[#49332C]/70 italic flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-[#C69A45] shrink-0" />
                      <span>Strictly pure vegetarian Satvik temple food only.</span>
                    </div>
                  </div>
                </div>

                {/* Footer Pricing & Action */}
                <div className="p-4 bg-[#FAF7EF] border-t border-[#EDE2CF] flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-[#49332C]/70 uppercase font-bold">Total Rent / Day</div>
                    <div className="text-base font-black text-[#652D27]">
                      ₹{venue.totalPricePerDay.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-[10px] text-emerald-800 font-bold">Advance Required</div>
                    <div className="text-sm font-black text-emerald-700">
                      ₹{venue.advanceAmountRequired.toLocaleString('en-IN')}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      setNewBooking((prev) => ({
                        ...prev,
                        venueId: venue._id,
                        paidAmount: venue.advanceAmountRequired,
                      }));
                      setActiveTab('new-booking');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#652D27] text-white text-xs font-bold hover:bg-[#49332C] transition-colors cursor-pointer shadow-2xs"
                  >
                    Reserve Now
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: NEW BOOKING (OFFLINE / OFFICE WALK-IN) */}
      {activeTab === 'new-booking' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-xs max-w-4xl mx-auto w-full">
          <div className="border-b border-[#EDE2CF] pb-3 mb-5">
            <h2 className="text-lg font-bold text-[#49332C]">
              Direct Office Function / Kalyana Mandapam Reservation
            </h2>
            <p className="text-xs text-[#49332C]/70 mt-0.5">
              Take devotee event requirements, check live date availability, collect advance payment (Cash/UPI), and issue instant confirmed pass.
            </p>
          </div>

          <form onSubmit={handleCreateBookingSubmit} className="space-y-5">
            {/* 1. Venue & Event Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Select Mandapam / Function Hall *
                </label>
                <select
                  value={newBooking.venueId}
                  onChange={(e) => handleVenueSelect(e.target.value)}
                  required
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] font-semibold focus:outline-none focus:border-[#652D27]"
                >
                  {venues.map((v) => (
                    <option key={v._id} value={v._id}>
                      {v.name} (Rent: ₹{v.totalPricePerDay.toLocaleString('en-IN')} | Adv: ₹{v.advanceAmountRequired.toLocaleString('en-IN')})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Event Category *
                </label>
                <select
                  value={newBooking.eventType}
                  onChange={(e) => setNewBooking({ ...newBooking, eventType: e.target.value })}
                  required
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] font-semibold focus:outline-none focus:border-[#652D27]"
                >
                  <option value="Marriage">Marriage / Kalyanam</option>
                  <option value="Birthday / Ayushya Homam">Birthday & Ayushya Homam</option>
                  <option value="Upanayanam">Upanayanam (Thread Ceremony)</option>
                  <option value="Shastipoorthi">Shastipoorthi (60th Birthday)</option>
                  <option value="Seemantham">Seemantham</option>
                  <option value="Satyanarayana Swamy Vratam">Satyanarayana Swamy Vratam</option>
                  <option value="General Function">General Spiritual / Family Function</option>
                </select>
              </div>
            </div>

            {/* 2. Primary Names & Guests */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Groom & Bride / Celebrant Name(s) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh & Sunitha or Master Aarav"
                  value={newBooking.primaryPersons}
                  onChange={(e) => setNewBooking({ ...newBooking, primaryPersons: e.target.value })}
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Estimated Guest Count *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={newBooking.guestCount}
                  onChange={(e) => setNewBooking({ ...newBooking, guestCount: Number(e.target.value) })}
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>
            </div>

            {/* 3. Devotee / Host Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Host / Devotee Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Primary Booker Name"
                  value={newBooking.devoteeName}
                  onChange={(e) => setNewBooking({ ...newBooking, devoteeName: e.target.value })}
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Contact Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 9876543210"
                  value={newBooking.devoteePhone}
                  onChange={(e) => setNewBooking({ ...newBooking, devoteePhone: e.target.value })}
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  placeholder="devotee@gmail.com"
                  value={newBooking.devoteeEmail}
                  onChange={(e) => setNewBooking({ ...newBooking, devoteeEmail: e.target.value })}
                  className="w-full p-2.5 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>
            </div>

            {/* 4. Dates, Slot & Availability Checking */}
            <div className="bg-[#FAF7EF] p-4 rounded-xl border border-[#EDE2CF] space-y-3">
              <span className="text-xs font-bold text-[#652D27] uppercase tracking-wide block">
                Reservation Date & Slot Availability
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Event Start Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={newBooking.startDate}
                    onChange={(e) => {
                      setNewBooking({
                        ...newBooking,
                        startDate: e.target.value,
                        endDate: e.target.value,
                      });
                      setAvailabilityResult({ checked: false, available: true, message: '' });
                    }}
                    className="w-full p-2 text-xs bg-white border border-[#EDE2CF] rounded-lg text-[#49332C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Slot Window *
                  </label>
                  <select
                    value={newBooking.slot}
                    onChange={(e) => {
                      setNewBooking({ ...newBooking, slot: e.target.value });
                      setAvailabilityResult({ checked: false, available: true, message: '' });
                    }}
                    className="w-full p-2 text-xs bg-white border border-[#EDE2CF] rounded-lg text-[#49332C] font-semibold focus:outline-none"
                  >
                    <option value="full_day">Full Day (24 Hrs: 06:00 AM - Next Day 06:00 AM)</option>
                    <option value="morning">Morning Muhurtham Slot (06:00 AM - 02:00 PM)</option>
                    <option value="evening">Evening Reception Slot (03:00 PM - 10:30 PM)</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleCheckAvailability}
                    className="w-full p-2 bg-[#652D27] text-white text-xs font-bold rounded-lg hover:bg-[#49332C] transition-all cursor-pointer shadow-xs"
                  >
                    Check Slot Availability
                  </button>
                </div>
              </div>

              {/* Availability Notice */}
              {availabilityResult.checked && (
                <div
                  className={`p-3 rounded-lg text-xs font-bold flex items-center gap-2 ${
                    availabilityResult.available
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-red-800 border border-red-200'
                  }`}
                >
                  {availabilityResult.available ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                  )}
                  <span>{availabilityResult.message}</span>
                </div>
              )}
            </div>

            {/* 5. Financial Summary & Advance Collection */}
            <div className="bg-[#FAF7EF] p-4 rounded-xl border border-[#EDE2CF]">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-[#652D27] uppercase tracking-wide">
                  Pricing & Advance Payment
                </span>
                <span className="text-xs font-black text-[#49332C]">
                  Total Hall Rent: ₹{selectedVenue ? selectedVenue.totalPricePerDay.toLocaleString('en-IN') : 0}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Advance Payment to Collect (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newBooking.paidAmount}
                    onChange={(e) => setNewBooking({ ...newBooking, paidAmount: Number(e.target.value) })}
                    className="w-full p-2.5 text-xs bg-white border border-[#EDE2CF] rounded-xl text-[#652D27] font-black focus:outline-none"
                  />
                  <span className="text-[10px] text-[#49332C]/70 mt-1 block">
                    Remaining balance of ₹
                    {Math.max(
                      0,
                      (selectedVenue?.totalPricePerDay || 0) - newBooking.paidAmount
                    ).toLocaleString('en-IN')}{' '}
                    will be collected at check-in.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Payment Mode *
                  </label>
                  <select
                    value={newBooking.paymentMode}
                    onChange={(e) => setNewBooking({ ...newBooking, paymentMode: e.target.value as any })}
                    className="w-full p-2.5 text-xs bg-white border border-[#EDE2CF] rounded-xl text-[#49332C] font-semibold focus:outline-none"
                  >
                    <option value="Cash">Cash at Counter</option>
                    <option value="UPI">Counter QR / UPI Scan</option>
                    <option value="Online">Online Gateway / Card</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className="px-5 py-2.5 rounded-xl border border-[#EDE2CF] text-xs font-bold text-[#49332C] hover:bg-[#FAF7EF] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmittingBooking}
                className="px-6 py-2.5 rounded-xl bg-[#652D27] text-white text-xs font-bold hover:bg-[#49332C] transition-all cursor-pointer shadow-xs disabled:opacity-50"
              >
                {isSubmittingBooking ? 'Confirming Reservation...' : 'Confirm Booking & Issue Pass'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 0: FULL BOOKING DETAILS MODAL (Eye Icon) */}
      {detailsModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-[#EDE2CF] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 max-h-[90vh]">
            <div className="bg-[#652D27] text-white p-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-[#C69A45] font-black uppercase tracking-widest block">
                  Mandapam & Venue Reservation
                </span>
                <h3 className="font-bold text-sm">Booking #{selectedBooking.bookingNumber}</h3>
              </div>
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-[#49332C] overflow-y-auto">
              {/* Event & Primary Details */}
              <div className="bg-[#FAF7EF] p-3.5 rounded-xl border border-[#EDE2CF] space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider">Event Information</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedBooking.paymentStatus === 'fully_paid' ? 'bg-emerald-100 text-emerald-800' :
                    selectedBooking.paymentStatus === 'advance_paid' ? 'bg-blue-100 text-blue-800' :
                    'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedBooking.paymentStatus.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <div className="text-base font-extrabold text-[#652D27]">{selectedBooking.eventType}</div>
                {selectedBooking.primaryPersons && (
                  <div className="text-xs font-semibold text-[#49332C]">
                    Honoring / Bride & Groom: <span className="font-bold text-[#652D27]">{selectedBooking.primaryPersons}</span>
                  </div>
                )}
                <div className="text-xs text-[#49332C]">
                  Venue: <span className="font-bold text-[#652D27]">{selectedBooking.venueName}</span>
                </div>
                <div className="text-xs text-[#49332C]">
                  Slot Timings: <span className="font-bold">{selectedBooking.slotTimings}</span> ({selectedBooking.totalDays} Day)
                </div>
                <div className="text-xs text-[#49332C]">
                  Dates: <span className="font-bold">{new Date(selectedBooking.startDate).toLocaleDateString()} — {new Date(selectedBooking.endDate).toLocaleDateString()}</span>
                </div>
                <div className="text-xs text-[#49332C]">
                  Expected Guests: <span className="font-bold">{selectedBooking.guestCount} Devotees</span>
                </div>
              </div>

              {/* Devotee / Customer Contact Details */}
              <div className="bg-white p-3.5 rounded-xl border border-[#EDE2CF] space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider block">Devotee / Host Contact</span>
                <div className="text-sm font-bold text-[#49332C]">{selectedBooking.devoteeName}</div>
                <div className="flex items-center gap-2 text-xs text-[#49332C]">
                  <Phone className="w-3.5 h-3.5 text-[#C69A45]" />
                  <span>{selectedBooking.devoteePhone}</span>
                </div>
                {selectedBooking.devoteeEmail && (
                  <div className="text-xs text-[#49332C]/70">{selectedBooking.devoteeEmail}</div>
                )}
                <div className="text-[11px] text-[#49332C]/70">
                  Channel: <span className="font-semibold text-[#652D27]">{selectedBooking.bookingChannel}</span>
                </div>
              </div>

              {/* Financial & Payment Breakdown */}
              <div className="bg-[#FAF7EF] p-3.5 rounded-xl border border-[#EDE2CF] space-y-2">
                <span className="text-[10px] uppercase font-bold text-[#C69A45] tracking-wider block">Financial Audit & Balance</span>
                <div className="flex justify-between text-xs">
                  <span className="text-[#49332C]/70">Total Agreed Rent:</span>
                  <span className="font-bold text-[#49332C]">₹{selectedBooking.totalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-emerald-700 font-semibold">Advance Paid:</span>
                  <span className="font-bold text-emerald-700">₹{selectedBooking.advancePaid.toLocaleString('en-IN')} ({selectedBooking.paymentMode})</span>
                </div>
                <div className="flex justify-between text-xs pt-1.5 border-t border-[#EDE2CF]">
                  <span className="font-bold text-[#652D27]">Balance Remaining:</span>
                  <span className="text-sm font-black text-[#652D27]">₹{selectedBooking.balanceDue.toLocaleString('en-IN')}</span>
                </div>

                {selectedBooking.advancePayment?.paidAt && (
                  <div className="text-[10px] text-[#49332C]/70 pt-1 border-t border-[#EDE2CF]/60">
                    Advance Collected by: <span className="font-semibold">{selectedBooking.advancePayment.collectedByName}</span> on{' '}
                    {new Date(selectedBooking.advancePayment.paidAt).toLocaleString()}
                  </div>
                )}
                {selectedBooking.balancePayment?.paidAt && (
                  <div className="text-[10px] text-[#49332C]/70">
                    Balance Settled by: <span className="font-semibold">{selectedBooking.balancePayment.collectedByName}</span> on{' '}
                    {new Date(selectedBooking.balancePayment.paidAt).toLocaleString()}
                  </div>
                )}
              </div>

              {selectedBooking.specialRequests ? (
                <div className="p-3 bg-white rounded-xl border border-[#EDE2CF] text-xs">
                  <span className="font-bold text-[#49332C] block mb-0.5">Special Requests & Arrangements:</span>
                  <p className="text-[#49332C]/80 italic">{selectedBooking.specialRequests}</p>
                </div>
              ) : null}
            </div>

            <div className="p-4 bg-[#FAF7EF] border-t border-[#EDE2CF] flex gap-2">
              {selectedBooking.balanceDue > 0 && (
                <button
                  onClick={() => {
                    setDetailsModalOpen(false);
                    setBalanceAmount(selectedBooking.balanceDue);
                    setBalanceModalOpen(true);
                  }}
                  className="flex-1 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors"
                >
                  {selectedBooking.paymentStatus === 'pending_cash' ? 'Receive Cash Now' : 'Collect Remaining Balance'}
                </button>
              )}
              <button
                onClick={() => {
                  setDetailsModalOpen(false);
                  setVoucherModalOpen(true);
                }}
                className="py-2 px-4 bg-[#652D27] text-white text-xs font-bold rounded-xl hover:bg-[#49332C]"
              >
                View Pass
              </button>
              <button
                onClick={() => setDetailsModalOpen(false)}
                className="px-4 py-2 border border-[#EDE2CF] text-[#49332C] text-xs font-bold rounded-xl hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: PASS & VOUCHER PRINT MODAL */}
      {voucherModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full border border-[#EDE2CF] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95">
            {/* Header */}
            <div className="bg-[#652D27] text-white p-4 flex justify-between items-center">
              <div>
                <span className="text-[10px] text-[#C69A45] font-black uppercase tracking-widest block">
                  Sri Venkateswara Swamy Temple
                </span>
                <h3 className="font-bold text-sm">Function Booking Voucher</h3>
              </div>
              <button
                onClick={() => setVoucherModalOpen(false)}
                className="p-1 rounded-full text-white/80 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Pass Body */}
            <div className="p-5 space-y-4 text-xs text-[#49332C]">
              {/* QR Code */}
              {selectedBooking.qrCodeData && (
                <div className="flex flex-col items-center justify-center p-3 bg-[#FAF7EF] rounded-xl border border-[#EDE2CF]">
                  <img
                    src={selectedBooking.qrCodeData}
                    alt="Booking QR"
                    className="w-36 h-36 object-contain rounded-lg"
                  />
                  <span className="font-mono font-black text-sm text-[#652D27] mt-1">
                    {selectedBooking.bookingNumber}
                  </span>
                  <span className="text-[10px] text-[#49332C]/60">Valid Confirmation Pass</span>
                </div>
              )}

              {/* Event Details */}
              <div className="space-y-1.5 border-b border-[#EDE2CF] pb-3">
                <div className="flex justify-between">
                  <span className="text-[#49332C]/70">Event:</span>
                  <span className="font-bold text-[#652D27]">{selectedBooking.eventType}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#49332C]/70">Celebrant / Couple:</span>
                  <span className="font-bold">{selectedBooking.primaryPersons}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#49332C]/70">Venue:</span>
                  <span className="font-bold">{selectedBooking.venueName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#49332C]/70">Event Date:</span>
                  <span className="font-bold">
                    {new Date(selectedBooking.startDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#49332C]/70">Slot:</span>
                  <span className="font-bold">{selectedBooking.slotTimings}</span>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="space-y-1.5 bg-[#FAF7EF] p-3 rounded-xl border border-[#EDE2CF]">
                <div className="flex justify-between">
                  <span>Total Hall Rent:</span>
                  <span className="font-bold">₹{selectedBooking.totalAmount.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Advance Received ({selectedBooking.paymentMode}):</span>
                  <span>- ₹{selectedBooking.advancePaid.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between border-t border-[#EDE2CF] pt-1 font-black text-sm text-[#652D27]">
                  <span>Balance Due at Check-in:</span>
                  <span>₹{selectedBooking.balanceDue.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <div className="text-[10px] text-[#49332C]/60 text-center italic">
                * Please present this confirmation pass at the temple administrative office on the event date. Pure vegetarian satvik food only.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 bg-[#FAF7EF] border-t border-[#EDE2CF] flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 bg-[#652D27] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 hover:bg-[#49332C] transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Pass Receipt</span>
              </button>
              <button
                onClick={() => setVoucherModalOpen(false)}
                className="px-4 py-2 border border-[#EDE2CF] text-[#49332C] text-xs font-bold rounded-xl hover:bg-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: BALANCE PAYMENT SETTLEMENT MODAL */}
      {balanceModalOpen && selectedBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full border border-[#EDE2CF] shadow-2xl p-5 space-y-4 animate-in zoom-in-95">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2">
              <div>
                <h3 className="font-bold text-sm text-[#49332C]">Collect Remaining Balance</h3>
                <span className="text-[10px] text-[#652D27] font-bold">{selectedBooking.bookingNumber}</span>
              </div>
              <button
                onClick={() => setBalanceModalOpen(false)}
                className="text-[#49332C]/60 hover:text-[#49332C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[#49332C]/70 block mb-0.5">Devotee Name:</span>
                <span className="font-bold text-[#49332C]">{selectedBooking.devoteeName} ({selectedBooking.primaryPersons})</span>
              </div>

              <div>
                <span className="text-[#49332C]/70 block mb-0.5">Remaining Balance Due:</span>
                <span className="text-xl font-black text-[#652D27]">
                  ₹{selectedBooking.balanceDue.toLocaleString('en-IN')}
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                  Amount Received (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={selectedBooking.balanceDue}
                  value={balanceAmount}
                  onChange={(e) => setBalanceAmount(Number(e.target.value))}
                  className="w-full p-2 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg font-black text-[#652D27] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                  Payment Mode *
                </label>
                <select
                  value={balanceMode}
                  onChange={(e) => setBalanceMode(e.target.value as any)}
                  className="w-full p-2 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg font-semibold text-[#49332C] focus:outline-none"
                >
                  <option value="Cash">Cash at Counter</option>
                  <option value="UPI">UPI / QR Code Scan</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={balanceNotes}
                  onChange={(e) => setBalanceNotes(e.target.value)}
                  className="w-full p-2 text-xs bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg text-[#49332C] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBalanceModalOpen(false)}
                className="flex-1 py-2 border border-[#EDE2CF] text-xs font-bold text-[#49332C] rounded-xl hover:bg-[#FAF7EF]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingBalance}
                onClick={handleCollectBalance}
                className="flex-1 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl hover:bg-emerald-700 transition-colors shadow-xs disabled:opacity-50"
              >
                {isSubmittingBalance ? 'Recording...' : 'Record Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
