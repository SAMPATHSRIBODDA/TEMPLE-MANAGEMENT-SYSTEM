import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import { Search, Plus, Loader2, Edit } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const StaffList = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['staff', search, page],
    queryFn: async () => {
      const res = await api.get(`/staff?search=${search}&page=${page}&limit=10`);
      return res.data;
    }
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Staff Management</h1>
          <p className="text-gray-500 text-sm mt-1">Manage temple employees and roles.</p>
        </div>
        <button 
          onClick={() => navigate('/staff/new')}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary-dark transition-colors shadow-sm"
        >
          <Plus size={16} />
          Add Employee
        </button>
      </div>

      <div className="bg-white/60 backdrop-blur-xl rounded-2xl border border-white/40 shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-white/40 flex flex-col sm:flex-row justify-between gap-4">
          <div className="relative w-full max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by name or code..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-9 pr-3 py-2 w-full border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto flex-1">
          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={6} columns={6} />
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-white/40 border-b border-gray-100 text-xs uppercase tracking-wider text-gray-500 font-semibold">
                  <th className="px-5 py-4">Employee Code</th>
                  <th className="px-5 py-4">Name</th>
                  <th className="px-5 py-4">Designation</th>
                  <th className="px-5 py-4">Department</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data?.data?.map((employee: any) => (
                  <tr key={employee._id} className="hover:bg-gray-50/50 transition-colors text-sm">
                    <td className="px-5 py-4 font-semibold text-gray-900">{employee.employeeCode}</td>
                    <td className="px-5 py-4 font-medium text-gray-900">{employee.firstName} {employee.lastName}</td>
                    <td className="px-5 py-4 text-gray-600">{employee.designation}</td>
                    <td className="px-5 py-4 text-gray-600">{employee.department || '-'}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${
                        employee.status === 'active' ? 'bg-success/10 text-success' : 
                        employee.status === 'on_leave' ? 'bg-warning/10 text-warning' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {employee.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 flex items-center justify-end gap-3">
                      <button 
                        onClick={() => navigate(`/staff/${employee._id}/edit`)}
                        className="text-gray-400 hover:text-primary transition-colors"
                      >
                        <Edit size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {data?.data?.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-8">
                      <EmptyState
                        title="No staff members found"
                        description={search ? "No staff records match your search query." : "No staff members registered in the system yet."}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        
        {/* Pagination */}
        {data?.pagination && data.pagination.pages > 1 && (
          <div className="p-4 border-t border-gray-100 flex justify-between items-center bg-gray-50/50">
            <span className="text-sm text-gray-500">
              Page {data.pagination.page} of {data.pagination.pages}
            </span>
            <div className="flex gap-2">
              <button 
                disabled={page === 1}
                onClick={() => setPage(p => p - 1)}
                className="px-3 py-1 bg-white border border-gray-200 rounded text-sm disabled:opacity-50"
              >
                Prev
              </button>
              <button 
                disabled={page === data.pagination.pages}
                onClick={() => setPage(p => p + 1)}
                className="px-3 py-1 bg-white border border-gray-200 rounded text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
