import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '../../store/authStore';
import ClosingReceiptView from '../../printer/ClosingReceiptView';
import { Lock, Calculator, AlertCircle, Printer, Download, Users, Banknote, CalendarDays, FileText, CheckCircle2, RefreshCw } from 'lucide-react';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';
import { exportToCSV } from '../../utils/exportUtils';

export default function ClosingDashboard() {
  const { user, logout } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'Shift' | 'Day' | 'Counters') || 'Shift';
  const setActiveTab = (tab: 'Shift' | 'Day' | 'Counters') => setSearchParams({ tab });

  const [openingBalance, setOpeningBalance] = useState<string>('0');
  const [physicalCashInput, setPhysicalCashInput] = useState<string>('');
  const [isGenerated, setIsGenerated] = useState(false);
  const [closingData, setClosingData] = useState<any>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [counters, setCounters] = useState<any[]>([]);
  const [liveSummary, setLiveSummary] = useState<any>({
    cashCollection: 0,
    onlineCollection: 0,
    totalRevenue: 0,
    donationTotal: 0,
    ticketCount: 0,
    ladduQuantity: 0,
    ladduRevenue: 0,
  });

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const [sumRes, shiftsRes] = await Promise.all([
        api.get('/transactions/summary'),
        api.get('/shifts/daily-summary').catch(() => ({ data: { success: false, data: [] } })),
      ]);
      if (sumRes.data?.success) setLiveSummary(sumRes.data.data);
      if (shiftsRes.data?.success) setCounters(shiftsRes.data.data || []);
    } catch (e) {
      console.warn('Could not fetch closing summary:', e);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useRealtimeSync(fetchSummary, ['transactions', 'tickets', 'donations', 'shifts', 'sync']);

  const systemCash = liveSummary.cashCollection || 0;
  const totalOnline = liveSummary.onlineCollection || 0;
  const totalRevenue = liveSummary.totalRevenue || 0;

  const openingBal = parseFloat(openingBalance) || 0;
  const physicalCash = parseFloat(physicalCashInput) || 0;
  const expectedCash = openingBal + systemCash;
  const discrepancy = physicalCash - expectedCash;

  const handleGenerate = () => {
    if (physicalCashInput === '') {
      alert('Please enter physical cash count.');
      return;
    }
    setClosingData({
      id: `CLS-${Date.now().toString().slice(-6)}`,
      timestamp: new Date().toLocaleString(),
      systemCash,
      physicalCash,
      discrepancy,
      totalOnline,
      totalRevenue,
      openingBalance: openingBal,
      expectedCash,
      totalTickets: liveSummary.ticketCount || 0,
    });
    setIsGenerated(true);
  };

  const handleDownload = () => {
    exportToCSV(`closing-report-${new Date().toISOString().slice(0, 10)}`, [
      {
        Tab: activeTab,
        OpeningBalance: openingBal,
        SystemCash: systemCash,
        ExpectedCash: expectedCash,
        PhysicalCash: physicalCash,
        Discrepancy: discrepancy,
        OnlineCollection: totalOnline,
        TotalRevenue: totalRevenue,
        TicketCount: liveSummary.ticketCount || 0,
      },
    ]);
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-8rem)] animate-in fade-in duration-300">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#49332C]">Daily Closing & Cash Management</h2>
          <p className="text-xs text-[#49332C]/70">Live expected cash & online collection math synced via Socket</p>
        </div>
        <button
          type="button"
          onClick={fetchSummary}
          className="px-3 py-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#C69A45] ${summaryLoading ? 'animate-spin' : ''}`} /> Refresh Math
        </button>
      </div>

      <div className="mb-4 flex overflow-x-auto space-x-2 border-b border-[#EDE2CF]">
        <button
          onClick={() => setActiveTab('Shift')}
          className={`flex items-center px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${activeTab === 'Shift' ? 'border-[#652D27] text-[#652D27]' : 'border-transparent text-[#49332C]/65'}`}
        >
          <Lock className="w-4 h-4 mr-1.5" /> Shift Closing
        </button>
        <button
          onClick={() => setActiveTab('Day')}
          className={`flex items-center px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${activeTab === 'Day' ? 'border-[#652D27] text-[#652D27]' : 'border-transparent text-[#49332C]/65'}`}
        >
          <CalendarDays className="w-4 h-4 mr-1.5" /> End of Day Closing
        </button>
        <button
          onClick={() => setActiveTab('Counters')}
          className={`flex items-center px-4 py-2.5 text-xs font-bold border-b-2 transition-colors ${activeTab === 'Counters' ? 'border-[#652D27] text-[#652D27]' : 'border-transparent text-[#49332C]/65'}`}
        >
          <Users className="w-4 h-4 mr-1.5" /> Counter Collections
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pb-8">
        {activeTab === 'Counters' ? (
          <div className="bg-[#FFFFFF] rounded-xl shadow-xs border border-[#EDE2CF] p-5">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-bold text-[#49332C]">Today's Recorded Shifts</h3>
              <button onClick={fetchSummary} className="text-[#652D27] text-xs font-bold hover:underline cursor-pointer">
                Refresh
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-[#FAF7EF] text-[#652D27] font-bold uppercase border-b border-[#EDE2CF]">
                  <tr>
                    <th className="px-4 py-2.5">Staff</th>
                    <th className="px-4 py-2.5 text-right">Opening</th>
                    <th className="px-4 py-2.5 text-right">Cash Sales</th>
                    <th className="px-4 py-2.5 text-right">Online Sales</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/70">
                  {counters.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-[#49332C]/65">
                        No shift records found for today.
                      </td>
                    </tr>
                  ) : (
                    counters.map((c: any) => (
                      <tr key={c._id} className="hover:bg-[#FAF7EF]/60">
                        <td className="px-4 py-2.5 font-bold text-[#49332C]">
                          {c.userId ? `${c.userId.firstName || ''} ${c.userId.lastName || ''}`.trim() : 'Counter Staff'}
                        </td>
                        <td className="px-4 py-2.5 text-right">₹{(c.openingBalance || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">₹{(c.systemCashSales || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">₹{(c.systemOnlineSales || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5">
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                            {c.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#FFFFFF] rounded-2xl shadow-xs border border-[#EDE2CF] overflow-hidden h-fit">
              <div className="px-5 py-3.5 bg-[#FAF7EF] border-b border-[#EDE2CF]">
                <h3 className="font-bold text-sm text-[#49332C] flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-[#C69A45]" /> System Collection Summary
                </h3>
              </div>
              <div className="p-5 space-y-3 text-sm">
                <div className="flex justify-between items-center p-2.5">
                  <span className="text-[#49332C]/80 font-medium">Opening Balance (Float)</span>
                  <input
                    type="number"
                    value={openingBalance}
                    onChange={(e) => setOpeningBalance(e.target.value)}
                    className="w-32 px-3 py-1 text-right font-bold bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg outline-none focus:border-[#652D27]"
                  />
                </div>
                <div className="flex justify-between items-center p-2.5 bg-[#FAF7EF] rounded-lg">
                  <span className="text-[#49332C] font-medium flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-[#652D27]" /> Total Cash Sales
                  </span>
                  <span className="font-bold text-[#49332C]">+ ₹{systemCash.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center p-2.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg">
                  <span className="text-[#652D27] font-semibold flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Expected Cash in Drawer
                  </span>
                  <span className="text-lg font-black text-[#652D27]">₹{expectedCash.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center p-2.5">
                  <span className="text-[#49332C]/80 font-medium">Total Online / UPI</span>
                  <span className="font-bold text-[#49332C]">₹{totalOnline.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center p-4 bg-[#652D27] rounded-xl text-[#FAF7EF] mt-3">
                  <span className="font-bold">{activeTab} Total Revenue</span>
                  <span className="text-xl font-black text-[#C69A45]">₹{totalRevenue.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <div className="bg-[#FFFFFF] rounded-2xl shadow-xs border border-[#EDE2CF] overflow-hidden h-fit flex flex-col">
              <div className="px-5 py-3.5 bg-[#FAF7EF] border-b border-[#EDE2CF]">
                <h3 className="font-bold text-sm text-[#49332C] flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#C69A45]" /> Cash Reconciliation
                </h3>
              </div>

              <div className="p-5 flex-1 flex flex-col space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#652D27] mb-2">Physical Cash Counted (₹)</label>
                  <input
                    type="number"
                    value={physicalCashInput}
                    onChange={(e) => setPhysicalCashInput(e.target.value)}
                    disabled={isGenerated}
                    className="w-full text-center text-4xl font-black rounded-xl border-2 border-[#EDE2CF] py-6 bg-[#FAF7EF] text-[#49332C] outline-none focus:border-[#652D27]"
                    placeholder="0"
                  />
                </div>

                {physicalCashInput !== '' && (
                  <div className={`p-4 rounded-xl border flex items-center gap-3 ${discrepancy === 0 ? 'bg-[#FAF7EF] border-[#C69A45] text-[#652D27]' : 'bg-red-50 border-red-200 text-red-800'}`}>
                    {discrepancy === 0 ? <CheckCircle2 className="h-6 w-6" /> : <AlertCircle className="h-6 w-6" />}
                    <div>
                      <p className="font-bold text-base">
                        {discrepancy === 0 ? 'Cash Matches Expected' : `Adjustment Needed: ₹${Math.abs(discrepancy).toLocaleString('en-IN')}`}
                      </p>
                      <p className="text-xs opacity-80">
                        {discrepancy < 0 ? `Shortage of ₹${Math.abs(discrepancy)}` : discrepancy > 0 ? `Excess of ₹${discrepancy}` : 'Balanced! Ready to close.'}
                      </p>
                    </div>
                  </div>
                )}

                {!isGenerated ? (
                  <button
                    onClick={handleGenerate}
                    disabled={physicalCashInput === ''}
                    className="w-full py-3 rounded-xl bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold text-sm disabled:opacity-50 cursor-pointer"
                  >
                    Generate Closing Report & Lock
                  </button>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        onClick={() => window.print()}
                        className="py-2.5 px-4 bg-[#652D27] text-[#FAF7EF] font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Printer className="h-4 w-4" /> Print Summary
                      </button>
                      <button
                        onClick={handleDownload}
                        className="py-2.5 px-4 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] font-bold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Download className="h-4 w-4" /> Export CSV
                      </button>
                    </div>
                    {user?.role === 'Counter' && (
                      <button
                        onClick={logout}
                        className="w-full py-2.5 bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-xs cursor-pointer"
                      >
                        Lock & Sign Out
                      </button>
                    )}
                  </div>
                )}

                {closingData && <ClosingReceiptView closingData={closingData} type={activeTab} />}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
