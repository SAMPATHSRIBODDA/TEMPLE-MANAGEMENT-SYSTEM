import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, AlertTriangle, CheckCircle2, ShieldAlert, Loader2 } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const ManageSubscription = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: subs = [], isLoading: isLoadingSubs } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      const res = await api.get('/subscriptions');
      return res.data.data || [];
    },
  });

  const { data: plans = [] } = useQuery({
    queryKey: ['subscription-plans'],
    queryFn: async () => {
      const res = await api.get('/subscriptions/plans');
      return res.data.data || [];
    },
  });

  const sub = subs.find((s: any) => s._id === id || s.templeId?._id === id);

  const updateSubMutation = useMutation({
    mutationFn: async (payload: any) => {
      await api.put(`/subscriptions/${sub._id}`, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] });
    },
  });

  if (isLoadingSubs) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#652D27]" size={32} />
      </div>
    );
  }

  if (!sub) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold text-[#49332C] mb-2">License Not Found</h2>
        <p className="text-[#49332C]/70 mb-6">Could not locate subscription data in MongoDB for this temple.</p>
        <button onClick={() => navigate('/subscriptions')} className="px-5 py-2.5 bg-[#652D27] text-[#FAF7EF] rounded-xl font-medium cursor-pointer">
          Go Back
        </button>
      </div>
    );
  }

  const remainingDays = sub.expiryDate
    ? Math.ceil((new Date(sub.expiryDate).getTime() - Date.now()) / (1000 * 3600 * 24))
    : 0;

  const extendDays = (days: number, nextStatus?: string) => {
    const base = sub.expiryDate && new Date(sub.expiryDate).getTime() > Date.now()
      ? new Date(sub.expiryDate).getTime()
      : Date.now();
    const expiryDate = new Date(base + days * 86400000).toISOString();
    updateSubMutation.mutate({
      expiryDate,
      ...(nextStatus ? { status: nextStatus, paymentStatus: 'Paid' } : {}),
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12 max-w-5xl">
      <div className="flex items-center gap-4 mb-2">
        <Link to="/subscriptions" className="p-2 -ml-2 rounded-lg text-[#49332C]/70 hover:text-[#652D27] hover:bg-[#FAF7EF]">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-2xl font-bold text-[#49332C] tracking-tight">
              Manage License: {sub.templeId?.name || 'Temple'}
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider border bg-[#FAF7EF] text-[#652D27] border-[#C69A45]/40">
              {sub.status}
            </span>
          </div>
          <p className="text-[#49332C]/65 text-sm">Subscription ID: {sub._id}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-[#49332C] mb-6">Current Plan Overview</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-sm font-medium text-[#49332C]/65 mb-1">Plan Tier</p>
                <p className="text-lg font-bold text-[#49332C]">{sub.planId?.name || 'Custom'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#49332C]/65 mb-1">Billing Cycle</p>
                <p className="text-lg font-bold text-[#49332C]">{sub.billingCycle}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#49332C]/65 mb-1">Amount</p>
                <p className="text-lg font-bold text-[#49332C]">₹{(sub.amount || 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-[#49332C]/65 mb-1">Payment Status</p>
                <div className="flex items-center gap-1.5 mt-1">
                  {sub.paymentStatus === 'Paid' ? (
                    <CheckCircle2 size={16} className="text-[#652D27]" />
                  ) : (
                    <AlertTriangle size={16} className="text-[#C69A45]" />
                  )}
                  <span className="text-sm font-semibold text-[#49332C]">{sub.paymentStatus}</span>
                </div>
              </div>
            </div>

            <div className="mt-8 p-4 bg-[#FAF7EF] rounded-xl border border-[#EDE2CF] flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#49332C] mb-1">License Validity</p>
                <p className="text-xs text-[#49332C]/65">
                  {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : '—'} —{' '}
                  {sub.expiryDate ? new Date(sub.expiryDate).toLocaleDateString() : '—'}
                </p>
              </div>
              <div className="text-right">
                <p className={`text-xl font-bold ${remainingDays > 14 ? 'text-[#49332C]' : 'text-red-700'}`}>
                  {remainingDays}
                </p>
                <p className="text-xs font-medium text-[#49332C]/65 uppercase tracking-wider">Days Remaining</p>
              </div>
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6">
            <h3 className="text-lg font-bold text-[#49332C] mb-6">Switch Plan</h3>
            <div className="space-y-4">
              {plans.length === 0 ? (
                <p className="text-sm text-[#49332C]/65">No plans found.</p>
              ) : (
                plans.map((p: any) => {
                  const isCurrent = p._id === sub.planId?._id;
                  return (
                    <div
                      key={p._id}
                      className={`flex items-center justify-between p-4 rounded-xl border ${
                        isCurrent ? 'border-[#652D27] bg-[#FAF7EF]' : 'border-[#EDE2CF]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-[#49332C]">{p.name}</span>
                          {isCurrent && (
                            <span className="text-[10px] font-bold uppercase bg-[#652D27] text-[#FAF7EF] px-2 py-0.5 rounded-full">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#49332C]/65">{p.description}</p>
                      </div>
                      <div className="text-right flex items-center gap-4">
                        <div>
                          <span className="font-bold text-[#49332C]">₹{(p.monthlyPrice || 0).toLocaleString()}</span>
                          <span className="text-xs text-[#49332C]/65">/mo</span>
                        </div>
                        {!isCurrent && (
                          <button
                            disabled={updateSubMutation.isPending}
                            onClick={() =>
                              updateSubMutation.mutate({
                                planId: p._id,
                                amount: sub.billingCycle === 'Yearly' ? (p.yearlyPrice ?? p.monthlyPrice * 10) : p.monthlyPrice,
                              })
                            }
                            className="px-3 py-1.5 bg-[#652D27] text-[#FAF7EF] text-xs font-semibold rounded-lg hover:bg-[#49332C] cursor-pointer"
                          >
                            Select
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6">
            <h3 className="text-base font-bold text-[#49332C] mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button
                disabled={updateSubMutation.isPending}
                onClick={() => extendDays(30, 'Active')}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-[#EDE2CF] hover:bg-[#FAF7EF] transition-colors text-left cursor-pointer"
              >
                <RefreshCw size={18} className="text-[#652D27]" />
                <div>
                  <p className="text-sm font-semibold text-[#49332C]">Renew (+30 Days)</p>
                  <p className="text-xs text-[#49332C]/65">Activate and extend validity</p>
                </div>
              </button>

              <button
                disabled={updateSubMutation.isPending}
                onClick={() => extendDays(14, 'Trial')}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-[#EDE2CF] hover:bg-[#FAF7EF] transition-colors text-left cursor-pointer"
              >
                <AlertTriangle size={18} className="text-[#C69A45]" />
                <div>
                  <p className="text-sm font-semibold text-[#49332C]">Extend Trial (+14 Days)</p>
                  <p className="text-xs text-[#49332C]/65">Add 14 days to trial period</p>
                </div>
              </button>

              <button
                disabled={updateSubMutation.isPending}
                onClick={() => updateSubMutation.mutate({ status: 'Cancelled' })}
                className="w-full flex items-center gap-3 p-3 rounded-xl border border-red-200 hover:bg-red-50 transition-colors text-left cursor-pointer"
              >
                <ShieldAlert size={18} className="text-red-700" />
                <div>
                  <p className="text-sm font-semibold text-red-700">Cancel License</p>
                  <p className="text-xs text-red-700/70">Revoke active subscription access</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
