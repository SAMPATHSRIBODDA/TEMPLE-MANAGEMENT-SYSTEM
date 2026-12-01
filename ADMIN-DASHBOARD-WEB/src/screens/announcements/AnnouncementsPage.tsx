import React, { useState } from 'react';
import {
  Megaphone,
  Plus,
  Radio,
  Globe,
  Smartphone,
  Building2,
  Calendar,
  CheckCircle2,
  Trash2,
  Loader2,
  Sparkles,
  Send,
  X,
  RefreshCw,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const AnnouncementsPage = () => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    content: '',
    category: 'Festival & Utsav',
    targetAudience: 'All',
    templeName: 'All Sanctuaries',
    featuredOnWebsite: true,
    status: 'Published',
  });
  const [broadcastSent, setBroadcastSent] = useState(false);

  const queryClient = useQueryClient();

  const { data: announcementsRes = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['announcements-list'],
    queryFn: async () => {
      const res = await api.get('/announcements');
      return res.data.data || [];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await api.post('/announcements', form);
      // Trigger broadcast push notification to mobile devotees & web users
      await api.post('/system/notifications/broadcast', {
        title: form.title,
        message: form.content,
        audience: form.targetAudience === 'Devotees' ? 'devotees' : 'all',
        category: form.category,
        priority: 'high',
      }).catch(() => {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements-list'] });
      setShowCreateModal(false);
      setBroadcastSent(true);
      setTimeout(() => setBroadcastSent(false), 3500);
      setForm({
        title: '',
        content: '',
        category: 'Festival & Utsav',
        targetAudience: 'All',
        templeName: 'All Sanctuaries',
        featuredOnWebsite: true,
        status: 'Published',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/announcements/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements-list'] });
    },
  });

  const announcements = announcementsRes;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight flex items-center gap-2.5">
            <Megaphone className="text-[#652D27]" size={26} />
            <span>Broadcasts & Public Announcements</span>
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            Dispatch instant notifications to Devotees or Temple Admins, and publish announcements on the Official Website.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="px-3.5 py-2 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-xs font-semibold rounded-xl hover:border-[#C69A45] transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] text-xs font-bold rounded-xl hover:bg-[#49332C] transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <Plus size={15} />
            <span>Create Announcement / Broadcast</span>
          </button>
        </div>
      </div>

      {broadcastSent && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-center gap-3 animate-in fade-in">
          <CheckCircle2 size={18} className="text-emerald-700" />
          <span className="text-xs font-bold text-emerald-900">
            Broadcast successfully dispatched to target audience and published to official website!
          </span>
        </div>
      )}

      {/* Target Audiences Quick Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-200">
            <Smartphone size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-[#49332C]">Mobile App Devotees</p>
            <p className="text-[11px] text-[#49332C]/65">Push notifications & live in-app feed</p>
          </div>
        </div>

        <div className="p-4 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-800 flex items-center justify-center shrink-0 border border-amber-200">
            <Building2 size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-[#49332C]">Temple Admins & Counters</p>
            <p className="text-[11px] text-[#49332C]/65">Operational notices on port 5174</p>
          </div>
        </div>

        <div className="p-4 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-200">
            <Globe size={20} />
          </div>
          <div>
            <p className="text-xs font-bold text-[#49332C]">Official Website Public</p>
            <p className="text-[11px] text-[#49332C]/65">Synced to official web homepage</p>
          </div>
        </div>
      </div>

      {/* Announcements List */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#EDE2CF] flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#49332C]">Published Announcements Ledger</h3>
          <span className="text-xs text-[#49332C]/60">{announcements.length} total entries</span>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-16">
            <Loader2 className="animate-spin text-[#652D27]" size={32} />
          </div>
        ) : announcements.length === 0 ? (
          <div className="p-16 text-center text-xs text-[#49332C]/65 flex flex-col items-center gap-2">
            <Megaphone size={32} className="text-[#C69A45]" />
            <span className="font-bold">No announcements published yet.</span>
          </div>
        ) : (
          <div className="divide-y divide-[#EDE2CF]/60">
            {announcements.map((item: any) => (
              <div key={item._id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF7EF]/60 transition-colors">
                <div className="space-y-1.5 flex-1 pr-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                      {item.category}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                      Target: {item.targetAudience}
                    </span>
                    {item.featuredOnWebsite && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                        <Globe size={10} /> Live on Official Website
                      </span>
                    )}
                  </div>

                  <h4 className="font-bold text-base text-[#49332C]">{item.title}</h4>
                  <p className="text-xs text-[#49332C]/75 leading-relaxed">{item.content}</p>

                  <div className="text-[11px] text-[#49332C]/55 pt-1">
                    Published: {new Date(item.publishDate || item.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })} • Sanctuary: {item.templeName || 'All Sanctuaries'}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      if (window.confirm(`Delete announcement "${item.title}"?`)) {
                        deleteMutation.mutate(item._id);
                      }
                    }}
                    className="p-2 text-[#49332C]/50 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                    title="Delete Announcement"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE ANNOUNCEMENT / BROADCAST MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/30 transition-opacity"
            onClick={() => setShowCreateModal(false)}
          />
          <div className="relative w-full max-w-lg bg-[#FFFFFF] rounded-2xl shadow-2xl border border-[#EDE2CF] overflow-hidden z-10 animate-in zoom-in-95 duration-150">
            {/* Header */}
            <div className="p-5 border-b border-[#EDE2CF] bg-[#FAF7EF] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Megaphone size={18} className="text-[#652D27]" />
                <h3 className="font-black text-base text-[#49332C]">New Broadcast & Announcement</h3>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-[#49332C]/60 hover:text-[#652D27] rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="space-y-1">
                <label className="font-semibold text-[#49332C]">Target Broadcast Audience *</label>
                <select
                  value={form.targetAudience}
                  onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-bold text-[#49332C] focus:outline-none focus:border-[#652D27]"
                >
                  <option value="All">All Users (Devotees + Temple Admins + Website)</option>
                  <option value="Devotees">Devotees Only (Mobile App Push Alert)</option>
                  <option value="Temples">Temple Admins & Staff Only (Counter Software)</option>
                  <option value="Website Public">Website Public Visitors Only</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#49332C]">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-bold text-[#49332C] focus:outline-none focus:border-[#652D27]"
                >
                  <option value="Festival & Utsav">Festival & Utsav</option>
                  <option value="Darshan Timing">Darshan Timing & Slot Opening</option>
                  <option value="Sanctuary Notice">Sanctuary Notice</option>
                  <option value="Platform Update">Platform Update & Maintenance</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#49332C]">Announcement Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Maha Shivaratri Special Abhishekam Slots Open"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27]"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-[#49332C]">Announcement Content & Broadcast Message *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Detailed announcement details dispatched to connected clients..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27] resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featuredOnWebsite}
                  onChange={(e) => setForm({ ...form, featuredOnWebsite: e.target.checked })}
                  className="w-4 h-4 text-[#652D27] rounded focus:ring-[#652D27]"
                />
                <span className="font-semibold text-[#49332C]">
                  Feature on Official Website Homepage (Public Feed)
                </span>
              </label>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#EDE2CF] text-[#49332C] font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  {createMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  <span>Dispatch & Publish</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
