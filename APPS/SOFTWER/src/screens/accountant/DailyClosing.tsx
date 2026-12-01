import React, { useState, useEffect, useCallback } from 'react';
import { Lock, FileText, CheckCircle, Calculator, Info, RefreshCw, HandCoins, History, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export default function ShiftManagement() {
  const logout = useAuthStore((state) => state.logout);
  const user = useAuthStore((state) => state.user);
  const isAccountantOrAdmin = ['Accountant', 'Temple Admin', 'Super Admin'].includes(user?.role?.name || '');

  const [activeTab, setActiveTab] = useState<'current' | 'history'>('current');
  const [shift, setShift] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [openingBalanceInput, setOpeningBalanceInput] = useState('');
  const [physicalCashCounted, setPhysicalCashCounted] = useState('');
  const [discrepancyReason, setDiscrepancyReason] = useState('');
  const [isClosing, setIsClosing] = useState(false);

  // Settlement history state
  const [settlementHistory, setSettlementHistory] = useState<any[]>([]);
  const [isSettlingId, setIsSettlingId] = useState<string | null>(null);

  // Unclosed previous shifts check
  const [unclosedShifts, setUnclosedShifts] = useState<any[]>([]);
  const [isClosingForgottenId, setIsClosingForgottenId] = useState<string | null>(null);

  const fetchCurrentShift = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/shifts/current');
      if (res.data.success) {
        setShift(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch shift:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchSettlementHistory = useCallback(async () => {
    try {
      const res = await api.get('/shifts/settlement-history');
      if (res.data.success && Array.isArray(res.data.data)) {
        setSettlementHistory(res.data.data);
      }
    } catch (err) {
      console.error('Failed to fetch settlement history:', err);
    }
  }, []);

  const fetchUnclosedShifts = useCallback(async () => {
    try {
      const res = await api.get('/shifts/unclosed-check');
      if (res.data?.success && res.data?.hasUnclosed) {
        setUnclosedShifts(res.data.data);
      } else {
        setUnclosedShifts([]);
      }
    } catch (err) {
      console.warn('Failed to check unclosed shifts:', err);
    }
  }, []);

  useEffect(() => {
    fetchCurrentShift();
    fetchUnclosedShifts();
    if (isAccountantOrAdmin) {
      fetchSettlementHistory();
    }
  }, [fetchCurrentShift, fetchUnclosedShifts, fetchSettlementHistory, isAccountantOrAdmin]);

  useRealtimeSync(
    () => {
      fetchCurrentShift();
      fetchUnclosedShifts();
      if (isAccountantOrAdmin) fetchSettlementHistory();
    },
    ['shifts', 'transactions', 'tickets', 'donations']
  );

  const handleOpenShift = async () => {
    try {
      const res = await api.post('/shifts/open', { openingBalance: Number(openingBalanceInput) || 0 });
      if (res.data.success) {
        fetchCurrentShift();
        fetchUnclosedShifts();
        window.dispatchEvent(new Event('shiftUpdated'));
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to open shift');
    }
  };

  const handleForceCloseShift = async (shiftId: string) => {
    setIsClosingForgottenId(shiftId);
    try {
      const res = await api.post(`/shifts/${shiftId}/force-close`, {
        notes: 'Closed and reconciled before starting new day operations',
      });
      if (res.data?.success) {
        alert('Previous day shift closed and settled successfully.');
        fetchUnclosedShifts();
        fetchCurrentShift();
        if (isAccountantOrAdmin) fetchSettlementHistory();
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to close previous day shift');
    } finally {
      setIsClosingForgottenId(null);
    }
  };

  const handleCloseShift = async () => {
    if (!physicalCashCounted) return;
    
    const physical = Number(physicalCashCounted);
    const expected = (shift.expectedCash || 0);
    
    if (physical !== expected && !discrepancyReason) {
      alert('Please provide a reason for the cash discrepancy before closing.');
      return;
    }

    setIsClosing(true);
    try {
      const res = await api.post('/shifts/close', { 
        physicalCashCounted: physical,
        discrepancyReason
      });
      if (res.data.success) {
        setShift(res.data.data);
        window.dispatchEvent(new Event('shiftUpdated'));
        alert('Shift submitted for verification and cash settlement. You will now be logged out.');
        logout();
      }
    } catch (err) {
      console.error('Failed to close shift:', err);
    } finally {
      setIsClosing(false);
    }
  };

  const handleVerifyAndSettle = async (shiftId: string) => {
    setIsSettlingId(shiftId);
    try {
      const res = await api.post(`/shifts/${shiftId}/verify`);
      if (res.data.success) {
        alert('Cash handover accepted and settled successfully.');
        fetchSettlementHistory();
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to settle shift.');
    } finally {
      setIsSettlingId(null);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
  }

  return (
    <div className="max-w-6xl mx-auto h-full flex flex-col animate-in fade-in space-y-4">
      {/* Top Header & Tab Selector */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#EDE2CF]">
        <div>
          <h2 className="text-xl font-bold text-[#49332C]">Counter Shift & Settlement Management</h2>
          <p className="text-xs text-[#49332C]/70">Daily terminal shift settlement, drawer cash balancing, and handover to Accountant/Admin.</p>
        </div>

        {isAccountantOrAdmin && (
          <div className="inline-flex rounded-lg border border-[#EDE2CF] p-0.5 bg-[#FAF7EF] text-xs font-semibold">
            <button
              onClick={() => setActiveTab('current')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'current' ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs' : 'text-[#49332C]/70'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" /> Active Shift
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'history' ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs' : 'text-[#49332C]/70'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Settlement & Handover History
            </button>
          </div>
        )}
      </div>

      {/* UNCLOSED PREVIOUS SHIFT WARNING ALERT */}
      {unclosedShifts.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 sm:p-5 shadow-xs animate-in fade-in space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-100 text-amber-900 rounded-xl">
                <AlertTriangle className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <h3 className="font-bold text-[#652D27] text-sm sm:text-base">
                  ⚠️ Previous Date Counter Shift Unclosed Alert!
                </h3>
                <p className="text-xs text-[#49332C]/80 mt-0.5">
                  An unclosed counter shift from a previous date was detected. Before beginning today, please reconcile and close the previous shift.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
            {unclosedShifts.map((us) => (
              <div key={us._id} className="bg-white p-3.5 rounded-xl border border-amber-200 shadow-xs flex flex-col justify-between gap-3">
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-[#652D27]">Shift Date: {us.shiftDate}</span>
                    <span className="text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full text-[10px]">Unclosed Shift</span>
                  </div>
                  <div className="text-[#49332C]/80">Cashier on Duty: <span className="font-bold text-[#49332C]">{us.staffName}</span></div>
                  <div className="flex justify-between items-center pt-1 border-t border-amber-100">
                    <span className="text-[#49332C]/70">Cash Sales: <b className="text-emerald-700">₹{us.systemCashSales?.toLocaleString()}</b></span>
                    <span className="text-[#49332C]/70">Online: <b className="text-blue-700">₹{us.systemOnlineSales?.toLocaleString()}</b></span>
                  </div>
                  <div className="text-right font-bold text-sm text-[#652D27]">
                    Total Collected: ₹{us.totalRevenue?.toLocaleString()}
                  </div>
                </div>

                <button
                  onClick={() => handleForceCloseShift(us._id)}
                  disabled={isClosingForgottenId === us._id}
                  className="w-full py-2 bg-amber-700 hover:bg-amber-800 text-white font-bold rounded-lg text-xs cursor-pointer shadow-xs disabled:opacity-50"
                >
                  {isClosingForgottenId === us._id ? 'Closing Shift...' : 'Reconcile & Close This Shift'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'history' && isAccountantOrAdmin ? (
        /* Settlement & Handover History View for Accountant & Admin */
        <div className="bg-white rounded-xl border border-[#EDE2CF] p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-[#49332C] text-base">Cash Handover & Settlement Register</h3>
              <p className="text-xs text-[#49332C]/70">Audit cash amounts collected by counter cashiers and accept handover into treasury.</p>
            </div>
            <button
              onClick={fetchSettlementHistory}
              className="px-3 py-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#C69A45]" /> Refresh Register
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
              <thead className="bg-[#FAF7EF]">
                <tr>
                  <th className="px-3.5 py-2.5 text-left font-bold text-[#652D27]">Date & Time</th>
                  <th className="px-3.5 py-2.5 text-left font-bold text-[#652D27]">Counter Cashier</th>
                  <th className="px-3.5 py-2.5 text-right font-bold text-[#652D27]">Opening Float</th>
                  <th className="px-3.5 py-2.5 text-right font-bold text-[#652D27]">Cash Sales</th>
                  <th className="px-3.5 py-2.5 text-right font-bold text-[#652D27]">Online Sales</th>
                  <th className="px-3.5 py-2.5 text-right font-bold text-[#652D27]">Counted Cash</th>
                  <th className="px-3.5 py-2.5 text-center font-bold text-[#652D27]">Status</th>
                  <th className="px-3.5 py-2.5 text-right font-bold text-[#652D27]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/60 bg-white">
                {settlementHistory.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#49332C]/60">
                      No shift settlement records found.
                    </td>
                  </tr>
                ) : (
                  settlementHistory.map((s) => (
                    <tr key={s._id} className="hover:bg-[#FAF7EF]/60">
                      <td className="px-3.5 py-2.5 whitespace-nowrap">
                        <div className="font-semibold text-[#49332C]">
                          {new Date(s.startTime).toLocaleDateString()}
                        </div>
                        <div className="text-[10px] text-[#49332C]/60">
                          {new Date(s.startTime).toLocaleTimeString()} - {s.endTime ? new Date(s.endTime).toLocaleTimeString() : 'Active'}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-semibold text-[#49332C]">
                        {s.userId?.firstName} {s.userId?.lastName || ''}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono">₹{s.openingBalance?.toLocaleString()}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-emerald-700 font-semibold">₹{s.systemCashSales?.toLocaleString()}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono text-blue-700 font-semibold">₹{s.systemOnlineSales?.toLocaleString()}</td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-bold text-[#652D27]">₹{s.physicalCashCounted?.toLocaleString()}</td>
                      <td className="px-3.5 py-2.5 text-center">
                        {s.isSettled || s.status === 'Verified' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            ✓ Settled to {s.settledToName || 'Accountant'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            ⏳ Pending Verification
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        {!s.isSettled && s.status !== 'Verified' && (
                          <button
                            onClick={() => handleVerifyAndSettle(s._id)}
                            disabled={isSettlingId === s._id}
                            className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-[11px] font-bold cursor-pointer"
                          >
                            {isSettlingId === s._id ? 'Settling...' : 'Accept & Settle'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Active Counter Shift Section */
        <div>
          {shift && shift.status === 'Pending Verification' ? (
            <div className="flex flex-col items-center justify-center p-8 bg-white rounded-2xl border border-[#EDE2CF] max-w-md mx-auto text-center shadow-xs">
              <div className="w-14 h-14 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-[#49332C] mb-1">Shift Submitted for Handover</h2>
              <p className="text-xs text-[#49332C]/70 mb-6">
                Your cash count has been recorded. The Accountant will verify and accept the cash into treasury.
              </p>
              <button
                onClick={logout}
                className="w-full py-3 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-xs cursor-pointer shadow-xs"
              >
                Log Out Terminal
              </button>
            </div>
          ) : !shift || shift.status === 'Closed' || shift.status === 'Verified' ? (
            /* Open Counter Terminal - No Forced Amount Required */
            <div className="flex flex-col items-center justify-center p-8 bg-white rounded-2xl border border-[#EDE2CF] max-w-md mx-auto text-center shadow-xs">
              <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-[#49332C] mb-1">Start Counter Terminal for Today</h2>
              <p className="text-xs text-[#49332C]/70 mb-6">
                Ready to issue Darshan passes, register poojas, and record donations. Click below to begin operations.
              </p>

              <button
                onClick={handleOpenShift}
                className="w-full py-3.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-sm shadow-xs cursor-pointer flex items-center justify-center gap-2"
              >
                <Calculator className="w-4 h-4 text-[#C69A45]" /> Open Counter Terminal (Start Shift)
              </button>

              <div className="mt-4 pt-3 border-t border-[#EDE2CF]/60 text-left w-full">
                <details className="text-xs text-[#49332C]/70 cursor-pointer">
                  <summary className="font-semibold text-[#652D27] hover:underline">
                    Optional: Specify initial physical drawer cash float
                  </summary>
                  <div className="mt-2">
                    <input
                      type="number"
                      value={openingBalanceInput}
                      onChange={(e) => setOpeningBalanceInput(e.target.value)}
                      placeholder="Enter float amount (₹), default is 0"
                      className="w-full p-2.5 text-xs border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] outline-none"
                    />
                  </div>
                </details>
              </div>
            </div>
          ) : (
            /* Shift is Open */
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Side: System Summary */}
              <div className="bg-white rounded-2xl border border-[#EDE2CF] overflow-hidden shadow-xs flex flex-col">
                <div className="px-5 py-3.5 border-b border-[#EDE2CF] bg-[#FAF7EF] flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[#652D27]" />
                  <h3 className="font-bold text-[#49332C] text-sm">Active Terminal Sales Telemetry</h3>
                </div>

                <div className="p-5 space-y-4 flex-1 text-xs">
                  <div className="flex justify-between items-center p-3 bg-[#FAF7EF] rounded-xl border border-[#EDE2CF]">
                    <span className="text-[#49332C]/80 font-medium">Opening Balance (Float)</span>
                    <span className="font-mono font-bold text-base text-[#49332C]">
                      ₹{(shift.openingBalance || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex justify-between items-center px-3">
                    <span className="text-[#49332C]/80 font-medium">Cash Sales Today</span>
                    <span className="font-mono font-bold text-base text-emerald-700">
                      + ₹{(shift.systemCashSales || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="flex justify-between items-center px-3">
                    <span className="text-[#49332C]/80 font-medium">Online / UPI Sales Today</span>
                    <span className="font-mono font-bold text-base text-blue-700">
                      ₹{(shift.systemOnlineSales || 0).toLocaleString()}
                    </span>
                  </div>

                  <div className="border-t border-[#EDE2CF] pt-3 flex justify-between items-center px-3">
                    <span className="font-bold text-[#652D27] text-sm">Expected Drawer Cash:</span>
                    <span className="font-mono font-black text-xl text-[#652D27]">
                      ₹{(shift.expectedCash || 0).toLocaleString()}
                    </span>
                  </div>

                  {/* Category Breakdown */}
                  {shift.categoryBreakdown && Object.keys(shift.categoryBreakdown).length > 0 && (
                    <div className="pt-3 border-t border-[#EDE2CF]">
                      <span className="font-bold text-[#49332C] block mb-2">Category Collections:</span>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(shift.categoryBreakdown).map(([cat, amounts]: [string, any]) => (
                          <div key={cat} className="p-2 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF]">
                            <div className="font-bold text-[#652D27] truncate">{cat}</div>
                            <div className="flex justify-between text-[11px] text-[#49332C]/80 mt-0.5">
                              <span>Cash: ₹{amounts.cash?.toLocaleString()}</span>
                              <span>UPI: ₹{amounts.online?.toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Side: Close Shift Form */}
              <div className="bg-white rounded-2xl border border-[#EDE2CF] overflow-hidden shadow-xs flex flex-col">
                <div className="px-5 py-3.5 border-b border-[#EDE2CF] bg-[#FAF7EF] flex items-center gap-2">
                  <Lock className="w-4 h-4 text-[#652D27]" />
                  <h3 className="font-bold text-[#49332C] text-sm">End of Day Settlement & Drawer Balancing</h3>
                </div>

                <div className="p-5 space-y-4 flex-1 text-xs">
                  <div>
                    <label className="block text-xs font-bold text-[#652D27] mb-1.5">
                      Physical Cash Counted in Drawer (₹) *
                    </label>
                    <input
                      type="number"
                      value={physicalCashCounted}
                      onChange={(e) => setPhysicalCashCounted(e.target.value)}
                      placeholder="Enter actual physical cash in drawer"
                      className="w-full text-base font-bold p-3 border border-[#EDE2CF] rounded-xl bg-[#FAF7EF] text-[#49332C] outline-none"
                    />
                  </div>

                  {physicalCashCounted !== '' && (
                    <div className="p-3 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] space-y-1">
                      <div className="flex justify-between">
                        <span>Expected Cash:</span>
                        <span className="font-mono font-bold">₹{(shift.expectedCash || 0).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Physical Counted:</span>
                        <span className="font-mono font-bold">₹{Number(physicalCashCounted).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-[#EDE2CF] font-bold">
                        <span>Discrepancy:</span>
                        <span className={Number(physicalCashCounted) === (shift.expectedCash || 0) ? 'text-emerald-700' : 'text-red-700'}>
                          {Number(physicalCashCounted) === (shift.expectedCash || 0)
                            ? '✓ Perfect Match (₹0)'
                            : `₹${(Number(physicalCashCounted) - (shift.expectedCash || 0)).toLocaleString()}`}
                        </span>
                      </div>
                    </div>
                  )}

                  {physicalCashCounted !== '' && Number(physicalCashCounted) !== (shift.expectedCash || 0) && (
                    <div>
                      <label className="block text-xs font-bold text-red-700 mb-1">
                        Reason for Cash Discrepancy *
                      </label>
                      <textarea
                        rows={2}
                        value={discrepancyReason}
                        onChange={(e) => setDiscrepancyReason(e.target.value)}
                        placeholder="Explain reason for excess or shortfall in cash drawer..."
                        className="w-full p-2.5 text-xs bg-red-50 border border-red-200 rounded-lg text-red-900 outline-none"
                      />
                    </div>
                  )}

                  <button
                    onClick={handleCloseShift}
                    disabled={!physicalCashCounted || isClosing}
                    className="w-full py-3.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-sm shadow-xs cursor-pointer disabled:opacity-50 mt-4"
                  >
                    {isClosing ? 'Closing & Settling...' : 'Submit & Close Terminal for Today'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
