import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, Plus, X, Smartphone, Monitor, ShieldCheck, Sparkles } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const PlanForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);
  const queryClient = useQueryClient();

  const { data: plans = [], isLoading: isFetching } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: async () => {
      const res = await api.get('/subscriptions/plans');
      return res.data.data || [];
    },
    enabled: isEditing,
  });

  const existingPlan = isEditing ? plans.find((p: any) => p._id === id) : null;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [planType, setPlanType] = useState<'Software Only' | 'Software + Mobile App'>('Software Only');
  const [monthlyPrice, setMonthlyPrice] = useState<number>(1999);
  const [yearlyPrice, setYearlyPrice] = useState<number>(19990);
  const [maxCounters, setMaxCounters] = useState<number>(2);
  const [hasMobileApp, setHasMobileApp] = useState<boolean>(false);
  const [isPopular, setIsPopular] = useState<boolean>(false);
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [features, setFeatures] = useState<string[]>(['']);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (existingPlan) {
      setName(existingPlan.name || '');
      setDescription(existingPlan.description || '');
      setPlanType(existingPlan.planType || (existingPlan.hasMobileApp ? 'Software + Mobile App' : 'Software Only'));
      setMonthlyPrice(existingPlan.monthlyPrice || 0);
      setYearlyPrice(existingPlan.yearlyPrice ?? existingPlan.annualPrice ?? 0);
      setMaxCounters(typeof existingPlan.maxCounters === 'number' ? existingPlan.maxCounters : 2);
      setHasMobileApp(Boolean(existingPlan.hasMobileApp));
      setIsPopular(Boolean(existingPlan.isPopular));
      setStatus(existingPlan.status === 'Inactive' ? 'Inactive' : 'Active');
      setFeatures(existingPlan.features?.length ? existingPlan.features : ['']);
    }
  }, [existingPlan]);

  const handlePlanTypeChange = (type: 'Software Only' | 'Software + Mobile App') => {
    setPlanType(type);
    if (type === 'Software + Mobile App') {
      setHasMobileApp(true);
      if (maxCounters === 2) setMaxCounters(5);
    } else {
      setHasMobileApp(false);
    }
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name,
        description,
        planType,
        monthlyPrice: Number(monthlyPrice),
        yearlyPrice: Number(yearlyPrice),
        maxCounters: Number(maxCounters),
        hasMobileApp: planType === 'Software + Mobile App' ? true : Boolean(hasMobileApp),
        maxLicenses: `${maxCounters >= 900 ? 'Unlimited' : maxCounters} Counters`,
        isPopular,
        status,
        features: features.filter((f) => f.trim().length > 0),
      };
      if (isEditing) {
        return api.put(`/subscriptions/plans/${id}`, payload);
      }
      return api.post('/subscriptions/plans', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscription-plans'] });
      navigate('/subscriptions');
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.message || 'Failed to save subscription plan');
    },
  });

  const addFeature = () => setFeatures([...features, '']);
  const removeFeature = (index: number) => setFeatures(features.filter((_, i) => i !== index));
  const updateFeature = (index: number, val: string) => {
    const newF = [...features];
    newF[index] = val;
    setFeatures(newF);
  };

  if (isEditing && isFetching) {
    return (
      <div className="flex justify-center p-16">
        <Loader2 className="animate-spin text-[#652D27]" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12 max-w-3xl">
      <div className="flex items-center gap-4 mb-2">
        <Link to="/subscriptions" className="p-2 -ml-2 rounded-lg text-[#49332C]/70 hover:text-[#652D27] hover:bg-[#FAF7EF]">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-[#49332C] tracking-tight">
            {isEditing ? 'Edit Subscription Plan' : 'Create New Subscription Plan'}
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">Configure pricing tier, counter limits, and mobile app inclusion.</p>
        </div>
      </div>

      {errorMsg && <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">{errorMsg}</div>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="space-y-8 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-8"
      >
        {/* Tier Type Selection: Software Only vs Software + Mobile App */}
        <div>
          <label className="block text-sm font-bold text-[#49332C] mb-3">Plan Architecture Type</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => handlePlanTypeChange('Software Only')}
              className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                planType === 'Software Only'
                  ? 'border-[#652D27] bg-[#FAF7EF] shadow-sm'
                  : 'border-[#EDE2CF] bg-[#FFFFFF] hover:border-[#C69A45]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Monitor size={18} className="text-[#652D27]" />
                  <span className="font-bold text-sm text-[#49332C]">Software Only</span>
                </div>
                {planType === 'Software Only' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#652D27]" />
                )}
              </div>
              <p className="text-xs text-[#49332C]/70">
                Desktop counter software only with designated number of counters. Temple will not be listed on Devotee Mobile App.
              </p>
            </button>

            <button
              type="button"
              onClick={() => handlePlanTypeChange('Software + Mobile App')}
              className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                planType === 'Software + Mobile App'
                  ? 'border-[#652D27] bg-[#FAF7EF] shadow-sm'
                  : 'border-[#EDE2CF] bg-[#FFFFFF] hover:border-[#C69A45]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone size={18} className="text-[#652D27]" />
                  <span className="font-bold text-sm text-[#49332C]">Software + Mobile App</span>
                </div>
                {planType === 'Software + Mobile App' && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#652D27]" />
                )}
              </div>
              <p className="text-xs text-[#49332C]/70">
                Includes full desktop counters PLUS Devotee Mobile App discovery, live darshan, and devotee bookings.
              </p>
            </button>
          </div>
        </div>

        {/* Basic Details */}
        <div>
          <h3 className="text-lg font-bold text-[#49332C] mb-4 pb-2 border-b border-[#EDE2CF]">Basic Details</h3>
          <div className="grid grid-cols-1 gap-5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Plan Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-sm focus:outline-none focus:border-[#652D27]"
                placeholder="e.g. Standard Temple"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-sm focus:outline-none focus:border-[#652D27]"
                placeholder="e.g. Complete sanctuary operational suite with 5 counters & mobile app"
              />
            </div>
          </div>
        </div>

        {/* Pricing & Counter Limits */}
        <div>
          <h3 className="text-lg font-bold text-[#49332C] mb-4 pb-2 border-b border-[#EDE2CF]">Pricing & Counter Capacity</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Monthly Price (₹) *</label>
              <input
                type="number"
                required
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(Number(e.target.value))}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-sm focus:outline-none focus:border-[#652D27]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Yearly Price (₹) *</label>
              <input
                type="number"
                required
                value={yearlyPrice}
                onChange={(e) => setYearlyPrice(Number(e.target.value))}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-sm focus:outline-none focus:border-[#652D27]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#49332C]">Max Counters Allowed *</label>
              <select
                value={maxCounters}
                onChange={(e) => setMaxCounters(Number(e.target.value))}
                className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-sm focus:outline-none focus:border-[#652D27]"
              >
                <option value={1}>1 Counter</option>
                <option value={2}>2 Counters</option>
                <option value={3}>3 Counters</option>
                <option value={5}>5 Counters</option>
                <option value={10}>10 Counters</option>
                <option value={999}>Unlimited Counters</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5 pt-4 border-t border-[#EDE2CF]">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={hasMobileApp}
                onChange={(e) => setHasMobileApp(e.target.checked)}
                className="w-4 h-4 text-[#652D27] rounded focus:ring-[#652D27]"
              />
              <span className="text-xs font-semibold text-[#49332C]">Includes Devotee Mobile App</span>
            </label>

            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="w-4 h-4 text-[#652D27] rounded focus:ring-[#652D27]"
              />
              <span className="text-xs font-semibold text-[#49332C]">Mark as Most Popular Badge</span>
            </label>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-[#49332C]">Plan Status:</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="h-8 px-2.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg text-xs font-semibold text-[#49332C]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>
        </div>

        {/* Features */}
        <div>
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#EDE2CF]">
            <h3 className="text-lg font-bold text-[#49332C]">Included Features</h3>
            <button
              type="button"
              onClick={addFeature}
              className="text-xs font-bold text-[#652D27] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus size={15} /> Add Feature
            </button>
          </div>
          <div className="space-y-2.5">
            {features.map((feature, index) => (
              <div key={index} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={feature}
                  onChange={(e) => updateFeature(index, e.target.value)}
                  className="flex-1 h-9 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs focus:outline-none focus:border-[#652D27]"
                  placeholder={`e.g. ${index === 0 ? 'Desktop Counter POS software' : index === 1 ? 'Thermal receipt printing' : 'Devotee QR tickets'}`}
                />
                <button
                  type="button"
                  onClick={() => removeFeature(index)}
                  disabled={features.length === 1}
                  className="p-2 text-[#49332C]/50 hover:text-red-700 rounded-lg disabled:opacity-30 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-6 border-t border-[#EDE2CF]">
          <Link
            to="/subscriptions"
            className="px-5 py-2.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-xs font-semibold rounded-xl hover:bg-[#EDE2CF] transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="px-6 py-2.5 bg-[#652D27] text-[#FAF7EF] text-xs font-bold rounded-xl hover:bg-[#49332C] flex items-center gap-2 shadow-sm disabled:opacity-70 cursor-pointer"
          >
            {mutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            {isEditing ? 'Save Changes' : 'Create Plan'}
          </button>
        </div>
      </form>
    </div>
  );
};
