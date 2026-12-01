import React, { useState, useCallback, useMemo, useDeferredValue } from 'react';
import ReceiptView from '../../printer/ReceiptView';
import { ArrowLeft, Printer, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Pagination from '../../components/common/Pagination';
import ListToolbar from '../../components/common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export default function DarshanHistory() {
  const navigate = useNavigate();
  const [darshanHistory, setDarshanHistory] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);
  const [totalItems, setTotalItems] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [viewingReceipt, setViewingReceipt] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await api.get('/transactions', {
        params: { page: currentPage, limit: itemsPerPage, section: 'Darshan' },
      });
      if (data.success) {
        const rows = Array.isArray(data.data) ? data.data : [];
        setDarshanHistory(rows);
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

  useRealtimeSync(fetchHistory, ['transactions', 'tickets', 'pujas']);

  const filteredBookings = useMemo(
    () =>
      smartFilterAndSort(darshanHistory, deferredSearch, (b) => [
        b.receiptNumber,
        b.totalAmount,
        ...(b.items || []).map((i: any) => i.itemType || i.description),
      ]),
    [darshanHistory, deferredSearch]
  );

  const pageTotal = useMemo(
    () => filteredBookings.reduce((sum, b) => sum + (Number(b.totalAmount) || 0), 0),
    [filteredBookings]
  );

  return (
    <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-3">
      <div className="flex flex-wrap justify-between items-center gap-3 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] rounded-xl p-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/darshan')}
            className="p-2 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg hover:border-[#C69A45] transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 text-[#652D27]" />
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#49332C] dark:text-[#FAF7EF]">Darshan History</h2>
            <p className="text-[#49332C]/70 text-xs">Fuzzy search and reprint darshan tickets</p>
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
          placeholder="Fuzzy search booking #, darshan type, amount..."
          onRefresh={fetchHistory}
          isLoading={isLoading}
          totalCount={totalItems}
          filteredCount={deferredSearch ? filteredBookings.length : totalItems}
          rightSlot={
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Sum: ₹{pageTotal.toLocaleString('en-IN')}
            </span>
          }
        />

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
            <thead className="bg-[#FAF7EF] dark:bg-[#2B1815]">
              <tr>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Booking ID</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Darshan Info</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Persons</th>
                <th className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Amount</th>
                <th className="px-4 py-2.5 text-right text-[11px] font-bold text-[#652D27] uppercase tracking-wider">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#49332C]/60">
                    No darshan bookings found.
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-[#652D27]">{booking.receiptNumber}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#49332C]">
                      <span className="font-bold">{booking.items?.map((i: any) => i.itemType).join(', ')}</span>
                      <br />
                      <span className="text-[#49332C]/65 text-[11px]">{new Date(booking.createdAt).toLocaleString()}</span>
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-semibold text-[#49332C]">
                      {booking.items?.reduce((acc: number, item: any) => acc + (item.quantity || 1), 0)}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-black text-[#49332C]">
                      ₹{(Number(booking.totalAmount) || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-right font-medium">
                      <button
                        onClick={() => setViewingReceipt(booking)}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:border-[#C69A45] font-bold text-xs cursor-pointer"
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
