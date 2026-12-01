import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { Eye, X, FileText } from 'lucide-react';
import Pagination from '../common/Pagination';
import ListToolbar from '../common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export type TransactionCategory = 'All' | 'Cash' | 'Online' | 'Donations' | 'Refunds' | 'ReceiptHistory';

interface TransactionTableProps {
  category: TransactionCategory;
}

export default function TransactionTable({ category }: TransactionTableProps) {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTxn, setSelectedTxn] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  const fetchTransactions = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: Record<string, string> = {
        page: String(currentPage),
        limit: String(itemsPerPage),
        category: category !== 'All' ? category : '',
      };
      if (selectedDate) params.date = selectedDate;

      const res = await api.get('/transactions', { params });
      if (res.data.success) {
        const rows = Array.isArray(res.data.data) ? res.data.data : [];
        setTransactions(rows);
        setTotal(res.data.total ?? rows.length);
      }
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    } finally {
      setIsLoading(false);
    }
  }, [category, currentPage, itemsPerPage, selectedDate]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useRealtimeSync(fetchTransactions, ['transactions', 'tickets', 'donations', 'sync']);

  const getItemType = (r: any) => r.items?.[0]?.itemType || 'Transaction';

  const safeTransactions = Array.isArray(transactions) ? transactions : [];
  const filteredData = useMemo(
    () =>
      smartFilterAndSort(safeTransactions, deferredSearch, (r) => [
        r.receiptNumber,
        r.issuedToName,
        r.paymentMethod,
        r.totalAmount,
        r.status,
        getItemType(r),
      ]),
    [safeTransactions, deferredSearch]
  );

  const filteredTotalAmount = useMemo(
    () => filteredData.reduce((sum, r) => sum + (Number(r.totalAmount) || 0), 0),
    [filteredData]
  );

  return (
    <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xs border border-[#EDE2CF] dark:border-[#C69A45]/30 flex flex-col h-full animate-in fade-in duration-300 overflow-hidden">
      <ListToolbar
        searchQuery={searchTerm}
        onSearchChange={setSearchTerm}
        placeholder="Fuzzy search receipts, module, method, amount..."
        onRefresh={fetchTransactions}
        isLoading={isLoading}
        totalCount={total}
        filteredCount={deferredSearch ? filteredData.length : total}
        rightSlot={
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
            Page Sum: ₹{filteredTotalAmount.toLocaleString('en-IN')}
          </span>
        }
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
        <table className="w-full text-xs min-w-[680px]">
          <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] sticky top-0 z-10">
            <tr>
              {['Receipt #', 'Date & Time', 'Module', 'Amount', 'Method', 'Status', 'Actions'].map((h) => (
                <th key={h} className="px-3.5 py-2.5 text-left text-[11px] font-bold text-[#652D27] dark:text-[#C69A45] uppercase tracking-wider whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDE2CF]/70 dark:divide-[#C69A45]/20">
            {isLoading ? (
              [...Array(6)].map((_, i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-3.5 py-2.5">
                    <div className="h-3.5 bg-[#EDE2CF]/60 rounded animate-pulse" />
                  </td>
                </tr>
              ))
            ) : filteredData.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-[#49332C]/60">
                  <FileText className="w-8 h-8 mx-auto mb-2 text-[#C69A45]/60" />
                  <p className="text-xs font-medium">No transactions found</p>
                </td>
              </tr>
            ) : (
              filteredData.map((r) => (
                <tr key={r._id} className="hover:bg-[#FAF7EF]/70 dark:hover:bg-[#2B1815]/50 transition-colors">
                  <td className="px-3.5 py-2.5 font-mono font-bold text-[#652D27] dark:text-[#C69A45] whitespace-nowrap">
                    {r.receiptNumber}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#49332C]/75 whitespace-nowrap">
                    {new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="px-2 py-0.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] rounded text-[11px] font-bold">
                      {getItemType(r)}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 font-black text-[#49332C] dark:text-[#FAF7EF]">
                    ₹{(Number(r.totalAmount) || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="px-2 py-0.5 rounded bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] text-[11px] font-bold">
                      {r.paymentMethod}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold uppercase bg-[#EDE2CF] text-[#652D27]">
                      {r.status || 'valid'}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5">
                    <button
                      onClick={() => setSelectedTxn(r)}
                      className="p-1 text-[#C69A45] hover:text-[#652D27] hover:bg-[#FAF7EF] rounded transition-colors"
                      title="View"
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

      {selectedTxn && (
        <div className="fixed inset-0 bg-[#2B1815]/55 flex items-center justify-center z-50 p-4">
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] rounded-xl shadow-2xl max-w-md w-full p-5">
            <div className="flex justify-between items-start mb-4 pb-2 border-b border-[#EDE2CF]">
              <h3 className="text-base font-bold text-[#652D27] dark:text-[#FAF7EF]">Receipt Details</h3>
              <button onClick={() => setSelectedTxn(null)} className="p-1 text-[#49332C]/60 hover:text-[#652D27] rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between"><span className="text-[#49332C]/70">Receipt #</span><span className="font-bold font-mono text-[#652D27]">{selectedTxn.receiptNumber}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Date</span><span className="font-bold">{new Date(selectedTxn.createdAt).toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Amount</span><span className="font-bold text-[#652D27]">₹{(Number(selectedTxn.totalAmount) || 0).toLocaleString('en-IN')}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Method</span><span className="font-bold">{selectedTxn.paymentMethod}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Status</span><span className="font-bold capitalize">{selectedTxn.status}</span></div>
              <div className="flex justify-between"><span className="text-[#49332C]/70">Items</span><span className="font-bold">{selectedTxn.items?.length || 0}</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
