import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import {
  HeartHandshake,
  Search,
  Plus,
  RefreshCw,
  Clock,
  Send,
  Building2,
  Wallet,
  Smartphone,
  Banknote,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TableSkeleton } from '../../components/common/TableSkeleton';
import { EmptyState } from '../../components/common/EmptyState';

export const DonationsList = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [methodFilter, setMethodFilter] = useState('All');
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['donations', search, sourceFilter, methodFilter, page],
    queryFn: async () => {
      const params: Record<string, any> = {
        search,
        page,
        limit: 15,
      };
      if (sourceFilter !== 'All') params.source = sourceFilter;
      if (methodFilter !== 'All') params.paymentMethod = methodFilter;

      const res = await api.get('/donations', { params });
      return res.data;
    },
  });

  const donations = data?.data || [];
  const summary = data?.summary || { totalAmount: 0, cashTotal: 0, onlineTotal: 0, count: 0 };

  const handleExportCsv = () => {
    if (donations.length === 0) return;
    const header = [
      'Receipt #',
      'Donor Name',
      'Phone',
      'Gotra',
      'PAN',
      'Category',
      'Amount (INR)',
      'Payment Method',
      'Channel Source',
      'Collected By',
      'Submitted To',
      'Date & Timestamp',
    ];
    const rows = donations.map((d: any) => [
      `"${d.receiptNumber || d._id}"`,
      `"${d.donorName || ''}"`,
      `"${d.donorPhone || ''}"`,
      `"${d.gotra || ''}"`,
      `"${d.panNumber || ''}"`,
      `"${d.donationCategory || ''}"`,
      d.amount || 0,
      `"${d.paymentMethod || 'Cash'}"`,
      `"${d.source || 'Counter Staff'}"`,
      `"${d.collectedBy?.name || 'Staff'}"`,
      `"${d.submittedTo || 'Main Temple Treasury'}"`,
      `"${new Date(d.createdAt).toLocaleString('en-IN')}"`,
    ]);

    const csv = [header, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', `donations-ledger-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Donations & Hundi Operations</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#652D27] text-[#FAF7EF]">
              Unified Ledger
            </span>
          </div>
          <p className="text-gray-500 text-sm mt-1">
            Real-time audit across Mobile App, Counter Staff, and Accountant Desk collections.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCsv}
            disabled={donations.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-gray-200 text-gray-700 text-sm font-semibold rounded-xl hover:bg-gray-50 transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
          >
            <FileSpreadsheet size={15} className="text-[#C69A45]" />
            Export CSV
          </button>
          <button
            onClick={() => refetch()}
            className="p-2 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 shadow-2xs"
            title="Refresh Ledger"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 border border-[#EDE2CF] shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Total Collections</span>
            <HeartHandshake className="w-4 h-4 text-[#652D27]" />
          </div>
          <div className="text-2xl font-black text-[#652D27] font-mono">
            ₹{summary.totalAmount.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">{summary.count} Total Donation Receipts</div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 border border-[#EDE2CF] shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Cash at Counter</span>
            <Banknote className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 font-mono">
            ₹{summary.cashTotal.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Physical Currency Received</div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 border border-[#EDE2CF] shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>Online & Razorpay</span>
            <Smartphone className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-700 font-mono">
            ₹{summary.onlineTotal.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Razorpay, UPI & Gateway Payments</div>
        </div>

        <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 border border-[#EDE2CF] shadow-xs">
          <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider mb-2">
            <span>WhatsApp Dispatches</span>
            <Send className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-[#652D27] font-mono">
            {donations.filter((d: any) => d.whatsAppReceiptStatus?.sent).length}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">Receipts Delivered to Mobile</div>
        </div>
      </div>

      {/* Main Ledger Table Card */}
      <div className="bg-white/80 backdrop-blur-xl rounded-2xl border border-[#EDE2CF] shadow-xs overflow-hidden flex flex-col">
        {/* Filters Strip */}
        <div className="p-4 border-b border-[#EDE2CF] flex flex-wrap justify-between items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search donor name, mobile, receipt #, gotra..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-9 pr-3 py-2 w-full border border-[#EDE2CF] rounded-xl text-xs bg-[#FAF7EF] focus:border-[#652D27] outline-none font-medium"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Source Channel Filter */}
            <div className="flex items-center gap-1 bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF]">
              {['All', 'Mobile App', 'Counter Staff', 'Accountant Desk'].map((src) => (
                <button
                  key={src}
                  onClick={() => {
                    setSourceFilter(src);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    sourceFilter === src
                      ? 'bg-[#652D27] text-[#FAF7EF] shadow-2xs'
                      : 'text-[#49332C] hover:bg-white'
                  }`}
                >
                  {src}
                </button>
              ))}
            </div>

            {/* Payment Method Filter */}
            <div className="flex items-center gap-1 bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF]">
              {['All', 'Cash', 'UPI', 'Razorpay', 'Card'].map((pm) => (
                <button
                  key={pm}
                  onClick={() => {
                    setMethodFilter(pm);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    methodFilter === pm
                      ? 'bg-[#652D27] text-[#FAF7EF] shadow-2xs'
                      : 'text-[#49332C] hover:bg-white'
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="overflow-x-auto flex-1">
          {isLoading ? (
            <div className="p-4">
              <TableSkeleton rows={8} columns={9} />
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[1050px] text-xs">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] text-[11px] uppercase tracking-wider text-[#652D27] font-bold">
                  <th className="px-4 py-3">Receipt #</th>
                  <th className="px-4 py-3">Donor & Mobile</th>
                  <th className="px-4 py-3">Cause / Scheme</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Payment Mode</th>
                  <th className="px-4 py-3">Channel Source</th>
                  <th className="px-4 py-3">Collected By</th>
                  <th className="px-4 py-3">Submitted To</th>
                  <th className="px-4 py-3">Date & Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {donations.map((d: any) => (
                  <tr key={d._id} className="hover:bg-amber-50/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-[#652D27]">
                      {d.receiptNumber || d._id.slice(-8).toUpperCase()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-bold text-gray-900">{d.donorName}</div>
                      <div className="text-[11px] text-gray-500 font-mono">
                        {d.donorPhone || '—'} {d.gotra ? `• Gotra: ${d.gotra}` : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                        {d.donationCategory}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-gray-900">
                      ₹{Number(d.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          d.paymentMethod === 'Cash'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : d.paymentMethod === 'Razorpay' || d.paymentMethod === 'Online'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {d.paymentMethod}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-[11px] font-semibold text-gray-700 bg-gray-100 px-2 py-0.5 rounded">
                        {d.source || 'Counter Staff'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <div className="font-medium">{d.collectedBy?.name || 'Staff'}</div>
                      <div className="text-[10px] text-gray-400">{d.collectedBy?.role || 'Counter'}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-medium">
                      {d.submittedTo || 'Main Temple Treasury'}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-gray-600">
                      {new Date(d.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: true,
                      })}
                    </td>
                  </tr>
                ))}
                {donations.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-12">
                      <EmptyState
                        title="No donation entries found"
                        description={
                          search
                            ? 'No donation records match your search criteria.'
                            : 'No donations have been recorded in this ledger yet.'
                        }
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
          <div className="p-4 border-t border-[#EDE2CF] flex justify-between items-center bg-[#FAF7EF]/60">
            <span className="text-xs text-gray-500">
              Page {data.pagination.page} of {data.pagination.pages} ({data.pagination.total} records)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 bg-white border border-[#EDE2CF] rounded-lg text-xs font-bold disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page === data.pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 bg-white border border-[#EDE2CF] rounded-lg text-xs font-bold disabled:opacity-40"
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
