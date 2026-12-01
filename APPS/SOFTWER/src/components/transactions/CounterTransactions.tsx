import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { Eye, X, Printer, Calendar, Store, User, Phone, IndianRupee } from 'lucide-react';
import Pagination from '../common/Pagination';
import ListToolbar from '../common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useAuthStore } from '../../store/authStore';

interface CounterTransactionsProps {
  dynamicCategories: any[];
}

export default function CounterTransactions({ dynamicCategories }: CounterTransactionsProps) {
  const { user } = useAuthStore();
  const isCounterStaff = user?.role === 'Counter' || user?.backendRole === 'Counter Staff';

  const [activeSection, setActiveSection] = useState('All');
  const [period, setPeriod] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('today');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [sectionTotals, setSectionTotals] = useState({ cash: 0, online: 0, refunded: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedCounter, setSelectedCounter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  const [counters, setCounters] = useState<any[]>([]);
  const [selectedTxn, setSelectedTxn] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  const tabs = [
    { id: 'All', label: 'All Transactions' },
    { id: 'Laddu Sales', label: 'Laddu Prasadam' },
    { id: 'Poojas', label: 'Poojas' },
    { id: 'Donations', label: 'Donations' },
    ...dynamicCategories.map((c) => ({ id: c.name, label: c.name })),
  ];

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(currentPage),
        limit: String(itemsPerPage),
        section: activeSection,
      };

      if (isCounterStaff) {
        // Counter staff can only see their current shift / today
        params.period = 'day';
      } else {
        if (period === 'today') {
          params.period = 'day';
        } else if (period === 'yesterday') {
          const y = new Date();
          y.setDate(y.getDate() - 1);
          params.date = y.toISOString().split('T')[0];
        } else if (period === 'week') {
          params.period = 'week';
        } else if (period === 'month') {
          params.period = 'month';
        } else if (period === 'custom' && startDate) {
          params.startDate = startDate;
          if (endDate) params.endDate = endDate;
        }
      }

      if (selectedCounter !== 'All') params.counterId = selectedCounter;

      const res = await api.get('/transactions', { params });
      if (res.data.success) {
        const rows = Array.isArray(res.data.data) ? res.data.data : [];
        setTransactions(rows);
        setTotal(res.data.total ?? rows.length);
        if (res.data.sectionTotals) {
          setSectionTotals(res.data.sectionTotals);
        } else {
          const cash = rows.filter((r: any) => r.paymentMethod === 'Cash').reduce((s: number, r: any) => s + (Number(r.totalAmount) || 0), 0);
          const online = rows.filter((r: any) => r.paymentMethod !== 'Cash').reduce((s: number, r: any) => s + (Number(r.totalAmount) || 0), 0);
          setSectionTotals({ cash, online, refunded: 0, total: cash + online });
        }
      }
    } catch (err) {
      console.error('Failed to fetch counter transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeSection, currentPage, itemsPerPage, period, startDate, endDate, selectedCounter, isCounterStaff]);

  useEffect(() => {
    api
      .get('/staff')
      .then((res) => {
        if (res.data.success && Array.isArray(res.data.data)) setCounters(res.data.data);
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useRealtimeSync(fetchTransactions, ['transactions', 'tickets', 'donations', 'shifts', 'sync']);

  const filteredTransactions = useMemo(
    () =>
      smartFilterAndSort(transactions, deferredSearch, (t) => [
        t.receiptNumber,
        t.paymentMethod,
        t.totalAmount,
        t.counterName,
        t.issuedToName,
        t.issuedToPhone,
        t.issuedBy?.firstName,
        t.issuedBy?.lastName,
        ...(t.items || []).map((i: any) => `${i.description || ''} ${i.categoryName || ''} ${i.itemType || ''}`),
      ]),
    [transactions, deferredSearch]
  );

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300 gap-3">
      {/* Dynamic Section Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#FFFFFF] dark:bg-[#361E1A] p-2.5 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveSection(tab.id);
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              activeSection === tab.id
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                : 'bg-[#FAF7EF] text-[#49332C] hover:border-[#C69A45] border border-[#EDE2CF]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Period Filter Selector (for Admin & Accountant) */}
      {!isCounterStaff && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFFFF] dark:bg-[#361E1A] px-4 py-2.5 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11px] font-bold text-[#49332C]/70 uppercase mr-1">Period:</span>
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: 'week', label: 'This Week' },
              { id: 'month', label: 'This Month' },
              { id: 'custom', label: 'Custom Range' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setPeriod(p.id as any);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  period === p.id
                    ? 'bg-[#652D27] text-white shadow-xs'
                    : 'bg-[#FAF7EF] text-[#49332C] hover:bg-[#EDE2CF]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {period === 'custom' && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={startDate}
                onChange={(e) => { setStartDate(e.target.value); setCurrentPage(1); }}
                className="h-8 text-xs border border-[#EDE2CF] rounded-lg px-2 bg-white"
              />
              <span className="text-xs text-gray-500">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => { setEndDate(e.target.value); setCurrentPage(1); }}
                className="h-8 text-xs border border-[#EDE2CF] rounded-lg px-2 bg-white"
              />
            </div>
          )}
        </div>
      )}

      {/* Live Financial Totals for Active Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3 rounded-xl border border-[#EDE2CF] border-t-2 border-t-[#652D27]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#49332C]/70">
            Cash Collection ({activeSection})
          </span>
          <h4 className="text-lg font-black text-[#652D27] mt-0.5">
            ₹{sectionTotals.cash.toLocaleString('en-IN')}
          </h4>
        </div>
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] p-3 rounded-xl border border-[#EDE2CF] border-t-2 border-t-[#C69A45]">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#49332C]/70">
            Online / UPI Collection ({activeSection})
          </span>
          <h4 className="text-lg font-black text-[#C69A45] mt-0.5">
            ₹{sectionTotals.online.toLocaleString('en-IN')}
          </h4>
        </div>
        <div className="bg-[#652D27] p-3 rounded-xl text-[#FAF7EF] border border-[#C69A45]/30">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#C69A45]">
            Net Realized Total
          </span>
          <h4 className="text-lg font-black mt-0.5">
            ₹{sectionTotals.total.toLocaleString('en-IN')}
          </h4>
        </div>
      </div>

      {/* Main Transactions Table Container */}
      <div className="flex-1 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/25 rounded-xl shadow-xs flex flex-col overflow-hidden min-h-[350px]">
        <ListToolbar
          searchQuery={searchTerm}
          onSearchChange={(v) => { setSearchTerm(v); setCurrentPage(1); }}
          placeholder="Search receipt #, devotee name, phone, item, counter..."
          onRefresh={fetchTransactions}
          isLoading={isLoading}
          totalCount={total}
          filteredCount={deferredSearch ? filteredTransactions.length : total}
        >
          {!isCounterStaff && (
            <select
              value={selectedCounter}
              onChange={(e) => {
                setSelectedCounter(e.target.value);
                setCurrentPage(1);
              }}
              className="h-8 text-xs border border-[#EDE2CF] rounded-lg px-2.5 bg-[#FFFFFF] text-[#49332C] outline-none focus:border-[#652D27]"
            >
              <option value="All">All Counters & Terminals</option>
              {counters.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.firstName} {c.lastName} ({c.role?.name || 'Staff'})
                </option>
              ))}
            </select>
          )}
        </ListToolbar>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs min-w-[850px]">
            <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] sticky top-0 z-10">
              <tr>
                {['Receipt #', 'Date & Time', 'Counter / Terminal', 'Devotee / Customer', 'Item Breakdown', 'Mode', 'Total', 'Actions'].map((h) => (
                  <th key={h} className="px-3.5 py-2.5 text-left text-[11px] font-bold text-[#652D27] dark:text-[#C69A45] uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70 dark:divide-[#C69A45]/20">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-3.5 py-2.5">
                      <div className="h-4 bg-[#EDE2CF]/60 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#49332C]/60">
                    No transactions found for the selected period.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => {
                  const devoteeDisplay = t.issuedToName || t.customerName || (t.devoteeId?.firstName ? `${t.devoteeId.firstName} ${t.devoteeId.lastName || ''}`.trim() : '');
                  const phoneDisplay = t.issuedToPhone || t.customerPhone || t.devoteeId?.phoneNumber || '';
                  const counterDisplay = t.counterName || (t.issuedBy ? `${t.issuedBy.firstName} ${t.issuedBy.lastName || ''}`.trim() : 'POS Terminal');

                  return (
                    <tr key={t._id} className="hover:bg-[#FAF7EF]/70 dark:hover:bg-[#2B1815]/50 transition-colors">
                      <td className="px-3.5 py-2.5 font-mono font-bold text-[#652D27] dark:text-[#C69A45]">
                        {t.receiptNumber}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#49332C]/75 whitespace-nowrap">
                        {new Date(t.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        })}
                      </td>
                      <td className="px-3.5 py-2.5 font-medium text-[#49332C] dark:text-[#FAF7EF] whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <Store className="w-3.5 h-3.5 text-[#C69A45] shrink-0" />
                          <span>{counterDisplay}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        {devoteeDisplay || phoneDisplay ? (
                          <div>
                            <span className="font-bold text-[#49332C] dark:text-[#FAF7EF] block">
                              {devoteeDisplay || 'Devotee'}
                            </span>
                            {phoneDisplay && (
                              <span className="text-[10px] text-gray-500 font-mono">
                                📞 {phoneDisplay}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">Walk-in Pilgrim</span>
                        )}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <div className="flex flex-col gap-0.5">
                          {t.items?.map((item: any, idx: number) => (
                            <div key={idx} className="flex justify-between gap-3">
                              <span className="font-medium text-[#49332C] dark:text-[#FAF7EF]">
                                {item.description || item.categoryName || item.itemType} ×{item.quantity}
                              </span>
                              {item.price && <span className="text-[#49332C]/65">₹{item.price}</span>}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.paymentMethod === 'Cash'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-blue-100 text-blue-800 border border-blue-300'
                        }`}>
                          {t.paymentMethod}
                        </span>
                      </td>
                      <td className="px-3.5 py-2.5 font-black text-sm text-[#49332C] dark:text-[#FAF7EF] whitespace-nowrap">
                        ₹{(Number(t.totalAmount) || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <button
                          onClick={() => setSelectedTxn(t)}
                          className="p-1 text-[#C69A45] hover:text-[#652D27] hover:bg-[#FAF7EF] rounded cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={total}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {/* Transaction Inspection Modal */}
      {selectedTxn && (
        <div className="fixed inset-0 bg-[#2B1815]/55 flex items-center justify-center z-50 p-4">
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex justify-between items-start mb-4 pb-2 border-b border-[#EDE2CF]">
              <div>
                <h3 className="text-base font-bold text-[#652D27] dark:text-[#FAF7EF]">Official Receipt Details</h3>
                <p className="text-[11px] text-gray-500 font-mono mt-0.5">{selectedTxn.receiptNumber}</p>
              </div>
              <button onClick={() => setSelectedTxn(null)} className="p-1 text-[#49332C]/60 hover:text-[#652D27]">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#49332C]/70">Date & Time:</span>
                <span className="font-bold">{new Date(selectedTxn.createdAt).toLocaleString()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#49332C]/70">Terminal / Counter:</span>
                <span className="font-bold">{selectedTxn.counterName || selectedTxn.issuedBy?.firstName || 'POS'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#49332C]/70">Devotee Name:</span>
                <span className="font-bold">{selectedTxn.issuedToName || selectedTxn.customerName || 'Walk-in'}</span>
              </div>
              {selectedTxn.issuedToPhone && (
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span className="text-[#49332C]/70">Phone Number:</span>
                  <span className="font-bold font-mono">{selectedTxn.issuedToPhone}</span>
                </div>
              )}
              <div className="flex justify-between py-1 border-b border-gray-100">
                <span className="text-[#49332C]/70">Payment Mode:</span>
                <span className="font-bold">{selectedTxn.paymentMethod}</span>
              </div>
              <div className="flex justify-between py-1 text-sm font-black border-t border-gray-200 pt-2 text-[#652D27]">
                <span>Total Amount Paid:</span>
                <span>₹{(Number(selectedTxn.totalAmount) || 0).toLocaleString('en-IN')}</span>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setSelectedTxn(null)}
                className="px-4 py-2 bg-[#652D27] text-white rounded-xl text-xs font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
