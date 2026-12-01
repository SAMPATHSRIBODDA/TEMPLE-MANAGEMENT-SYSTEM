import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield,
  Clock,
  User,
  Wallet,
  Smartphone,
  CheckCircle2,
  Search,
  Filter,
  RefreshCw,
  Loader2,
  Calendar,
  Building2,
} from 'lucide-react';
import api from '../../services/api';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

interface AuditItem {
  _id: string;
  createdAt: string;
  userName: string;
  userEmail: string;
  userRole: string;
  action: string;
  ipAddress: string;
  details?: any;
  status: string;
}

export default function StaffAuditLogsViewer() {
  const [logs, setLogs] = useState<AuditItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState<'All' | 'Accountant' | 'Counter Staff' | 'Temple Admin'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);

  const fetchAuditLogs = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/system/audit-logs');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setLogs(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  useRealtimeSync(fetchAuditLogs, ['audit', 'auth']);

  // Filter & Search
  const filteredLogs = useMemo(() => {
    let list = logs;
    if (roleFilter !== 'All') {
      list = list.filter((l) => {
        const r = String(l.userRole || '').toLowerCase();
        return r.includes(roleFilter.toLowerCase());
      });
    }

    return smartFilterAndSort(list, searchQuery, (l) => [
      l.userName,
      l.userEmail,
      l.userRole,
      l.action,
      l.ipAddress,
    ]);
  }, [logs, roleFilter, searchQuery]);

  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredLogs.slice(start, start + itemsPerPage);
  }, [filteredLogs, currentPage, itemsPerPage]);

  // Counts
  const accountantLogins = logs.filter((l) => String(l.userRole || '').toLowerCase().includes('accountant')).length;
  const counterLogins = logs.filter((l) => String(l.userRole || '').toLowerCase().includes('counter')).length;
  const adminLogins = logs.filter((l) => String(l.userRole || '').toLowerCase().includes('admin')).length;

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#EDE2CF] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#49332C] flex items-center gap-2">
            <Shield className="h-5 w-5 text-[#C69A45]" /> Staff Login & Terminal Activity Audits
          </h2>
          <p className="text-xs text-[#49332C]/70 mt-0.5">
            Real-time security logs showing which Accountant, Counter Cashier, or Admin logged in, exact time, and IP terminal — strictly for this temple's staff.
          </p>
        </div>
        <button
          onClick={fetchAuditLogs}
          disabled={isLoading}
          className="flex items-center px-3.5 py-2 bg-[#FAF7EF] hover:bg-[#EDE2CF] border border-[#EDE2CF] text-[#652D27] rounded-lg font-bold text-xs cursor-pointer transition-all"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} />
          Refresh Audit Records
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <button
          onClick={() => setRoleFilter('All')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            roleFilter === 'All'
              ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-[#652D27]'
          }`}
        >
          <div className="flex justify-between items-center">
            <span className={roleFilter === 'All' ? 'text-[#FAF7EF]/80 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Total Staff Logins
            </span>
            <Shield className={`w-4 h-4 ${roleFilter === 'All' ? 'text-[#C69A45]' : 'text-[#652D27]'}`} />
          </div>
          <p className="text-xl font-black mt-1">{logs.length}</p>
        </button>

        <button
          onClick={() => setRoleFilter('Accountant')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            roleFilter === 'Accountant'
              ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-[#652D27]'
          }`}
        >
          <div className="flex justify-between items-center">
            <span className={roleFilter === 'Accountant' ? 'text-[#FAF7EF]/80 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Accountant Logins
            </span>
            <Wallet className={`w-4 h-4 ${roleFilter === 'Accountant' ? 'text-[#C69A45]' : 'text-[#652D27]'}`} />
          </div>
          <p className="text-xl font-black mt-1 text-[#C69A45]">{accountantLogins}</p>
        </button>

        <button
          onClick={() => setRoleFilter('Counter Staff')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            roleFilter === 'Counter Staff'
              ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-[#652D27]'
          }`}
        >
          <div className="flex justify-between items-center">
            <span className={roleFilter === 'Counter Staff' ? 'text-[#FAF7EF]/80 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Counter Staff Logins
            </span>
            <Smartphone className={`w-4 h-4 ${roleFilter === 'Counter Staff' ? 'text-[#C69A45]' : 'text-[#652D27]'}`} />
          </div>
          <p className="text-xl font-black mt-1">{counterLogins}</p>
        </button>

        <button
          onClick={() => setRoleFilter('Temple Admin')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            roleFilter === 'Temple Admin'
              ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-[#652D27]'
          }`}
        >
          <div className="flex justify-between items-center">
            <span className={roleFilter === 'Temple Admin' ? 'text-[#FAF7EF]/80 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Admin Logins
            </span>
            <Building2 className={`w-4 h-4 ${roleFilter === 'Temple Admin' ? 'text-[#C69A45]' : 'text-[#652D27]'}`} />
          </div>
          <p className="text-xl font-black mt-1">{adminLogins}</p>
        </button>
      </div>

      {/* Table */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Search by staff name, email, role, IP..."
          onRefresh={fetchAuditLogs}
          isLoading={isLoading}
          totalCount={logs.length}
          filteredCount={filteredLogs.length}
          rightSlot={
            roleFilter !== 'All' && (
              <button
                onClick={() => setRoleFilter('All')}
                className="text-xs font-bold text-[#652D27] underline cursor-pointer"
              >
                Clear Filter ({roleFilter})
              </button>
            )
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                <th className="px-4 py-3 text-[11px] font-bold text-[#652D27] uppercase">Staff Member</th>
                <th className="px-4 py-3 text-[11px] font-bold text-[#652D27] uppercase">Assigned Role</th>
                <th className="px-4 py-3 text-[11px] font-bold text-[#652D27] uppercase">Login Timestamp</th>
                <th className="px-4 py-3 text-[11px] font-bold text-[#652D27] uppercase">Terminal / IP</th>
                <th className="px-4 py-3 text-[11px] font-bold text-[#652D27] uppercase">Event Action</th>
                <th className="px-4 py-3 text-[11px] font-bold text-[#652D27] uppercase text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#49332C]/60">
                    No staff login audit records found.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const roleStr = String(log.userRole || '');
                  const isAccountant = roleStr.toLowerCase().includes('accountant');
                  const isCounter = roleStr.toLowerCase().includes('counter');

                  return (
                    <tr key={log._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#49332C]">{log.userName}</div>
                        <div className="text-[11px] text-[#49332C]/65 font-mono">{log.userEmail}</div>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold border ${
                            isAccountant
                              ? 'bg-amber-50 text-amber-900 border-amber-300'
                              : isCounter
                              ? 'bg-blue-50 text-blue-900 border-blue-300'
                              : 'bg-emerald-50 text-emerald-900 border-emerald-300'
                          }`}
                        >
                          {isAccountant && <Wallet className="w-3 h-3 mr-1 text-[#C69A45]" />}
                          {isCounter && <Smartphone className="w-3 h-3 mr-1 text-blue-700" />}
                          {!isAccountant && !isCounter && <Building2 className="w-3 h-3 mr-1 text-emerald-700" />}
                          {log.userRole}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-bold text-[#652D27] flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-[#C69A45]" />
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </div>
                        <div className="text-[10px] text-[#49332C]/60">
                          {new Date(log.createdAt).toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' })}
                        </div>
                      </td>

                      <td className="px-4 py-3 font-mono text-[#49332C]/80">
                        {log.ipAddress || '127.0.0.1'}
                      </td>

                      <td className="px-4 py-3">
                        <span className="font-mono text-[11px] text-[#49332C] bg-[#FAF7EF] px-2 py-0.5 rounded border border-[#EDE2CF]">
                          {log.action}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                          <CheckCircle2 className="w-3 h-3 mr-1" /> Authorized
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={filteredLogs.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>
    </div>
  );
}
