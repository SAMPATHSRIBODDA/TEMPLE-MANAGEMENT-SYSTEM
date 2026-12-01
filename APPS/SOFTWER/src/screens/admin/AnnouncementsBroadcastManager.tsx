import React, { useState, useEffect, useCallback } from 'react';
import {
  Megaphone,
  Plus,
  Send,
  Trash2,
  Globe,
  Smartphone,
  Users,
  CheckCircle2,
  Loader2,
  X,
  UploadCloud,
  Tag,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/common/ToastContext';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

interface AnnouncementItem {
  _id: string;
  title: string;
  content: string;
  category: string;
  targetAudience: 'Devotees' | 'Temples' | 'Website Public' | 'All';
  templeName?: string;
  imageUrl?: string;
  featuredOnWebsite: boolean;
  status: 'Published' | 'Draft' | 'Archived';
  publishDate: string;
  createdAt: string;
}

export default function AnnouncementsBroadcastManager() {
  const { showSuccess, showError } = useToast();
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    content: '',
    category: 'Festival & Utsav',
    targetAudience: 'Devotees' as 'Devotees' | 'Website Public' | 'All',
    imageUrl: '',
    featuredOnWebsite: true,
    status: 'Published' as 'Published' | 'Draft',
  });

  const fetchAnnouncements = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/announcements');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setAnnouncements(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch announcements:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  useRealtimeSync(fetchAnnouncements, ['announcements', 'notifications']);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);
    setIsUploading(true);

    try {
      const res = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.data?.url) {
        setForm((prev) => ({ ...prev, imageUrl: res.data.data.url }));
        showSuccess('Image attachment optimized & uploaded.');
      }
    } catch (err: any) {
      showError('Failed to upload image attachment');
    } finally {
      setIsUploading(false);
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      showError('Title and message content are required.');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Save Announcement in MongoDB (synced with Official Website & Mobile App)
      await api.post('/announcements', form);

      // 2. Broadcast Push Notification to Devotees if target includes devotees/all
      if (form.targetAudience === 'Devotees' || form.targetAudience === 'All') {
        await api.post('/system/notifications/broadcast', {
          title: form.title,
          message: form.content,
          audience: form.targetAudience === 'Devotees' ? 'devotees' : 'all',
          category: form.category,
          priority: 'high',
        }).catch(() => {});
      }

      showSuccess('Announcement broadcasted! Visible to temple devotees in Mobile App & on Official Website.');
      setIsModalOpen(false);
      setForm({
        title: '',
        content: '',
        category: 'Festival & Utsav',
        targetAudience: 'Devotees',
        imageUrl: '',
        featuredOnWebsite: true,
        status: 'Published',
      });
      fetchAnnouncements();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to broadcast announcement');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this broadcast announcement?')) return;
    try {
      await api.delete(`/announcements/${id}`);
      showSuccess('Announcement removed.');
      fetchAnnouncements();
    } catch (err: any) {
      showError('Failed to delete announcement');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#EDE2CF] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#49332C] flex items-center gap-2">
            <Megaphone className="h-5 w-5 text-[#C69A45]" /> Temple Announcements Broadcast
          </h2>
          <p className="text-xs text-[#49332C]/70 mt-0.5">
            Broadcast sacred bulletins directly to temple devotees in the Mobile App and display on the Official Website.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs shadow-xs cursor-pointer transition-all"
        >
          <Send className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Broadcast Announcement
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 flex justify-center items-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#C69A45]" />
        </div>
      ) : announcements.length === 0 ? (
        <div className="p-10 border-2 border-dashed border-[#EDE2CF] rounded-2xl text-center space-y-3 bg-[#FAF7EF]/40">
          <Megaphone className="h-10 w-10 text-[#C69A45]/70 mx-auto" />
          <h3 className="font-bold text-[#49332C] text-sm">No Broadcasts Sent Yet</h3>
          <p className="text-xs text-[#49332C]/70 max-w-md mx-auto">
            Send announcements about festival timings, special darshans, or sanctuary updates. Devotees will receive instant notifications on mobile.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5 text-[#C69A45]" /> Send First Broadcast
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a) => (
            <div
              key={a._id}
              className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl p-4 shadow-xs hover:border-[#652D27]/40 transition-all flex flex-col sm:flex-row justify-between items-start gap-4"
            >
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                    {a.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                    {a.targetAudience === 'Devotees' && <Smartphone className="w-3 h-3" />}
                    {a.targetAudience === 'Website Public' && <Globe className="w-3 h-3" />}
                    {a.targetAudience === 'All' && <Users className="w-3 h-3" />}
                    {a.targetAudience}
                  </span>
                  {a.featuredOnWebsite && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                      Website Featured
                    </span>
                  )}
                  <span className="text-[10px] text-[#49332C]/60">
                    {new Date(a.createdAt || a.publishDate).toLocaleString()}
                  </span>
                </div>

                <h4 className="font-bold text-sm text-[#49332C]">{a.title}</h4>
                <p className="text-xs text-[#49332C]/80 whitespace-pre-wrap">{a.content}</p>

                {a.imageUrl && (
                  <div className="pt-2">
                    <img
                      src={a.imageUrl}
                      alt="Attachment"
                      className="h-28 max-w-xs object-cover rounded-lg border border-[#EDE2CF]"
                    />
                  </div>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <button
                  onClick={() => handleDelete(a._id)}
                  className="p-1.5 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                  title="Delete Announcement"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Broadcast Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2.5">
              <div>
                <h3 className="font-bold text-[#49332C] text-sm">Broadcast Temple Announcement</h3>
                <p className="text-[11px] text-[#49332C]/70">
                  Send live bulletin to Devotee Mobile App & Official Temple Website.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-[#49332C]/60 hover:text-[#652D27]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBroadcast} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Bulletin Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  >
                    <option value="Festival & Utsav">Festival & Utsav</option>
                    <option value="Darshan Timing">Darshan Timing Notice</option>
                    <option value="Sanctuary Notice">Sanctuary Notice</option>
                    <option value="Platform Update">Platform / General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Target Audience *</label>
                  <select
                    value={form.targetAudience}
                    onChange={(e) => setForm({ ...form, targetAudience: e.target.value as any })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  >
                    <option value="Devotees">Devotees in Mobile App</option>
                    <option value="Website Public">Official Website Visitors</option>
                    <option value="All">All (Mobile App + Website)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Announcement Title *</label>
                <input
                  required
                  placeholder="e.g. Special Deepotsav Darshan Timings Announced"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Message Content *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Write the detailed bulletin announcement for devotees..."
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                />
              </div>

              {/* Optional Attachment */}
              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Flyer / Photo (Optional)</label>
                {form.imageUrl ? (
                  <div className="flex items-center gap-3 bg-[#FAF7EF] p-2 rounded-lg border border-[#EDE2CF]">
                    <img src={form.imageUrl} alt="Uploaded" className="h-10 w-14 object-cover rounded" />
                    <span className="text-[11px] text-emerald-800 font-bold flex-1">Image Attached</span>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, imageUrl: '' }))}
                      className="text-red-700 text-xs font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center p-2.5 border border-dashed border-[#EDE2CF] rounded-lg bg-[#FAF7EF]/60 cursor-pointer hover:bg-[#FAF7EF]">
                    <UploadCloud className="w-4 h-4 text-[#C69A45] mr-1.5" />
                    <span className="text-[11px] font-bold text-[#49332C]">
                      {isUploading ? 'Uploading...' : 'Upload Flyer Image'}
                    </span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="featWeb"
                  checked={form.featuredOnWebsite}
                  onChange={(e) => setForm({ ...form, featuredOnWebsite: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#652D27]"
                />
                <label htmlFor="featWeb" className="text-xs text-[#49332C] font-semibold cursor-pointer">
                  Feature in "Live Sanctuary Bulletins" on Official Website
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE2CF] rounded-lg text-[#49332C] hover:bg-[#FAF7EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A45]" />}
                  {isSubmitting ? 'Broadcasting...' : 'Send Broadcast Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
