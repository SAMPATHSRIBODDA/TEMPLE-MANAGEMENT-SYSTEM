import React, { useState, useEffect, useCallback, useMemo, useDeferredValue } from 'react';
import { 
  Wallet, BookOpen, ArrowUpRight, ArrowDownRight, RefreshCw,
  CheckCircle2, XCircle, Clock, AlertTriangle, ShieldCheck, UserCheck,
  FileText, Filter, Eye
} from 'lucide-react';
import Pagination from '../../components/common/Pagination';
import ListToolbar from '../../components/common/ListToolbar';
import api from '../../services/api';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/common/ToastContext';

const INCOME_CATEGORIES = [
  'Donations (Manual)', 'Hall Rental', 'Scrap Sale', 'Interest/Bank', 'Events/Sponsorship', 'Other'
];

const EXPENSE_CATEGORIES = [
  'Electricity/Utilities', 'Maintenance/Repairs', 'Flower/Decorations', 
  'Annadanam Supplies', 'Salaries/Wages', 'Transport', 'Pooja Items / Samagri', 'Security Services', 'Other'
];

interface ExpenseVoucher {
  _id: string;
  voucherNumber: string;
  date: string;
  category: string;
  description: string;
  vendorName: string;
  amount: number;
  paymentMethod: string;
  fundedBy: string;
  status: 'pending_approval' | 'approved' | 'rejected';
  recordedBy?: { firstName?: string; lastName?: string; role?: any };
  approvedBy?: { firstName?: string; lastName?: string; role?: any };
  approvedByName?: string;
  approvedAt?: string;
  rejectionReason?: string;
}

