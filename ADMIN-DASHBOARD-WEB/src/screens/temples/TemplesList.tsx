import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, Eye, RefreshCw } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const TemplesList = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['temples', page, searchTerm, statusFilter],
    queryFn: async () => {
      const res = await api.get('/temples', {
        params: { page, limit: 10, search: searchTerm, status: statusFilter || undefined },
      });
      return res.data;
    },
  });

  const temples = Array.isArray(data?.data)
    ? data.data
    : Array.isArray(data)
    ? data
    : [];
  const pagination = data?.pagination || { total: temples.length, page: 1, pages: 1 };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#49332C] tracking-tight">Temples Management</h1>
          <p className="text-[#49332C]/70 text-sm mt-1">Manage all registered temples in MongoDB.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => refetch()}
            className="px-3.5 py-2 bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C] text-sm font-medium rounded-xl hover:border-[#C69A45] transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} /> Refresh
          </button>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C] text-sm font-medium rounded-xl focus:outline-none focus:border-[#652D27]"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <Link
            to="/temples/new"
            className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] text-sm font-semibold rounded-xl hover:bg-[#49332C] transition-colors shadow-sm flex items-center gap-2"
          >
            <Plus size={16} /> Add Temple
          </Link>
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-[#EDE2CF] flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#C69A45]" />
            <input
              type="text"
              placeholder="Search by temple name, domain, or city..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-4 h-10 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-sm focus:outline-none focus:border-[#652D27] transition-all"
            />
          </div>
          <span className="text-xs font-semibold text-[#49332C]/65">{pagination.total} total</span>
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={6} columns={6} />
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-xs uppercase tracking-wider text-[#49332C]/70 font-semibold">
                  <th className="px-6 py-4">Temple Details</th>
                  <th className="px-6 py-4">Admin Contact</th>
                  <th className="px-6 py-4">Plan & Domain</th>
                  <th className="px-6 py-4">Metrics</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {temples.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12">
                      <EmptyState
                        title="No temples found"
                        description={searchTerm ? "No temples match your search criteria. Try a different keyword." : "No registered temples found in the database."}
                        actionLabel={searchTerm ? undefined : "Add First Temple"}
                        onAction={searchTerm ? undefined : () => window.location.href = '/temples/new'}
                      />
                    </td>
                  </tr>
                ) : (
                  temples.map((temple: any) => {
                    const addressStr =
                      typeof temple.address === 'object'
                        ? [temple.address?.city, temple.address?.state, temple.address?.country].filter(Boolean).join(', ')
                        : temple.address || '';
                    const isActive = temple.status === 'active';
                    return (
                      <tr key={temple._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-semibold text-[#49332C] text-sm mb-0.5">{temple.name}</div>
                          <div className="text-xs text-[#49332C]/65 truncate max-w-[240px]">{addressStr || 'No address set'}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-[#49332C] text-sm mb-0.5">{temple.adminContact?.name || 'Not assigned'}</div>
                          <div className="text-xs text-[#49332C]/65">{temple.adminContact?.email || temple.email || '-'}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] mb-1">
                            {temple.subscription?.planId?.name || 'Standard'}
                          </div>
                          <div className="text-xs text-[#49332C]/65">{temple.domain || '—'}</div>
                        </td>
                        <td className="px-6 py-4 text-xs text-[#49332C]">
                          <div>Revenue: ₹{(temple.totalRevenue || 0).toLocaleString()}</div>
                          <div className="text-[#49332C]/65">{temple.staffCount || 0} staff • {temple.devoteeCount || 0} devotees</div>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                              isActive
                                ? 'bg-[#FAF7EF] text-[#652D27] border border-[#C69A45]/40'
                                : 'bg-[#EDE2CF] text-[#49332C] border border-[#EDE2CF]'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-[#652D27]' : 'bg-[#49332C]'}`} />
                            {temple.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={`/temples/${temple._id}`}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:bg-[#FAF0DB] hover:border-[#C69A45] font-bold text-xs shadow-2xs transition-all cursor-pointer"
                            title="View Temple Details"
                          >
                            <Eye size={14} className="text-[#C69A45]" />
                            <span>View Details</span>
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>

        {pagination.pages > 1 && (
          <div className="p-4 border-t border-[#EDE2CF] flex items-center justify-between text-xs text-[#49332C]/70">
            <span>
              Page {pagination.page} of {pagination.pages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1.5 border border-[#EDE2CF] rounded-lg disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <button
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 border border-[#EDE2CF] rounded-lg disabled:opacity-40 cursor-pointer"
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
