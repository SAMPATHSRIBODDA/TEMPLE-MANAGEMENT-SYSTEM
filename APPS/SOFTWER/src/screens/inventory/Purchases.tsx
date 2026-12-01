import React, { useState, useMemo, useDeferredValue, useCallback } from 'react';
import { ShoppingCart, Plus, X } from 'lucide-react';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';

export default function Purchases() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ invoiceNumber: '', vendorId: '', productId: '', quantity: 1, unitPrice: 0 });

  const fetchPurchases = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pRes, vRes, prRes] = await Promise.all([
        api.get('/inventory/purchases'),
        api.get('/inventory/vendors'),
        api.get('/inventory', { params: { limit: 200 } }),
      ]);
      if (pRes.data?.success && Array.isArray(pRes.data.data)) setPurchases(pRes.data.data);
      if (vRes.data?.success && Array.isArray(vRes.data.data)) setVendors(vRes.data.data);
      if (prRes.data?.success && Array.isArray(prRes.data.data)) setProducts(prRes.data.data);
    } catch {
      setPurchases([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchPurchases();
  }, [fetchPurchases]);

  useRealtimeSync(fetchPurchases, ['inventory']);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/purchases', {
        invoiceNumber: form.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`,
        vendorId: form.vendorId,
        productId: form.productId,
        quantity: Number(form.quantity),
        unitPrice: Number(form.unitPrice),
      });
      setModalOpen(false);
      setForm({ invoiceNumber: '', vendorId: '', productId: '', quantity: 1, unitPrice: 0 });
      fetchPurchases();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to record purchase');
    }
  };

  const filtered = useMemo(
    () =>
      smartFilterAndSort(purchases, deferredSearch, (p) => [
        p.invoiceNumber,
        p.vendorId?.name,
        p.productId?.name,
        p.totalPrice,
      ]),
    [purchases, deferredSearch]
  );

  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filtered, currentPage, itemsPerPage]
  );

  const totalSpend = useMemo(
    () => filtered.reduce((sum, p) => sum + (Number(p.totalPrice) || 0), 0),
    [filtered]
  );

  return (
    <div className="animate-in fade-in duration-300 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
            <ShoppingCart className="h-4 w-4 text-[#C69A45]" /> Stock Inward (Purchases)
          </h3>
          <p className="text-xs text-[#49332C]/70">Record new stock arriving from vendors in MongoDB.</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center px-3.5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> New Purchase
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search invoice #, vendor, item..."
          onRefresh={fetchPurchases}
          isLoading={isLoading}
          totalCount={purchases.length}
          filteredCount={filtered.length}
          rightSlot={
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Spend: ₹{totalSpend.toLocaleString('en-IN')}
            </span>
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                {['Invoice #', 'Date', 'Vendor', 'Item Details', 'Total Amount'].map((col) => (
                  <th key={col} className={`px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase tracking-wider ${col === 'Total Amount' ? 'text-right' : ''}`}>
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#49332C]/60">
                    No purchase records found.
                  </td>
                </tr>
              ) : (
                paginated.map((p: any) => (
                  <tr key={p._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#652D27]">{p.invoiceNumber}</td>
                    <td className="px-4 py-2.5 text-[#49332C]/75">
                      {new Date(p.purchaseDate || p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5 font-bold text-[#49332C]">{p.vendorId?.name || 'Vendor'}</td>
                    <td className="px-4 py-2.5 text-[#49332C]/80">
                      {p.productId?.name || 'Item'} ({p.quantity} {p.productId?.unit || ''})
                    </td>
                    <td className="px-4 py-2.5 font-black text-[#49332C] text-right">
                      ₹{Number(p.totalPrice || 0).toLocaleString('en-IN')}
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
              <h3 className="font-bold text-[#49332C]">Record Stock Purchase</h3>
              <button onClick={() => setModalOpen(false)}><X className="h-4 w-4 text-[#49332C]" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <input placeholder="Invoice # (auto if blank)" value={form.invoiceNumber} onChange={(e) => setForm({ ...form, invoiceNumber: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <select required value={form.vendorId} onChange={(e) => setForm({ ...form, vendorId: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg">
                <option value="">Select Vendor</option>
                {vendors.map((v: any) => (
                  <option key={v._id} value={v._id}>{v.name}</option>
                ))}
              </select>
              <select required value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg">
                <option value="">Select Inventory Product</option>
                {products.map((pr: any) => (
                  <option key={pr._id} value={pr._id}>{pr.name} ({pr.currentStock ?? 0} {pr.unit})</option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input required type="number" min={1} placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} className="p-2.5 border border-[#EDE2CF] rounded-lg" />
                <input required type="number" min={0} placeholder="Unit Price (₹)" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} className="p-2.5 border border-[#EDE2CF] rounded-lg" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[#EDE2CF] rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold">Record Purchase</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