export default function ExpenseManagement() {
  const { user } = useAuthStore();
  const { showSuccess, showError, showWarning } = useToast();

  const roleName = user?.backendRole || user?.role || '';
  const isAdmin = ['Admin', 'Temple Admin', 'Super Admin'].includes(roleName);

  const [activeTab, setActiveTab] = useState<'approvals' | 'ledger'>('approvals');
  const [expenseStatusFilter, setExpenseStatusFilter] = useState<'All' | 'pending_approval' | 'approved' | 'rejected'>('All');
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [selectedVoucher, setSelectedVoucher] = useState<ExpenseVoucher | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Expenses approval hub state
  const [expenses, setExpenses] = useState<ExpenseVoucher[]>([]);
  const [expensesTelemetry, setExpensesTelemetry] = useState({
    totalExpensesCount: 0,
    pendingAmount: 0,
    pendingCount: 0,
    approvedAmount: 0,
    approvedCount: 0,
    rejectedAmount: 0,
    rejectedCount: 0,
    netDeductedExpense: 0,
  });

  // Ledger and Summary State
  const [summary, setSummary] = useState({ totalIncome: 0, totalExpense: 0, netBalance: 0 });
  const [ledger, setLedger] = useState<any[]>([]);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Search Filter
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'INCOME' | 'EXPENSE'>('ALL');

  // Form State
  const [formData, setFormData] = useState({
    amount: '',
    date: new Date().toISOString().split('T')[0],
    category: '',
    otherCategory: '',
    description: '',
    sourceOrVendor: '',
    paymentMethod: 'Cash',
    fundedBy: 'General Funds',
    otherFundedBy: ''
  });

  // Fetch Expenses List & Telemetry
  const fetchExpenses = useCallback(async () => {
    try {
      const params: any = {
        page: currentPage,
        limit: itemsPerPage,
      };
      if (expenseStatusFilter !== 'All') {
        params.status = expenseStatusFilter;
      }
      const res = await api.get('/accounting/expenses', { params });
      if (res.data?.success) {
        setExpenses(Array.isArray(res.data.data) ? res.data.data : []);
        if (res.data.telemetry) {
          setExpensesTelemetry(res.data.telemetry);
        }
        if (activeTab === 'approvals') {
          setTotalItems(res.data.total || 0);
        }
      }
    } catch (err: any) {
      console.error('Failed to load expenses', err);
    }
  }, [currentPage, itemsPerPage, expenseStatusFilter, activeTab]);

  // Fetch General Ledger
  const fetchLedger = useCallback(async () => {
    try {
      const [summaryRes, ledgerRes] = await Promise.all([
        api.get('/accounting/summary'),
        api.get('/accounting/ledger', {
          params: { page: currentPage, limit: itemsPerPage, type: typeFilter }
        })
      ]);
      if (summaryRes.data.success) {
        setSummary(summaryRes.data.data);
      }
      if (ledgerRes.data.success) {
        setLedger(Array.isArray(ledgerRes.data.data) ? ledgerRes.data.data : []);
        if (activeTab === 'ledger') {
          setTotalItems(ledgerRes.data.total || 0);
        }
      }
    } catch (err) {
      console.error('Failed to load accounting data', err);
    }
  }, [currentPage, itemsPerPage, typeFilter, activeTab]);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchExpenses(), fetchLedger()]);
    setIsLoading(false);
  }, [fetchExpenses, fetchLedger]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useRealtimeSync(loadAll, ['accounting', 'expenses', 'transactions', 'tickets', 'donations', 'laddus']);

  // Admin Approve Action
  const handleApprove = async (id: string, voucherNum: string) => {
    try {
      const res = await api.post(`/accounting/expenses/${id}/approve`);
      if (res.data?.success) {
        showSuccess(res.data.message || `Expense voucher ${voucherNum} approved!`);
        loadAll();
      } else {
        showError(res.data?.message || 'Failed to approve voucher');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Error approving expense voucher');
    }
  };

  // Admin Reject Action
  const handleReject = async (id: string) => {
    if (!rejectionReason.trim()) {
      showWarning('Please enter a rejection reason.');
      return;
    }
    try {
      const res = await api.post(`/accounting/expenses/${id}/reject`, { reason: rejectionReason.trim() });
      if (res.data?.success) {
        showSuccess('Expense voucher rejected.');
        setRejectingId(null);
        setRejectionReason('');
        loadAll();
      } else {
        showError(res.data?.message || 'Failed to reject voucher');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Error rejecting expense voucher');
    }
  };

  // Handle Submit Form
  const handleSubmit = async (type: 'INCOME' | 'EXPENSE') => {
    if (!formData.amount || !formData.category) {
      showWarning('Amount and Category are required');
      return;
    }
    const finalCategory = formData.category === 'Other' ? formData.otherCategory : formData.category;
    if (!finalCategory) {
      showWarning('Please specify the custom category');
      return;
    }
    const finalFundedBy = formData.fundedBy === 'Other' ? formData.otherFundedBy : formData.fundedBy;

    const payload = {
      amount: parseFloat(formData.amount),
      date: formData.date,
      category: finalCategory,
      description: formData.description,
      [type === 'INCOME' ? 'sourceName' : 'vendorName']: formData.sourceOrVendor,
      paymentMethod: formData.paymentMethod,
      ...(type === 'EXPENSE' && { fundedBy: finalFundedBy })
    };

    try {
      const endpoint = type === 'INCOME' ? '/accounting/income' : '/accounting/expense';
      const res = await api.post(endpoint, payload);
      if (res.data?.success) {
        showSuccess(res.data.message || (type === 'INCOME' ? 'Income recorded successfully' : 'Expense voucher submitted successfully'));
        setFormData({
          amount: '',
          date: new Date().toISOString().split('T')[0],
          category: '',
          otherCategory: '',
          description: '',
          sourceOrVendor: '',
          paymentMethod: 'Cash',
          fundedBy: 'General Funds',
          otherFundedBy: ''
        });
        setShowIncomeModal(false);
        setShowExpenseModal(false);
        loadAll();
      } else {
        showError(res.data?.error || 'Failed to save record');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Error saving record');
    }
  };

  // Filtered lists
  const filteredExpenses = useMemo(() => {
    return smartFilterAndSort(expenses, deferredSearch, (row) => [
      row.voucherNumber,
      row.category,
      row.description,
      row.vendorName,
      row.fundedBy,
      row.paymentMethod,
      String(row.amount),
      row.status,
      row.approvedByName
    ]);
  }, [expenses, deferredSearch]);

  const filteredLedger = useMemo(() => {
    return smartFilterAndSort(ledger, deferredSearch, (row) => [
      row.category,
      row.description,
      row.partyName,
      row.fundedBy,
      row.paymentMethod,
      String(row.amount),
      row.type,
    ]);
  }, [ledger, deferredSearch]);

  return (
    <div className="flex flex-col gap-4 animate-in fade-in duration-300 pb-8">
      {/* Top Header & Navigation */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Financial Ledgers & Expense Approvals
            </h2>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
              isAdmin ? 'bg-[#652D27] text-[#FAF7EF]' : 'bg-[#C69A45] text-[#49332C]'
            }`}>
              {isAdmin ? 'Temple Administrator' : 'Accountant Desk'}
            </span>
          </div>
          <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-0.5">
            {isAdmin 
              ? 'Review pending accountant expense vouchers, authorize deductions, and inspect net temple balances.'
              : 'Submit expense vouchers for Temple Administrator sign-off. Unapproved vouchers are not deducted.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex bg-[#FAF7EF] dark:bg-[#2B1815] p-1 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
            <button
              onClick={() => { setActiveTab('approvals'); setCurrentPage(1); }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'approvals'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                  : 'text-[#49332C]/70 hover:text-[#652D27]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Expense Approvals
              {expensesTelemetry.pendingCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-[#9E2A2B] text-white text-[10px] rounded-full">
                  {expensesTelemetry.pendingCount}
                </span>
              )}
            </button>
            <button
              onClick={() => { setActiveTab('ledger'); setCurrentPage(1); }}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'ledger'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-sm'
                  : 'text-[#49332C]/70 hover:text-[#652D27]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              General Ledger Book
            </button>
          </div>

          <button
            type="button"
            onClick={loadAll}
            className="flex items-center px-3 py-1.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] hover:border-[#C69A45] rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <button 
            onClick={() => setShowExpenseModal(true)}
            className="flex items-center px-3.5 py-1.5 bg-[#9E2A2B] text-white rounded-xl text-xs font-bold hover:bg-[#7D2122] shadow-sm transition-all cursor-pointer"
          >
            <ArrowUpRight className="w-3.5 h-3.5 mr-1.5" /> 
            {isAdmin ? 'Record & Approve Expense' : 'Submit Expense Voucher'}
          </button>
          <button 
            onClick={() => setShowIncomeModal(true)}
            className="flex items-center px-3.5 py-1.5 bg-[#652D27] text-[#FAF7EF] rounded-xl text-xs font-bold hover:bg-[#49332C] shadow-sm transition-all cursor-pointer"
          >
            <ArrowDownRight className="w-3.5 h-3.5 mr-1.5 text-[#C69A45]" /> Record Income
          </button>
        </div>
      </div>

      {/* Telemetry KPI Cards */}
      {activeTab === 'approvals' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Pending Approval */}
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl p-4 shadow-sm border border-amber-300 dark:border-amber-700/50 border-t-4 border-t-amber-500">
            <div className="flex justify-between items-start mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400">
                  Pending Admin Approval
                </p>
                <h3 className="text-xl font-black text-[#49332C] dark:text-[#FAF7EF] mt-0.5">
                  ₹{expensesTelemetry.pendingAmount.toLocaleString('en-IN')}
                </h3>
              </div>
              <div className="p-2 bg-amber-100 dark:bg-amber-900/40 text-amber-700 rounded-xl">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#49332C]/70">
              <span className="font-bold text-amber-700">{expensesTelemetry.pendingCount} vouchers</span> awaiting Temple Admin
            </p>
          </div>

          {/* Approved & Deducted */}
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl p-4 shadow-sm border border-emerald-300 dark:border-emerald-700/50 border-t-4 border-t-emerald-600">
            <div className="flex justify-between items-start mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-400">
                  Approved & Deducted
                </p>
                <h3 className="text-xl font-black text-[#49332C] dark:text-[#FAF7EF] mt-0.5">
                  ₹{expensesTelemetry.approvedAmount.toLocaleString('en-IN')}
                </h3>
              </div>
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 rounded-xl">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#49332C]/70">
              <span className="font-bold text-emerald-700">{expensesTelemetry.approvedCount} vouchers</span> authorized in balance
            </p>
          </div>

          {/* Rejected Vouchers */}
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl p-4 shadow-sm border border-red-200 dark:border-red-900/40 border-t-4 border-t-red-500">
            <div className="flex justify-between items-start mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-red-700">
                  Rejected Vouchers
                </p>
                <h3 className="text-xl font-black text-[#49332C] dark:text-[#FAF7EF] mt-0.5">
                  ₹{expensesTelemetry.rejectedAmount.toLocaleString('en-IN')}
                </h3>
              </div>
              <div className="p-2 bg-red-100 dark:bg-red-900/40 text-red-700 rounded-xl">
                <XCircle className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#49332C]/70">
              <span className="font-bold text-red-700">{expensesTelemetry.rejectedCount} vouchers</span> returned to accountant
            </p>
          </div>

          {/* Total Vouchers */}
          <div className="bg-[#652D27] text-[#FAF7EF] rounded-2xl p-4 shadow-sm border border-[#C69A45]/40 border-t-4 border-t-[#C69A45]">
            <div className="flex justify-between items-start mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#C69A45]">
                  Total Expenses Logged
                </p>
                <h3 className="text-xl font-black mt-0.5">
                  ₹{(expensesTelemetry.pendingAmount + expensesTelemetry.approvedAmount).toLocaleString('en-IN')}
                </h3>
              </div>
              <div className="p-2 bg-[#FAF7EF]/10 text-[#C69A45] rounded-xl">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#FAF7EF]/80">
              {expensesTelemetry.totalExpensesCount} total expense vouchers
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl p-4 shadow-sm border border-[#EDE2CF] border-t-4 border-t-emerald-600">
            <div className="flex justify-between items-center mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">Total Net Income</p>
                <h3 className="text-xl font-black text-emerald-700">₹{summary.totalIncome.toLocaleString('en-IN')}</h3>
              </div>
              <div className="p-2 bg-emerald-100 rounded-xl text-emerald-800">
                <ArrowDownRight className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#49332C]/60">Tickets, Donations, Mandapam & Laddus</p>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl p-4 shadow-sm border border-[#EDE2CF] border-t-4 border-t-red-600">
            <div className="flex justify-between items-center mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70">Approved Deducted Expenses</p>
                <h3 className="text-xl font-black text-red-700">₹{summary.totalExpense.toLocaleString('en-IN')}</h3>
              </div>
              <div className="p-2 bg-red-100 rounded-xl text-red-800">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#49332C]/60">Only Temple Admin approved vouchers</p>
          </div>

          <div className="bg-[#652D27] text-[#FAF7EF] rounded-2xl p-4 shadow-sm border border-[#C69A45]/45">
            <div className="flex justify-between items-center mb-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#C69A45]">Operating Treasury Balance</p>
                <h3 className="text-xl font-black">₹{Math.abs(summary.netBalance).toLocaleString('en-IN')}</h3>
              </div>
              <div className="p-2 bg-[#FAF7EF] text-[#652D27] rounded-xl">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-[11px] text-[#C69A45] font-semibold">
              {summary.netBalance >= 0 ? '+ Treasury Surplus' : '- Treasury Deficit'}
            </p>
          </div>
        </div>
      )}

      {/* Main Table Container */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl shadow-sm overflow-hidden flex flex-col min-h-[400px]">
        
        {/* Status Tabs & Search Toolbar */}
        <div className="p-4 border-b border-[#EDE2CF] dark:border-[#C69A45]/20 flex flex-wrap justify-between items-center gap-3 bg-[#FAF7EF]/60 dark:bg-[#2B1815]/60">
          {activeTab === 'approvals' ? (
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'All', label: 'All Vouchers' },
                { id: 'pending_approval', label: `Pending Approval (${expensesTelemetry.pendingCount})` },
                { id: 'approved', label: `Approved (${expensesTelemetry.approvedCount})` },
                { id: 'rejected', label: `Rejected (${expensesTelemetry.rejectedCount})` }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => { setExpenseStatusFilter(tab.id as any); setCurrentPage(1); }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    expenseStatusFilter === tab.id
                      ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                      : 'bg-white dark:bg-[#361E1A] text-[#49332C] dark:text-[#FAF7EF] border border-[#EDE2CF] hover:border-[#C69A45]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex gap-2">
              <select 
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value as any); setCurrentPage(1); }}
                className="h-8 px-2.5 border border-[#EDE2CF] rounded-xl bg-[#FFFFFF] text-xs font-semibold text-[#49332C] outline-none focus:border-[#652D27]"
              >
                <option value="ALL">All Entries</option>
                <option value="INCOME">Income Only</option>
                <option value="EXPENSE">Expense Only</option>
              </select>
            </div>
          )}

          <div className="w-full sm:w-72">
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
              placeholder={activeTab === 'approvals' ? "Search voucher #, vendor, category..." : "Search ledger entries..."}
              className="w-full px-3 py-1.5 text-xs rounded-xl border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
            />
          </div>
        </div>

        {/* Tab 1: Expense Approvals Table */}
        {activeTab === 'approvals' ? (
          <div className="flex-1 overflow-auto">
            <table className="w-full text-xs text-left min-w-[850px]">
              <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] sticky top-0 text-[#652D27] dark:text-[#C69A45] font-bold">
                <tr>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Voucher #</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Date</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Category</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Vendor / Payee</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Payment Mode</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px] text-right">Amount</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Status</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px] text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70 dark:divide-[#C69A45]/20">
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={8} className="px-4 py-3">
                        <div className="h-4 bg-[#EDE2CF]/50 rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-[#49332C]/60">
                      No expense vouchers found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map((exp) => {
                    const isPending = exp.status === 'pending_approval';
                    const isApproved = exp.status === 'approved';
                    const isRejected = exp.status === 'rejected';

                    return (
                      <tr key={exp._id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                        <td className="px-4 py-3 font-mono font-bold text-[#652D27] dark:text-[#C69A45]">
                          {exp.voucherNumber || 'EXP-TEMP'}
                        </td>
                        <td className="px-4 py-3 text-[#49332C]/75 whitespace-nowrap">
                          {new Date(exp.date).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#49332C] dark:text-[#FAF7EF]">
                            {exp.category}
                          </span>
                          {exp.description && (
                            <p className="text-[11px] text-[#49332C]/60 truncate max-w-[180px]">{exp.description}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#49332C]">
                          {exp.vendorName || '-'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                            {exp.paymentMethod}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-black text-sm text-[#49332C] dark:text-[#FAF7EF]">
                          ₹{(Number(exp.amount) || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3">
                          {isPending && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                              <Clock className="w-3 h-3" /> Pending Admin
                            </span>
                          )}
                          {isApproved && (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <CheckCircle2 className="w-3 h-3" /> Approved
                              </span>
                              {exp.approvedByName && (
                                <p className="text-[10px] text-emerald-700 mt-0.5 font-medium">
                                  by {exp.approvedByName}
                                </p>
                              )}
                            </div>
                          )}
                          {isRejected && (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-800 border border-red-300">
                                <XCircle className="w-3 h-3" /> Rejected
                              </span>
                              {exp.rejectionReason && (
                                <p className="text-[10px] text-red-600 mt-0.5 truncate max-w-[150px]">
                                  {exp.rejectionReason}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          {isPending && isAdmin ? (
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleApprove(exp._id, exp.voucherNumber)}
                                className="px-3 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded-lg text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1"
                                title="Authorize and deduct from net temple operating funds"
                              >
                                <CheckCircle2 className="w-3 h-3" /> Approve
                              </button>
                              <button
                                onClick={() => { setRejectingId(exp._id); setRejectionReason(''); }}
                                className="px-2.5 py-1 bg-red-100 hover:bg-red-200 text-red-800 font-bold rounded-lg text-xs border border-red-300 transition-all cursor-pointer flex items-center gap-1"
                                title="Reject with reason"
                              >
                                <XCircle className="w-3 h-3" /> Reject
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setSelectedVoucher(exp)}
                              className="p-1 text-[#C69A45] hover:text-[#652D27] hover:bg-[#FAF7EF] rounded"
                              title="Inspect Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* Tab 2: General Ledger Table */
          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-xs whitespace-nowrap min-w-max">
              <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] sticky top-0 text-[#652D27] dark:text-[#C69A45] font-bold">
                <tr>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Date</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Type</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Category</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Description</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px]">Party / Vendor</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px] text-right">Credit (Income)</th>
                  <th className="px-4 py-2.5 uppercase tracking-wider text-[11px] text-right">Debit (Expense)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {isLoading ? (
                  [...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="px-4 py-3">
                        <div className="h-4 bg-[#EDE2CF]/50 rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : filteredLedger.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-[#49332C]/60">
                      No ledger entries found.
                    </td>
                  </tr>
                ) : (
                  filteredLedger.map((row) => (
                    <tr key={row._id || row.id} className="hover:bg-[#FAF7EF]/70 transition-colors">
                      <td className="px-4 py-2.5 text-[#49332C]/75">{new Date(row.date).toLocaleDateString()}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          row.type === 'INCOME' ? 'bg-[#EDE2CF] text-[#652D27]' 
                          : 'bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C]'
                        }`}>
                          {row.type}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[#49332C] dark:text-[#FAF7EF] font-semibold">{row.category}</td>
                      <td className="px-4 py-2.5 text-[#49332C]/75 truncate max-w-[200px]">
                        {row.description || '-'}
                      </td>
                      <td className="px-4 py-2.5 text-[#49332C]/80">{row.partyName || '-'}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#652D27]">
                        {row.type === 'INCOME' ? `+ ₹${row.amount.toLocaleString('en-IN')}` : '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right font-bold text-[#49332C]">
                        {row.type === 'EXPENSE' ? `- ₹${row.amount.toLocaleString('en-IN')}` : '-'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        <Pagination 
          currentPage={currentPage}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {/* Reject Modal with Reason Input */}
      {rejectingId && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#361E1A] rounded-2xl p-6 max-w-md w-full shadow-2xl border border-red-300">
            <h3 className="text-base font-bold text-red-700 flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              Reject Expense Voucher
            </h3>
            <p className="text-xs text-[#49332C]/80 mb-4">
              Please state why this expense voucher is being rejected so the accountant can revise or cancel it.
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Missing official GST vendor bill / rate discrepancy..."
              className="w-full p-3 text-xs border border-gray-300 rounded-xl focus:border-red-500 outline-none mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectingId(null)}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(rejectingId)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Expense / Income Submission Modal */}
      {(showIncomeModal || showExpenseModal) && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden">
            <div className={`px-6 py-4 border-b flex justify-between items-center ${
              showIncomeModal ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800' : 'bg-red-50 dark:bg-red-950/40 text-red-800'
            }`}>
              <h3 className="font-bold text-base flex items-center gap-2">
                {showIncomeModal ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                {showIncomeModal ? 'Record Direct Income' : isAdmin ? 'Record Approved Expense' : 'Submit Expense Voucher for Admin Approval'}
              </h3>
              <button onClick={() => { setShowIncomeModal(false); setShowExpenseModal(false); }} className="text-gray-400 hover:text-gray-600 font-bold">✕</button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {!showIncomeModal && (
                <div className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  isAdmin ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}>
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {isAdmin 
                      ? 'As Temple Administrator, this expense voucher will be pre-approved immediately upon saving.' 
                      : 'This voucher will require Temple Administrator approval before being deducted from net funds.'}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Amount (₹) *</label>
                  <input 
                    type="number" 
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:border-[#652D27] outline-none font-bold text-[#652D27]" 
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Date *</label>
                  <input 
                    type="date" 
                    value={formData.date}
                    onChange={(e) => setFormData({...formData, date: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-[#652D27] outline-none" 
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Category *</label>
                <select 
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-[#652D27] outline-none bg-white"
                >
                  <option value="">-- Select Category --</option>
                  {(showIncomeModal ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    {showIncomeModal ? 'Received From' : 'Vendor / Payee Name'}
                  </label>
                  <input 
                    type="text" 
                    value={formData.sourceOrVendor}
                    onChange={(e) => setFormData({...formData, sourceOrVendor: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-[#652D27] outline-none" 
                    placeholder={showIncomeModal ? 'e.g. Trust Board' : 'e.g. Sri Balaji Electricals'}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Payment Method</label>
                  <select 
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({...formData, paymentMethod: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-[#652D27] outline-none bg-white"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer / UPI</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
              </div>

              {!showIncomeModal && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Funded By</label>
                  <select 
                    value={formData.fundedBy}
                    onChange={(e) => setFormData({...formData, fundedBy: e.target.value})}
                    className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-[#652D27] outline-none bg-white"
                  >
                    <option value="General Funds">General Funds (Overall Treasury)</option>
                    <option value="Ticket Collection">Ticket Collection</option>
                    <option value="Hundi / Donations">Hundi / Donations</option>
                    <option value="Laddu Sales">Laddu Sales</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Description / Bill Notes</label>
                <input 
                  type="text" 
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:border-[#652D27] outline-none" 
                  placeholder="e.g. Bill #512 for festival lighting generator fuel"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 border-t border-gray-100">
              <button 
                onClick={() => { setShowIncomeModal(false); setShowExpenseModal(false); }}
                className="px-4 py-2 border border-gray-300 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button 
                onClick={() => handleSubmit(showIncomeModal ? 'INCOME' : 'EXPENSE')}
                className={`px-5 py-2 text-white rounded-xl text-xs font-bold shadow-sm transition-all ${
                  showIncomeModal ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-red-700 hover:bg-red-800'
                }`}
              >
                {showIncomeModal ? 'Confirm & Record Income' : isAdmin ? 'Record & Authorize Expense' : 'Submit Voucher for Approval'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
