import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { Eye, X } from 'lucide-react';
import Pagination from '../common/Pagination';
import ListToolbar from '../common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

interface AppTransactionsProps {
  dynamicCategories: any[];
}

export default function AppTransactions({ dynamicCategories }: AppTransactionsProps) {
  const [activeSection, setActiveSection] = useState('All');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [sectionTotals, setSectionTotals] = useState({ upi: 0, card: 0, total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  const [selectedTxn, setSelectedTxn] = useState<any>(null);

  const tabs = [
    { id: 'All', label: 'All Transactions' },
    { id: 'Laddu Sales', label: 'Laddu' },
    { id: 'Poojas', label: 'Poojas' },
    { id: 'Donations', label: 'Donations' },
    ...dynamicCategories.map((c) => ({ id: c.name, label: c.name })),
  ];

  const fetchAppTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(currentPage),
        limit: String(itemsPerPage),
        section: activeSection,
      };
      if (selectedDate) {
        const d = new Date(selectedDate);
        const next = new Date(selectedDate);
        next.setDate(next.getDate() + 1);
        params.startDate = d.toISOString();
        params.endDate = next.toISOString();
      }

      const res = await api.get('/transactions/app-transactions', { params });
      if (res.data.success) {
        const rows = Array.isArray(res.data.data) ? res.data.data : [];
        setTransactions(rows);
        setTotal(res.data.total ?? rows.length);
        if (res.data.sectionTotals) {
          setSectionTotals(res.data.sectionTotals);
        }
      }
    } catch (err) {
      console.error('Failed to fetch app transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeSection, currentPage, itemsPerPage, selectedDate]);

  useEffect(() => {
    fetchAppTransactions();
  }, [fetchAppTransactions]);

  useRealtimeSync(fetchAppTransactions, ['transactions', 'tickets', 'donations', 'bookings']);

  const filteredTransactions = useMemo(
    () =>
      smartFilterAndSort(transactions, deferredSearch, (t) => [
        t.transactionId,
        t.user,
        t.module,
        t.method,
        t.amount,
        t.status,
      ]),
    [transactions, deferredSearch]
  );

  const displayedMath = useMemo(() => {
    if (!deferredSearch.trim()) return sectionTotals;
    const upi = filteredTransactions
      .filter((t) => t.method === 'UPI')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const card = filteredTransactions
      .filter((t) => t.method === 'Card')
      .reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const tot = filteredTransactions.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    return { upi, card, total: tot };
  }, [deferredSearch, filteredTransactions, sectionTotals]);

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
            className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
              activeSection === tab.id
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'bg-[#FAF7EF] text-[#49332C]/80 hover:text-[#652D27] border border-[#EDE2CF]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Live Math Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl p-3 border border-[#EDE2CF] border-t-2 border-t-[#C69A45]">
          <p className="text-[10px] font-bold text-[#49332C]/70 uppercase tracking-wider">UPI Collected</p>
          <p className="text-lg font-black text-[#652D27] dark:text-[#FAF7EF]">₹{displayedMath.upi.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl p-3 border border-[#EDE2CF] border-t-2 border-t-[#C69A45]">
          <p className="text-[10px] font-bold text-[#49332C]/70 uppercase tracking-wider">Card Collected</p>
          <p className="text-lg font-black text-[#C69A45]">₹{displayedMath.card.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-[#652D27] text-[#FAF7EF] rounded-xl p-3 border border-[#C69A45]/45">
          <p className="text-[10px] font-bold text-[#C69A45] uppercase tracking-wider">Total App Math</p>
          <p className="text-lg font-black">₹{displayedMath.total.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Table Card */}
      <div className="flex-1 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-xl shadow-xs flex flex-col overflow-hidden min-h-[340px]">
        <ListToolbar
          searchQuery={searchTerm}
          onSearchChange={setSearchTerm}
          placeholder="Fuzzy search payment ID, devotee, service, method..."
          onRefresh={fetchAppTransactions}
          isLoading={isLoading}
          totalCount={total}
          filteredCount={deferredSearch ? filteredTransactions.length : total}
        >
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setCurrentPage(1);
            }}
            className="h-8 text-xs border border-[#EDE2CF] rounded-lg px-2.5 bg-[#FFFFFF] text-[#49332C] outline-none focus:border-[#652D27]"
          />
        </ListToolbar>

        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs min-w-[740px]">
            <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] sticky top-0 z-10">
              <tr>
                {['Payment ID', 'Date & Time', 'Devotee', 'Service', 'Method', 'Amount', 'Status', 'Actions'].map((h) => (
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
                      <div className="h-3.5 bg-[#EDE2CF]/60 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-[#49332C]/60">
                    No app transactions found.
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((t) => (
                  <tr key={t._id} className="hover:bg-[#FAF7EF]/70 dark:hover:bg-[#2B1815]/50 transition-colors">
                    <td className="px-3.5 py-2.5 font-mono font-bold text-[#652D27] dark:text-[#C69A45]">{t.transactionId}</td>
                    <td className="px-3.5 py-2.5 text-[#49332C]/75 whitespace-nowrap">
                      {new Date(t.date).toLocaleString()}
                    </td>
                    <td className="px-3.5 py-2.5 font-medium text-[#49332C] dark:text-[#FAF7EF]">{t.user}</td>
                    <td className="px-3.5 py-2.5">
                      <span className="px-2 py-0.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] rounded text-[11px] font-bold">
                        {t.module}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5 font-bold text-[#49332C]">{t.method}</td>
                    <td className="px-3.5 py-2.5 font-black text-[#49332C] dark:text-[#FAF7EF]">
                      ₹{(Number(t.amount) || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3.5 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#EDE2CF] text-[#652D27]">
                        {t.status}
                      </span>
                    </td>
                    <td className="px-3.5 py-2.5">
                      <button
                        onClick={() => setSelectedTxn(t)}
                        className="p-1 text-[#C69A45] hover:text-[#652D27] hover:bg-[#FAF7EF] rounded"
                        title="View Payment"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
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

      {selectedTxn && (
        <div className="fixed inset-0 bg-[#2B1815]/55 flex items-center justify-center z-50 p-4">
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] rounded-xl shadow-2xl max-w-md w-full p-5">
            <div className="flex justify-between items-start mb-4 pb-2 border-b border-[#EDE2CF]">
              <h3 className="text-base font-bold text-[#652D27] dark:text-[#FAF7EF]">Payment Details</h3>
              <button onClick={() => setSelectedTxn(null)} className="p-1 text-[#49332C]/60 hover:text-[#652D27]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between"><span className="text-[#49332C]/70">Payment ID</span><span className="font-bold font-mono text-[#652D27]">{selectedTxn.transactionId}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Devotee</span><span className="font-bold">{selectedTxn.user}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Service</span><span className="font-bold">{selectedTxn.module}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Amount</span><span className="font-bold text-[#652D27]">₹{(Number(selectedTxn.amount) || 0).toLocaleString('en-IN')}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
