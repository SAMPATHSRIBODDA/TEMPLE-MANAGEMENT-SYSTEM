import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  UploadCloud,
  Loader2,
  X,
  Smartphone,
  Eye,
  Calendar,
  Sparkles,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/common/ToastContext';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

interface BannerItem {
  _id: string;
  title: string;
  note: string;
  imageUrl: string;
  targetScreen?: string;
  festivalName?: string;
  isActive: boolean;
  priority: number;
  type: string;
  createdAt: string;
}

export default function BannersManager() {
  const { showSuccess, showError } = useToast();
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    note: '',
    imageUrl: '',
    targetScreen: 'Festivals',
    priority: 1,
    isActive: true,
  });

  const fetchBanners = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/banners');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setBanners(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch banners:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  useRealtimeSync(fetchBanners, ['banners', 'temple']);

  // Handle media file upload through backend Cloudinary / optimized media service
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
        setFormData((prev) => ({ ...prev, imageUrl: res.data.data.url }));
        showSuccess(
          res.data.cloudinaryActive
            ? 'Banner uploaded & optimized with Cloudinary (Bandwidth Eco Mode).'
            : 'Banner uploaded with mobile data-saving optimization.'
        );
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to upload media file');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.imageUrl) {
      showError('Please upload a banner image.');
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post('/banners', formData);
      showSuccess('Festival banner published! It will now appear on Devotee Mobile App dashboard.');
      setIsModalOpen(false);
      setFormData({
        title: '',
        note: '',
        imageUrl: '',
        targetScreen: 'Festivals',
        priority: 1,
        isActive: true,
      });
      fetchBanners();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to save banner');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (banner: BannerItem) => {
    try {
      await api.put(`/banners/${banner._id}`, { isActive: !banner.isActive });
      fetchBanners();
    } catch (err: any) {
      showError('Failed to update banner status');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this festival banner?')) return;
    try {
      await api.delete(`/banners/${id}`);
      showSuccess('Banner removed.');
      fetchBanners();
    } catch (err: any) {
      showError('Failed to delete banner');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#EDE2CF] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#49332C] flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-[#C69A45]" /> Festival Banners Management
          </h2>
          <p className="text-xs text-[#49332C]/70 mt-0.5">
            When you upload festival banners here, they immediately display on the Mobile App Home Screen dashboard with your image and notes.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs shadow-xs cursor-pointer transition-all"
        >
          <Plus className="h-4 w-4 mr-1.5 text-[#C69A45]" /> Upload Festival Banner
        </button>
      </div>

      {/* Grid of Banners with Live Mobile Dashboard Preview */}
      {isLoading ? (
        <div className="py-12 flex justify-center items-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#C69A45]" />
        </div>
      ) : banners.length === 0 ? (
        <div className="p-10 border-2 border-dashed border-[#EDE2CF] rounded-2xl text-center space-y-3 bg-[#FAF7EF]/40">
          <ImageIcon className="h-10 w-10 text-[#C69A45]/70 mx-auto" />
          <h3 className="font-bold text-[#49332C] text-sm">No Festival Banners Active Yet</h3>
          <p className="text-xs text-[#49332C]/70 max-w-md mx-auto">
            Upload Brahmotsavam, Deepotsav, or Rath Yatra festival banners with photos and devotee notes. They will show directly on devotees' mobile app dashboard.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5 text-[#C69A45]" /> Upload First Banner
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {banners.map((b) => (
            <div
              key={b._id}
              className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl overflow-hidden shadow-xs flex flex-col hover:border-[#652D27]/40 transition-all"
            >
              {/* Banner Image Container */}
              <div className="relative h-44 w-full bg-[#FAF7EF] overflow-hidden group">
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      b.isActive ? 'bg-emerald-600 text-white' : 'bg-gray-700 text-gray-200'
                    }`}
                  >
                    {b.isActive ? 'Live on Mobile App' : 'Inactive'}
                  </span>
                </div>
                <div className="absolute bottom-2.5 left-3 right-3 text-white">
                  <div className="text-[10px] uppercase tracking-wider text-[#C69A45] font-bold">
                    Mobile Dashboard Banner
                  </div>
                  <h4 className="font-bold text-sm leading-tight text-white line-clamp-1">{b.title}</h4>
                </div>
              </div>

              {/* Note / Details */}
              <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2">
                <div>
                  <div className="text-[11px] font-bold text-[#652D27] uppercase tracking-wider flex items-center gap-1 mb-1">
                    <Sparkles className="w-3 h-3 text-[#C69A45]" /> Devotee Note / Instructions
                  </div>
                  <p className="text-xs text-[#49332C]/80 line-clamp-3 bg-[#FAF7EF] p-2.5 rounded-lg border border-[#EDE2CF]">
                    {b.note || 'No additional note provided.'}
                  </p>
                </div>

                <div className="pt-2 border-t border-[#EDE2CF] flex items-center justify-between text-xs">
                  <button
                    onClick={() => handleToggle(b)}
                    className={`font-semibold cursor-pointer ${
                      b.isActive ? 'text-emerald-700 hover:text-emerald-900' : 'text-[#49332C]/70 hover:text-[#652D27]'
                    }`}
                  >
                    {b.isActive ? '✓ Visible in App' : '○ Disabled'}
                  </button>

                  <button
                    onClick={() => handleDelete(b._id)}
                    className="text-red-700 hover:text-red-900 cursor-pointer p-1 rounded"
                    title="Delete Banner"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Banner Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2.5">
              <div>
                <h3 className="font-bold text-[#49332C] text-sm">Upload Festival Banner for Mobile App</h3>
                <p className="text-[11px] text-[#49332C]/70">
                  Upload banner image with notes to display in the Devotee Mobile App dashboard.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-[#49332C]/60 hover:text-[#652D27]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {/* Image Upload Area */}
              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">
                  Banner Image (Cloudinary Optimized) *
                </label>
                <div className="border-2 border-dashed border-[#EDE2CF] rounded-xl p-4 text-center bg-[#FAF7EF]/50 relative">
                  {formData.imageUrl ? (
                    <div className="space-y-2">
                      <img
                        src={formData.imageUrl}
                        alt="Preview"
                        className="h-32 w-full object-cover rounded-lg border border-[#EDE2CF]"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                        className="text-[11px] text-red-700 hover:underline font-bold"
                      >
                        Remove and replace image
                      </button>
                    </div>
                  ) : (
                    <div>
                      <UploadCloud className="h-8 w-8 text-[#C69A45] mx-auto mb-1" />
                      <p className="text-[11px] font-bold text-[#49332C]">Click to choose banner photo</p>
                      <p className="text-[10px] text-[#49332C]/60">Supports JPG, PNG, WEBP (Max 15MB)</p>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        disabled={isUploading}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                    </div>
                  )}
                  {isUploading && (
                    <div className="absolute inset-0 bg-white/80 rounded-xl flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#C69A45]" />
                      <span className="font-bold text-xs text-[#652D27]">Compressing & Uploading...</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Festival / Banner Title *</label>
                <input
                  required
                  placeholder="e.g. Annual Sri Venkateswara Brahmotsavam 2026"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                />
              </div>

              {/* Note down */}
              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">
                  Note Down / Details for Devotees *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Write the notes, schedule, special prasadam or booking guidance that devotees will read on their mobile screen..."
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                />
              </div>

              {/* Target Screen & Priority */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">On Tap Navigate To</label>
                  <select
                    value={formData.targetScreen}
                    onChange={(e) => setFormData({ ...formData, targetScreen: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  >
                    <option value="Festivals">Festivals Calendar & Gallery</option>
                    <option value="DarshanBooking">Darshan Booking</option>
                    <option value="Donations">Hundi & Donations</option>
                    <option value="PoojaBooking">Special Sevas</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Display Priority</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: Number(e.target.value) })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              {/* Actions */}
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
                  {isSubmitting ? 'Publishing...' : 'Publish to Mobile App'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
