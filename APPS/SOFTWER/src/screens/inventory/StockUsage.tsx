import React, { useState, useMemo, useDeferredValue, useCallback } from 'react';
import { ClipboardList, Plus, X } from 'lucide-react';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';

export default function StockUsage() {
  const [usage, setUsage] = useState<any[]>([]);
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ productId: '', quantityUsed: 1, purpose: '' });

  const fetchUsage = useCallback(async () => {
    setIsLoading(true);
    try {
      const [uRes, iRes] = await Promise.all([
        api.get('/inventory/usage'),
        api.get('/inventory', { params: { limit: 200 } }),
      ]);
      if (uRes.data?.success && Array.isArray(uRes.data.data)) setUsage(uRes.data.data);
      if (iRes.data?.success && Array.isArray(iRes.data.data)) setInventoryItems(iRes.data.data);
    } catch {
      setUsage([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchUsage();
  }, [fetchUsage]);

  useRealtimeSync(fetchUsage, ['inventory']);

  const handleLogUsage = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/usage', {
        productId: form.productId,
        quantityUsed: Number(form.quantityUsed),
        purpose: form.purpose,
      });
      setModalOpen(false);
      setForm({ productId: '', quantityUsed: 1, purpose: '' });
      fetchUsage();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to log usage');
    }
  };

  const filtered = useMemo(
    () =>
      smartFilterAndSort(usage, deferredSearch, (u) => [
        u.productId?.name,
        u.purpose,
        u.usedBy ? `${u.usedBy.firstName || ''} ${u.usedBy.lastName || ''}` : '',
        u.quantityUsed,
      ]),
    [usage, deferredSearch]
  );

  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filtered, currentPage, itemsPerPage]
  );

  const totalUsedQty = useMemo(
    () => filtered.reduce((sum, u) => sum + (Number(u.quantityUsed) || 0), 0),
    [filtered]
  );

  return (
    <div className="animate-in fade-in duration-300 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
            <ClipboardList className="h-4 w-4 text-[#C69A45]" /> Stock Outward (Usage)
          </h3>
          <p className="text-xs text-[#49332C]/70">Record daily consumption and decrement MongoDB stock automatically.</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center px-3.5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Log Usage
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search item, purpose, staff..."
          onRefresh={fetchUsage}
          isLoading={isLoading}
          totalCount={usage.length}
          filteredCount={filtered.length}
          rightSlot={
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Units Used: {totalUsedQty.toLocaleString('en-IN')}
            </span>
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                {['Date & Time', 'Item Used', 'Purpose', 'Logged By'].map((col) => (
                  <th key={col} className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-[#49332C]/60">
                    No usage logs found.
                  </td>
                </tr>
              ) : (
                paginated.map((u: any) => (
                  <tr key={u._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                    <td className="px-4 py-2.5 text-[#49332C]/75">
                      {new Date(u.usageDate || u.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#652D27]">
                      - {u.quantityUsed} {u.productId?.unit || ''} {u.productId?.name || 'Item'}
                    </td>
                    <td className="px-4 py-2.5 text-[#49332C]/80">{u.purpose}</td>
                    <td className="px-4 py-2.5 text-[#49332C]/75">
                      {u.usedBy ? `${u.usedBy.firstName || ''} ${u.usedBy.lastName || ''}`.trim() : 'Staff'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-[#49332C]">Log Stock Usage</h3>
              <button onClick={() => setModalOpen(false)}><X className="h-4 w-4 text-[#49332C]" /></button>
            </div>
            <form onSubmit={handleLogUsage} className="space-y-3 text-xs">
              <select
                required
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
                className="w-full p-2.5 border border-[#EDE2CF] rounded-lg"
              >
                <option value="">Select Inventory Product</option>
                {inventoryItems.map((i) => (
                  <option key={i._id} value={i._id}>
                    {i.name} ({i.currentStock ?? 0} {i.unit || 'units'})
                  </option>
                ))}
              </select>
              <input required type="number" min={1} placeholder="Quantity Used" value={form.quantityUsed} onChange={(e) => setForm({ ...form, quantityUsed: Number(e.target.value) })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <input required placeholder="Purpose (e.g. Morning Alankaram)" value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[#EDE2CF] rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold">Submit Log</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
