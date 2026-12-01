import React, { useState, useCallback, useMemo, useDeferredValue } from 'react';
import { PackageOpen, AlertTriangle, Plus, X } from 'lucide-react';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';
import { useToast } from '../../components/common/ToastContext';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

const PRODUCT_CATEGORIES = ['Raw Material', 'Consumable', 'Asset'] as const;

export default function CurrentStock() {
  const { showSuccess, showError } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Consumable',
    currentStock: 0,
    reorderLevel: 10,
    unit: 'Kg',
  });

  const fetchStock = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/inventory', { params: { limit: 200 } });
      if (res.data?.success && Array.isArray(res.data.data)) {
        setItems(
          res.data.data.map((p: any) => {
            const qty = p.currentStock ?? 0;
            const threshold = p.reorderLevel ?? 10;
            return {
              _id: p._id,
              id: p._id?.slice(-6)?.toUpperCase() || 'ITM',
              name: p.name,
              category: p.category || 'Consumable',
              quantity: qty,
              unit: p.unit || 'Units',
              minThreshold: threshold,
              status: qty <= threshold ? 'Low' : 'Good',
            };
          })
        );
      }
    } catch {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchStock();
  }, [fetchStock]);

  useRealtimeSync(fetchStock, ['inventory', 'laddus']);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory', {
        name: form.name,
        category: form.category,
        currentStock: Number(form.currentStock),
        reorderLevel: Number(form.reorderLevel),
        unit: form.unit,
      });
      setModalOpen(false);
      setForm({ name: '', category: 'Consumable', currentStock: 0, reorderLevel: 10, unit: 'Kg' });
      showSuccess(`Inventory item "${form.name}" saved successfully.`);
      fetchStock();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to save inventory item');
    }
  };

  const filteredItems = useMemo(
    () => smartFilterAndSort(items, deferredSearch, (i) => [i.id, i.name, i.category, i.unit, i.status, i.quantity]),
    [items, deferredSearch]
  );

  const paginatedItems = useMemo(
    () => filteredItems.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredItems, currentPage, itemsPerPage]
  );

  const totalUnits = useMemo(
    () => filteredItems.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
    [filteredItems]
  );

  return (
    <div className="animate-in fade-in duration-300 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
            <PackageOpen className="h-4 w-4 text-[#C69A45]" /> Current Stock Levels
          </h3>
          <p className="text-xs text-[#49332C]/70">Real-time inventory levels & threshold alerts from MongoDB</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-[#652D27] text-[#FAF7EF]">
            Total Units: {totalUnits.toLocaleString('en-IN')}
          </span>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center px-3 py-1.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1 text-[#C69A45]" /> Add Item
          </button>
        </div>
      </div>

      {items.some((i) => i.status === 'Low') && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {items
            .filter((i) => i.status === 'Low')
            .map((item) => (
              <div key={item._id || item.id} className="bg-[#FAF7EF] border border-[#652D27]/35 p-3 rounded-xl flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-[#652D27] mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-bold text-[#652D27] text-xs">{item.name} low stock</h4>
                  <p className="text-[11px] text-[#49332C]/80 mt-0.5">
                    Current: {item.quantity} {item.unit} (Min: {item.minThreshold})
                  </p>
                </div>
              </div>
            ))}
        </div>
      )}

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search item name, ID, category..."
          onRefresh={fetchStock}
          isLoading={isLoading}
          totalCount={items.length}
          filteredCount={filteredItems.length}
        />

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={6} columns={6} />
            </div>
          ) : (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                  {['Item ID', 'Name', 'Category', 'Qty', 'Unit', 'Status'].map((col) => (
                    <th key={col} className={`px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase tracking-wider ${col === 'Qty' ? 'text-right' : ''}`}>
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8">
                      <EmptyState
                        title="No inventory items found"
                        description={searchQuery ? "No items match your search filter." : "No inventory stock items have been recorded yet."}
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((item) => (
                    <tr key={item._id || item.id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#652D27]">{item.id}</td>
                      <td className="px-4 py-2.5 font-bold text-[#49332C]">{item.name}</td>
                      <td className="px-4 py-2.5 text-[#49332C]/75">{item.category}</td>
                      <td className="px-4 py-2.5 font-black text-right text-[#49332C]">{item.quantity}</td>
                      <td className="px-4 py-2.5 text-[#49332C]/75">{item.unit}</td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${item.status === 'Good' ? 'bg-[#EDE2CF] text-[#652D27]' : 'bg-[#652D27] text-[#FAF7EF]'}`}>
                          {item.status === 'Good' ? 'In Stock' : 'Low Stock'}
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
          totalItems={filteredItems.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-[#49332C]">Add Inventory Item</h3>
              <button onClick={() => setModalOpen(false)}><X className="h-4 w-4 text-[#49332C]" /></button>
            </div>
            <form onSubmit={handleAddItem} className="space-y-3 text-xs">
              <input required placeholder="Item Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg">
                {PRODUCT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" min={0} placeholder="Initial Stock" value={form.currentStock} onChange={(e) => setForm({ ...form, currentStock: Number(e.target.value) })} className="p-2.5 border border-[#EDE2CF] rounded-lg" />
                <input type="number" min={0} placeholder="Reorder Level" value={form.reorderLevel} onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })} className="p-2.5 border border-[#EDE2CF] rounded-lg" />
                <input required placeholder="Unit (kg, pcs)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className="p-2.5 border border-[#EDE2CF] rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[#EDE2CF] rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
