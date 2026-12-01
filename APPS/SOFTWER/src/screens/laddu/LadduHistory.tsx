import React, { useState, useCallback, useMemo, useDeferredValue } from 'react';
import ReceiptView from '../../printer/ReceiptView';
import { ArrowLeft, Printer, Package, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../../components/common/Pagination';
import ListToolbar from '../../components/common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export default function LadduHistory() {
  const navigate = useNavigate();
  const [orderHistory, setOrderHistory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  const [viewingReceipt, setViewingReceipt] = useState<any>(null);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/transactions', {
        params: { page: currentPage, limit: itemsPerPage, section: 'Laddu Sales' },
      });
      if (data.success) {
        const rows = Array.isArray(data.data) ? data.data : [];
        setOrderHistory(rows);
        setTotalItems(data.total ?? rows.length);
      }
    } catch (err) {
      console.error('Failed to load history', err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, itemsPerPage]);

  React.useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  useRealtimeSync(fetchHistory, ['transactions', 'laddus', 'inventory']);

  const filteredOrders = useMemo(
    () =>
      smartFilterAndSort(orderHistory, deferredSearch, (o) => [
        o.receiptNumber,
        o.status,
        ...(o.items || []).map((i: any) => i.itemType || i.description),
      ]),
    [orderHistory, deferredSearch]
  );

  const pageQuantity = useMemo(
    () =>
      filteredOrders.reduce(
        (sum, order) =>
          sum +
          (order.items || []).reduce((acc: number, item: any) => acc + (Number(item.quantity) || 1), 0),
        0
      ),
    [filteredOrders]
  );

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] rounded-xl p-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/laddu')}
            className="p-2 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg hover:border-[#C69A45] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#652D27]" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#49332C] dark:text-[#FAF7EF]">Laddu Orders & Collection</h2>
            <p className="text-[#49332C]/70 text-xs">Verify tokens and reprint prasadam slips</p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchHistory}
          className="px-3 py-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xs border border-[#EDE2CF] overflow-hidden flex flex-col">
        <ListToolbar
          searchQuery={searchTerm}
          onSearchChange={(val) => {
            setSearchTerm(val);
            setCurrentPage(1);
          }}
          placeholder="Scan / fuzzy search token ID or prasadam..."
          onRefresh={fetchHistory}
          isLoading={isLoading}
          totalCount={totalItems}
          filteredCount={deferredSearch ? filteredOrders.length : totalItems}
          rightSlot={
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Qty: {pageQuantity.toLocaleString('en-IN')}
            </span>
          }
        />

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
            <thead className="bg-[#FAF7EF] dark:bg-[#2B1815]">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Token ID</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Time</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Items Ordered</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Status</th>
                <th className="px-4 py-2.5 text-right text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#49332C]/60">
                    No orders found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-[#652D27]">{order.receiptNumber}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#49332C]/75">{new Date(order.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-2.5 text-[#49332C] font-medium">
                      {order.items?.map((i: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-1">
                          <Package className="h-3.5 w-3.5 text-[#C69A45]" />
                          {i.quantity || 1}× {i.itemType}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 inline-flex text-[11px] font-bold rounded-full bg-[#EDE2CF] text-[#652D27]">
                        {order.status || 'valid'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right">
                      <button
                        onClick={() => setViewingReceipt(order)}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:border-[#C69A45] font-bold text-xs cursor-pointer"
                        title="Reprint Token"
                      >
                        <Printer className="h-3.5 w-3.5 mr-1 text-[#C69A45]" /> Reprint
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
