import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Monitor, Smartphone, Check, Sparkles, Building2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const TempleForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    street: '',
    city: '',
    state: '',
    country: 'India',
    zipCode: '',
    domain: '',
    status: 'active',
    planId: '',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
    adminPassword: '',
  });
  const [errorMsg, setErrorMsg] = useState('');

  // Fetch available subscription plans
  const { data: plansRes = [] } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: async () => {
      const res = await api.get('/subscriptions/plans');
      return Array.isArray(res.data?.data) ? res.data.data : [];
    },
  });
  const plans = plansRes;

  const { data: existingTemple, isLoading: isFetching } = useQuery({
    queryKey: ['temple', id],
    queryFn: async () => {
      const res = await api.get(`/temples/${id}`);
      return res.data.data;
    },
    enabled: isEditing,
  });

  useEffect(() => {
    if (existingTemple) {
      setForm({
        name: existingTemple.name || '',
        phone: existingTemple.phone || '',
        email: existingTemple.email || '',
        street: existingTemple.address?.street || '',
        city: existingTemple.address?.city || '',
        state: existingTemple.address?.state || '',
        country: existingTemple.address?.country || 'India',
        zipCode: existingTemple.address?.zipCode || '',
        domain: existingTemple.domain || '',
        status: existingTemple.status || 'active',
        planId: existingTemple.subscription?.planId?._id || existingTemple.subscription?.planId || '',
        adminName: existingTemple.adminContact?.name || '',
        adminEmail: existingTemple.adminContact?.email || '',
        adminPhone: existingTemple.adminContact?.phone || '',
        adminPassword: '',
      });
    } else if (plans.length > 0 && !form.planId) {
      // Default to highest tier or active plan
      const topPlan = plans.find((p: any) => p.isPopular || (p.monthlyPrice && p.monthlyPrice >= 8000)) || plans[0];
      if (topPlan) {
        setForm((prev) => ({ ...prev, planId: topPlan._id }));
      }
    }
  }, [existingTemple, plans]);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!form.planId) {
        throw new Error('Please select a mandatory subscription plan for this temple.');
      }
      const payload = {
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          country: form.country,
          zipCode: form.zipCode,
        },
        domain: form.domain,
        status: form.status,
        planId: form.planId,
        adminContact: {
          name: form.adminName,
          email: form.adminEmail,
          phone: form.adminPhone,
        },
        ...(form.adminPassword ? { adminPassword: form.adminPassword } : {}),
      };
      if (isEditing) {
        return api.put(`/temples/${id}`, payload);
      }
      return api.post('/temples', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['temples'] });
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
      navigate('/temples');
    },
    onError: (err: any) => {
      setErrorMsg(err?.message || err?.response?.data?.message || 'Failed to save temple');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    mutation.mutate();
  };

  if (isEditing && isFetching) {
    return (
      <div className="flex justify-center p-16">
        <Loader2 className="animate-spin text-[#652D27]" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 max-w-4xl">
      <div className="flex items-center gap-4 mb-2">
        <Link
          to="/temples"
          className="p-2 -ml-2 rounded-lg text-[#49332C]/70 hover:text-[#652D27] hover:bg-[#FAF7EF] transition-colors"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight">
            {isEditing ? 'Edit Sanctuary Profile & License' : 'Register New Sanctuary'}
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            {isEditing
              ? 'Update temple registry details, active subscription plan, and counter limits.'
              : 'Register a new temple on TIRTHA, assign mandatory plan tier and administrator credentials.'}
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">{errorMsg}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6 sm:p-8">
        {/* MANDATORY SUBSCRIPTION PLAN SELECTOR */}
        <div>
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#EDE2CF]">
            <div>
              <h3 className="text-lg font-black text-[#49332C] flex items-center gap-2">
                <Sparkles size={18} className="text-[#C69A45]" />
                <span>Mandatory Subscription Plan *</span>
              </h3>
              <p className="text-xs text-[#49332C]/70 mt-0.5">
                Select the tier for this sanctuary. Software Only limits to counter POS; Software + Mobile App enables public discovery on Devotee App.
              </p>
            </div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#FAF7EF] bg-[#652D27] px-2.5 py-1 rounded-full">
              Compulsory Choice
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {plans.map((plan: any) => {
              const isSelected = form.planId === plan._id;
              const hasApp = Boolean(plan.hasMobileApp);
              const maxCounters = plan.maxCounters ?? 2;

              return (
                <div
                  key={plan._id}
                  onClick={() => setForm({ ...form, planId: plan._id })}
                  className={`p-4 rounded-xl border-2 flex flex-col justify-between cursor-pointer transition-all relative ${
                    isSelected
                      ? 'border-[#652D27] bg-[#FAF7EF] shadow-md ring-2 ring-[#652D27]/20'
                      : 'border-[#EDE2CF] bg-[#FFFFFF] hover:border-[#C69A45]'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute -top-2.5 right-3 bg-[#652D27] text-[#FAF7EF] rounded-full p-0.5">
                      <Check size={12} />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span
                        className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                          hasApp
                            ? 'bg-purple-50 text-purple-800 border-purple-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {hasApp ? 'Software + App' : 'Software Only'}
                      </span>
                      <span className="text-xs font-bold text-[#652D27]">
                        ₹{(plan.monthlyPrice || 0).toLocaleString()}/mo
                      </span>
                    </div>

                    <h4 className="font-bold text-sm text-[#49332C]">{plan.name}</h4>
                    <p className="text-[11px] text-[#49332C]/65 mt-1 line-clamp-2">
                      {plan.description || `${maxCounters} counter terminals included`}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#EDE2CF]/80 text-[11px] space-y-1">
                    <div className="flex items-center gap-1.5 text-[#49332C]">
                      <Monitor size={12} className="text-[#652D27]" />
                      <span>{maxCounters >= 900 ? 'Unlimited Counters' : `${maxCounters} Counters`}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#49332C]">
                      <Smartphone size={12} className={hasApp ? 'text-emerald-600' : 'text-gray-400'} />
                      <span className={hasApp ? 'text-emerald-700 font-semibold' : 'text-gray-500'}>
                        {hasApp ? 'Devotee Mobile App' : 'No Mobile App'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BASIC INFORMATION */}
        <div>
          <h3 className="text-lg font-bold text-[#49332C] mb-4 pb-2 border-b border-[#EDE2CF]">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Sanctuary Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="e.g. Sri Venkateswara Swamy Temple"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Sanctuary Contact Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="+91 877 227 7777"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Official Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="contact@temple.org"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Domain / Alias</label>
              <input
                type="text"
                value={form.domain}
                onChange={(e) => setForm({ ...form, domain: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="tirupati.tirtha.in"
              />
            </div>
          </div>
        </div>

        {/* ADDRESS */}
        <div>
          <h3 className="text-lg font-bold text-[#49332C] mb-4 pb-2 border-b border-[#EDE2CF]">Location & Address</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1 sm:col-span-3">
              <label className="text-xs font-semibold text-[#49332C]">Street / Area</label>
              <input
                type="text"
                value={form.street}
                onChange={(e) => setForm({ ...form, street: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="Tirumala Hills"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">City</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="Tirupati"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">State</label>
              <input
                type="text"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="Andhra Pradesh"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-bold text-[#49332C] focus:outline-none focus:border-[#652D27]"
              >
                <option value="active">Active (Full Access)</option>
                <option value="suspended">Suspended (Restricted)</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* TEMPLE ADMIN CREDENTIALS */}
        <div>
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#EDE2CF]">
            <h3 className="text-lg font-bold text-[#49332C]">Sanctuary Administrator Access</h3>
            <span className="text-[10px] text-[#652D27] font-bold bg-[#FAF7EF] px-2 py-0.5 rounded border border-[#EDE2CF]">
              Counter & Operations Software (Port 5174)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Admin Name</label>
              <input
                type="text"
                value={form.adminName}
                onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="Chief Executive"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Login Email *</label>
              <input
                type="email"
                required
                value={form.adminEmail}
                onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="templeadmin@gmail.com"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">
                Login Password {isEditing ? '(Keep empty for same)' : '*'}
              </label>
              <input
                type="password"
                required={!isEditing}
                value={form.adminPassword}
                onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder={isEditing ? '••••••••' : 'Min 6 characters'}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Admin Mobile</label>
              <input
                type="text"
                value={form.adminPhone}
                onChange={(e) => setForm({ ...form, adminPhone: e.target.value })}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                placeholder="+91 9988776655"
              />
            </div>
          </div>
        </div>

        {/* SUBMIT BUTTONS */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-[#EDE2CF]">
          <Link
            to="/temples"
            className="px-5 py-2.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-xs font-bold rounded-xl hover:bg-[#EDE2CF] transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="px-6 py-2.5 bg-[#652D27] text-[#FAF7EF] text-xs font-bold rounded-xl hover:bg-[#49332C] flex items-center gap-2 shadow-sm disabled:opacity-70 cursor-pointer"
          >
            {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            <span>{isEditing ? 'Save Changes' : 'Register Temple & Issue License'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
