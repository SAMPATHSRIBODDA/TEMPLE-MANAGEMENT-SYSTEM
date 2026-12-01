import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit,
  Power,
  MapPin,
  Phone,
  Mail,
  Globe,
  Calendar,
  Clock,
  Server,
  CreditCard,
  Building2,
  UserCheck,
  ShieldCheck,
  Receipt,
  Users,
  TrendingUp,
  Ticket,
  HeartHandshake,
  FileText,
  Package,
  Loader2,
  CheckCircle2,
  Info,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

type TabType = 'overview' | 'donations' | 'pujas' | 'tickets' | 'inventory' | 'revenue' | 'staff';

export const TempleDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  // 1. Temple Details
  const { data: temple, isLoading: isTempleLoading, refetch: refetchTemple } = useQuery({
    queryKey: ['temple', id],
    queryFn: async () => {
      const res = await api.get(`/temples/${id}`);
      return res.data.data;
    },
    enabled: Boolean(id),
  });

  // 2. Donations for this temple
  const { data: donations = [], isLoading: isDonationsLoading } = useQuery({
    queryKey: ['temple-donations', id],
    queryFn: async () => {
      const res = await api.get(`/donations?templeId=${id}&limit=50`);
      return res.data.data || [];
    },
    enabled: Boolean(id) && activeTab === 'donations',
  });

  // 3. Pujas for this temple
  const { data: pujas = [], isLoading: isPujasLoading } = useQuery({
    queryKey: ['temple-pujas', id],
    queryFn: async () => {
      const res = await api.get(`/pujas?templeId=${id}`);
      return res.data.data || [];
    },
    enabled: Boolean(id) && activeTab === 'pujas',
  });

  // 4. Ticket Pricing / Categories for this temple
  const { data: ticketCategories = [], isLoading: isTicketsLoading } = useQuery({
    queryKey: ['temple-tickets', id],
    queryFn: async () => {
      const res = await api.get(`/ticket-categories?templeId=${id}`);
      return res.data.data || [];
    },
    enabled: Boolean(id) && activeTab === 'tickets',
  });

  // 5. Inventory for this temple
  const { data: inventoryProducts = [], isLoading: isInventoryLoading } = useQuery({
    queryKey: ['temple-inventory', id],
    queryFn: async () => {
      const res = await api.get(`/inventory?templeId=${id}`);
      return res.data.data || [];
    },
    enabled: Boolean(id) && activeTab === 'inventory',
  });

  // 6. Staff for this temple
  const { data: staffList = [], isLoading: isStaffLoading } = useQuery({
    queryKey: ['temple-staff', id],
    queryFn: async () => {
      const res = await api.get(`/staff?templeId=${id}`);
      return res.data.data || [];
    },
    enabled: Boolean(id) && activeTab === 'staff',
  });

  const statusMutation = useMutation({
    mutationFn: async (nextStatus: string) => {
      await api.put(`/temples/${id}`, { status: nextStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temple', id] });
      queryClient.invalidateQueries({ queryKey: ['temples'] });
    },
  });

  if (isTempleLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="animate-spin text-[#652D27]" size={36} />
        <p className="text-sm font-semibold text-[#49332C]/70">Loading verified sanctuary command center...</p>
      </div>
    );
  }

  if (!temple) {
    return (
      <div className="text-center py-20 bg-white border border-[#EDE2CF] rounded-2xl p-8 max-w-lg mx-auto shadow-sm">
        <Building2 className="mx-auto text-[#652D27]/40 mb-3" size={48} />
        <h2 className="text-2xl font-bold text-[#49332C] mb-2">Sanctuary Record Not Found</h2>
        <p className="text-[#49332C]/70 mb-6 text-sm">The sanctuary you requested does not exist in the database.</p>
        <button
          onClick={() => navigate('/temples')}
          className="px-5 py-2.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl font-semibold text-sm transition-all shadow-sm cursor-pointer"
        >
          Return to Sanctuaries List
        </button>
      </div>
    );
  }

  const addr = temple.address || {};
  const street = addr.street || '';
  const city = addr.city || '';
  const state = addr.state || '';
  const country = addr.country || 'India';
  const zipCode = addr.zipCode || '';
  const fullAddress = [street, city, state, zipCode, country].filter(Boolean).join(', ') || 'No physical address configured';

  const isActive = temple.status === 'active';

  // Format exact date and time
  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return { date: '—', time: '—', full: '—' };
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { date: '—', time: '—', full: '—' };
    return {
      date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }),
      time: d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
      full: d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' }),
    };
  };

  const createdDT = formatDateTime(temple.createdAt);
  const updatedDT = formatDateTime(temple.updatedAt);

  const TABS = [
    { id: 'overview' as const, label: 'Overview & Registry', icon: Building2 },
    { id: 'donations' as const, label: 'Donations Received', icon: HeartHandshake },
    { id: 'pujas' as const, label: 'Pujas & Sevas', icon: FileText },
    { id: 'tickets' as const, label: 'Ticket Pricing & Darshan', icon: Ticket },
    { id: 'inventory' as const, label: 'Inventory & Prasadam', icon: Package },
    { id: 'revenue' as const, label: 'Revenue Analytics', icon: TrendingUp },
    { id: 'staff' as const, label: 'Staff & Personnel', icon: UserCheck },
  ];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* Top Banner Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div className="flex items-center gap-3.5">
          <Link
            to="/temples"
            className="p-2.5 rounded-xl text-[#49332C]/80 hover:text-[#652D27] bg-[#FFFFFF] border border-[#EDE2CF] hover:border-[#C69A45] shadow-2xs transition-all"
            title="Back to All Sanctuaries"
          >
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-black text-[#49332C] tracking-tight">{temple.name}</h1>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border ${
                  isActive
                    ? 'bg-[#FAF7EF] text-[#652D27] border-[#C69A45]/50'
                    : 'bg-[#EDE2CF] text-[#49332C] border-[#EDE2CF]'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-[#10B981]' : 'bg-[#EF4444]'}`} />
                {temple.status}
              </span>
            </div>
            <p className="text-[#49332C]/70 text-xs sm:text-sm flex items-center gap-1.5 mt-0.5">
              <MapPin size={14} className="text-[#C69A45] shrink-0" /> {fullAddress}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            disabled={statusMutation.isPending}
            onClick={() => statusMutation.mutate(isActive ? 'suspended' : 'active')}
            className="px-4 py-2 bg-[#FFFFFF] border border-[#EDE2CF] text-[#652D27] text-xs font-bold rounded-xl hover:border-[#C69A45] transition-all shadow-2xs flex items-center gap-2 cursor-pointer"
          >
            <Power size={14} />
            <span>{isActive ? 'Suspend Access' : 'Activate Access'}</span>
          </button>
          <Link
            to={`/temples/${temple._id}/edit`}
            className="px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] text-xs font-bold rounded-xl transition-all shadow-sm flex items-center gap-2"
          >
            <Edit size={14} />
            <span>Edit Sanctuary</span>
          </Link>
        </div>
      </div>

      {/* Supervisory Notice Banner */}
      <div className="bg-[#FAF0DB]/90 border border-[#C69A45]/50 rounded-2xl p-4 flex items-start gap-3 shadow-2xs">
        <Info size={20} className="text-[#652D27] shrink-0 mt-0.5" />
        <div className="text-xs text-[#49332C] leading-relaxed">
          <p className="font-extrabold text-[#652D27]">
            Sanctuary Operational Command (Supervisory View)
          </p>
          <p className="text-[#49332C]/80 mt-0.5">
            Donations, Pujas, Ticket Pricing, Inventory, and Staff operations belong exclusively to this sanctuary. As Super Admin, you have full supervisory visibility into what this temple is receiving, performing, or selling. Direct operational changes (adding tickets, adjusting inventory, recording pujas) are managed by the Temple Administrator ({temple.adminContact?.name || 'Administrator'}) via the Sanctuary Management Software.
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#EDE2CF] scrollbar-none">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C] hover:bg-[#FAF7EF] hover:border-[#C69A45]'
              }`}
            >
              <Icon size={14} className={isSelected ? 'text-[#C69A45]' : 'text-[#652D27]'} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & REGISTRY */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Stats Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#49332C]/70">Total Revenue</span>
                <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
                  <TrendingUp size={16} />
                </div>
              </div>
              <p className="text-xl font-black text-[#652D27]">₹{(temple.totalRevenue || 0).toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-[#49332C]/60 mt-0.5">Online & Counter Collections</p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#49332C]/70">Registered Devotees</span>
                <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#C69A45]">
                  <Users size={16} />
                </div>
              </div>
              <p className="text-xl font-black text-[#49332C]">{(temple.devoteeCount || 0).toLocaleString('en-IN')}</p>
              <p className="text-[11px] text-[#49332C]/60 mt-0.5">Active Devotee Profiles</p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#49332C]/70">Active Staff</span>
                <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
                  <UserCheck size={16} />
                </div>
              </div>
              <p className="text-xl font-black text-[#49332C]">{temple.staffCount || 0}</p>
              <p className="text-[11px] text-[#49332C]/60 mt-0.5">Assigned Personnel</p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-[#49332C]/70">Primary Domain</span>
                <div className="w-8 h-8 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#C69A45]">
                  <Globe size={16} />
                </div>
              </div>
              <p className="text-sm font-black text-[#652D27] truncate">{temple.domain || 'tirupati.tirtha.in'}</p>
              <p className="text-[11px] text-[#49332C]/60 mt-0.5">Live SSL Subdomain</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Profile Details */}
              <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-2xs p-6">
                <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#EDE2CF]">
                  <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                    <Building2 size={18} className="text-[#C69A45]" />
                    <span>Sanctuary Registry & Form Details</span>
                  </h3>
                  <span className="text-xs font-semibold text-[#49332C]/60">MongoDB Stored</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-6 text-xs">
                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Official Name</p>
                    <p className="text-sm font-extrabold text-[#49332C]">{temple.name}</p>
                  </div>

                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Assigned Subdomain</p>
                    <p className="text-sm font-extrabold text-[#652D27] flex items-center gap-1.5">
                      <Globe size={14} className="text-[#C69A45]" />
                      <span>{temple.domain || 'Not configured'}</span>
                    </p>
                  </div>

                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Office Telephone</p>
                    <p className="text-sm font-semibold text-[#49332C] flex items-center gap-1.5">
                      <Phone size={14} className="text-[#C69A45]" />
                      <span>{temple.phone || 'Not provided'}</span>
                    </p>
                  </div>

                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Official Email Address</p>
                    <p className="text-sm font-semibold text-[#49332C] flex items-center gap-1.5">
                      <Mail size={14} className="text-[#C69A45]" />
                      <span>{temple.email || 'Not provided'}</span>
                    </p>
                  </div>

                  {temple.taxId && (
                    <div>
                      <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">80G / Tax Exempt ID</p>
                      <p className="text-sm font-semibold text-[#49332C] flex items-center gap-1.5">
                        <ShieldCheck size={14} className="text-[#10B981]" />
                        <span>{temple.taxId}</span>
                      </p>
                    </div>
                  )}

                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Operational State</p>
                    <p className="text-sm font-semibold text-[#49332C] capitalize flex items-center gap-1.5">
                      <Server size={14} className="text-[#652D27]" />
                      <span>{temple.status}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Address */}
              <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-2xs p-6">
                <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#EDE2CF]">
                  <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                    <MapPin size={18} className="text-[#C69A45]" />
                    <span>Physical Location & Address</span>
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-xs">
                  <div className="col-span-2 sm:col-span-3">
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Street Address</p>
                    <p className="text-sm font-semibold text-[#49332C]">{street || 'Not set'}</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">City</p>
                    <p className="text-sm font-semibold text-[#49332C]">{city || '—'}</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">State</p>
                    <p className="text-sm font-semibold text-[#49332C]">{state || '—'}</p>
                  </div>
                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-1">Postal PIN Code</p>
                    <p className="text-sm font-semibold text-[#49332C]">{zipCode || '—'}</p>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-2xs p-6">
                <div className="flex items-center justify-between mb-5 pb-3 border-b border-[#EDE2CF]">
                  <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                    <Clock size={18} className="text-[#C69A45]" />
                    <span>Exact Date & Time Timestamps</span>
                  </h3>
                  <span className="text-xs font-semibold text-[#10B981] flex items-center gap-1">
                    <CheckCircle2 size={13} />
                    <span>System Clock Synchronized</span>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4">
                    <p className="text-xs font-bold text-[#652D27] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Calendar size={14} />
                      <span>Registration Date & Time</span>
                    </p>
                    <p className="text-base font-extrabold text-[#49332C]">{createdDT.date}</p>
                    <p className="text-xs font-bold text-[#C69A45] mt-1 flex items-center gap-1">
                      <Clock size={12} />
                      <span>{createdDT.time}</span>
                    </p>
                    <p className="text-[10px] text-[#49332C]/60 mt-2 font-mono">{createdDT.full}</p>
                  </div>
                  <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4">
                    <p className="text-xs font-bold text-[#652D27] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                      <Clock size={14} />
                      <span>Last Modified Date & Time</span>
                    </p>
                    <p className="text-base font-extrabold text-[#49332C]">{updatedDT.date}</p>
                    <p className="text-xs font-bold text-[#C69A45] mt-1 flex items-center gap-1">
                      <Clock size={12} />
                      <span>{updatedDT.time}</span>
                    </p>
                    <p className="text-[10px] text-[#49332C]/60 mt-2 font-mono">{updatedDT.full}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="space-y-6">
              <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-2xs p-6">
                <h3 className="text-base font-bold text-[#49332C] mb-4 flex items-center gap-2">
                  <UserCheck size={18} className="text-[#C69A45]" />
                  <span>Sanctuary Administrator</span>
                </h3>
                <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-[#EDE2CF]">
                  <div className="w-12 h-12 rounded-xl bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/40 flex items-center justify-center text-lg font-extrabold shadow-xs">
                    {(temple.adminContact?.name || temple.name || 'A').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-extrabold text-[#49332C] text-sm truncate">
                      {temple.adminContact?.name || 'Administrator Not Named'}
                    </p>
                    <span className="inline-block text-[10px] font-bold text-[#652D27] bg-[#FAF0DB] border border-[#C69A45]/40 px-2 py-0.5 rounded mt-0.5">
                      MANAGES SANCTUARY SOFTWARE
                    </span>
                  </div>
                </div>
                <div className="space-y-3.5 text-xs">
                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-0.5">Email Address</p>
                    <p className="font-semibold text-[#49332C] flex items-center gap-1.5">
                      <Mail size={13} className="text-[#C69A45]" />
                      <span>{temple.adminContact?.email || temple.email || '—'}</span>
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-[#49332C]/60 uppercase tracking-wider mb-0.5">Direct Phone</p>
                    <p className="font-semibold text-[#49332C] flex items-center gap-1.5">
                      <Phone size={13} className="text-[#C69A45]" />
                      <span>{temple.adminContact?.phone || temple.phone || '—'}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Prefixes */}
              <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-2xs p-6">
                <h3 className="text-base font-bold text-[#49332C] mb-4 flex items-center gap-2">
                  <Receipt size={18} className="text-[#C69A45]" />
                  <span>Accounting & Codes</span>
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1.5 border-b border-[#EDE2CF]">
                    <span className="text-[#49332C]/70">Receipt Prefix</span>
                    <span className="font-mono font-bold text-[#652D27]">{temple.settings?.receiptPrefix || 'RCT'}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#EDE2CF]">
                    <span className="text-[#49332C]/70">Ticket Code Prefix</span>
                    <span className="font-mono font-bold text-[#652D27]">{temple.settings?.ticketPrefix || 'TKT'}</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-[#49332C]/70">Currency</span>
                    <span className="font-bold text-[#49332C]">{temple.settings?.currency || 'INR (₹)'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DONATIONS */}
      {activeTab === 'donations' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
            <div>
              <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                <HeartHandshake size={18} className="text-[#652D27]" />
                <span>Donations Received for {temple.name}</span>
              </h3>
              <p className="text-xs text-[#49332C]/70 mt-0.5">
                All devotee contributions, Hundi collections, and online donations received by this sanctuary.
              </p>
            </div>
            <span className="px-3 py-1 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] font-extrabold text-xs rounded-xl">
              {donations.length} Donation Records
            </span>
          </div>

          {isDonationsLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin text-[#652D27]" size={28} />
            </div>
          ) : donations.length === 0 ? (
            <div className="text-center py-12 bg-[#FAF7EF]/40 rounded-xl border border-dashed border-[#EDE2CF] p-8">
              <HeartHandshake className="mx-auto text-[#652D27]/30 mb-2" size={36} />
              <p className="font-bold text-sm text-[#49332C]">No Donations Recorded Yet</p>
              <p className="text-xs text-[#49332C]/60 mt-1">
                Donations made by devotees online or booked at the sanctuary counter will be displayed here in real time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] font-bold text-[#49332C]/70 uppercase tracking-wider">
                    <th className="p-3">Donor Name</th>
                    <th className="p-3">Contact Details</th>
                    <th className="p-3">Receipt #</th>
                    <th className="p-3">Purpose / Fund</th>
                    <th className="p-3">Payment Method</th>
                    <th className="p-3">Date & Time</th>
                    <th className="p-3 text-right">Amount (₹)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/60">
                  {donations.map((d: any) => (
                    <tr key={d._id} className="hover:bg-[#FAF7EF]/30">
                      <td className="p-3 font-bold text-[#49332C]">{d.donorName || 'Anonymous'}</td>
                      <td className="p-3 text-[#49332C]/80">{d.donorPhone || d.donorEmail || '—'}</td>
                      <td className="p-3 font-mono font-semibold text-[#652D27]">{d.receiptNumber || '—'}</td>
                      <td className="p-3 text-[#49332C]">{d.purpose || 'General Temple Fund'}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-[#FAF7EF] border border-[#EDE2CF] font-semibold text-[10px]">
                          {d.paymentMethod || 'Online UPI'}
                        </span>
                      </td>
                      <td className="p-3 text-[#49332C]/70">
                        {formatDateTime(d.createdAt).date} {formatDateTime(d.createdAt).time}
                      </td>
                      <td className="p-3 text-right font-extrabold text-sm text-[#065F46]">
                        ₹{Number(d.amount).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PUJAS & SEVAS */}
      {activeTab === 'pujas' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
            <div>
              <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                <FileText size={18} className="text-[#652D27]" />
                <span>Pujas & Sevas Offered at {temple.name}</span>
              </h3>
              <p className="text-xs text-[#49332C]/70 mt-0.5">
                Sacred pujas, abhishekam, and rituals configured and performed by temple priests.
              </p>
            </div>
            <span className="px-3 py-1 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] font-extrabold text-xs rounded-xl">
              {pujas.length} Active Pujas
            </span>
          </div>

          {isPujasLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin text-[#652D27]" size={28} />
            </div>
          ) : pujas.length === 0 ? (
            <div className="text-center py-12 bg-[#FAF7EF]/40 rounded-xl border border-dashed border-[#EDE2CF] p-8">
              <FileText className="mx-auto text-[#652D27]/30 mb-2" size={36} />
              <p className="font-bold text-sm text-[#49332C]">No Pujas Configured Yet</p>
              <p className="text-xs text-[#49332C]/60 mt-1">
                The Temple Administrator configures pujas, timings, and dakshina amounts via their software dashboard.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pujas.map((p: any) => (
                <div key={p._id} className="p-4 bg-[#FAF7EF]/50 border border-[#EDE2CF] rounded-xl space-y-2">
                  <div className="flex items-start justify-between">
                    <h4 className="font-extrabold text-sm text-[#49332C]">{p.name}</h4>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/30 capitalize">
                      {p.status || 'Active'}
                    </span>
                  </div>
                  <p className="text-xs text-[#49332C]/70 line-clamp-2">{p.description || 'Sacred temple archana and puja ritual.'}</p>
                  <div className="pt-2 border-t border-[#EDE2CF] flex items-center justify-between text-xs">
                    <span className="text-[#49332C]/60">Dakshina Fee</span>
                    <span className="font-extrabold text-[#652D27] text-sm">₹{Number(p.price || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: TICKET PRICING & DARSHAN */}
      {activeTab === 'tickets' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
            <div>
              <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                <Ticket size={18} className="text-[#652D27]" />
                <span>Darshan & Entry Ticket Pricing for {temple.name}</span>
              </h3>
              <p className="text-xs text-[#49332C]/70 mt-0.5">
                Ticket tiers, Special Entry, VIP Darshan quotas, and pricing configured for this sanctuary.
              </p>
            </div>
            <span className="px-3 py-1 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] font-extrabold text-xs rounded-xl">
              {ticketCategories.length} Ticket Categories
            </span>
          </div>

          {isTicketsLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin text-[#652D27]" size={28} />
            </div>
          ) : ticketCategories.length === 0 ? (
            <div className="text-center py-12 bg-[#FAF7EF]/40 rounded-xl border border-dashed border-[#EDE2CF] p-8">
              <Ticket className="mx-auto text-[#652D27]/30 mb-2" size={36} />
              <p className="font-bold text-sm text-[#49332C]">No Ticket Categories Configured</p>
              <p className="text-xs text-[#49332C]/60 mt-1">
                The Temple Administrator sets ticket pricing and daily devotee quotas directly from their software.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] font-bold text-[#49332C]/70 uppercase tracking-wider">
                    <th className="p-3">Category Name</th>
                    <th className="p-3">Section / Queue</th>
                    <th className="p-3">Daily Quota</th>
                    <th className="p-3">Slot Timings</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Price per Devotee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/60">
                  {ticketCategories.map((tc: any) => (
                    <tr key={tc._id} className="hover:bg-[#FAF7EF]/30">
                      <td className="p-3 font-extrabold text-[#49332C]">{tc.name}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-[#FAF7EF] border border-[#EDE2CF] font-semibold text-[11px] text-[#652D27]">
                          {tc.sectionName || 'Darshan'}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-[#49332C]">{tc.dailyQuota ? `${tc.dailyQuota} passes` : 'Unlimited'}</td>
                      <td className="p-3 text-[#49332C]/70">{tc.slotTime || 'Full Day Open'}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/30">
                          Active
                        </span>
                      </td>
                      <td className="p-3 text-right font-black text-sm text-[#652D27]">
                        ₹{Number(tc.price || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: INVENTORY & SALES */}
      {activeTab === 'inventory' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
            <div>
              <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                <Package size={18} className="text-[#652D27]" />
                <span>Sanctuary Inventory & Prasadam Sales</span>
              </h3>
              <p className="text-xs text-[#49332C]/70 mt-0.5">
                What this temple is getting (stock incoming) or selling (Laddus, Prasadam, Pooja kits, souvenir items).
              </p>
            </div>
            <span className="px-3 py-1 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] font-extrabold text-xs rounded-xl">
              {inventoryProducts.length} Inventory Products
            </span>
          </div>

          {isInventoryLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin text-[#652D27]" size={28} />
            </div>
          ) : inventoryProducts.length === 0 ? (
            <div className="text-center py-12 bg-[#FAF7EF]/40 rounded-xl border border-dashed border-[#EDE2CF] p-8">
              <Package className="mx-auto text-[#652D27]/30 mb-2" size={36} />
              <p className="font-bold text-sm text-[#49332C]">No Inventory Products on Record</p>
              <p className="text-xs text-[#49332C]/60 mt-1">
                Laddus, prasadam inventory, and samagri stock managed by this sanctuary will appear here in real time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] font-bold text-[#49332C]/70 uppercase tracking-wider">
                    <th className="p-3">Product Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Available Stock</th>
                    <th className="p-3">Unit Cost</th>
                    <th className="p-3">Selling Price</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/60">
                  {inventoryProducts.map((inv: any) => (
                    <tr key={inv._id} className="hover:bg-[#FAF7EF]/30">
                      <td className="p-3 font-bold text-[#49332C]">{inv.name}</td>
                      <td className="p-3 text-[#49332C]/70">{inv.category || 'General'}</td>
                      <td className="p-3 font-semibold text-[#49332C]">{inv.currentStock || inv.stock || 0} units</td>
                      <td className="p-3 text-[#49332C]/80">₹{inv.costPrice || 0}</td>
                      <td className="p-3 font-black text-[#065F46]">₹{inv.sellingPrice || inv.price || 0}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/30">
                          In Stock
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 6: REVENUE ANALYTICS */}
      {activeTab === 'revenue' && (
        <div className="space-y-6">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-2xs">
            <h3 className="text-base font-bold text-[#49332C] mb-2 flex items-center gap-2">
              <TrendingUp size={18} className="text-[#652D27]" />
              <span>Sanctuary Revenue Breakdown ({temple.name})</span>
            </h3>
            <p className="text-xs text-[#49332C]/70 mb-6">
              Total funds collected across ticket sales, sacred donations, puja dakshina, and prasadam counters.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4">
                <span className="text-xs font-semibold text-[#49332C]/70">Direct Sanctuary Gross</span>
                <p className="text-2xl font-black text-[#652D27] mt-1">₹{(temple.totalRevenue || 0).toLocaleString('en-IN')}</p>
                <p className="text-[10px] text-[#49332C]/60 mt-0.5">Counter Cash + Online UPI/Card</p>
              </div>

              <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4">
                <span className="text-xs font-semibold text-[#49332C]/70">Verified Devotee Donors</span>
                <p className="text-2xl font-black text-[#49332C] mt-1">{temple.devoteeCount || 0}</p>
                <p className="text-[10px] text-[#49332C]/60 mt-0.5">Contributing devotees</p>
              </div>

              <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-4">
                <span className="text-xs font-semibold text-[#49332C]/70">Subscription Status</span>
                <p className="text-sm font-extrabold text-[#10B981] mt-1 uppercase">Active Platform License</p>
                <p className="text-[10px] text-[#49332C]/60 mt-0.5">SaaS Billing Connected</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: STAFF */}
      {activeTab === 'staff' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
            <div>
              <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
                <UserCheck size={18} className="text-[#652D27]" />
                <span>Personnel & Staff Assigned to {temple.name}</span>
              </h3>
              <p className="text-xs text-[#49332C]/70 mt-0.5">
                Staff, accountants, counter operators, and security personnel on shift at this sanctuary.
              </p>
            </div>
            <span className="px-3 py-1 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] font-extrabold text-xs rounded-xl">
              {staffList.length} Active Staff
            </span>
          </div>

          {isStaffLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="animate-spin text-[#652D27]" size={28} />
            </div>
          ) : staffList.length === 0 ? (
            <div className="text-center py-12 bg-[#FAF7EF]/40 rounded-xl border border-dashed border-[#EDE2CF] p-8">
              <UserCheck className="mx-auto text-[#652D27]/30 mb-2" size={36} />
              <p className="font-bold text-sm text-[#49332C]">No Operational Staff Registered</p>
              <p className="text-xs text-[#49332C]/60 mt-1">
                The Temple Administrator assigns staff roles, counter shifts, and permissions directly from the software.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] font-bold text-[#49332C]/70 uppercase tracking-wider">
                    <th className="p-3">Staff Member</th>
                    <th className="p-3">Role / Designation</th>
                    <th className="p-3">Contact</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/60">
                  {staffList.map((st: any) => (
                    <tr key={st._id} className="hover:bg-[#FAF7EF]/30">
                      <td className="p-3 font-bold text-[#49332C]">{st.name || `${st.firstName || ''} ${st.lastName || ''}`}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-[#FAF7EF] border border-[#EDE2CF] font-semibold text-[10px] text-[#652D27]">
                          {st.role?.name || st.designation || 'Staff'}
                        </span>
                      </td>
                      <td className="p-3 text-[#49332C]/80">{st.phone || st.email || '—'}</td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#ECFDF5] text-[#065F46] border border-[#10B981]/30 capitalize">
                          {st.status || 'Active'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
