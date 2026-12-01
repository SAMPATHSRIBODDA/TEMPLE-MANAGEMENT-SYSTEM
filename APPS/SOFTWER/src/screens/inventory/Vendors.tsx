import React, { useState, useMemo, useDeferredValue, useCallback } from 'react';
import { Truck, Plus, X } from 'lucide-react';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';

export default function Vendors() {
  const [vendors, setVendors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', contactPerson: '', phone: '', supplies: '' });

  const fetchVendors = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/inventory/vendors');
      if (res.data?.success && Array.isArray(res.data.data)) setVendors(res.data.data);
    } catch {
      setVendors([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  useRealtimeSync(fetchVendors, ['inventory']);

  const handleAddVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/inventory/vendors', {
        name: form.name,
        contactPerson: form.contactPerson,
        phone: form.phone,
        suppliedCategories: form.supplies
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setModalOpen(false);
      setForm({ name: '', contactPerson: '', phone: '', supplies: '' });
      fetchVendors();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to add vendor');
    }
  };

  const filtered = useMemo(
    () =>
      smartFilterAndSort(vendors, deferredSearch, (v) => [
        v.name,
        v.contactPerson,
        v.phone,
        Array.isArray(v.suppliedCategories) ? v.suppliedCategories.join(' ') : v.supplies,
      ]),
    [vendors, deferredSearch]
  );

  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filtered, currentPage, itemsPerPage]
  );

  return (
    <div className="animate-in fade-in duration-300 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h3 className="text-base font-bold text-[#49332C] flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#C69A45]" /> Vendor Management
          </h3>
          <p className="text-xs text-[#49332C]/70">Manage suppliers stored in MongoDB.</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center px-3.5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs transition-colors shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Add Vendor
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search vendor, contact, phone, supplies..."
          onRefresh={fetchVendors}
          isLoading={isLoading}
          totalCount={vendors.length}
          filteredCount={filtered.length}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                {['Business Name', 'Contact Person', 'Phone', 'Supplies', 'Status'].map((col) => (
                  <th key={col} className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-[#49332C]/60">
                    No vendors found.
                  </td>
                </tr>
              ) : (
                paginated.map((vendor: any) => (
                  <tr key={vendor._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                    <td className="px-4 py-2.5 font-bold text-[#49332C]">{vendor.name}</td>
                    <td className="px-4 py-2.5 text-[#49332C]/80">{vendor.contactPerson || '—'}</td>
                    <td className="px-4 py-2.5 text-[#49332C]/80">{vendor.phone}</td>
                    <td className="px-4 py-2.5 text-[#49332C]/75">
                      {Array.isArray(vendor.suppliedCategories) && vendor.suppliedCategories.length > 0
                        ? vendor.suppliedCategories.join(', ')
                        : vendor.supplies || '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EDE2CF] text-[#652D27]">
                        {vendor.status || 'active'}
                      </span>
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
              <h3 className="font-bold text-[#49332C]">Add New Vendor</h3>
              <button onClick={() => setModalOpen(false)}><X className="h-4 w-4 text-[#49332C]" /></button>
            </div>
            <form onSubmit={handleAddVendor} className="space-y-3 text-xs">
              <input required placeholder="Business Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <input placeholder="Contact Person" value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <input required placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <input placeholder="Supplies (e.g. Rice, Ghee)" value={form.supplies} onChange={(e) => setForm({ ...form, supplies: e.target.value })} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 border border-[#EDE2CF] rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold">Save Vendor</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
