import React, { useState, useMemo, useDeferredValue, useCallback } from 'react';
import { Plus, Edit2, Trash2, Check, X, ShieldAlert, Loader2 } from 'lucide-react';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';
import { useToast } from '../../components/common/ToastContext';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

interface Staff {
  _id: string;
  id: string;
  firstName: string;
  lastName: string;
  name: string;
  designation: string;
  phone: string;
  department: string;
  baseSalary: number;
  status: 'active' | 'on_leave' | 'terminated';
  createdAt?: string;
}

export default function StaffDirectory() {
  const { showSuccess, showError } = useToast();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    designation: 'Counter Staff',
    department: 'Ticketing',
    email: '',
    password: '',
    phone: '',
    baseSalary: 15000,
    status: 'active' as Staff['status'],
  });

  const fetchStaff = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/staff', { params: { limit: 200 } });
      if (res.data?.success && Array.isArray(res.data.data)) {
        setStaff(
          res.data.data.map((e: any) => ({
            _id: e._id,
            id: e.employeeCode || e._id?.slice(-6)?.toUpperCase() || 'EMP',
            firstName: e.firstName || '',
            lastName: e.lastName || '',
            name: `${e.firstName || ''} ${e.lastName || ''}`.trim() || 'Staff',
            designation: e.designation || 'Staff',
            department: e.department || 'Operations',
            phone: e.contactDetails?.phone || '-',
            baseSalary: Number(e.baseSalary) || 0,
            status: e.status || 'active',
            createdAt: e.createdAt || e.updatedAt || new Date().toISOString(),
          }))
        );
      }
    } catch {
      setStaff([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchStaff();
  }, [fetchStaff]);

  useRealtimeSync(fetchStaff, ['staff']);

  const filteredStaff = useMemo(
    () => smartFilterAndSort(staff, deferredQuery, (s) => [s.id, s.name, s.designation, s.phone, s.department, s.status]),
    [staff, deferredQuery]
  );

  const paginatedStaff = useMemo(
    () => filteredStaff.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredStaff, currentPage, itemsPerPage]
  );

  const handleAdd = () => {
    setEditingStaff(null);
    setFormData({
      firstName: '',
      lastName: '',
      designation: 'Counter Staff',
      department: 'Ticketing',
      email: '',
      password: '',
      phone: '',
      baseSalary: 15000,
      status: 'active',
    });
    setIsModalOpen(true);
  };

  const handleEdit = (s: Staff) => {
    setEditingStaff(s);
    setFormData({
      firstName: s.firstName,
      lastName: s.lastName,
      designation: s.designation,
      department: s.department,
      email: '',
      password: '',
      phone: s.phone === '-' ? '' : s.phone,
      baseSalary: s.baseSalary,
      status: s.status,
    });
    setIsModalOpen(true);
  };

  const handleToggleStatus = async (s: Staff) => {
    if (!window.confirm('Toggle this employee active status?')) return;
    await api.put(`/staff/${s._id}`, { status: s.status === 'active' ? 'terminated' : 'active' });
    fetchStaff();
  };

  const handleDelete = async (s: Staff) => {
    if (!window.confirm(`Delete employee ${s.name}?`)) return;
    await api.delete(`/staff/${s._id}`);
    fetchStaff();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload: any = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        designation: formData.designation,
        department: formData.department,
        baseSalary: Number(formData.baseSalary) || 0,
        phone: formData.phone.trim(),
        contactDetails: {
          phone: formData.phone.trim(),
          ...(formData.email ? { email: formData.email.trim().toLowerCase() } : {}),
        },
        status: formData.status,
      };

      if (formData.email) payload.email = formData.email.trim().toLowerCase();
      if (formData.password) payload.password = formData.password;

      if (editingStaff) {
        await api.put(`/staff/${editingStaff._id}`, payload);
      } else {
        await api.post('/staff', payload);
      }
      setIsModalOpen(false);
      showSuccess(editingStaff ? `Staff member "${formData.firstName}" updated.` : `Staff member "${formData.firstName}" added with login credentials.`);
      fetchStaff();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to save staff record');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-4">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-base font-bold text-[#49332C]">Staff Directory</h2>
          <p className="text-[#49332C]/70 text-xs">Manage temple employees stored in MongoDB.</p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center px-3.5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs shadow-xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Add Staff
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search name, ID, role, phone..."
          onRefresh={fetchStaff}
          isLoading={isLoading}
          totalCount={staff.length}
          filteredCount={filteredStaff.length}
          rightSlot={
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Active: {filteredStaff.filter((s) => s.status === 'active').length}
            </span>
          }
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
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Employee Code</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Name</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Designation</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Contact</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Registered Date & Time</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Status</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {paginatedStaff.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8">
                      <EmptyState
                        title="No staff members found"
                        description={searchQuery ? "No staff records match your search query." : "No employees registered yet."}
                      />
                    </td>
                  </tr>
                ) : (
                  paginatedStaff.map((s) => (
                    <tr key={s._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#652D27]">{s.id}</td>
                      <td className="px-4 py-2.5 text-[#49332C] font-bold">{s.name}</td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                          {s.designation}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[#49332C]/75 font-mono">{s.phone}</td>
                      <td className="px-4 py-2.5 text-[#49332C]/80 font-mono text-[11px]">
                        {s.createdAt ? (
                          new Date(s.createdAt).toLocaleString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            second: '2-digit',
                            hour12: true,
                          })
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        {s.status === 'active' ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EDE2CF] text-[#652D27]">
                            <Check className="h-3 w-3 mr-1" /> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C]/70">
                            <X className="h-3 w-3 mr-1" /> {s.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                        <button onClick={() => handleEdit(s)} title="Edit" className="p-1 text-[#C69A45] hover:text-[#652D27] rounded cursor-pointer">
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => handleToggleStatus(s)} title="Toggle Status" className="p-1 text-[#652D27] rounded cursor-pointer">
                          <ShieldAlert className="h-3.5 w-3.5" />
                        </button>
                        <button onClick={() => handleDelete(s)} title="Delete" className="p-1 text-red-700 rounded cursor-pointer">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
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
          totalItems={filteredStaff.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] rounded-2xl w-full max-w-lg border border-[#EDE2CF] p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#49332C]">
                  {editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'}
                </h3>
                <p className="text-[11px] text-[#49332C]/70">
                  Provision staff members, counter cashiers, and accountants for this temple.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-[#49332C]/60 hover:text-[#652D27]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">First Name *</label>
                  <input
                    required
                    placeholder="First Name"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Last Name *</label>
                  <input
                    required
                    placeholder="Last Name"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Role / Designation *</label>
                  <select
                    value={formData.designation}
                    onChange={(e) => {
                      const des = e.target.value;
                      let dept = formData.department;
                      if (des === 'Counter Staff') dept = 'Ticketing';
                      else if (des === 'Accountant') dept = 'Finance & Accounts';
                      setFormData({ ...formData, designation: des, department: dept });
                    }}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  >
                    <option value="Counter Staff">Counter Staff (POS Billing)</option>
                    <option value="Accountant">Accountant (Ledgers & Audits)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Department</label>
                  <input
                    placeholder="Department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              {/* Login Credentials Section */}
              <div className="p-3 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#652D27] uppercase tracking-wider">
                    Software Login Credentials
                  </span>
                  <span className="text-[10px] text-[#C69A45] font-semibold">
                    {formData.designation === 'Counter Staff' || formData.designation === 'Accountant' ? 'Required for Software Access' : 'Optional'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#49332C]/75 mb-0.5">Email Address</label>
                    <input
                      type="email"
                      required={formData.designation === 'Counter Staff' || formData.designation === 'Accountant'}
                      placeholder={formData.designation === 'Accountant' ? 'accountant@tirtha.in' : 'counter@tirtha.in'}
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full p-2 border border-[#EDE2CF] rounded-lg bg-white text-[#49332C]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[#49332C]/75 mb-0.5">
                      Password {editingStaff ? '(Keep unchanged)' : '*'}
                    </label>
                    <input
                      type="password"
                      required={!editingStaff && (formData.designation === 'Counter Staff' || formData.designation === 'Accountant')}
                      placeholder={editingStaff ? '••••••••' : 'Min 6 chars'}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full p-2 border border-[#EDE2CF] rounded-lg bg-white text-[#49332C]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Phone Number *</label>
                  <input
                    required
                    placeholder="+91 9876543210"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Base Monthly Salary (₹)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    placeholder="15000"
                    value={formData.baseSalary}
                    onChange={(e) => setFormData({ ...formData, baseSalary: Number(e.target.value) })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE2CF] rounded-lg text-[#49332C] hover:bg-[#FAF7EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A45]" />}
                  {isSubmitting ? 'Saving...' : 'Save Staff Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
