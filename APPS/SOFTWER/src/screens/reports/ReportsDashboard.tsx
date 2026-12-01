import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Printer,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { exportToCSV } from '../../utils/exportUtils';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import Pagination from '../../components/common/Pagination';
import ListToolbar from '../../components/common/ListToolbar';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';

const reportCategories = [
  { group: 'Revenue Reports', reports: ['Daily Revenue', 'Monthly Revenue', 'Yearly Revenue'] },
  { group: 'Module Reports', reports: ['Darshan Revenue', 'Entry Ticket Revenue', 'Laddu Revenue', 'Donation Report'] },
  { group: 'Financial Reports', reports: ['Collection Summary', 'Refund Report', 'Tax Report'] },
];

const COLORS = ['#652D27', '#C69A45', '#49332C', '#EDE2CF'];

export default function ReportsDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeReport = searchParams.get('report') || 'Daily Revenue';
  const setActiveReport = (report: string) => setSearchParams({ report });
  const [fromDate, setFromDate] = useState(new Date().toISOString().split('T')[0]);
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);

  const [reportData, setReportData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rowSearch, setRowSearch] = useState('');
  const deferredRowSearch = useDeferredValue(rowSearch);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const getPeriod = (report: string) => {
    if (report.includes('Monthly')) return 'monthly';
    if (report.includes('Yearly')) return 'yearly';
    return 'daily';
  };

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get('/transactions/reports', {
        params: { period: getPeriod(activeReport), fromDate, toDate, report: activeReport },
      });
      if (res.data?.success && Array.isArray(res.data.data)) {
        setReportData(res.data.data);
      } else {
        setReportData([]);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load report data from backend.');
      setReportData([]);
    } finally {
      setIsLoading(false);
    }
  }, [activeReport, fromDate, toDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  useRealtimeSync(fetchReport);

  const chartData = useMemo(
    () =>
      reportData.map((d: any, idx: number) => ({
        name: d._id || d.name || `Row ${idx + 1}`,
        value: Number(d.total ?? d.value ?? 0),
        cash: Number(d.cash ?? 0),
        online: Number(d.online ?? 0),
        color: COLORS[idx % COLORS.length],
      })),
    [reportData]
  );

  const filteredRows = useMemo(
    () => smartFilterAndSort(chartData, deferredRowSearch),
    [chartData, deferredRowSearch]
  );

  const paginatedRows = useMemo(
    () => filteredRows.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredRows, currentPage, itemsPerPage]
  );

  const totalReportSum = useMemo(
    () => filteredRows.reduce((s: number, r: any) => s + (Number(r.value) || 0), 0),
    [filteredRows]
  );

  const chartType = activeReport.includes('Collection') ? 'pie' : 'area';

  const handleExport = (format: 'csv' | 'pdf' | 'print') => {
    if (format === 'csv') {
      exportToCSV(`${activeReport.replace(/\s+/g, '_')}_${fromDate}`, chartData);
    } else {
      window.print();
    }
  };

  return (
    <div className="flex flex-col gap-5 animate-in fade-in duration-500 pb-10">
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-[#EDE2CF]">
          <div>
            <h2 className="text-xl font-bold text-[#49332C]">Financial Reports</h2>
            <p className="text-xs text-[#49332C]/70 mt-0.5">Database-aggregated revenue and financial reports.</p>
          </div>
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF] w-fit">
            Active: {activeReport}
          </span>
        </div>

        <div className="flex flex-wrap gap-5 items-start">
          {reportCategories.map((cat, idx) => (
            <div key={idx} className="flex flex-col gap-2">
              <span className="text-[11px] font-bold text-[#C69A45] uppercase tracking-[0.14em] pl-1">{cat.group}</span>
              <div className="flex flex-wrap gap-2">
                {cat.reports.map((type) => (
                  <button
                    key={type}
                    onClick={() => setActiveReport(type)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all border ${
                      activeReport === type
                        ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] ring-2 ring-[#C69A45]/40 shadow-sm'
                        : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45] hover:bg-[#FFFFFF]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-[#C69A45]/35 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-[#652D27] text-[#FAF7EF]">
          <div>
            <h2 className="text-xl font-bold text-[#FAF7EF]">{activeReport}</h2>
            <p className="text-xs text-[#FAF7EF]/80 mt-1">Aggregated from MongoDB transactions.</p>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 w-full xl:w-auto">
            <div className="flex items-center gap-2 bg-[#FAF7EF] border border-[#C69A45]/45 rounded-xl p-1 shadow-sm">
              <div className="relative">
                <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#652D27]" />
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="pl-8 pr-2.5 py-1.5 text-sm bg-transparent outline-none text-[#49332C] font-semibold"
                />
              </div>
              <span className="text-[#C69A45] font-bold text-xs uppercase">to</span>
              <div className="relative">
                <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#652D27]" />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="pl-8 pr-2.5 py-1.5 text-sm bg-transparent outline-none text-[#49332C] font-semibold"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={fetchReport} className="p-2 bg-[#FAF7EF]/15 text-[#FAF7EF] rounded-xl border border-[#C69A45]/40 cursor-pointer" title="Refresh">
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </button>
              <button onClick={() => handleExport('print')} className="p-2 bg-[#FAF7EF]/15 text-[#FAF7EF] rounded-xl border border-[#C69A45]/40 cursor-pointer" title="Print">
                <Printer className="h-4 w-4" />
              </button>
              <button onClick={() => handleExport('csv')} className="flex items-center px-4 py-2 bg-[#C69A45] text-[#49332C] rounded-xl text-sm font-bold cursor-pointer">
                <FileSpreadsheet className="h-4 w-4 mr-1.5" /> Excel / CSV
              </button>
              <button onClick={() => handleExport('pdf')} className="flex items-center px-4 py-2 bg-[#FAF7EF] text-[#652D27] rounded-xl text-sm font-bold cursor-pointer">
                <Download className="h-4 w-4 mr-1.5" /> Print / PDF
              </button>
            </div>
          </div>
        </div>

        <div className="p-6 flex flex-col gap-6 bg-[#FAF7EF]/60">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">{error}</div>
          )}

          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 bg-[#FAF7EF] border-b border-[#EDE2CF] flex items-center justify-between">
              <h3 className="font-bold text-[#49332C] flex items-center">
                {chartType === 'area' ? (
                  <TrendingUp className="w-5 h-5 mr-2 text-[#C69A45]" />
                ) : chartType === 'pie' ? (
                  <PieChartIcon className="w-5 h-5 mr-2 text-[#C69A45]" />
                ) : (
                  <BarChart3 className="w-5 h-5 mr-2 text-[#C69A45]" />
                )}
                Visual Analytics
              </h3>
              <span className="text-xs font-semibold text-[#652D27] bg-[#FFFFFF] px-2.5 py-1 rounded-full border border-[#EDE2CF]">
                {chartData.length} periods
              </span>
            </div>

            <div className="h-[280px] w-full p-6">
              {chartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-sm text-[#49332C]/60">
                  No records found for this report period.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'pie' ? (
                    <PieChart>
                      <Pie data={chartData} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={4} dataKey="value">
                        {chartData.map((entry: any, index: number) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: any) => `₹${Number(value).toLocaleString('en-IN')}`} />
                      <Legend />
                    </PieChart>
                  ) : (
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#652D27" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#652D27" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#49332C' }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#49332C' }} tickFormatter={(val) => `₹${val}`} />
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EDE2CF" />
                      <Tooltip formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Revenue']} />
                      <Area type="monotone" dataKey="value" stroke="#652D27" strokeWidth={3} fill="url(#colorVal)" />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden flex-1">
            <ListToolbar
              searchQuery={rowSearch}
              onSearchChange={(val) => {
                setRowSearch(val);
                setCurrentPage(1);
              }}
              placeholder="Fuzzy search period, cash, online, revenue..."
              onRefresh={fetchReport}
              isLoading={isLoading}
              totalCount={chartData.length}
              filteredCount={filteredRows.length}
              rightSlot={
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
                  Total: ₹{totalReportSum.toLocaleString('en-IN')}
                </span>
              }
            />

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                    <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Period</th>
                    <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">Cash</th>
                    <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">Online</th>
                    <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE2CF]/70">
                  {paginatedRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-[#49332C]/60">
                        No report rows found.
                      </td>
                    </tr>
                  ) : (
                    paginatedRows.map((row: any, idx: number) => (
                      <tr key={idx} className="hover:bg-[#FAF7EF]/60">
                        <td className="px-4 py-2.5 font-semibold text-[#49332C]">{row.name}</td>
                        <td className="px-4 py-2.5 text-right text-[#49332C]">₹{(row.cash || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5 text-right text-[#49332C]">₹{(row.online || 0).toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5 text-right font-bold text-[#652D27]">₹{(row.value || 0).toLocaleString('en-IN')}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredRows.length}
              itemsPerPage={itemsPerPage}
              onPageChange={setCurrentPage}
              onPageSizeChange={setItemsPerPage}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
