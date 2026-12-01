import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import {
  Users,
  Search,
  Plus,
  Loader2,
  Trash2,
  Eye,
  Smartphone,
  Calendar,
  Clock,
  Mail,
  Phone,
  Ticket,
  TrendingUp,
  RotateCcw,
  CheckCircle2,
  X,
  CreditCard,
  ShieldAlert,
  RefreshCw,
  UserCheck,
  Building2,
} from 'lucide-react';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const DevoteesList = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'app' | 'offline'>('all');
  const [page, setPage] = useState(1);
  const [selectedDevotee, setSelectedDevotee] = useState<any | null>(null);

  const { data: responseData, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['devotees', search, page],
    queryFn: async () => {
      const res = await api.get(`/devotees?search=${encodeURIComponent(search)}&page=${page}&limit=15`);
      return res.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/devotees/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devotees'] });
      if (selectedDevotee?._id) setSelectedDevotee(null);
    },
  });

  const handleDelete = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to remove devotee "${name}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  const allDevotees = responseData?.data || [];
  const kpis = responseData?.kpis || {
    totalDevotees: 0,
    totalAppUsers: 0,
    totalSpendsSum: 0,
    totalBookingsSum: 0,
    totalRefundsSum: 0,
  };
  const pagination = responseData?.pagination || { total: 0, page: 1, pages: 1 };

  // Filter devotees by tab
  const filteredDevotees = allDevotees.filter((d: any) => {
    if (filterType === 'app') return d.isAppUser;
    if (filterType === 'offline') return !d.isAppUser;
    return true;
  });

  // Date and Time formatting
  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return { date: '—', time: '—' };
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { date: '—', time: '—' };
    return {
      date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }),
    };
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight flex items-center gap-2.5">
            <Users className="text-[#652D27]" size={26} />
            <span>Devotee Records & Mobile App Users</span>
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            Real-time registry of all devotees who downloaded and logged into the mobile app, with bookings, spends, and refunds.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="px-3.5 py-2 bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C] text-xs font-bold rounded-xl hover:border-[#C69A45] transition-all shadow-2xs flex items-center gap-2 cursor-pointer"
            title="Refresh Devotee Registry"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin text-[#652D27]' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#49332C]/70">Total Devotees</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
              <Users size={16} />
            </div>
          </div>
          <p className="text-xl font-black text-[#49332C]">{kpis.totalDevotees}</p>
          <p className="text-[11px] text-[#49332C]/60 mt-0.5">Registered In MongoDB</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#49332C]/70">Mobile App Downloads</span>
            <div className="w-8 h-8 rounded-lg bg-[#FAF0DB] border border-[#C69A45]/40 flex items-center justify-center text-[#652D27]">
              <Smartphone size={16} />
            </div>
          </div>
          <p className="text-xl font-black text-[#652D27]">{kpis.totalAppUsers}</p>
          <p className="text-[11px] text-[#C69A45] font-semibold mt-0.5">Active App Accounts</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#49332C]/70">Total Devotee Spends</span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] border border-[#10B981]/30 flex items-center justify-center text-[#065F46]">
              <TrendingUp size={16} />
            </div>
          </div>
          <p className="text-xl font-black text-[#10B981]">₹{kpis.totalSpendsSum.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-[#49332C]/60 mt-0.5">Bookings & Donations</p>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#49332C]/70">Refunds Processed</span>
            <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] border border-[#EF4444]/30 flex items-center justify-center text-[#991B1B]">
              <RotateCcw size={16} />
            </div>
          </div>
          <p className="text-xl font-black text-[#B91C1C]">₹{kpis.totalRefundsSum.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-[#49332C]/60 mt-0.5">Reversed / Claims</p>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-[#FFFFFF] rounded-2xl border border-[#EDE2CF] shadow-2xs overflow-hidden flex flex-col">
        {/* Search & Tabs Toolbar */}
        <div className="p-4 border-b border-[#EDE2CF] flex flex-col sm:flex-row justify-between gap-4 items-center bg-[#FAF7EF]/40">
          <div className="relative w-full sm:max-w-md">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#49332C]/50" />
            <input
              type="text"
              placeholder="Search by devotee name, phone, or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-10 pr-4 py-2 w-full bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl text-xs sm:text-sm text-[#49332C] focus:outline-none focus:border-[#C69A45] focus:ring-2 focus:ring-[#C69A45]/20 shadow-2xs transition-all placeholder:text-[#49332C]/40"
            />
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-[#EDE2CF]/60 rounded-xl text-xs font-bold w-full sm:w-auto">
            <button
              onClick={() => setFilterType('all')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                filterType === 'all'
                  ? 'bg-[#FFFFFF] text-[#652D27] shadow-xs font-extrabold'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              All Devotees ({kpis.totalDevotees})
            </button>
            <button
              onClick={() => setFilterType('app')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                filterType === 'app'
                  ? 'bg-[#FFFFFF] text-[#652D27] shadow-xs font-extrabold'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              <Smartphone size={13} className="text-[#C69A45]" />
              <span>App Users ({kpis.totalAppUsers})</span>
            </button>
            <button
              onClick={() => setFilterType('offline')}
              className={`flex-1 sm:flex-none px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                filterType === 'offline'
                  ? 'bg-[#FFFFFF] text-[#652D27] shadow-xs font-extrabold'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              Offline Walk-ins
            </button>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto flex-1">
          {isLoading ? (
            <div className="p-6">
              <TableSkeleton rows={6} columns={6} />
            </div>
          ) : filteredDevotees.length === 0 ? (
            <div className="p-12 text-center">
              <EmptyState
                title="No Devotee Records Found"
                description={
                  search
                    ? `No registered devotees match "${search}". Try clearing your search.`
                    : 'Devotees will automatically appear here once they register or log into the Tirtha Mobile App.'
                }
              />
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[11px] uppercase tracking-wider text-[#49332C]/70 font-bold">
                  <th className="px-5 py-3.5">Devotee Profile</th>
                  <th className="px-5 py-3.5">Contact Details</th>
                  <th className="px-5 py-3.5">App Activity & Logins</th>
                  <th className="px-5 py-3.5">Bookings</th>
                  <th className="px-5 py-3.5">Total Spends</th>
                  <th className="px-5 py-3.5">Refunds</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {filteredDevotees.map((devotee: any) => {
                  const initials = ((devotee.firstName?.[0] || 'D') + (devotee.lastName?.[0] || '')).toUpperCase();
                  const regDT = formatDateTime(devotee.createdAt);
                  const loginDT = formatDateTime(devotee.lastLogin);

                  return (
                    <tr
                      key={devotee._id}
                      className="hover:bg-[#FAF7EF]/40 transition-colors text-xs text-[#49332C]"
                    >
                      {/* Name & Type */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#652D27] text-[#FAF7EF] flex items-center justify-center font-extrabold text-xs shrink-0 border border-[#C69A45]/40 shadow-2xs">
                            {initials}
                          </div>
                          <div>
                            <p className="font-bold text-sm text-[#49332C] leading-tight">
                              {devotee.firstName} {devotee.lastName}
                            </p>
                            <div className="flex items-center gap-1.5 mt-1">
                              {devotee.isAppUser ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#652D27] bg-[#FAF0DB] border border-[#C69A45]/40 px-2 py-0.5 rounded-full">
                                  <Smartphone size={10} className="text-[#C69A45]" />
                                  <span>{devotee.authMethod || 'Mobile App'}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#49332C]/70 bg-[#EDE2CF] px-2 py-0.5 rounded-full">
                                  <span>Walk-in Record</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#49332C]">
                            <Phone size={13} className="text-[#C69A45] shrink-0" />
                            <span>{devotee.phone || 'No phone'}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#49332C]/70 truncate max-w-[200px]">
                            <Mail size={12} className="text-[#49332C]/50 shrink-0" />
                            <span>{devotee.email || '—'}</span>
                          </div>
                        </div>
                      </td>

                      {/* Timestamps & Logins */}
                      <td className="px-5 py-4">
                        <div className="space-y-1">
                          <p className="text-[11px] text-[#49332C]/70 flex items-center gap-1">
                            <Calendar size={12} className="text-[#C69A45] shrink-0" />
                            <span>Joined: {regDT.date}</span>
                          </p>
                          <p className="text-[11px] text-[#49332C] font-semibold flex items-center gap-1">
                            <Clock size={12} className={devotee.lastLogin ? 'text-[#10B981]' : 'text-[#49332C]/40'} />
                            <span>
                              {devotee.lastLogin
                                ? `Active: ${loginDT.date} ${loginDT.time}`
                                : 'No app login session'}
                            </span>
                          </p>
                        </div>
                      </td>

                      {/* Bookings */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                            devotee.totalBookings > 0
                              ? 'bg-[#FAF7EF] text-[#652D27] border-[#C69A45]/40'
                              : 'bg-[#FAF7EF]/50 text-[#49332C]/50 border-transparent'
                          }`}
                        >
                          <Ticket size={12} className={devotee.totalBookings > 0 ? 'text-[#C69A45]' : ''} />
                          <span>{devotee.totalBookings} Bookings</span>
                        </span>
                      </td>

                      {/* Spends */}
                      <td className="px-5 py-4">
                        <div className="font-extrabold text-sm text-[#065F46] flex items-center gap-1">
                          <span>₹{(devotee.totalSpends || 0).toLocaleString('en-IN')}</span>
                        </div>
                      </td>

                      {/* Refunds */}
                      <td className="px-5 py-4">
                        {devotee.totalRefunds > 0 ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B91C1C] bg-[#FEF2F2] border border-[#EF4444]/30 px-2 py-0.5 rounded-full">
                              <RotateCcw size={10} />
                              <span>₹{devotee.totalRefunds.toLocaleString('en-IN')}</span>
                            </span>
                            <p className="text-[10px] text-[#49332C]/60 capitalize">{devotee.refundStatus}</p>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[#49332C]/50 italic">No Refunds</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedDevotee(devotee)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:bg-[#FAF0DB] hover:border-[#C69A45] font-bold text-xs shadow-2xs transition-all cursor-pointer"
                            title="View Devotee Activity & History"
                          >
                            <Eye size={13} className="text-[#C69A45]" />
                            <span>View Details</span>
                          </button>
                          <button
                            onClick={() => handleDelete(devotee._id, `${devotee.firstName} ${devotee.lastName}`)}
                            className="p-1.5 text-[#49332C]/40 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Remove Record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="p-4 border-t border-[#EDE2CF] flex items-center justify-between text-xs text-[#49332C]/70 bg-[#FAF7EF]/20">
            <span>
              Showing Page {pagination.page} of {pagination.pages} ({pagination.total} Total Devotees)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg disabled:opacity-40 cursor-pointer font-semibold text-[#49332C]"
              >
                Previous
              </button>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3.5 py-1.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg disabled:opacity-40 cursor-pointer font-semibold text-[#49332C]"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Slide-over Profile & Booking History Drawer (Clean side drawer with crisp, unblurred background) */}
      {selectedDevotee && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          {/* Transparent click-to-close backdrop — strictly NO blur so left side remains clear & normal */}
          <div
            className="fixed inset-0 bg-black/20 transition-opacity cursor-pointer"
            onClick={() => setSelectedDevotee(null)}
          />
          <div className="relative w-full max-w-xl bg-[#FFFFFF] h-full shadow-2xl border-l border-[#EDE2CF] flex flex-col z-10 animate-in slide-in-from-right duration-200 overflow-hidden">
            {/* Drawer Header (Fixed at top) */}
            <div className="p-5 border-b border-[#EDE2CF] bg-[#FAF7EF] flex items-center justify-between shrink-0 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#652D27] text-[#FAF7EF] flex items-center justify-center font-extrabold text-sm border border-[#C69A45]/40 shadow-xs">
                  {((selectedDevotee.firstName?.[0] || 'D') + (selectedDevotee.lastName?.[0] || '')).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-[#49332C]">
                    {selectedDevotee.firstName} {selectedDevotee.lastName}
                  </h3>
                  <p className="text-xs text-[#C69A45] font-semibold">
                    {selectedDevotee.isAppUser ? '📱 Mobile App Devotee' : '🏛️ Sanctuary Devotee'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDevotee(null)}
                className="p-2 text-[#49332C]/60 hover:text-[#652D27] hover:bg-[#FFFFFF] rounded-xl transition-all cursor-pointer border border-transparent hover:border-[#EDE2CF]"
                title="Close Devotee Details"
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Scrollable Content with dedicated scrollbar for large data */}
            <div className="p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar">
              {/* Financial & Activity Summary */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-3 text-center">
                  <p className="text-[10px] font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Bookings</p>
                  <p className="text-lg font-black text-[#652D27]">{selectedDevotee.totalBookings}</p>
                </div>
                <div className="bg-[#ECFDF5] border border-[#10B981]/30 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-bold text-[#065F46]/70 uppercase tracking-wider mb-1">Spends</p>
                  <p className="text-lg font-black text-[#065F46]">
                    ₹{(selectedDevotee.totalSpends || 0).toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="bg-[#FEF2F2] border border-[#EF4444]/30 rounded-xl p-3 text-center">
                  <p className="text-[10px] font-bold text-[#991B1B]/70 uppercase tracking-wider mb-1">Refunds</p>
                  <p className="text-lg font-black text-[#991B1B]">
                    ₹{(selectedDevotee.totalRefunds || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              {/* Devotee Info */}
              <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl p-4 space-y-3 text-xs">
                <div className="flex justify-between py-1 border-b border-[#EDE2CF]">
                  <span className="text-[#49332C]/70">Registered Mobile</span>
                  <span className="font-bold text-[#49332C]">{selectedDevotee.phone || '—'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#EDE2CF]">
                  <span className="text-[#49332C]/70">Email Address</span>
                  <span className="font-bold text-[#49332C]">{selectedDevotee.email || '—'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#EDE2CF]">
                  <span className="text-[#49332C]/70">Authentication Method</span>
                  <span className="font-bold text-[#652D27]">{selectedDevotee.authMethod || 'Mobile / Email'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#EDE2CF]">
                  <span className="text-[#49332C]/70">Downloaded / Joined At</span>
                  <span className="font-bold text-[#49332C]">
                    {formatDateTime(selectedDevotee.createdAt).date} {formatDateTime(selectedDevotee.createdAt).time}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#49332C]/70">Last Mobile Login</span>
                  <span className="font-bold text-[#10B981]">
                    {selectedDevotee.lastLogin
                      ? `${formatDateTime(selectedDevotee.lastLogin).date} ${formatDateTime(selectedDevotee.lastLogin).time}`
                      : 'Never'}
                  </span>
                </div>
              </div>

              {/* Booking History */}
              <div>
                <h4 className="font-bold text-sm text-[#49332C] mb-3 flex items-center gap-2">
                  <Ticket size={16} className="text-[#C69A45]" />
                  <span>Recent Ticket Bookings ({selectedDevotee.recentBookings?.length || 0})</span>
                </h4>
                {selectedDevotee.recentBookings && selectedDevotee.recentBookings.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDevotee.recentBookings.map((bk: any) => (
                      <div
                        key={bk._id}
                        className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#49332C]">{bk.sectionName || bk.ticketType || 'Darshan Booking'}</p>
                          <p className="text-[11px] text-[#49332C]/65 mt-0.5">
                            Ticket #{bk.ticketNumber} • Slot: {bk.slotTime || 'Standard'}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#652D27]">₹{bk.price}</p>
                          <span className="text-[10px] font-semibold text-[#10B981] capitalize">{bk.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#49332C]/60 italic bg-[#FAF7EF] p-4 rounded-xl text-center">
                    No tickets booked by this devotee yet.
                  </p>
                )}
              </div>

              {/* Payment & Refund History */}
              <div>
                <h4 className="font-bold text-sm text-[#49332C] mb-3 flex items-center gap-2">
                  <CreditCard size={16} className="text-[#C69A45]" />
                  <span>Payments & Refunds Log</span>
                </h4>
                {selectedDevotee.recentPayments && selectedDevotee.recentPayments.length > 0 ? (
                  <div className="space-y-2">
                    {selectedDevotee.recentPayments.map((pm: any) => (
                      <div
                        key={pm._id}
                        className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#49332C]">{pm.referenceModel || 'Sanctuary Booking'}</p>
                          <p className="text-[11px] text-[#49332C]/65 mt-0.5">
                            Method: {pm.method || 'Online UPI'} • {formatDateTime(pm.createdAt).date}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-[#065F46]">₹{pm.amount}</p>
                          {pm.refundAmount ? (
                            <span className="text-[10px] font-bold text-[#B91C1C] block">
                              Refunded: ₹{pm.refundAmount}
                            </span>
                          ) : (
                            <span className="text-[10px] font-semibold text-[#10B981] capitalize">{pm.status}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#49332C]/60 italic bg-[#FAF7EF] p-4 rounded-xl text-center">
                    No transactions or payments on record.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
