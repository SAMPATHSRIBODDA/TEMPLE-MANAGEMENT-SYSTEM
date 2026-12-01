import React, { useState } from 'react';
import {
  LifeBuoy,
  Smartphone,
  Building2,
  Globe,
  Search,
  Filter,
  RefreshCw,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Send,
  Ticket as TicketIcon,
  Phone,
  Mail,
  User,
  Loader2,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const SupportCenter = () => {
  const [activeTab, setActiveTab] = useState<'devotee_app' | 'temple_admin' | 'website_inquiry'>('devotee_app');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [resolutionText, setResolutionText] = useState<string>('');
  const queryClient = useQueryClient();

  const { data: ticketsRes, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['support-tickets', activeTab, statusFilter, searchTerm],
    queryFn: async () => {
      const res = await api.get('/support/tickets', {
        params: {
          source: activeTab,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          search: searchTerm || undefined,
        },
      });
      return res.data;
    },
  });

  const tickets = ticketsRes?.data || [];
  const counts = ticketsRes?.counts || {
    total: 0,
    devoteeApp: 0,
    templeAdmin: 0,
    websiteInquiry: 0,
    open: 0,
  };

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, resolutionNotes }: { id: string; status: string; resolutionNotes?: string }) => {
      await api.put(`/support/tickets/${id}`, { status, resolutionNotes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      if (selectedTicket) {
        setSelectedTicket((prev: any) => (prev ? { ...prev, status: selectedTicket.status, resolutionNotes: resolutionText } : null));
      }
    },
  });

  const handleStatusChange = (ticketId: string, newStatus: string) => {
    updateStatusMutation.mutate({
      id: ticketId,
      status: newStatus,
      resolutionNotes: resolutionText || undefined,
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight flex items-center gap-2.5">
            <LifeBuoy className="text-[#652D27]" size={26} />
            <span>Unified Helpdesk & Support Center</span>
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            Tri-channel support desk for Devotee App bookings, Temple Software counters, and Official Website inquiries.
          </p>
        </div>

        <button
          onClick={() => refetch()}
          className="px-3.5 py-2 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-xs font-semibold rounded-xl hover:border-[#C69A45] transition-colors flex items-center gap-2 cursor-pointer shadow-2xs self-start sm:self-auto"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
          <span>Refresh Tickets</span>
        </button>
      </div>

      {/* 3-WAY CHANNEL SWITCHER TABS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          onClick={() => {
            setActiveTab('devotee_app');
            setSelectedTicket(null);
          }}
          className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
            activeTab === 'devotee_app'
              ? 'border-2 border-[#652D27] bg-[#FAF7EF] shadow-sm ring-1 ring-[#652D27]/20'
              : 'border-[#EDE2CF] bg-[#FFFFFF] hover:border-[#C69A45]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] flex items-center justify-center shrink-0">
              <Smartphone size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#49332C]">Devotee Mobile App</p>
              <p className="text-[11px] text-[#49332C]/65 mt-0.5">Booking & refund grievances</p>
            </div>
          </div>
          <span className="text-sm font-black text-[#652D27] bg-[#FFFFFF] border border-[#EDE2CF] px-2.5 py-1 rounded-xl shadow-2xs">
            {counts.devoteeApp}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('temple_admin');
            setSelectedTicket(null);
          }}
          className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
            activeTab === 'temple_admin'
              ? 'border-2 border-[#652D27] bg-[#FAF7EF] shadow-sm ring-1 ring-[#652D27]/20'
              : 'border-[#EDE2CF] bg-[#FFFFFF] hover:border-[#C69A45]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] flex items-center justify-center shrink-0">
              <Building2 size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#49332C]">Temple Admin & Counters</p>
              <p className="text-[11px] text-[#49332C]/65 mt-0.5">Software & thermal printer tickets</p>
            </div>
          </div>
          <span className="text-sm font-black text-[#652D27] bg-[#FFFFFF] border border-[#EDE2CF] px-2.5 py-1 rounded-xl shadow-2xs">
            {counts.templeAdmin}
          </span>
        </button>

        <button
          onClick={() => {
            setActiveTab('website_inquiry');
            setSelectedTicket(null);
          }}
          className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
            activeTab === 'website_inquiry'
              ? 'border-2 border-[#652D27] bg-[#FAF7EF] shadow-sm ring-1 ring-[#652D27]/20'
              : 'border-[#EDE2CF] bg-[#FFFFFF] hover:border-[#C69A45]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] flex items-center justify-center shrink-0">
              <Globe size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-[#49332C]">Official Website Inquiries</p>
              <p className="text-[11px] text-[#49332C]/65 mt-0.5">Public inquiries & demo leads</p>
            </div>
          </div>
          <span className="text-sm font-black text-[#652D27] bg-[#FFFFFF] border border-[#EDE2CF] px-2.5 py-1 rounded-xl shadow-2xs">
            {counts.websiteInquiry}
          </span>
        </button>
      </div>

      {/* FILTER BAR & SEARCH */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#C69A45]" />
          <input
            type="text"
            placeholder={
              activeTab === 'devotee_app'
                ? 'Search by devotee name, phone, ticket #...'
                : activeTab === 'temple_admin'
                ? 'Search by temple, staff name, issue...'
                : 'Search by visitor name, phone, message...'
            }
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 h-10 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27] transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter size={15} className="text-[#C69A45] shrink-0" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-bold text-[#49332C] focus:outline-none focus:border-[#652D27]"
          >
            <option value="all">All Statuses</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>
        </div>
      </div>

      {/* TICKETS TABLE & ROSTER */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center p-16">
            <Loader2 className="animate-spin text-[#652D27]" size={32} />
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-16 text-center text-xs text-[#49332C]/65 flex flex-col items-center gap-2">
            <LifeBuoy size={32} className="text-[#C69A45]" />
            <span className="font-bold">No support tickets found for this channel.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[#49332C]/70 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="px-5 py-3.5">Ticket #</th>
                  <th className="px-5 py-3.5">
                    {activeTab === 'devotee_app' ? 'Devotee Contact' : activeTab === 'temple_admin' ? 'Sanctuary Staff' : 'Website Visitor'}
                  </th>
                  <th className="px-5 py-3.5">
                    {activeTab === 'devotee_app' ? 'Booking / Grievance Subject' : 'Subject & Category'}
                  </th>
                  <th className="px-5 py-3.5">Priority</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/60">
                {tickets.map((t: any) => (
                  <tr key={t._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <span className="font-mono font-bold text-[#652D27]">{t.ticketNumber}</span>
                      <div className="text-[10px] text-[#49332C]/55 mt-0.5">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[#49332C] text-sm">{t.userName}</div>
                      <div className="text-[11px] text-[#49332C]/65 mt-0.5 flex items-center gap-1.5">
                        <Phone size={11} className="text-[#C69A45]" />
                        <span>{t.userPhone || '—'}</span>
                      </div>
                      {t.userEmail && (
                        <div className="text-[10px] text-[#49332C]/60 truncate max-w-[180px]">
                          {t.userEmail}
                        </div>
                      )}
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="font-bold text-[#49332C]">{t.subject}</div>
                      {t.bookingNumber && (
                        <div className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded text-[10px] text-[#652D27] font-semibold mt-1">
                          <TicketIcon size={11} />
                          <span>Booking #{t.bookingNumber} ({t.bookingDetails || 'Pass'})</span>
                        </div>
                      )}
                      <p className="text-[11px] text-[#49332C]/70 line-clamp-1 mt-0.5">{t.description}</p>
                    </td>

                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          t.priority === 'Urgent'
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : t.priority === 'High'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF]'
                        }`}
                      >
                        {t.priority || 'Medium'}
                      </span>
                    </td>

                    <td className="px-5 py-3.5">
                      <select
                        value={t.status}
                        onChange={(e) => handleStatusChange(t._id, e.target.value)}
                        className={`h-7 px-2.5 rounded-lg text-xs font-bold border focus:outline-none cursor-pointer ${
                          t.status === 'Resolved' || t.status === 'Closed'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : t.status === 'In Progress'
                            ? 'bg-blue-50 text-blue-800 border-blue-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        <option value="Open">Open</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </td>

                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => {
                          setSelectedTicket(t);
                          setResolutionText(t.resolutionNotes || '');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:bg-[#FAF0DB] hover:border-[#C69A45] font-bold text-xs shadow-2xs transition-all cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INSPECT TICKET SLIDE-OVER DRAWER (CRISP, NO BLUR BACKGROUND) */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/20 transition-opacity cursor-pointer"
            onClick={() => setSelectedTicket(null)}
          />
          <div className="relative w-full max-w-lg bg-[#FFFFFF] h-full shadow-2xl border-l border-[#EDE2CF] flex flex-col z-10 animate-in slide-in-from-right duration-200 overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-[#EDE2CF] bg-[#FAF7EF] flex items-center justify-between shrink-0 shadow-xs">
              <div>
                <span className="font-mono font-bold text-xs text-[#652D27] bg-[#FFFFFF] px-2 py-0.5 rounded border border-[#EDE2CF]">
                  {selectedTicket.ticketNumber}
                </span>
                <h3 className="font-black text-base text-[#49332C] mt-1.5">
                  {selectedTicket.subject}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTicket(null)}
                className="p-2 text-[#49332C]/60 hover:text-[#652D27] hover:bg-[#FFFFFF] rounded-xl transition-all cursor-pointer border border-transparent hover:border-[#EDE2CF]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-6 space-y-6 flex-1 overflow-y-auto custom-scrollbar text-xs">
              {/* Complainant Profile Card */}
              <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-[#49332C] text-sm">{selectedTicket.userName}</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#652D27]">
                    {selectedTicket.source.replace('_', ' ').toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[#49332C]/80">
                  <Phone size={12} className="text-[#C69A45]" />
                  <span>{selectedTicket.userPhone || 'No phone provided'}</span>
                </div>
                {selectedTicket.userEmail && (
                  <div className="flex items-center gap-2 text-[#49332C]/80">
                    <Mail size={12} className="text-[#C69A45]" />
                    <span>{selectedTicket.userEmail}</span>
                  </div>
                )}
                {selectedTicket.templeName && (
                  <div className="flex items-center gap-2 text-[#49332C]/80 pt-1 border-t border-[#EDE2CF]/80">
                    <Building2 size={12} className="text-[#652D27]" />
                    <span>{selectedTicket.templeName}</span>
                  </div>
                )}
              </div>

              {/* Related Booking Details (if devotee booking issue) */}
              {selectedTicket.bookingNumber && (
                <div className="bg-[#FFFFFF] border-2 border-[#C69A45]/40 rounded-xl p-4 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#C69A45]">
                    Linked Sanctuary Booking
                  </span>
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-[#49332C] text-sm">
                      Ticket #{selectedTicket.bookingNumber}
                    </span>
                    <span className="text-xs font-extrabold text-[#652D27]">
                      {selectedTicket.bookingDetails || 'Darshan Pass'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#49332C]/65">
                    Devotee reported an issue related to this booking during online checkout or gate entry.
                  </p>
                </div>
              )}

              {/* Full Grievance / Complaint Description */}
              <div className="space-y-1.5">
                <span className="font-bold text-[#49332C] text-xs">Grievance / Complaint Description</span>
                <div className="p-4 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-[#49332C] leading-relaxed text-xs">
                  {selectedTicket.description}
                </div>
              </div>

              {/* Status Update & Resolution Notes */}
              <div className="space-y-3 pt-4 border-t border-[#EDE2CF]">
                <span className="font-bold text-[#49332C] text-xs">Resolution Actions</span>

                <div className="space-y-1">
                  <label className="text-[11px] text-[#49332C]/70">Resolution Notes</label>
                  <textarea
                    rows={3}
                    value={resolutionText}
                    onChange={(e) => setResolutionText(e.target.value)}
                    placeholder="Enter resolution notes or instructions for devotee/staff..."
                    className="w-full p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27] resize-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    onClick={() => handleStatusChange(selectedTicket._id, 'Resolved')}
                    className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 size={14} />
                    <span>Mark Resolved</span>
                  </button>

                  <button
                    onClick={() => handleStatusChange(selectedTicket._id, 'Closed')}
                    className="px-4 py-2.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Close Ticket
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
