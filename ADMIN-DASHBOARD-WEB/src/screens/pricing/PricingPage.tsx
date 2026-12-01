import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ticket, Plus, Edit2, Trash2, RefreshCw, Search, X, Check } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/useAuthStore';
import { CardSkeleton } from '../../components/common/CardSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

interface TicketCategoryItem {
  _id?: string;
  name: string;
  price: number;
  sectionName: string;
  isActive: boolean;
  templeId?: string;
}

export const PricingPage: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();
  const [selectedTempleId, setSelectedTempleId] = useState<string>(user?.templeId || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<TicketCategoryItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState<TicketCategoryItem>({
    name: '',
    price: 0,
    sectionName: 'Darshan',
    isActive: true,
  });

  const { data: temples = [] } = useQuery({
    queryKey: ['pricing-temples'],
    queryFn: async () => {
      const res = await api.get('/temples');
      return res.data?.data || [];
    },
    enabled: user?.role?.name === 'Super Admin',
  });

  const effectiveTempleId = selectedTempleId || temples[0]?._id || '';

  const { data: categories = [], isLoading, refetch } = useQuery<TicketCategoryItem[]>({
    queryKey: ['ticket-categories', effectiveTempleId],
    queryFn: async () => {
      const params = effectiveTempleId ? `?templeId=${effectiveTempleId}` : '';
      const res = await api.get(`/ticket-categories${params}`);
      return res.data?.data || [];
    },
  });

  const saveSectionMutation = useMutation({
    mutationFn: async ({ sectionName, items }: { sectionName: string; items: TicketCategoryItem[] }) => {
      const res = await api.post('/ticket-categories/bulk', {
        templeId: effectiveTempleId || undefined,
        sectionName,
        items,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket-categories'] });
      setIsModalOpen(false);
      setEditingItem(null);
    },
  });

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.sectionName.toLowerCase().includes(q) ||
        String(c.price).includes(q)
    );
  }, [categories, searchQuery]);

  const grouped = useMemo(() => {
    return filtered.reduce<Record<string, TicketCategoryItem[]>>((acc, item) => {
      const sec = item.sectionName || 'General';
      if (!acc[sec]) acc[sec] = [];
      acc[sec].push(item);
      return acc;
    }, {});
  }, [filtered]);

  const openAdd = (sectionName = 'Darshan') => {
    setEditingItem(null);
    setFormState({ name: '', price: 0, sectionName, isActive: true });
    setIsModalOpen(true);
  };

  const openEdit = (item: TicketCategoryItem) => {
    setEditingItem(item);
    setFormState({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = (item: TicketCategoryItem) => {
    if (!window.confirm(`Delete "${item.name}" from ${item.sectionName}?`)) return;
    const sectionItems = categories.filter(
      (c) => c.sectionName === item.sectionName && c._id !== item._id
    );
    saveSectionMutation.mutate({ sectionName: item.sectionName, items: sectionItems });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const sec = formState.sectionName.trim() || 'General';
    const currentSectionItems = categories.filter((c) => c.sectionName === sec);
    const updatedItems = editingItem
      ? currentSectionItems.map((c) => (c._id === editingItem._id ? { ...formState, sectionName: sec } : c))
      : [...currentSectionItems, { ...formState, sectionName: sec }];
    saveSectionMutation.mutate({ sectionName: sec, items: updatedItems });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-[#49332C]">Ticket & Section Pricing</h1>
          <p className="text-sm text-[#49332C]/70 mt-1">
            Configure authoritative pricing for Darshan, Entry Tickets, and Laddu counters.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {user?.role?.name === 'Super Admin' && temples.length > 0 && (
            <select
              value={effectiveTempleId}
              onChange={(e) => setSelectedTempleId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-sm text-[#49332C] font-medium"
            >
              {temples.map((t: any) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] text-sm font-medium hover:bg-[#EDE2CF]/40"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            onClick={() => openAdd('Darshan')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#652D27] text-[#FAF7EF] text-sm font-semibold hover:bg-[#49332C] shadow-xs"
          >
            <Plus size={16} className="text-[#C69A45]" />
            Add Price Tier
          </button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#49332C]/50" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search ticket tiers or sections..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#EDE2CF] text-sm text-[#49332C] focus:outline-none focus:border-[#652D27]"
        />
      </div>

      {isLoading ? (
        <CardSkeleton count={6} />
      ) : Object.keys(grouped).length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No pricing tiers configured"
          description={searchQuery ? "No pricing categories match your search." : "Add ticket pricing tiers for Darshan, Special Entry, and other sections."}
          actionLabel="Add First Category"
          onAction={() => openAdd('General')}
        />
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([sectionName, items]) => (
            <div key={sectionName} className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-[#EDE2CF] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#652D27]/10 text-[#652D27] flex items-center justify-center">
                    <Ticket size={16} />
                  </div>
                  <h2 className="text-base font-bold text-[#49332C]">{sectionName}</h2>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C]/70">
                    {items.length}
                  </span>
                </div>
                <button
                  onClick={() => openAdd(sectionName)}
                  className="text-xs font-semibold text-[#652D27] hover:underline flex items-center gap-1"
                >
                  <Plus size={14} /> Add to {sectionName}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((item) => (
                  <div
                    key={item._id || `${sectionName}-${item.name}`}
                    className="p-4 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF]/50 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-semibold text-[#49332C]">{item.name}</div>
                      <div className="text-lg font-bold text-[#652D27] mt-1">₹{item.price}</div>
                      <span
                        className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded ${
                          item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEdit(item)}
                        className="p-2 rounded-lg text-[#49332C]/70 hover:bg-[#EDE2CF]/60"
                        title="Edit"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-[#49332C]">
                {editingItem ? 'Edit Price Tier' : 'Add Price Tier'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-[#49332C]/60 hover:text-[#49332C]">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#49332C] mb-1">Section Name</label>
                <input
                  type="text"
                  required
                  value={formState.sectionName}
                  onChange={(e) => setFormState({ ...formState, sectionName: e.target.value })}
                  placeholder="e.g. Darshan, Entry Tickets, Laddu Types"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-sm text-[#49332C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#49332C] mb-1">Tier Name</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g. Special Darshan"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-sm text-[#49332C]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#49332C] mb-1">Price (INR)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={formState.price}
                  onChange={(e) => setFormState({ ...formState, price: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] text-sm text-[#49332C]"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-[#49332C]">
                <input
                  type="checkbox"
                  checked={formState.isActive}
                  onChange={(e) => setFormState({ ...formState, isActive: e.target.checked })}
                  className="rounded border-[#EDE2CF]"
                />
                Active for counter & mobile bookings
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EDE2CF] text-sm text-[#49332C]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveSectionMutation.isPending}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#652D27] text-[#FAF7EF] text-sm font-semibold hover:bg-[#49332C]"
                >
                  <Check size={15} className="text-[#C69A45]" />
                  {saveSectionMutation.isPending ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
