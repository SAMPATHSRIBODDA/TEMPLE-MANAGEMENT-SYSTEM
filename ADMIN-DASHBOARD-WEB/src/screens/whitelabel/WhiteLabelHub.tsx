import React, { useState, useEffect } from 'react';
import {
  Search,
  Image as ImageIcon,
  Smartphone,
  Monitor,
  UploadCloud,
  Save,
  Loader2,
  Paintbrush,
  FileText,
  Bell,
  CheckCircle2,
  Building2,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const WhiteLabelHub = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<'mobile' | 'desktop'>('mobile');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const queryClient = useQueryClient();

  // Fetch temples for sidebar
  const { data: templesRes, isLoading: isLoadingTemples } = useQuery({
    queryKey: ['config-temples'],
    queryFn: async () => {
      const res = await api.get('/config/temples');
      return res.data.data;
    },
  });
  const temples = templesRes || [];
  const filteredBrands = temples.filter((t: any) =>
    (t.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Auto-select first temple
  useEffect(() => {
    if (temples.length > 0 && !selectedId) {
      setSelectedId(temples[0]._id);
    }
  }, [temples]);

  // Fetch specific whitelabel config
  const { data: whiteLabelConfig, isLoading: isLoadingConfig } = useQuery({
    queryKey: ['whitelabel-config', selectedId],
    queryFn: async () => {
      const res = await api.get(`/config/whitelabel/${selectedId}`);
      return res.data.data;
    },
    enabled: !!selectedId,
  });

  const [form, setForm] = useState<any>({
    appName: 'TIRTHA Devotee',
    templeName: '',
    description: '',
    primaryColor: '#652D27',
    secondaryColor: '#C69A45',
    templeLogo: '',
    splashScreen: '',
    homeBanner: '',
    phone: '',
    email: '',
    address: '',
    facebook: '',
    instagram: '',
    notificationSms: '',
  });

  useEffect(() => {
    if (whiteLabelConfig) {
      setForm({
        ...whiteLabelConfig,
        appName: whiteLabelConfig.appName || 'TIRTHA Devotee',
        primaryColor: whiteLabelConfig.primaryColor || '#652D27',
        secondaryColor: whiteLabelConfig.secondaryColor || '#C69A45',
      });
    }
  }, [whiteLabelConfig]);

  const updateWhiteLabel = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.put(`/config/whitelabel/${selectedId}`, payload);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['whitelabel-config', selectedId] });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    },
  });

  const handleSave = () => {
    updateWhiteLabel.mutate(form);
  };

  const selectedTemple = temples.find((t: any) => t._id === selectedId);

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-3 duration-500 pb-12 flex flex-col">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight flex items-center gap-2.5">
            <Paintbrush className="text-[#652D27]" size={26} />
            <span>White Label & Brand Customization</span>
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            Tailor the Devotee Mobile App, Desktop Software, and digital assets with each temple’s unique colors and identity.
          </p>
        </div>

        {saveSuccess && (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold animate-in fade-in">
            <CheckCircle2 size={16} className="text-emerald-600" />
            <span>Brand Configuration Saved Successfully</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Temple Selector */}
        <div className="xl:col-span-3 w-full bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm flex flex-col shrink-0 overflow-hidden">
          <div className="p-4 border-b border-[#EDE2CF] bg-[#FAF7EF]">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C69A45]" />
              <input
                type="text"
                placeholder="Search sanctuaries..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 h-9 bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27]"
              />
            </div>
          </div>

          <div className="p-2 space-y-1 max-h-[500px] overflow-y-auto custom-scrollbar">
            {isLoadingTemples ? (
              <div className="flex justify-center p-8">
                <Loader2 className="animate-spin text-[#652D27]" size={24} />
              </div>
            ) : filteredBrands.length === 0 ? (
              <div className="p-4 text-center text-xs text-[#49332C]/60">No sanctuaries match search.</div>
            ) : (
              filteredBrands.map((t: any) => {
                const isSelected = selectedId === t._id;
                return (
                  <button
                    key={t._id}
                    onClick={() => setSelectedId(t._id)}
                    className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[#FAF7EF] border-2 border-[#652D27] shadow-sm'
                        : 'border border-transparent hover:bg-[#FAF7EF]/60'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <p className={`font-bold text-xs truncate ${isSelected ? 'text-[#652D27]' : 'text-[#49332C]'}`}>
                        {t.name}
                      </p>
                      <p className="text-[10px] text-[#49332C]/60 truncate mt-0.5">
                        {t.address?.city || 'Registered Temple'}
                      </p>
                    </div>
                    {isSelected && <span className="w-2 h-2 rounded-full bg-[#652D27] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Middle Panel: Configuration Form */}
        <div className="xl:col-span-6 w-full bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6 lg:p-7 overflow-hidden">
          {isLoadingConfig ? (
            <div className="flex justify-center items-center h-64">
              <Loader2 className="animate-spin text-[#652D27]" size={32} />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Header with Title & Save Button — clean non-overlapping responsive layout */}
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EDE2CF]">
                <div className="min-w-0 flex-1 pr-2">
                  <h2 className="text-xl font-bold text-[#49332C] truncate">
                    {selectedTemple?.name || whiteLabelConfig?.templeId?.name || 'Sanctuary Branding'}
                  </h2>
                  <p className="text-xs text-[#C69A45] font-semibold mt-0.5">
                    Brand Identity, Assets & Color Palette Engine
                  </p>
                </div>
                <button
                  onClick={handleSave}
                  disabled={updateWhiteLabel.isPending}
                  className="px-5 py-2.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60 cursor-pointer shrink-0"
                >
                  {updateWhiteLabel.isPending ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                  <span>Save Changes</span>
                </button>
              </div>

              {/* Section 1: Brand Identity */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#C69A45] flex items-center gap-2">
                  <Sparkles size={14} /> Brand Identity & Display Names
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#49332C]">Devotee Mobile App Name</label>
                    <input
                      type="text"
                      value={form.appName || ''}
                      onChange={(e) => setForm({ ...form, appName: e.target.value })}
                      className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27]"
                      placeholder="e.g. Tirupati Balaji Live"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#49332C]">Sanctuary Official Title</label>
                    <input
                      type="text"
                      value={form.templeName || ''}
                      onChange={(e) => setForm({ ...form, templeName: e.target.value })}
                      className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27]"
                      placeholder="e.g. Sri Venkateswara Swamy Temple"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#49332C]">Sanctuary Tagline / Description</label>
                  <textarea
                    rows={2}
                    value={form.description || ''}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27] resize-none"
                    placeholder="Short description displayed on devotee app header and receipt footers..."
                  />
                </div>
              </div>

              {/* Section 2: Sacred Palette */}
              <div className="space-y-4 pt-4 border-t border-[#EDE2CF]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#C69A45] flex items-center gap-2">
                  <Paintbrush size={14} /> Sacred Color Palette
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#49332C]">Primary Brand Color</label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={form.primaryColor || '#652D27'}
                        onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                        className="w-10 h-10 rounded-xl border border-[#EDE2CF] cursor-pointer"
                      />
                      <input
                        type="text"
                        value={form.primaryColor || '#652D27'}
                        onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                        className="flex-1 h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-mono font-bold text-[#49332C] uppercase"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#49332C]">Secondary Gold / Accent Color</label>
                    <div className="flex items-center gap-2.5">
                      <input
                        type="color"
                        value={form.secondaryColor || '#C69A45'}
                        onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                        className="w-10 h-10 rounded-xl border border-[#EDE2CF] cursor-pointer"
                      />
                      <input
                        type="text"
                        value={form.secondaryColor || '#C69A45'}
                        onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                        className="flex-1 h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-mono font-bold text-[#49332C] uppercase"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Media & Graphic Assets */}
              <div className="space-y-4 pt-4 border-t border-[#EDE2CF]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#C69A45] flex items-center gap-2">
                  <ImageIcon size={14} /> Digital Assets & Image URLs
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#49332C]">App Icon / Logo</p>
                      <p className="text-[10px] text-[#49332C]/60 mt-0.5">PNG 512x512</p>
                    </div>
                    <input
                      type="text"
                      placeholder="https://... logo.png"
                      value={form.templeLogo || ''}
                      onChange={(e) => setForm({ ...form, templeLogo: e.target.value })}
                      className="mt-3 w-full h-8 px-2.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg text-xs"
                    />
                  </div>

                  <div className="p-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#49332C]">Splash Background</p>
                      <p className="text-[10px] text-[#49332C]/60 mt-0.5">Full portrait 1080x1920</p>
                    </div>
                    <input
                      type="text"
                      placeholder="https://... splash.jpg"
                      value={form.splashScreen || ''}
                      onChange={(e) => setForm({ ...form, splashScreen: e.target.value })}
                      className="mt-3 w-full h-8 px-2.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg text-xs"
                    />
                  </div>

                  <div className="p-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#49332C]">Devotee Home Banner</p>
                      <p className="text-[10px] text-[#49332C]/60 mt-0.5">Landscape 1200x500</p>
                    </div>
                    <input
                      type="text"
                      placeholder="https://... banner.jpg"
                      value={form.homeBanner || ''}
                      onChange={(e) => setForm({ ...form, homeBanner: e.target.value })}
                      className="mt-3 w-full h-8 px-2.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Public Contact & Social Links */}
              <div className="space-y-4 pt-4 border-t border-[#EDE2CF]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#C69A45] flex items-center gap-2">
                  <FileText size={14} /> Devotee Support Contacts
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#49332C]">Helpdesk Phone</label>
                    <input
                      type="text"
                      value={form.phone || ''}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full h-9 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs"
                      placeholder="+91 877 227 7777"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#49332C]">Support Email</label>
                    <input
                      type="text"
                      value={form.email || ''}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full h-9 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs"
                      placeholder="helpdesk@temple.org"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Panel: Live Device Preview */}
        <div className="xl:col-span-3 w-full bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-4 flex flex-col shrink-0 items-center">
          <div className="flex bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF] mb-4 w-full">
            <button
              onClick={() => setPreviewMode('mobile')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                previewMode === 'mobile'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              <Smartphone size={13} /> Devotee App
            </button>
            <button
              onClick={() => setPreviewMode('desktop')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                previewMode === 'desktop'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                  : 'text-[#49332C]/70 hover:text-[#49332C]'
              }`}
            >
              <Monitor size={13} /> Counter POS
            </button>
          </div>

          {/* Device Mockup */}
          {previewMode === 'mobile' ? (
            <div className="w-[240px] h-[480px] bg-[#FAF7EF] rounded-[36px] shadow-xl border-4 border-[#49332C] relative overflow-hidden flex flex-col">
              {/* Dynamic App Header */}
              <div
                className="h-16 flex items-end justify-between px-4 pb-2 text-white shadow-sm transition-colors duration-300"
                style={{ backgroundColor: form.primaryColor || '#652D27' }}
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold truncate leading-tight">
                    {form.appName || 'TIRTHA Devotee'}
                  </p>
                  <p className="text-[8px] opacity-80 truncate">
                    {form.templeName || selectedTemple?.name || 'Sanctuary'}
                  </p>
                </div>
                <div
                  className="w-4 h-4 rounded-full border border-white/60 flex items-center justify-center"
                  style={{ backgroundColor: form.secondaryColor || '#C69A45' }}
                />
              </div>

              {/* Devotee Mock Content */}
              <div className="flex-1 p-3 space-y-2.5 overflow-hidden">
                <div
                  className="w-full h-20 rounded-xl flex items-center justify-center text-white text-[10px] font-bold p-2 text-center"
                  style={{ backgroundColor: form.secondaryColor || '#C69A45' }}
                >
                  {form.appName || 'Devotee Sanctuary'} Live Darshan & Pujas
                </div>

                <div className="space-y-1.5">
                  <div className="h-9 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg p-2 flex items-center justify-between text-[9px] font-semibold text-[#49332C]">
                    <span>Special Darshan</span>
                    <span className="text-[#652D27]">₹300</span>
                  </div>
                  <div className="h-9 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg p-2 flex items-center justify-between text-[9px] font-semibold text-[#49332C]">
                    <span>Abhishekam Seva</span>
                    <span className="text-[#652D27]">₹500</span>
                  </div>
                  <div className="h-9 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg p-2 flex items-center justify-between text-[9px] font-semibold text-[#49332C]">
                    <span>Annadanam Donation</span>
                    <span className="text-[#652D27]">Donate</span>
                  </div>
                </div>
              </div>

              {/* Devotee Bottom Nav */}
              <div className="h-10 bg-[#FFFFFF] border-t border-[#EDE2CF] flex items-center justify-around px-3 text-[8px] text-[#49332C]/70">
                <span className="font-bold text-[#652D27]">Home</span>
                <span>Pujas</span>
                <span>Darshan</span>
                <span>Profile</span>
              </div>
            </div>
          ) : (
            <div className="w-[260px] h-[190px] bg-[#FAF7EF] rounded-xl shadow-lg border-2 border-[#49332C] overflow-hidden flex flex-col">
              <div
                className="h-7 flex items-center px-2.5 justify-between text-white text-[9px] font-bold"
                style={{ backgroundColor: form.primaryColor || '#652D27' }}
              >
                <span>Counter POS • {form.appName}</span>
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: form.secondaryColor || '#C69A45' }}
                />
              </div>
              <div className="flex-1 p-2 flex gap-2">
                <div className="w-16 bg-[#FFFFFF] border border-[#EDE2CF] rounded p-1 space-y-1 text-[7px] text-[#49332C]">
                  <div className="font-bold text-[#652D27]">Tickets</div>
                  <div>Prasadam</div>
                  <div>Donations</div>
                </div>
                <div className="flex-1 bg-[#FFFFFF] border border-[#EDE2CF] rounded p-2 text-[8px] text-[#49332C]">
                  <p className="font-bold">Thermal Receipt Print</p>
                  <p className="text-[7px] text-[#49332C]/60 mt-1">Ready for devotee checkout</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
