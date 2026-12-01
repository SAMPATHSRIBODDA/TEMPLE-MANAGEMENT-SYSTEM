import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { Wifi, FileText, RefreshCw } from 'lucide-react';
import Pagination from '../../components/common/Pagination';
import ListToolbar from '../../components/common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export default function OnlineBookings() {
  const [activeTab, setActiveTab] = useState<string>('Entry Tickets');
  const [tabs, setTabs] = useState<string[]>(['Entry Tickets', 'Poojas', 'Laddu Sales']);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const deferredSearch = useDeferredValue(searchTerm);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  const loadTabs = useCallback(() => {
    api
      .get('/ticket-categories')
      .then((res) => {
        const data = res.data;
        if (data.success && data.data) {
          const sections = Array.from(new Set(data.data.map((t: any) => t.sectionName))) as string[];
          const dynamicTabs = [
            'Entry Tickets',
            'Poojas',
            'Laddu Sales',
            ...sections.filter((s) => s !== 'Entry Tickets' && s !== 'Darshan' && s !== 'Laddu Sales'),
          ];
          setTabs(dynamicTabs);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadTabs();
  }, [loadTabs]);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/transactions/online-bookings', {
        params: {
          category: activeTab,
          page: currentPage,
          limit: itemsPerPage,
        },
      });
      if (res.data.success) {
        let fetchedData = res.data.data;
        if (!Array.isArray(fetchedData) && fetchedData && Array.isArray(fetchedData.transactions)) {
          fetchedData = fetchedData.transactions.map((t: any) => ({
            id: t._id || t.id,
            time: t.date || t.createdAt || new Date().toISOString(),
            transactionId: t.receiptNumber || t.id || 'N/A',
            name: 'Demo Devotee',
            itemBooked: t.type || 'Booking',
            quantity: 1,
            status: t.status || 'valid',
          }));
        } else if (!Array.isArray(fetchedData)) {
          fetchedData = [];
        }

        setBookings(fetchedData);
        setTotalItems(res.data.total || fetchedData.length || 0);
      }
    } catch (err) {
      console.error('Failed to fetch online bookings:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, currentPage, itemsPerPage]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  useRealtimeSync(fetchBookings, ['bookings', 'tickets', 'transactions', 'donations']);

  const filteredBookings = useMemo(
    () =>
      smartFilterAndSort(bookings, deferredSearch, (b) => [
        b.transactionId,
        b.name,
        b.itemBooked,
        b.status,
        b.quantity,
      ]),
    [bookings, deferredSearch]
  );

  const totalQty = useMemo(
    () => filteredBookings.reduce((sum, b) => sum + (Number(b.quantity) || 0), 0),
    [filteredBookings]
  );

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 space-y-4 pb-6">
      {/* Compact Header */}
      <div className="bg-[#652D27] border border-[#C69A45]/45 rounded-xl p-4 text-[#FAF7EF] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-[#FAF7EF] rounded-lg border border-[#C69A45]/40 shrink-0">
            <Wifi className="w-5 h-5 text-[#652D27]" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Online Bookings Hub</h1>
            <p className="text-xs text-[#FAF7EF]/80">Live app bookings, devotee search & redemption status</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FAF7EF]/15 border border-[#C69A45]/40">
            Page Qty: {totalQty.toLocaleString('en-IN')}
          </span>
          <button
            type="button"
            onClick={() => { fetchBookings(); loadTabs(); }}
            className="px-3 py-1.5 rounded-lg bg-[#C69A45] text-[#49332C] hover:bg-[#FAF7EF] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xs border border-[#EDE2CF] dark:border-[#C69A45]/30 overflow-hidden flex flex-col min-h-[420px]">
        <div className="border-b border-[#EDE2CF] p-3 flex flex-wrap gap-1.5 bg-[#FAF7EF]/70">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveTab(tab);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'bg-[#FFFFFF] text-[#49332C] border border-[#EDE2CF] hover:border-[#C69A45]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <ListToolbar
          searchQuery={searchTerm}
          onSearchChange={(val) => {
            setSearchTerm(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search booking ID, devotee name, item..."
          onRefresh={fetchBookings}
          isLoading={isLoading}
          totalCount={totalItems}
          filteredCount={deferredSearch ? filteredBookings.length : totalItems}
        />

        <div className="flex-1 overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#652D27]" />
            </div>
          ) : (
            <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
              <thead className="bg-[#FAF7EF] dark:bg-[#2B1815]">
                <tr>
                  {['Date & Time', 'Transaction ID', 'Name', 'Item Booked', 'Quantity', 'Status'].map((col) => (
                    <th key={col} className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] dark:text-[#C69A45] uppercase tracking-wider">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70 dark:divide-[#C69A45]/20">
                {filteredBookings.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#49332C]/60">
                      <FileText className="w-8 h-8 mx-auto mb-2 text-[#C69A45]/50" />
                      <p className="text-xs font-medium">No online bookings found for {activeTab}</p>
                    </td>
                  </tr>
                ) : (
                  filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                      <td className="px-4 py-2.5 whitespace-nowrap text-[#49332C]/75">
                        {new Date(b.time).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-[#652D27]">
                        {b.transactionId}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-bold text-[#49332C] dark:text-[#FAF7EF]">
                        {b.name}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-semibold text-[#49332C]">
                        {b.itemBooked}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap font-bold text-[#49332C]">
                        {b.quantity}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span className="px-2.5 py-0.5 inline-flex items-center text-[11px] font-bold rounded-full border border-[#EDE2CF] bg-[#FAF7EF] text-[#652D27]">
                          {String(b.status || 'valid').toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))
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
    </div>
  );
}
