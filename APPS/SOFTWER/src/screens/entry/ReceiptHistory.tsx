import React, { useState, useCallback, useMemo, useDeferredValue } from 'react';
import ReceiptView from '../../printer/ReceiptView';
import { ArrowLeft, Printer, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../../components/common/Pagination';
import ListToolbar from '../../components/common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useToast } from '../../components/common/ToastContext';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export default function ReceiptHistory() {
  const navigate = useNavigate();
  const { showSuccess, showError } = useToast();
  const [receiptHistory, setReceiptHistory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  const [viewingReceipt, setViewingReceipt] = useState<any>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'overall'>('day');
  const [isCounterScoped, setIsCounterScoped] = useState(false);
  const [isShiftClosed, setIsShiftClosed] = useState(false);
  const [shiftClosedMessage, setShiftClosedMessage] = useState('');
  const [totals, setTotals] = useState({ cash: 0, online: 0, total: 0, ticketCount: 0 });

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/transactions', {
        params: { page: currentPage, limit: itemsPerPage, period },
      });
      if (data.success) {
        if (data.isShiftClosed) {
          setIsShiftClosed(true);
          setShiftClosedMessage(data.message || 'Counter shift is closed. Historical receipts are sealed.');
          setReceiptHistory([]);
          setTotalItems(0);
          return;
        }
        setIsShiftClosed(false);
        const rows = Array.isArray(data.data) ? data.data : [];
        setReceiptHistory(rows);
        setTotalItems(data.total ?? rows.length);
        setIsCounterScoped(Boolean(data.isCounterScoped));
        if (data.sectionTotals) {
          setTotals({
            cash: data.sectionTotals.cash || 0,
            online: data.sectionTotals.online || 0,
            total: data.sectionTotals.total || 0,
            ticketCount: data.sectionTotals.ticketCount || 0,
          });
        }
      }
    } catch (err) {
      console.error('Failed to load history', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage, period]);

  React.useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useRealtimeSync(fetchHistory, ['transactions', 'tickets', 'sync']);

  const filteredReceipts = useMemo(
    () =>
      smartFilterAndSort(receiptHistory, deferredSearch, (r) => [
        r.receiptNumber,
        r.totalAmount,
        r.paymentMethod,
        ...(r.items || []).map((i: any) => i.itemType || i.description),
      ]),
    [receiptHistory, deferredSearch]
  );

  const handleRefund = async (receipt: any) => {
    if (!window.confirm(`Refund & cancel receipt ${receipt.receiptNumber} (₹${receipt.totalAmount})?`)) return;
    setRefundingId(receipt._id);
    try {
      await api.post(`/transactions/${receipt._id}/refund`);
      showSuccess(`Receipt ${receipt.receiptNumber} refunded & cancelled.`);
      await fetchHistory();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Refund failed');
    } finally {
      setRefundingId(null);
    }
  };

  const pageTotal = useMemo(
    () => filteredReceipts.reduce((sum, r) => sum + (r.status === 'cancelled' ? 0 : (Number(r.totalAmount) || 0)), 0),
    [filteredReceipts]
  );

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] rounded-xl p-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/entry')}
            className="p-2 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg hover:border-[#C69A45] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#652D27]" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#49332C] dark:text-[#FAF7EF]">Receipt History</h2>
            <p className="text-[#49332C]/70 text-xs">Fuzzy search and reprint past entry tickets</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!isCounterScoped && (
            <div className="inline-flex rounded-lg border border-[#EDE2CF] p-0.5 bg-[#FAF7EF] text-xs font-semibold">
              {[
                { id: 'day', label: 'Today (Day)' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'overall', label: 'All Time' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPeriod(p.id as any);
                    setCurrentPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    period === p.id
                      ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                      : 'text-[#49332C]/70 hover:text-[#49332C]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={fetchHistory}
            className="px-3 py-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 rounded-xl bg-white border border-[#EDE2CF] shadow-xs">
          <div className="text-[11px] font-bold text-[#49332C]/70 uppercase">Total Tickets Issued</div>
          <div className="text-xl font-black text-[#652D27] font-mono mt-0.5">{totals.ticketCount} Tickets</div>
          <div className="text-[10px] text-[#49332C]/60">{isCounterScoped ? 'Today (Your Terminal)' : `Period: ${period.toUpperCase()}`}</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-[#EDE2CF] shadow-xs">
          <div className="text-[11px] font-bold text-[#49332C]/70 uppercase">Cash Collected</div>
          <div className="text-xl font-black text-emerald-700 font-mono mt-0.5">₹{totals.cash.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-[#49332C]/60">Physical drawer cash</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-[#EDE2CF] shadow-xs">
          <div className="text-[11px] font-bold text-[#49332C]/70 uppercase">Online / UPI Collected</div>
          <div className="text-xl font-black text-blue-700 font-mono mt-0.5">₹{totals.online.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-[#49332C]/60">Digital payment gateway</div>
        </div>
        <div className="p-3 rounded-xl bg-white border border-[#EDE2CF] shadow-xs">
          <div className="text-[11px] font-bold text-[#49332C]/70 uppercase">Total Revenue</div>
          <div className="text-xl font-black text-[#652D27] font-mono mt-0.5">₹{totals.total.toLocaleString('en-IN')}</div>
          <div className="text-[10px] text-[#C69A45] font-semibold">{isCounterScoped ? 'Must balance at closing' : 'Audited temple gross'}</div>
        </div>
      </div>

      {isCounterScoped && (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between">
          <span className="font-semibold">
            📌 Terminal Security: You are viewing today's sales for your counter terminal before shift closing.
          </span>
          <span className="font-mono text-[11px] font-bold">Shift: ACTIVE</span>
        </div>
      )}

      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xs border border-[#EDE2CF] overflow-hidden flex flex-col">
        <ListToolbar
          searchQuery={searchTerm}
          onSearchChange={(val) => {
            setSearchTerm(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search receipt #, item, amount..."
          onRefresh={fetchHistory}
          isLoading={isLoading}
          totalCount={totalItems}
          filteredCount={deferredSearch ? filteredReceipts.length : totalItems}
          rightSlot={
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Sum: ₹{pageTotal.toLocaleString('en-IN')}
            </span>
          }
        />

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={7} columns={5} />
            </div>
          ) : isShiftClosed ? (
            <div className="p-8 text-center bg-amber-50/70 border-b border-[#EDE2CF] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center mx-auto text-amber-800 text-xl font-bold shadow-xs">
                🔒
              </div>
              <h3 className="text-base font-bold text-amber-900">Shift Closed • Terminal Sealed</h3>
              <p className="text-xs text-amber-800 max-w-md mx-auto leading-relaxed">
                {shiftClosedMessage || 'Counter shift has been closed. Historical receipts are sealed and accessible only to Temple Admin & Accountant.'}
              </p>
              <div className="pt-2">
                <button
                  onClick={() => navigate('/shift')}
                  className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-xl text-xs font-bold hover:bg-[#49332C] transition shadow-xs"
                >
                  Go to Shift Management
                </button>
              </div>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
              <thead className="bg-[#FAF7EF] dark:bg-[#2B1815]">
                <tr>
                  <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Receipt No</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Transaction Date & Time</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Items</th>
                  <th className="px-4 py-2.5 text-right text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {filteredReceipts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8">
                      <EmptyState
                        title="No receipts found"
                        description={deferredSearch ? "No receipts match your search query." : "No transactions recorded in this active shift."}
                      />
                    </td>
                  </tr>
                ) : (
                  filteredReceipts.map((receipt) => {
                    const d = new Date(receipt.createdAt);
                    return (
                      <tr key={receipt._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                        <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-[#652D27]">
                          {receipt.receiptNumber}
                          {receipt.status === 'cancelled' && (
                            <span className="ml-2 px-1.5 py-0.5 text-[10px] rounded bg-red-100 text-red-700 font-bold uppercase">Refunded</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div className="font-bold text-[#49332C]">
                            {d.toLocaleDateString('en-IN', {
                              weekday: 'short',
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </div>
                          <div className="text-[10px] text-[#C69A45] font-mono font-bold">
                            {d.toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap font-black text-[#49332C]">
                          ₹{(Number(receipt.totalAmount) || 0).toLocaleString('en-IN')}
                          <div className="text-[10px] font-semibold text-[#49332C]/60">
                            {receipt.paymentMethod || 'Cash'}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-[#49332C]">
                          {receipt.items?.map((i: any) => `${i.quantity}× ${i.categoryName || i.itemType}`).join(', ')}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap text-right font-medium space-x-2">
                          {receipt.status !== 'cancelled' && (
                            <button
                              onClick={() => handleRefund(receipt)}
                              disabled={refundingId === receipt._id}
                              className="inline-flex items-center px-2.5 py-1 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 font-bold text-xs cursor-pointer disabled:opacity-50"
                            >
                              {refundingId === receipt._id ? 'Refunding...' : 'Refund'}
                            </button>
                          )}
                          <button
                            onClick={() => setViewingReceipt(receipt)}
                            className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:border-[#C69A45] font-bold text-xs cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5 mr-1 text-[#C69A45]" /> Reprint
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      <ReceiptView receipt={viewingReceipt} onClose={() => setViewingReceipt(null)} isReprint={true} />
    </div>
  );
}
