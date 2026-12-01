import { useState } from 'react';
import { CreditCard, Smartphone, Megaphone, Image as ImageIcon, Tag, Database, RotateCcw, ShieldCheck, Search, Download, Plus, Loader2, Trash2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';
import { systemRoles } from '../../data/mockData';

export const SuperAdminSettings = () => {
  const [activeTab, setActiveTab] = useState('integrations');
  const queryClient = useQueryClient();

  const tabs = [
    { id: 'integrations', label: 'Integrations', icon: CreditCard, description: 'Gateways & APIs' },
    { id: 'marketing', label: 'Marketing', icon: Megaphone, description: 'Coupons & Banners' },
    { id: 'data', label: 'Data Management', icon: Database, description: 'Backups & Restore' },
    { id: 'access', label: 'Access Control', icon: ShieldCheck, description: 'Roles & Permissions' }
  ];

  const IntegrationsView = () => {
    const { data: settings, isLoading } = useQuery({
      queryKey: ['system-settings'],
      queryFn: async () => {
        const res = await api.get('/system/settings');
        return res.data.data;
      }
    });

    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin text-primary" size={32} /></div>;

    const gatewaySettings = settings?.find((s: any) => s.category === 'PaymentGateway')?.settings || { stripeKey: 'sk_live_...' };
    const smsSettings = settings?.find((s: any) => s.category === 'SMSGateway')?.settings || { twilioAccountSid: 'AC...' };

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 p-6 rounded-2xl border border-white/40 dark:border-gray-700/50 dark:border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
                  <CreditCard size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 dark:text-white">Payment Gateway</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-slate-400">Stripe / Razorpay API keys</p>
                </div>
              </div>
              <div className="w-11 h-6 rounded-full bg-success relative cursor-pointer">
                <div className="absolute top-1 left-1 bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl w-4 h-4 rounded-full translate-x-5"></div>
              </div>
            </div>
            <div className="space-y-3">
              <input type="password" value={gatewaySettings.stripeKey || ''} readOnly className="input-field dark:bg-slate-900 dark:border-slate-700 dark:text-white font-mono text-sm" />
              <button className="text-sm font-semibold text-primary hover:underline cursor-pointer">Test Connection</button>
            </div>
          </div>

          <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 p-6 rounded-2xl border border-white/40 dark:border-gray-700/50 dark:border-slate-700 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-success/10 rounded-xl flex items-center justify-center text-success">
                  <Smartphone size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-gray-100 dark:text-white">SMS Gateway</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-slate-400">Twilio / MSG91 configuration</p>
                </div>
              </div>
              <div className="w-11 h-6 rounded-full bg-success relative cursor-pointer">
                <div className="absolute top-1 left-1 bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl w-4 h-4 rounded-full translate-x-5"></div>
              </div>
            </div>
            <div className="space-y-3">
              <input type="password" value={smsSettings.twilioAccountSid || ''} readOnly className="input-field dark:bg-slate-900 dark:border-slate-700 dark:text-white font-mono text-sm" />
              <button className="text-sm font-semibold text-primary hover:underline cursor-pointer">Test Connection</button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const MarketingView = () => {
    const [newBannerOpen, setNewBannerOpen] = useState(false);
    const [bannerForm, setBannerForm] = useState({
      title: '',
      imageUrl: '',
      note: '',
      targetScreen: 'Festivals',
      priority: 1,
    });

    const { data: templeBanners = [], isLoading: isBannersLoading } = useQuery({
      queryKey: ['temple-banners'],
      queryFn: async () => {
        const res = await api.get('/banners');
        return Array.isArray(res.data?.data) ? res.data.data : [];
      },
    });

    const createBannerMutation = useMutation({
      mutationFn: async () => {
        await api.post('/banners', bannerForm);
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['temple-banners'] });
        setNewBannerOpen(false);
        setBannerForm({ title: '', imageUrl: '', note: '', targetScreen: 'Festivals', priority: 1 });
      },
    });

    const deleteBannerMutation = useMutation({
      mutationFn: async (id: string) => {
        await api.delete(`/banners/${id}`);
      },
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ['temple-banners'] }),
    });

    const { data: activeCoupons = [], isLoading } = useQuery({
      queryKey: ['system-coupons'],
      queryFn: async () => {
        const res = await api.get('/system/coupons');
        return res.data?.data || [];
      },
    });

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        {/* Dynamic Mobile App Dashboard Banners */}
        <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 rounded-2xl border border-white/40 dark:border-gray-700/50 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-white/20 dark:border-gray-800/50 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 dark:text-white">Mobile App Dashboard Banners</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-slate-400">
                Manage auto-scrolling banners on the mobile app home screen. Covers full width with zero side gaps.
              </p>
            </div>
            <button
              onClick={() => setNewBannerOpen(true)}
              className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors shadow-sm flex items-center gap-2 cursor-pointer self-start sm:self-auto"
            >
              <Plus size={16} /> New Banner
            </button>
          </div>

          {isBannersLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" size={32} /></div>
          ) : templeBanners.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:bg-slate-900/50 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 dark:text-slate-400 font-semibold border-b border-white/20 dark:border-gray-800/50 dark:border-slate-700">
                    <th className="px-6 py-4">Preview</th>
                    <th className="px-6 py-4">Title & Details</th>
                    <th className="px-6 py-4">Target Screen</th>
                    <th className="px-6 py-4">Priority</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                  {templeBanners.map((b: any) => (
                    <tr key={b._id} className="hover:bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-6 py-4">
                        <img
                          src={b.imageUrl}
                          alt={b.title}
                          className="w-20 h-12 object-cover rounded-lg border border-gray-200 dark:border-slate-700"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-gray-900 dark:text-gray-100 dark:text-white text-sm">{b.title}</p>
                        {b.note ? <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{b.note}</p> : null}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 rounded-full text-xs font-semibold text-amber-800 dark:text-amber-300">
                          {b.targetScreen || 'Festivals'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                        Level {b.priority || 1}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => deleteBannerMutation.mutate(b._id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg cursor-pointer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 mb-4">
                <ImageIcon size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">No Custom Banners Added</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 max-w-sm">
                Add multiple festival and sanctuary banners to auto-scroll on devotees' mobile home screens.
              </p>
            </div>
          )}
        </div>

        {/* Create Banner Modal */}
        {newBannerOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Add Home Screen Banner</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Banner Title *</label>
                  <input
                    type="text"
                    placeholder="e.g. Annual Brahmotsavam 2026"
                    value={bannerForm.title}
                    onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Image URL (Cloudinary / Direct) *</label>
                  <input
                    type="url"
                    placeholder="https://res.cloudinary.com/.../banner.jpg"
                    value={bannerForm.imageUrl}
                    onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Subtitle / Special Note</label>
                  <input
                    type="text"
                    placeholder="e.g. Special Agamic Darshan & Rathotsavam"
                    value={bannerForm.note}
                    onChange={(e) => setBannerForm({ ...bannerForm, note: e.target.value })}
                    className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Tap Destination</label>
                    <select
                      value={bannerForm.targetScreen}
                      onChange={(e) => setBannerForm({ ...bannerForm, targetScreen: e.target.value })}
                      className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-900 dark:text-white"
                    >
                      <option value="Festivals">Festivals & Utsavams</option>
                      <option value="TempleInfo">Temple History & Info</option>
                      <option value="DarshanBooking">Darshan Booking</option>
                      <option value="PoojaBooking">Sacred Pooja Booking</option>
                      <option value="Donations">Donation & Annadanam</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">Display Priority</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={bannerForm.priority}
                      onChange={(e) => setBannerForm({ ...bannerForm, priority: Number(e.target.value) })}
                      className="w-full mt-1 px-3 py-2 border border-gray-200 dark:border-slate-700 rounded-lg text-sm bg-white dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setNewBannerOpen(false)}
                  className="px-4 py-2 border border-gray-200 dark:border-slate-700 rounded-xl text-sm dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  disabled={!bannerForm.title || !bannerForm.imageUrl || createBannerMutation.isPending}
                  onClick={() => createBannerMutation.mutate()}
                  className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold cursor-pointer"
                >
                  Publish Banner
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Promotional Coupons */}
        <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 rounded-2xl border border-white/40 dark:border-gray-700/50 dark:border-slate-700 shadow-sm overflow-hidden flex flex-col">
          <div className="p-6 border-b border-white/20 dark:border-gray-800/50 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 dark:text-white">Active Coupons</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-slate-400">Manage promotional discounts across all temples.</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                <input type="text" placeholder="Search coupons..." className="pl-9 pr-4 py-2 bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:bg-slate-900 border border-transparent dark:border-slate-700 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary dark:text-white" />
              </div>
              <button className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors shadow-sm flex items-center gap-2 cursor-pointer">
                <Plus size={16} /> New Coupon
              </button>
            </div>
          </div>
          
          {isLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" size={32} /></div>
          ) : activeCoupons.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:bg-slate-900/50 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 dark:text-slate-400 font-semibold border-b border-white/20 dark:border-gray-800/50 dark:border-slate-700">
                    <th className="px-6 py-4">Code</th>
                    <th className="px-6 py-4">Discount</th>
                    <th className="px-6 py-4">Usage</th>
                    <th className="px-6 py-4">Valid Until</th>
                    <th className="px-6 py-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-700">
                  {activeCoupons.map((coupon: any, i: number) => (
                    <tr key={i} className="hover:bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:hover:bg-slate-700/30 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-gray-900 dark:text-gray-100 dark:text-white">{coupon.code}</td>
                      <td className="px-6 py-4">
                        <span className="font-semibold text-gray-900 dark:text-gray-100 dark:text-white">{coupon.discountValue}{coupon.discountType === 'Percentage' ? '%' : '₹'}</span>
                        <div className="text-xs text-gray-500 dark:text-gray-400 dark:text-slate-400">{coupon.discountType}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-1.5 mb-1 max-w-[100px]">
                          <div className={`h-1.5 rounded-full ${coupon.usageCount >= coupon.usageLimit ? 'bg-danger' : 'bg-primary'}`} style={{ width: `${(coupon.usageCount / coupon.usageLimit) * 100}%` }}></div>
                        </div>
                        <span className="text-xs text-gray-500 dark:text-gray-400 dark:text-slate-400">{coupon.usageCount} / {coupon.usageLimit}</span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 dark:text-white">{new Date(coupon.validUntil).toLocaleDateString()}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${
                          coupon.isActive ? 'bg-success/10 text-success border-success/20' : 'bg-danger/10 text-danger border-danger/20'
                        }`}>
                          {coupon.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-12 flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-gray-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 dark:text-slate-500 mb-4">
                <Tag size={24} />
              </div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 dark:text-white mb-1">No Active Coupons</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-slate-400 max-w-sm">You haven't created any promotional coupons yet. Create one to boost sales.</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const DataView = () => {
    const { data: systemBackups = [], isLoading } = useQuery({
      queryKey: ['system-backups'],
      queryFn: async () => {
        const res = await api.get('/system/backups');
        return res.data.data;
      }
    });

    const triggerBackup = useMutation({
      mutationFn: async () => {
        await api.post('/system/backups');
      },
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['system-backups'] });
      }
    });

    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 rounded-2xl border border-white/40 dark:border-gray-700/50 dark:border-slate-700 shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 dark:text-white">System Backups</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-slate-400">Automated daily snapshots of all temple databases.</p>
            </div>
            <button 
              onClick={() => triggerBackup.mutate()}
              disabled={triggerBackup.isPending}
              className="px-4 py-2 bg-gray-900 dark:bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl text-white dark:text-gray-900 dark:text-gray-100 text-sm font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-70"
            >
              {triggerBackup.isPending ? <Loader2 size={16} className="animate-spin" /> : <Database size={16} />} 
              Generate Manual Backup
            </button>
          </div>
          {isLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="animate-spin text-primary" size={32} /></div>
          ) : (
            <div className="space-y-3">
              {systemBackups.map((backup: any) => (
                <div key={backup._id || backup.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:bg-slate-900/50 border border-white/20 dark:border-gray-800/50 dark:border-slate-700 rounded-xl">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 border border-white/40 dark:border-gray-700/50 dark:border-slate-600 rounded-lg flex items-center justify-center text-primary">
                      <Database size={18} />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-gray-100 dark:text-white">{backup.fileName || backup.id} <span className="font-normal text-gray-500 dark:text-gray-400 dark:text-slate-400 text-sm ml-2">- {backup.backupType || backup.type}</span></p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-slate-400">{new Date(backup.createdAt || backup.date).toLocaleString()} • {backup.size}</p>
                    </div>
                  </div>
                  <div className="mt-4 sm:mt-0 flex items-center gap-3">
                    <span className="text-xs font-bold text-success uppercase tracking-wider">{backup.status}</span>
                    <button className="p-2 text-gray-400 dark:text-gray-500 hover:text-primary transition-colors cursor-pointer" title="Restore">
                      <RotateCcw size={18} />
                    </button>
                    <button className="p-2 text-gray-400 dark:text-gray-500 hover:text-primary transition-colors cursor-pointer" title="Download">
                      <Download size={18} />
                    </button>
                  </div>
                </div>
              ))}
              {systemBackups.length === 0 && (
                <div className="text-center py-8 text-gray-500">No backups found.</div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const AccessView = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 rounded-2xl border border-white/40 dark:border-gray-700/50 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-white/20 dark:border-gray-800/50 dark:border-slate-700 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 dark:text-white">Role & Permission Management</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-slate-400">Control system access levels for staff.</p>
          </div>
          <button className="px-4 py-2 bg-primary text-white text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors shadow-sm flex items-center gap-2 cursor-pointer">
            <Plus size={16} /> New Role
          </button>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-slate-700">
          {systemRoles.map(role => (
            <div key={role.id} className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:hover:bg-slate-700/30 transition-colors">
              <div>
                <h4 className="font-bold text-gray-900 dark:text-gray-100 dark:text-white flex items-center gap-2">
                  {role.name} <span className="px-2 py-0.5 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-400 dark:text-slate-300 text-xs rounded-full">{role.users} Users</span>
                </h4>
                <div className="flex flex-wrap gap-2 mt-2">
                  {role.permissions.map(perm => (
                    <span key={perm} className="text-xs font-medium text-primary bg-primary/5 border border-primary/10 px-2 py-1 rounded-md">{perm}</span>
                  ))}
                </div>
              </div>
              <button className="text-sm font-semibold text-gray-500 dark:text-gray-400 dark:text-slate-400 hover:text-primary dark:hover:text-primary transition-colors cursor-pointer">Edit Role</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 h-[calc(100vh-140px)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2 shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 dark:text-white tracking-tight">Super Admin Settings</h1>
          <p className="text-gray-500 dark:text-gray-400 dark:text-slate-400 text-sm mt-1">Platform configuration, security, and global preferences.</p>
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-6 overflow-hidden">
        {/* Vertical Tabs Navigation */}
        <div className="w-full md:w-64 bg-white/60 dark:bg-gray-900/60 backdrop-blur-xl dark:bg-slate-800 border border-white/40 dark:border-gray-700/50 dark:border-slate-700 rounded-2xl shadow-sm flex flex-col overflow-y-auto shrink-0 p-3 gap-1">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full text-left p-4 rounded-xl transition-all cursor-pointer flex items-center gap-3 ${
                activeTab === tab.id ? 'bg-primary/5 dark:bg-primary/10 border border-primary/20' : 'hover:bg-white/40 dark:bg-gray-800/40 backdrop-blur-md dark:hover:bg-slate-700/50 border border-transparent'
              }`}
            >
              <tab.icon size={20} className={activeTab === tab.id ? 'text-primary' : 'text-gray-400 dark:text-gray-500 dark:text-slate-500'} />
              <div>
                <p className={`font-bold text-sm ${activeTab === tab.id ? 'text-primary' : 'text-gray-900 dark:text-gray-100 dark:text-white'}`}>{tab.label}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-slate-400 mt-0.5 hidden md:block">{tab.description}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {activeTab === 'integrations' && <IntegrationsView />}
          {activeTab === 'marketing' && <MarketingView />}
          {activeTab === 'data' && <DataView />}
          {activeTab === 'access' && <AccessView />}
        </div>
      </div>
    </div>
  );
};
