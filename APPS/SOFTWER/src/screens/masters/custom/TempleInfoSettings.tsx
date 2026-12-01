import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  Building2,
  MapPin,
  Phone,
  Mail,
  Camera,
  Compass,
  AlertTriangle,
  Clock,
  Calendar,
  Image as ImageIcon,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  Plus,
  Trash2,
  Layers,
  Sparkles,
  Smartphone,
  X,
  UploadCloud,
  Loader2,
} from 'lucide-react';
import { useMasterDataStore } from '../../../store/masterDataStore';
import { useToast } from '../../../components/common/ToastContext';
import { getOptimizedImageUrl } from '../../../utils/imageOptimizer';
import api from '../../../services/api';

interface CarouselBannerItem {
  _id: string;
  title: string;
  note: string;
  imageUrl: string;
  targetScreen?: string;
  isActive: boolean;
  priority: number;
}

export default function TempleInfoSettings() {
  const { updateData } = useMasterDataStore();
  const { showSuccess, showError } = useToast();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    street: '',
    landmark: '',
    city: '',
    state: '',
    country: 'India',
    zipCode: '',
    mapsUrl: '',
    phone: '',
    emergencyPhone: '',
    helpDeskEmail: '',
    helpDeskPhone: '',
    helpDeskHours: '06:00 AM - 09:00 PM',
    email: '',
    taxId: '',
    profileImage: '',
    bannerImage: '',
    updatedAt: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);

  // Multi-Banner Carousel Management
  const [carouselBanners, setCarouselBanners] = useState<CarouselBannerItem[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(false);
  const [bannerModalOpen, setBannerModalOpen] = useState(false);
  const [isCreatingBanner, setIsCreatingBanner] = useState(false);
  const [isUploadingModalBanner, setIsUploadingModalBanner] = useState(false);
  const [newBannerForm, setNewBannerForm] = useState({
    title: '',
    note: '',
    imageUrl: '',
    targetScreen: 'Festivals',
    priority: 1,
    isActive: true,
  });

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const modalBannerInputRef = useRef<HTMLInputElement>(null);

  const fetchTempleData = async () => {
    try {
      const res = await api.get('/temple/core-data');
      if (res.data?.success && res.data?.data) {
        const t = res.data.data;
        const addr = t.address || {};
        setFormData({
          name: t.name || '',
          description: t.description || '',
          street: addr.street || '',
          landmark: addr.landmark || '',
          city: addr.city || '',
          state: addr.state || '',
          country: addr.country || 'India',
          zipCode: addr.zipCode || '',
          mapsUrl: addr.mapsUrl || '',
          phone: t.phone || '',
          emergencyPhone: t.emergencyPhone || '',
          helpDeskEmail: t.helpDeskEmail || t.email || '',
          helpDeskPhone: t.helpDeskPhone || t.phone || '',
          helpDeskHours: t.helpDeskHours || '06:00 AM - 09:00 PM',
          email: t.email || '',
          taxId: t.taxId || '',
          profileImage: t.profileImage || '',
          bannerImage: t.bannerImage || '',
          updatedAt: t.updatedAt || new Date().toISOString(),
        });
        if (t.profileImage) setLogoPreview(getOptimizedImageUrl(t.profileImage, 240));
        if (t.bannerImage) setBannerPreview(getOptimizedImageUrl(t.bannerImage, 1200));
      }
    } catch (err: any) {
      console.error('Error fetching temple master data:', err);
    }
  };

  const fetchCarouselBanners = async () => {
    setLoadingBanners(true);
    try {
      const res = await api.get('/banners');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setCarouselBanners(res.data.data);
      }
    } catch (err: any) {
      console.warn('Failed to fetch carousel banners:', err);
    } finally {
      setLoadingBanners(false);
    }
  };

  useEffect(() => {
    fetchTempleData();
    fetchCarouselBanners();
  }, []);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogoFile(file);
      setLogoPreview(URL.createObjectURL(file));

      setIsUploadingLogo(true);
      try {
        const data = new FormData();
        data.append('file', file);
        const res = await api.post('/upload', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.success && res.data.data?.url) {
          const optUrl = getOptimizedImageUrl(res.data.data.url, 240);
          setFormData((prev) => ({ ...prev, profileImage: optUrl }));
          setLogoPreview(optUrl);
          showSuccess('Temple Logo uploaded and optimized via Cloudinary.');
        }
      } catch (err: any) {
        console.warn('Direct upload notice, will save via main form:', err);
      } finally {
        setIsUploadingLogo(false);
      }
    }
  };

  const handleBannerChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));

      setIsUploadingBanner(true);
      try {
        const data = new FormData();
        data.append('file', file);
        const res = await api.post('/upload', data, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.success && res.data.data?.url) {
          const optUrl = getOptimizedImageUrl(res.data.data.url, 1200);
          setFormData((prev) => ({ ...prev, bannerImage: optUrl }));
          setBannerPreview(optUrl);
          showSuccess('Primary Hero Banner uploaded and optimized via Cloudinary.');
        }
      } catch (err: any) {
        console.warn('Direct upload notice, will save via main form:', err);
      } finally {
        setIsUploadingBanner(false);
      }
    }
  };

  // Carousel Banner Actions
  const handleModalBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingModalBanner(true);
    try {
      const data = new FormData();
      data.append('file', file);
      const res = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.data?.url) {
        const optUrl = getOptimizedImageUrl(res.data.data.url, 1200);
        setNewBannerForm((prev) => ({ ...prev, imageUrl: optUrl }));
        showSuccess('Banner image uploaded & bandwidth-optimized.');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to upload banner image');
    } finally {
      setIsUploadingModalBanner(false);
    }
  };

  const handleCreateCarouselBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBannerForm.title.trim() || !newBannerForm.imageUrl.trim()) {
      showError('Please provide a banner title and image.');
      return;
    }

    setIsCreatingBanner(true);
    try {
      const res = await api.post('/banners', newBannerForm);
      if (res.data?.success) {
        showSuccess('New banner added to Devotee Mobile App Carousel!');
        setBannerModalOpen(false);
        setNewBannerForm({
          title: '',
          note: '',
          imageUrl: '',
          targetScreen: 'Festivals',
          priority: carouselBanners.length + 1,
          isActive: true,
        });
        fetchCarouselBanners();
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to create carousel banner');
    } finally {
      setIsCreatingBanner(false);
    }
  };

  const handleDeleteCarouselBanner = async (id: string) => {
    if (!confirm('Are you sure you want to remove this banner from the mobile app carousel?')) return;
    try {
      const res = await api.delete(`/banners/${id}`);
      if (res.data?.success) {
        showSuccess('Banner removed from carousel.');
        fetchCarouselBanners();
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to delete banner');
    }
  };

  const handleToggleBannerStatus = async (banner: CarouselBannerItem) => {
    try {
      const res = await api.put(`/banners/${banner._id}`, { isActive: !banner.isActive });
      if (res.data?.success) {
        showSuccess(`Banner ${!banner.isActive ? 'activated' : 'deactivated'}.`);
        fetchCarouselBanners();
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to update banner status');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);

    try {
      const fd = new FormData();
      fd.append('name', formData.name.trim());
      fd.append('description', formData.description.trim());
      fd.append('phone', formData.phone.trim());
      fd.append('emergencyPhone', formData.emergencyPhone.trim());
      fd.append('helpDeskEmail', formData.helpDeskEmail.trim());
      fd.append('helpDeskPhone', formData.helpDeskPhone.trim());
      fd.append('helpDeskHours', formData.helpDeskHours.trim());
      fd.append('email', formData.email.trim());
      fd.append('taxId', formData.taxId.trim());

      // Address fields
      fd.append('street', formData.street.trim());
      fd.append('landmark', formData.landmark.trim());
      fd.append('city', formData.city.trim());
      fd.append('state', formData.state.trim());
      fd.append('country', formData.country.trim());
      fd.append('zipCode', formData.zipCode.trim());
      fd.append('mapsUrl', formData.mapsUrl.trim());

      if (formData.profileImage) {
        fd.append('profileImage', formData.profileImage);
      } else if (logoFile) {
        fd.append('profileImage', logoFile);
      }

      if (formData.bannerImage) {
        fd.append('bannerImage', formData.bannerImage);
      } else if (bannerFile) {
        fd.append('bannerImage', bannerFile);
      }

      const res = await api.post('/temple/core-data', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success) {
        showSuccess('Temple master profile, contact help & images updated successfully.');
        setFormData((prev) => ({
          ...prev,
          updatedAt: res.data.data?.updatedAt || new Date().toISOString(),
        }));
        updateData('temple-info', [formData]);
      } else {
        showError(res.data?.message || 'Failed to update temple details');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Error saving temple master data');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return 'Just now';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl shadow-sm border border-[#EDE2CF] dark:border-[#C69A45]/30 h-full overflow-y-auto animate-in fade-in duration-300">
      {/* Header with Save and Timestamp */}
      <div className="p-6 border-b border-[#EDE2CF] dark:border-[#C69A45]/20 flex flex-wrap justify-between items-center gap-4 bg-[#FAF7EF] dark:bg-[#2A1612]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Temple Master Profile & Devotee Helpdesk
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Official Registry
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-1">
            <Clock className="w-3.5 h-3.5 text-[#C69A45]" />
            <span>Last Synced & Recorded:</span>
            <span className="font-mono font-bold text-[#652D27] dark:text-[#C69A45]">
              {formatDateTime(formData.updatedAt)}
            </span>
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving}
          className="flex items-center px-5 py-2.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl font-bold text-xs shadow-sm cursor-pointer active:scale-95 disabled:opacity-60 transition-all"
        >
          {isSaving ? (
            <span className="flex items-center">
              <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
              Saving to Cloudinary & DB...
            </span>
          ) : (
            <>
              <Save className="w-4 h-4 mr-1.5 text-[#C69A45]" /> Save Temple Profile
            </>
          )}
        </button>
      </div>

      <form onSubmit={handleSave} className="p-6 max-w-5xl space-y-8">
        {/* Visual Assets Row (Logo + Banner) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Official Logo */}
          <div className="bg-[#FAF7EF] dark:bg-[#2A1612] p-5 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25 flex flex-col items-center text-center">
            <input
              type="file"
              ref={logoInputRef}
              onChange={handleLogoChange}
              accept="image/*"
              className="hidden"
            />
            <div
              onClick={() => logoInputRef.current?.click()}
              className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#C69A45] hover:border-[#652D27] flex items-center justify-center cursor-pointer overflow-hidden bg-white shadow-inner transition-all group"
            >
              {logoPreview ? (
                <img src={logoPreview} alt="Logo" className="w-full h-full object-contain p-1" />
              ) : (
                <div className="flex flex-col items-center text-gray-400 group-hover:text-[#652D27]">
                  <Camera className="w-6 h-6 mb-1 text-[#C69A45]" />
                  <span className="text-[10px] font-bold">Upload Logo</span>
                </div>
              )}
            </div>
            <h4 className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mt-3">Temple Official Logo</h4>
            <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60 mt-0.5">
              Used in Mobile App header, tickets, receipts & official PDF reports.
            </p>
            <button
              type="button"
              disabled={isUploadingLogo}
              onClick={() => logoInputRef.current?.click()}
              className="mt-3 px-3 py-1 bg-white dark:bg-[#361E1A] border border-[#EDE2CF] text-[#652D27] dark:text-[#FAF7EF] text-xs font-bold rounded-lg hover:border-[#C69A45] flex items-center gap-1.5"
            >
              {isUploadingLogo ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A45]" />
                  Optimizing...
                </>
              ) : (
                'Change Logo'
              )}
            </button>
          </div>

          {/* Hero Banner Image */}
          <div className="md:col-span-2 bg-[#FAF7EF] dark:bg-[#2A1612] p-5 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25 flex flex-col justify-between">
            <input
              type="file"
              ref={bannerInputRef}
              onChange={handleBannerChange}
              accept="image/*"
              className="hidden"
            />
            <div
              onClick={() => bannerInputRef.current?.click()}
              className="w-full h-32 rounded-xl border-2 border-dashed border-[#C69A45] hover:border-[#652D27] flex items-center justify-center cursor-pointer overflow-hidden bg-white shadow-inner transition-all group relative"
            >
              {bannerPreview ? (
                <img src={bannerPreview} alt="Banner" className="w-full h-full object-cover" />
              ) : (
                <div className="flex flex-col items-center text-gray-400 group-hover:text-[#652D27]">
                  <ImageIcon className="w-8 h-8 mb-1 text-[#C69A45]" />
                  <span className="text-xs font-bold text-[#49332C]">Upload Temple Dashboard Hero Banner</span>
                  <span className="text-[10px] text-gray-400">Recommended: 1200x500 JPG/PNG</span>
                </div>
              )}
              {bannerPreview && (
                <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-xs">
                  Click to replace
                </span>
              )}
            </div>
            <div className="mt-3 flex justify-between items-center">
              <div>
                <h4 className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF]">
                  Sacred Hero Banner (Devotee Mobile App & Official Web)
                </h4>
                <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60">
                  Featured directly at the top of the devotee mobile app home screen.
                </p>
              </div>
              <button
                type="button"
                disabled={isUploadingBanner}
                onClick={() => bannerInputRef.current?.click()}
                className="px-3 py-1 bg-white dark:bg-[#361E1A] border border-[#EDE2CF] text-[#652D27] dark:text-[#FAF7EF] text-xs font-bold rounded-lg hover:border-[#C69A45] flex items-center gap-1.5"
              >
                {isUploadingBanner ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A45]" />
                    Optimizing...
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-3.5 h-3.5 text-[#C69A45]" />
                    Upload Banner
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* MULTI-BANNER CAROUSEL MANAGER (Devotee Mobile App Top Slider) */}
        <div className="bg-[#FAF7EF] dark:bg-[#2A1612] p-5 rounded-2xl border border-[#EDE2CF] dark:border-[#C69A45]/30 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3 pb-3 border-b border-[#EDE2CF] dark:border-[#C69A45]/20">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#C69A45]" />
                <h3 className="text-sm font-bold text-[#652D27] dark:text-[#FAF7EF]">
                  Devotee Mobile App Multi-Banner Carousel
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#652D27] text-[#FAF7EF] flex items-center gap-1">
                  <Smartphone className="w-3 h-3" /> Auto-Scrolling ({carouselBanners.length} Slides)
                </span>
              </div>
              <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-1">
                Add multiple festival banners, celebrations, and sevas that auto-scroll across the devotee mobile dashboard.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setNewBannerForm({
                  title: '',
                  note: '',
                  imageUrl: '',
                  targetScreen: 'Festivals',
                  priority: carouselBanners.length + 1,
                  isActive: true,
                });
                setBannerModalOpen(true);
              }}
              className="px-3.5 py-1.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl text-xs font-bold shadow-sm cursor-pointer flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5 text-[#C69A45]" />
              Add Carousel Banner
            </button>
          </div>

          {/* Carousel Banners List / Grid */}
          {loadingBanners ? (
            <div className="py-8 flex justify-center items-center text-xs text-[#652D27]">
              <Loader2 className="w-5 h-5 animate-spin mr-2 text-[#C69A45]" />
              Loading carousel banners...
            </div>
          ) : carouselBanners.length === 0 ? (
            <div className="py-6 px-4 rounded-xl border border-dashed border-[#C69A45]/40 text-center bg-white/60 dark:bg-[#361E1A]/60">
              <ImageIcon className="w-8 h-8 text-[#C69A45] mx-auto mb-2 opacity-60" />
              <p className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF]">
                Only 1 hero banner is currently active.
              </p>
              <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60 mt-0.5">
                Click "+ Add Carousel Banner" to add auto-scrolling festival and event slides for devotees.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {carouselBanners.map((banner, index) => (
                <div
                  key={banner._id || index}
                  className="bg-white dark:bg-[#361E1A] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="relative h-28 w-full bg-gray-100 overflow-hidden group">
                    <img
                      src={getOptimizedImageUrl(banner.imageUrl, 500)}
                      alt={banner.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 left-2 flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#652D27]/85 text-[#FAF7EF] backdrop-blur-xs">
                        Slide #{banner.priority || index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleBannerStatus(banner)}
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold backdrop-blur-xs cursor-pointer transition-colors ${
                          banner.isActive
                            ? 'bg-emerald-600/90 text-white hover:bg-emerald-700'
                            : 'bg-gray-600/90 text-white hover:bg-gray-700'
                        }`}
                      >
                        {banner.isActive ? '● Active' : '○ Paused'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDeleteCarouselBanner(banner._id)}
                      className="absolute top-2 right-2 w-7 h-7 rounded-lg bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                      title="Delete banner"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="p-3 space-y-1">
                    <h4 className="text-xs font-bold text-[#652D27] dark:text-[#FAF7EF] truncate">
                      {banner.title}
                    </h4>
                    <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60 line-clamp-1">
                      {banner.note || 'Special Agamic Celebrations & Sevas'}
                    </p>
                    <div className="pt-2 flex items-center justify-between text-[10px] text-[#49332C]/80 dark:text-[#FAF7EF]/70 border-t border-[#EDE2CF]/60">
                      <span className="font-semibold text-[#C69A45]">
                        → {banner.targetScreen || 'Festivals'}
                      </span>
                      <span className="text-gray-400">Auto-Scrolls</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* MODAL: ADD NEW CAROUSEL BANNER */}
        {bannerModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
            <div className="bg-white dark:bg-[#2A1612] w-full max-w-lg rounded-2xl shadow-2xl border border-[#EDE2CF] dark:border-[#C69A45]/40 overflow-hidden flex flex-col">
              <div className="px-5 py-4 bg-[#652D27] text-[#FAF7EF] flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#C69A45]" />
                  <h3 className="font-bold text-sm">Add Devotee Mobile App Carousel Banner</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBannerModalOpen(false)}
                  className="text-[#FAF7EF]/70 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto max-h-[80vh]">
                {/* Upload or Preview */}
                <div>
                  <label className="block text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                    Banner Graphic * (Cloudinary Bandwidth Eco-Mode)
                  </label>
                  <input
                    type="file"
                    ref={modalBannerInputRef}
                    onChange={handleModalBannerUpload}
                    accept="image/*"
                    className="hidden"
                  />
                  <div
                    onClick={() => modalBannerInputRef.current?.click()}
                    className="w-full h-36 rounded-xl border-2 border-dashed border-[#C69A45] hover:border-[#652D27] flex items-center justify-center cursor-pointer overflow-hidden bg-[#FAF7EF] dark:bg-[#361E1A] group relative"
                  >
                    {isUploadingModalBanner ? (
                      <div className="flex flex-col items-center text-[#652D27]">
                        <Loader2 className="w-6 h-6 animate-spin text-[#C69A45] mb-1" />
                        <span className="text-xs font-bold">Uploading & Optimizing with Cloudinary...</span>
                      </div>
                    ) : newBannerForm.imageUrl ? (
                      <>
                        <img
                          src={getOptimizedImageUrl(newBannerForm.imageUrl, 800)}
                          alt="Banner Preview"
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded backdrop-blur-xs">
                          Click to replace image
                        </span>
                      </>
                    ) : (
                      <div className="flex flex-col items-center text-gray-500 group-hover:text-[#652D27]">
                        <UploadCloud className="w-8 h-8 text-[#C69A45] mb-1" />
                        <span className="text-xs font-bold text-[#49332C]">Click to Upload Banner Image</span>
                        <span className="text-[10px] text-gray-400">Auto-compressed for fast mobile loading</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Banner Title */}
                <div>
                  <label className="block text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                    Banner Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={newBannerForm.title}
                    onChange={(e) => setNewBannerForm({ ...newBannerForm, title: e.target.value })}
                    placeholder="e.g. Maha Shivaratri Celebrations"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-white dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF] focus:outline-hidden focus:border-[#652D27]"
                  />
                </div>

                {/* Subtitle / Note */}
                <div>
                  <label className="block text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                    Subtitle / Note / Information
                  </label>
                  <input
                    type="text"
                    value={newBannerForm.note}
                    onChange={(e) => setNewBannerForm({ ...newBannerForm, note: e.target.value })}
                    placeholder="e.g. Special Agamic Rudrabhishekam & Darshan Timings"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-white dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF] focus:outline-hidden focus:border-[#652D27]"
                  />
                </div>

                {/* Target Navigation Screen */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                      Action on Tap (Navigation)
                    </label>
                    <select
                      value={newBannerForm.targetScreen}
                      onChange={(e) => setNewBannerForm({ ...newBannerForm, targetScreen: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-white dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF] focus:outline-hidden focus:border-[#652D27]"
                    >
                      <option value="Festivals">Festivals & Celebrations</option>
                      <option value="DarshanBooking">Special Darshan Booking</option>
                      <option value="PoojaBooking">Sacred Pooja Booking</option>
                      <option value="Donations">Hundi & Annadanam</option>
                      <option value="FunctionBooking">Kalyana Mandapams</option>
                      <option value="TempleInfo">Temple Info & History</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                      Slide Priority
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={newBannerForm.priority}
                      onChange={(e) => setNewBannerForm({ ...newBannerForm, priority: Number(e.target.value) || 1 })}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-white dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF] focus:outline-hidden focus:border-[#652D27]"
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-5 py-3.5 bg-[#FAF7EF] dark:bg-[#361E1A] border-t border-[#EDE2CF] dark:border-[#C69A45]/20 flex justify-end items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBannerModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold border border-[#EDE2CF] text-[#49332C] hover:bg-gray-100 dark:hover:bg-[#2A1612] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isCreatingBanner || !newBannerForm.imageUrl || !newBannerForm.title}
                  onClick={handleCreateCarouselBanner}
                  className="px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50 flex items-center gap-1.5 transition-all"
                >
                  {isCreatingBanner ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving to Carousel...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C69A45]" />
                      Add to Mobile Carousel
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Basic Identity */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#EDE2CF]">
            <Building2 className="w-4 h-4 text-[#C69A45]" />
            <h3 className="text-sm font-bold text-[#49332C] uppercase tracking-wide">
              Sanctuary Identity & Description
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Temple Full Name *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Sri Venkateswara Swamy Temple"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                PAN / 80G Tax Exemption ID
              </label>
              <input
                type="text"
                value={formData.taxId}
                onChange={(e) => setFormData({ ...formData, taxId: e.target.value })}
                placeholder="e.g. AAATT1234F / 80G-DEL-2024-01"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#49332C] mb-1">
              Sanctuary History & Spiritual Significance
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Ancient sanctuary dedicated to Lord Venkateswara. Mention deity history, temple traditions, and sacred sthala puranam..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
            />
          </div>
        </div>

        {/* Devotee Helpdesk & Full Contact Information */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#EDE2CF]">
            <Phone className="w-4 h-4 text-[#C69A45]" />
            <h3 className="text-sm font-bold text-[#49332C] uppercase tracking-wide">
              Devotee Helpdesk & Emergency Contacts
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Primary Temple Contact Phone *
              </label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="e.g. +91 877 227 7777"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#9E2A2B] mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-[#9E2A2B]" /> Emergency Helpline
              </label>
              <input
                type="text"
                value={formData.emergencyPhone}
                onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                placeholder="e.g. +91 877 223 3333 / 108"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#9E2A2B] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Helpdesk Operating Hours
              </label>
              <input
                type="text"
                value={formData.helpDeskHours}
                onChange={(e) => setFormData({ ...formData, helpDeskHours: e.target.value })}
                placeholder="e.g. 06:00 AM - 09:00 PM (Daily)"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Devotee Support & Help Email
              </label>
              <input
                type="email"
                value={formData.helpDeskEmail}
                onChange={(e) => setFormData({ ...formData, helpDeskEmail: e.target.value })}
                placeholder="e.g. helpdesk@tirumala.org"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Administration Office Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="e.g. admin@tirumala.org"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
          </div>
        </div>

        {/* Complete Physical Address & GPS Location */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-[#EDE2CF]">
            <MapPin className="w-4 h-4 text-[#C69A45]" />
            <h3 className="text-sm font-bold text-[#49332C] uppercase tracking-wide">
              Complete Location & Navigation Details
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Street Address / Hill Range *
              </label>
              <input
                type="text"
                required
                value={formData.street}
                onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                placeholder="e.g. S. Mada Street, Tirumala Hills"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">
                Prominent Landmark
              </label>
              <input
                type="text"
                value={formData.landmark}
                onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                placeholder="e.g. Opposite Swami Pushkarini / Near Vaikuntham Q Complex"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">City / Town *</label>
              <input
                type="text"
                required
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                placeholder="e.g. Tirupati"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">State *</label>
              <input
                type="text"
                required
                value={formData.state}
                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                placeholder="e.g. Andhra Pradesh"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">Country</label>
              <input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                placeholder="India"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#49332C] mb-1">Postal Pincode *</label>
              <input
                type="text"
                required
                value={formData.zipCode}
                onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                placeholder="e.g. 517504"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#49332C] mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Compass className="w-3.5 h-3.5 text-[#C69A45]" /> Google Maps Location / Directions URL
              </span>
              {formData.mapsUrl && (
                <a
                  href={formData.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-[#652D27] underline flex items-center gap-0.5"
                >
                  Test Directions <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </label>
            <input
              type="url"
              value={formData.mapsUrl}
              onChange={(e) => setFormData({ ...formData, mapsUrl: e.target.value })}
              placeholder="e.g. https://maps.google.com/?q=13.6833,79.3500 or Google Place link"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
            />
          </div>
        </div>
      </form>
    </div>
  );
}
