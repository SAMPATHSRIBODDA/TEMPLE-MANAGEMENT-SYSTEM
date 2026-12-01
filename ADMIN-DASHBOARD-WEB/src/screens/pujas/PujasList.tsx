import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import { Search, Plus, Edit, Users, Sparkles, CheckCircle2, Clock, Banknote, Smartphone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const PujasList = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'catalog' | 'subscribers'>('catalog');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // 1. Pujas Catalog Query
  const { data: catalogData, isLoading: isCatalogLoading } = useQuery({
    queryKey: ['pujas', search, page],
    queryFn: async () => {
      const res = await api.get(`/pujas?search=${search}&page=${page}&limit=10`);
      return res.data;
    },
    enabled: activeTab === 'catalog',
  });

  // 2. Devotee Subscriptions & Attendance Ledger Query
  const { data: subscriberData, isLoading: isSubscriberLoading } = useQuery({
    queryKey: ['pooja-bookings', search, page],
    queryFn: async () => {
      const res = await api.get(`/pooja-bookings?search=${search}&page=${page}&limit=15`);
      return res.data;
    },
    enabled: activeTab === 'subscribers',
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Pooja Governance & Devotee Subscriptions
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Manage temple ritual catalog, multi-day pooja subscriptions, daily attendance, and revenue.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'catalog' && (
            <button
              onClick={() => navigate('/pujas/new')}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary-dark transition-colors shadow-sm cursor-pointer"
            >
              <Plus size={16} />
              New Pooja
            </button>
          )}
        </div>
      </div>

      {/* Primary Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-gray-200">
        <button
          onClick={() => { setActiveTab('catalog'); setSearch(''); setPage(1); }}
          className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'catalog'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Sparkles size={16} />
          Pooja Catalog & Schedules
        </button>

        <button
          onClick={() => { setActiveTab('subscribers'); setSearch(''); setPage(1); }}
          className={`pb-3 px-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'subscribers'
              ? 'border-primary text-primary'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          <Users size={16} />
          Active Devotee Subscriptions & Attendance Ledger
        </button>
      </div>

      {/* Summary KPI Strip for Subscriptions */}
      {activeTab === 'subscribers' && subscriberData?.summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-gray-100 shadow-xs">
            <span className="text-xs font-bold text-gray-500 uppercase">Active Subscribers</span>
            <p className="text-2xl font-bold text-primary mt-1">
              {subscriberData.summary.activeSubscribers}
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-gray-100 shadow-xs">
            <span className="text-xs font-bold text-gray-500 uppercase">Total Collected</span>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              ₹{subscriberData.summary.totalCollectedRevenue?.toLocaleString() || 0}
            </p>
            <span className="text-xs text-gray-500">
              Cash: ₹{subscriberData.summary.cashRevenue} • Online: ₹{subscriberData.summary.onlineRevenue}
            </span>
          </div>

          <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-gray-100 shadow-xs">
            <span className="text-xs font-bold text-gray-500 uppercase">Pending Cash</span>
            <p className="text-2xl font-bold text-amber-600 mt-1">
              ₹{subscriberData.summary.pendingCashAmount?.toLocaleString() || 0}
            </p>
            <span className="text-xs text-gray-500">Awaiting counter collection</span>
          </div>

          <div className="bg-white/80 backdrop-blur-xl p-4 rounded-2xl border border-gray-100 shadow-xs">
            <span className="text-xs font-bold text-gray-500 uppercase">Total Reservations</span>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {subscriberData.summary.totalBookings || 0}
            </p>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white/60 backdrop-blur-xl rounded-2xl border border-white/40 shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={activeTab === 'catalog' ? 'Search pujas...' : 'Search devotee, phone, or code...'}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 pr-3 py-2 w-full border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 outline-none"
            />
          </div>
        </div>

        {/* TAB 1: CATALOG TABLE */}
        {activeTab === 'catalog' && (
          <div className="overflow-x-auto flex-1">
            {isCatalogLoading ? (
              <div className="p-4">
                <TableSkeleton rows={6} columns={5} />
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500 font-semibold">
                    <th className="px-5 py-4">Name & Shrine</th>
                    <th className="px-5 py-4">Category & Duration</th>
                    <th className="px-5 py-4">Offering (Price)</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {catalogData?.data?.map((puja: any) => (
                    <tr key={puja._id} className="hover:bg-gray-50/50 transition-colors text-sm">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-900">{puja.name}</div>
                        <div className="text-xs text-primary font-medium">🏛️ {puja.deityName || 'Moolavirat Sannidhi'}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-gray-700">{puja.category}</div>
                        <div className="text-xs text-gray-500">{puja.duration || 'Single Day'} ({puja.durationDays || 1} Days)</div>
                      </td>
                      <td className="px-5 py-4 font-bold text-gray-900">₹{puja.price}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                          puja.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {puja.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 flex items-center justify-end gap-3">
                        <button
                          onClick={() => navigate(`/pujas/${puja._id}/edit`)}
                          className="text-gray-400 hover:text-primary transition-colors cursor-pointer"
                        >
                          <Edit size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {catalogData?.data?.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8">
                        <EmptyState
                          title="No poojas found"
                          description={search ? "No poojas match your search query." : "No poojas configured yet."}
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 2: DEVOTEES SUBSCRIPTIONS LEDGER TABLE */}
        {activeTab === 'subscribers' && (
          <div className="overflow-x-auto flex-1">
            {isSubscriberLoading ? (
              <div className="p-4">
                <TableSkeleton rows={6} columns={6} />
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-gray-50/50 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500 font-semibold">
                    <th className="px-5 py-4">Devotee</th>
                    <th className="px-5 py-4">Pooja & Duration</th>
                    <th className="px-5 py-4">Dates</th>
                    <th className="px-5 py-4">Attendance Progress</th>
                    <th className="px-5 py-4">Payment</th>
                    <th className="px-5 py-4">Pass Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {subscriberData?.data?.map((b: any) => {
                    const attendedCount = b.dailyAttendance?.filter((d: any) => d.status === 'attended').length || 0;
                    const progress = Math.round((attendedCount / (b.totalDays || 1)) * 100);
                    const isPendingCash = b.bookingStatus === 'pending_cash';

                    return (
                      <tr key={b._id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-gray-900 text-sm">{b.devoteeName}</div>
                          <div className="text-gray-500">{b.devoteePhone}</div>
                          <div className="font-mono font-bold text-primary mt-0.5">{b.uniqueBookingCode}</div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-gray-800">{b.poojaName}</div>
                          <div className="text-primary font-medium">🏛️ {b.deityName || 'Moolavirat Sannidhi'}</div>
                          <div className="text-gray-500 mt-0.5">{b.duration} ({b.totalDays} Days)</div>
                        </td>

                        <td className="px-5 py-3.5 text-gray-600">
                          <div>{new Date(b.startDate).toLocaleDateString()} — {new Date(b.endDate).toLocaleDateString()}</div>
                          <div className="text-[11px] text-gray-400">⏰ {b.timing}</div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-between mb-1 font-bold text-[11px] text-gray-700">
                            <span>{attendedCount} / {b.totalDays} Days</span>
                            <span>{progress}%</span>
                          </div>
                          <div className="w-24 bg-gray-200 rounded-full h-1.5 overflow-hidden">
                            <div className="bg-emerald-600 h-full rounded-full" style={{ width: `${progress}%` }} />
                          </div>
                        </td>

                        <td className="px-5 py-3.5">
                          <div className="font-bold text-gray-900 text-sm">₹{b.amount}</div>
                          <div className="text-[11px] text-gray-600">{b.paymentMode} ({b.paymentStatus})</div>
                          {b.receiptNumber && (
                            <div className="text-[10px] text-gray-400">Ref: {b.receiptNumber}</div>
                          )}
                        </td>

                        <td className="px-5 py-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                            isPendingCash
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : b.bookingStatus === 'confirmed'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {isPendingCash ? 'Pending Cash' : b.bookingStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {subscriberData?.data?.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-8">
                        <EmptyState
                          title="No subscriptions recorded"
                          description="Active pooja reservations and attendance progress will appear here in real time."
                        />
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
