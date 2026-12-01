import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Plus,
  MoreHorizontal,
  Check,
  Clock,
  Settings,
  ArrowRight,
  Loader2,
  RefreshCw,
  Filter,
  Monitor,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Building2,
  CreditCard,
  Sparkles,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const SubscriptionsHub = () => {
  const [activeTab, setActiveTab] = useState<'active' | 'plans'>('active');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const toggleMenu = (id: string) => {
    setActiveMenu(activeMenu === id ? null : id);
  };

  const { data: subscriptionsRes = [], isLoading: isLoadingSubs, refetch: refetchSubs, isFetching: isFetchingSubs } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      try {
        const res = await api.get('/subscriptions');
        return Array.isArray(res.data?.data) ? res.data.data : [];
      } catch (err) {
        console.error('Failed to load subscriptions', err);
        return [];
      }
    },
  });

  const { data: plansRes = [], isLoading: isLoadingPlans, refetch: refetchPlans } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: async () => {
      try {
        const res = await api.get('/subscriptions/plans');
        return Array.isArray(res.data?.data) ? res.data.data : [];
      } catch (err) {
        console.error('Failed to load plans', err);
        return [];
      }
    },
  });

  const activeSubscriptions = Array.isArray(subscriptionsRes) ? subscriptionsRes : [];
  const subscriptionPlans = Array.isArray(plansRes) ? plansRes : [];

  const filteredSubs = activeSubscriptions.filter((s: any) => {
    const templeName = String(s?.templeId?.name || '').toLowerCase();
    const planName = String(s?.planId?.name || '').toLowerCase();
    const term = searchTerm.toLowerCase();
    return templeName.includes(term) || planName.includes(term);
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Page Title & Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <h1 className="text-2xl font-black text-[#49332C] tracking-tight flex items-center gap-2.5">
            <CreditCard className="text-[#652D27]" size={26} />
            <span>Subscription & Licensing Hub</span>
          </h1>
          <p className="text-[#49332C]/70 text-sm mt-1">
            Configure tier types (Software Only vs Software + Mobile App), counter capacities, and active sanctuary licenses.
          </p>
        </div>

        <div className="flex bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF]">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'active'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                : 'text-[#49332C]/70 hover:text-[#49332C]'
            }`}
          >
            Active Licenses ({activeSubscriptions.length})
          </button>
          <button
            onClick={() => setActiveTab('plans')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'plans'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                : 'text-[#49332C]/70 hover:text-[#49332C]'
            }`}
          >
            Pricing Plans ({subscriptionPlans.length})
          </button>
        </div>
      </div>

      {/* TAB 1: ACTIVE LICENSES */}
      {activeTab === 'active' && (
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-[#EDE2CF] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative flex-1 w-full max-w-md">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C69A45]" />
              <input
                type="text"
                placeholder="Search by sanctuary name or plan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 h-10 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:outline-none focus:border-[#652D27] transition-all"
              />
            </div>
            <button
              onClick={() => refetchSubs()}
              className="px-3.5 py-2 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-xs font-semibold rounded-xl hover:border-[#C69A45] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={14} className={isFetchingSubs ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>

          <div className="overflow-x-auto min-h-[280px]">
            {isLoadingSubs ? (
              <div className="flex justify-center items-center h-48">
                <Loader2 className="animate-spin text-[#652D27]" size={32} />
              </div>
            ) : (
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead>
                  <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-xs uppercase tracking-wider text-[#49332C]/70 font-semibold">
                    <th className="px-6 py-4">Sanctuary Details</th>
                    <th className="px-6 py-4">Active Plan & Architecture</th>
                    <th className="px-6 py-4">Counter Quota & App</th>
                    <th className="px-6 py-4">Payment & Expiry</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/60 text-xs">
                  {filteredSubs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-12 text-[#49332C]/60">
                        No active licenses found matching your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredSubs.map((sub: any) => {
                      const expiry = sub.expiryDate ? new Date(sub.expiryDate) : new Date();
                      const remainingDays = Math.ceil((expiry.getTime() - Date.now()) / (1000 * 3600 * 24));
                      const isExpired = remainingDays <= 0;
                      const hasApp = Boolean(sub.planId?.hasMobileApp);
                      const maxCounters = sub.planId?.maxCounters ?? 2;

                      return (
                        <tr key={sub._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                          <td className="px-6 py-4">
                            <div className="font-bold text-[#49332C] text-sm">
                              {sub.templeId?.name || 'Sanctuary'}
                            </div>
                            <div className="text-[11px] text-[#49332C]/60 mt-0.5">
                              ID: {sub.templeId?._id ? String(sub.templeId._id).substring(0, 8) + '...' : 'N/A'}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-bold text-sm text-[#49332C]">
                                {sub.planId?.name || 'Custom Plan'}
                              </span>
                              <span className="text-[10px] text-[#C69A45] font-semibold bg-[#FAF7EF] px-1.5 py-0.5 rounded border border-[#EDE2CF]">
                                {sub.billingCycle || 'Monthly'}
                              </span>
                            </div>
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border border-[#EDE2CF] bg-[#FAF7EF] text-[#652D27]">
                              {hasApp ? (
                                <>
                                  <Smartphone size={11} className="text-[#652D27]" />
                                  <span>Software + Mobile App</span>
                                </>
                              ) : (
                                <>
                                  <Monitor size={11} className="text-[#49332C]" />
                                  <span>Software Only</span>
                                </>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="font-semibold text-[#49332C]">
                              {maxCounters >= 900 ? 'Unlimited Counters' : `${maxCounters} Counters Allowed`}
                            </div>
                            <div className="text-[11px] text-[#49332C]/65 mt-0.5 flex items-center gap-1.5">
                              {hasApp ? (
                                <span className="text-emerald-700 font-semibold flex items-center gap-1">
                                  <CheckCircle2 size={12} /> Live in Mobile App
                                </span>
                              ) : (
                                <span className="text-amber-800 font-semibold flex items-center gap-1">
                                  <AlertCircle size={12} /> Counter Software Only
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                                  sub.paymentStatus === 'Paid'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                {sub.paymentStatus || 'Pending'}
                              </span>
                              <span className="font-bold text-[#49332C]">
                                ₹{(sub.amount || sub.planId?.monthlyPrice || 0).toLocaleString()}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#49332C]/60 mt-1 flex items-center gap-1">
                              <Clock size={12} className={isExpired ? 'text-red-700' : 'text-[#C69A45]'} />
                              <span>
                                {isExpired ? 'Expired' : `${remainingDays} days left`} (Exp: {expiry.toLocaleDateString()})
                              </span>
                            </div>
                          </td>

                          <td className="px-6 py-4 text-right relative">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={async () => {
                                  const nextExpiry = new Date(Math.max(Date.now(), expiry.getTime()) + 30 * 86400000).toISOString();
                                  await api.put(`/subscriptions/${sub._id}`, {
                                    status: 'Active',
                                    paymentStatus: 'Paid',
                                    expiryDate: nextExpiry,
                                  });
                                  queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] hover:border-[#C69A45] text-[#652D27] text-xs font-semibold cursor-pointer"
                                title="Renew +30 Days"
                              >
                                Renew (+30d)
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRICING PLANS */}
      {activeTab === 'plans' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#49332C]">Master Pricing Tiers</h2>
              <p className="text-xs text-[#49332C]/70">
                These plans are synced automatically to the official website and temple creation form.
              </p>
            </div>
            <Link
              to="/subscriptions/plans/new"
              className="px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Plus size={16} /> Create New Plan
            </Link>
          </div>

          {isLoadingPlans ? (
            <div className="flex justify-center p-12">
              <Loader2 className="animate-spin text-[#652D27]" size={32} />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {subscriptionPlans.map((plan: any) => {
                const isTopPlan = Boolean(plan.isPopular || (plan.monthlyPrice && plan.monthlyPrice >= 8000));
                const hasApp = Boolean(plan.hasMobileApp);

                return (
                  <div
                    key={plan._id}
                    className={`rounded-2xl border p-6 flex flex-col relative transition-all ${
                      isTopPlan
                        ? 'border-2 border-[#C69A45] bg-[#FFFFFF] shadow-lg ring-1 ring-[#C69A45]/30'
                        : 'border-[#EDE2CF] bg-[#FFFFFF] shadow-sm'
                    }`}
                  >
                    {isTopPlan && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <span className="bg-[#652D27] text-[#FAF7EF] border border-[#C69A45] text-[10px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full shadow-sm flex items-center gap-1">
                          <Sparkles size={11} className="text-[#C69A45]" /> Most Popular Tier
                        </span>
                      </div>
                    )}

                    {/* Header */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            hasApp
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {plan.planType || (hasApp ? 'Software + Mobile App' : 'Software Only')}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            plan.status === 'Inactive' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {plan.status || 'Active'}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-[#49332C]">{plan.name}</h3>
                      <p className="text-xs text-[#49332C]/65 mt-1 min-h-[32px]">
                        {plan.description || 'Configured sanctuary subscription plan'}
                      </p>
                    </div>

                    {/* Price */}
                    <div className="flex items-baseline gap-1 py-3 border-y border-[#EDE2CF] mb-4">
                      <span className="text-3xl font-black text-[#49332C]">
                        ₹{(plan.monthlyPrice || 0).toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-[#49332C]/60">/month</span>
                    </div>

                    {/* Limits summary badge */}
                    <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-3 mb-4 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[#49332C]/70 font-medium">Counter Terminals:</span>
                        <span className="font-bold text-[#49332C]">
                          {plan.maxCounters >= 900 ? 'Unlimited' : `${plan.maxCounters || 2} Counters`}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#49332C]/70 font-medium">Devotee App Access:</span>
                        <span className={`font-bold ${hasApp ? 'text-emerald-700' : 'text-amber-800'}`}>
                          {hasApp ? 'Included' : 'Not Included'}
                        </span>
                      </div>
                    </div>

                    {/* Features List */}
                    <div className="space-y-2 flex-1 mb-6 text-xs">
                      {(plan.features || []).map((feature: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-2">
                          <Check size={14} className="text-emerald-600 mt-0.5 shrink-0" />
                          <span className="text-[#49332C]/85 font-medium">{feature}</span>
                        </div>
                      ))}
                    </div>

                    {/* Footer Actions */}
                    <div className="pt-3 border-t border-[#EDE2CF] flex items-center justify-between">
                      <Link
                        to={`/subscriptions/plans/${plan._id}/edit`}
                        className="text-xs font-bold text-[#652D27] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        Edit Plan Details <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
