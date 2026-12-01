import React, { useState, useEffect, useCallback } from 'react';
import {
  Building2,
  CreditCard,
  Receipt,
  Settings,
  Save,
  AlertCircle,
  Plus,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api from '../../services/api';

interface BankAccount {
  name: string;
  account: string;
  ifsc: string;
  active: boolean;
}

export default function AccountantSettings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'Bank Accounts';
  const setActiveTab = (tab: string) => setSearchParams({ tab });

  const tabs = [
    { id: 'Bank Accounts', icon: Building2 },
    { id: 'Payment Methods', icon: CreditCard },
    { id: 'Tax & Financial', icon: Receipt },
    { id: 'Report Settings', icon: Settings },
  ];

  const [banks, setBanks] = useState<BankAccount[]>([]);
  const [newBank, setNewBank] = useState({ name: '', account: '', ifsc: '' });
  const [showAddBank, setShowAddBank] = useState(false);

  const [paymentMethods, setPaymentMethods] = useState({
    cash: true,
    upi: true,
    card: true,
    cheque: false,
  });

  const [taxRate, setTaxRate] = useState<number>(0);
  const [financialYearStart, setFinancialYearStart] = useState('1st April (Indian FY)');
  const [currency, setCurrency] = useState('₹');
  const [autoEmailReports, setAutoEmailReports] = useState(true);
  const [reportFooter, setReportFooter] = useState('* This is a system-generated financial report.');

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/accounting/settings');
      const s = res.data?.data;
      if (s) {
        if (Array.isArray(s.banks)) setBanks(s.banks);
        if (s.paymentMethods) setPaymentMethods((prev) => ({ ...prev, ...s.paymentMethods }));
        if (s.taxRate !== undefined) setTaxRate(Number(s.taxRate) || 0);
        if (s.financialYearStart) setFinancialYearStart(s.financialYearStart);
        if (s.currency) setCurrency(s.currency === 'INR' ? '₹' : s.currency);
        if (s.autoEmailReports !== undefined) setAutoEmailReports(Boolean(s.autoEmailReports));
        if (s.reportFooter !== undefined) setReportFooter(s.reportFooter);
      }
    } catch (err) {
      console.error('Failed to load accounting settings:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async () => {
    setIsSaving(true);
    setStatusMsg('');
    try {
      await api.put('/accounting/settings', {
        banks,
        paymentMethods,
        taxRate: Number(taxRate) || 0,
        financialYearStart,
        currency: currency.trim() || 'INR',
        autoEmailReports,
        reportFooter,
      });
      setStatusMsg('Accounting settings saved to database.');
    } catch (err: any) {
      setStatusMsg(err?.response?.data?.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBank.name.trim() || !newBank.account.trim()) return;
    setBanks((prev) => [
      ...prev,
      {
        name: newBank.name.trim(),
        account: newBank.account.trim(),
        ifsc: newBank.ifsc.trim().toUpperCase(),
        active: prev.length === 0,
      },
    ]);
    setNewBank({ name: '', account: '', ifsc: '' });
    setShowAddBank(false);
  };

  const togglePrimaryBank = (index: number) => {
    setBanks((prev) => prev.map((b, idx) => ({ ...b, active: idx === index ? !b.active : b.active })));
  };

  const deleteBank = (index: number) => {
    setBanks((prev) => prev.filter((_, idx) => idx !== index));
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] animate-in fade-in duration-300">
      <div className="mb-4 flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-xl font-bold text-[#49332C]">Accountant Settings</h2>
        <button
          onClick={loadSettings}
          className="px-3 py-1.5 rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-xs font-bold text-[#49332C] flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <div className="flex overflow-x-auto hide-scrollbar space-x-2 border-b border-[#EDE2CF] pb-px mb-4">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-2.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? 'border-[#652D27] text-[#652D27]'
                  : 'border-transparent text-[#49332C]/65 hover:text-[#49332C]'
              }`}
            >
              <Icon className={`w-4 h-4 mr-2 ${isActive ? 'text-[#C69A45]' : 'text-[#49332C]/40'}`} />
              {tab.id}
            </button>
          );
        })}
      </div>

      <div className="flex-1 bg-[#FFFFFF] rounded-xl shadow-xs border border-[#EDE2CF] overflow-y-auto">
        <div className="px-6 py-4 border-b border-[#EDE2CF] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sticky top-0 bg-[#FFFFFF] z-10">
          <div>
            <h3 className="text-base font-bold text-[#49332C]">{activeTab}</h3>
            {statusMsg && <p className="text-xs font-semibold text-[#652D27] mt-0.5">{statusMsg}</p>}
          </div>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full sm:w-auto flex items-center justify-center px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg text-sm font-bold hover:bg-[#49332C] transition-colors shadow-xs disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4 mr-2 text-[#C69A45]" />
            {isSaving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'Bank Accounts' && (
            <div className="space-y-6 max-w-3xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <p className="text-sm text-[#49332C]/70">Manage bank accounts used for online settlements and bulk deposits.</p>
                <button
                  type="button"
                  onClick={() => setShowAddBank((v) => !v)}
                  className="w-full sm:w-auto flex items-center justify-center text-sm font-bold text-[#652D27] bg-[#FAF7EF] border border-[#EDE2CF] px-3 py-1.5 rounded-lg hover:border-[#C69A45] transition-colors"
                >
                  <Plus className="w-4 h-4 mr-1" /> Add Account
                </button>
              </div>

              {showAddBank && (
                <form onSubmit={handleAddBank} className="p-4 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="Bank Name"
                    value={newBank.name}
                    onChange={(e) => setNewBank({ ...newBank, name: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Account Number"
                    value={newBank.account}
                    onChange={(e) => setNewBank({ ...newBank, account: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="IFSC Code"
                    value={newBank.ifsc}
                    onChange={(e) => setNewBank({ ...newBank, ifsc: e.target.value })}
                    className="px-3 py-2 rounded-lg border border-[#EDE2CF] bg-[#FFFFFF] text-sm"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#652D27] text-[#FAF7EF] text-sm font-bold">
                    Add
                  </button>
                </form>
              )}

              <div className="grid gap-4">
                {banks.length === 0 ? (
                  <div className="p-6 text-center rounded-xl border border-dashed border-[#EDE2CF] text-sm text-[#49332C]/60">
                    No bank accounts configured yet. Click "Add Account" and save to store in database.
                  </div>
                ) : (
                  banks.map((bank, idx) => (
                    <div
                      key={`${bank.account}-${idx}`}
                      className={`p-4 border-2 rounded-xl flex items-center justify-between ${
                        bank.active ? 'border-[#C69A45] bg-[#FAF7EF]' : 'border-[#EDE2CF]'
                      }`}
                    >
                      <div>
                        <h4 className="font-bold text-[#49332C] text-base">{bank.name}</h4>
                        <div className="flex gap-4 mt-1 text-sm text-[#49332C]/70">
                          <span>A/c: {bank.account}</span>
                          {bank.ifsc && <span>IFSC: {bank.ifsc}</span>}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => togglePrimaryBank(idx)}
                          className={`px-3 py-1 rounded-full text-xs font-bold border ${
                            bank.active
                              ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27]'
                              : 'bg-[#FFFFFF] text-[#49332C] border-[#EDE2CF]'
                          }`}
                        >
                          {bank.active ? 'Primary' : 'Inactive'}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBank(idx)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="p-4 bg-[#FAF7EF] text-[#49332C] rounded-lg flex gap-3 text-sm border border-[#EDE2CF]">
                <AlertCircle className="w-5 h-5 shrink-0 text-[#C69A45]" />
                <p>The <strong>Primary</strong> bank account is saved per temple and referenced on financial reports.</p>
              </div>
            </div>
          )}

          {activeTab === 'Payment Methods' && (
            <div className="space-y-4 max-w-2xl">
              <p className="text-sm text-[#49332C]/70">Enable or disable payment methods across all counter modules.</p>
              {[
                { key: 'cash', label: 'Cash Handling', desc: 'Accept cash payments at ticketing counters.' },
                { key: 'upi', label: 'UPI (Dynamic QR)', desc: 'Accept instant UPI transfers and scan-to-pay.' },
                { key: 'card', label: 'Credit/Debit Card (POS)', desc: 'Accept card swipes on POS terminals.' },
                { key: 'cheque', label: 'Cheque (Donations Only)', desc: 'Record cheque donations for reconciliation.' },
              ].map((m) => (
                <div key={m.key} className="flex items-center justify-between p-4 border border-[#EDE2CF] rounded-xl">
                  <div>
                    <h4 className="font-bold text-[#49332C]">{m.label}</h4>
                    <p className="text-xs text-[#49332C]/65 mt-1">{m.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean((paymentMethods as any)[m.key])}
                    onChange={(e) =>
                      setPaymentMethods((prev) => ({ ...prev, [m.key]: e.target.checked }))
                    }
                    className="h-5 w-5 accent-[#652D27] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'Tax & Financial' && (
            <div className="space-y-6 max-w-2xl">
              <div>
                <label className="block text-sm font-bold text-[#49332C] mb-2">Default Tax Rate (CGST + SGST)</label>
                <div className="flex gap-3 items-center">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-32 px-4 py-2 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                  <span className="text-[#49332C]/70 font-medium">%</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#49332C] mb-2">Financial Year Start</label>
                <select
                  value={financialYearStart}
                  onChange={(e) => setFinancialYearStart(e.target.value)}
                  className="w-full max-w-xs px-4 py-2 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                >
                  <option value="1st April (Indian FY)">1st April (Indian FY)</option>
                  <option value="1st January (Calendar Year)">1st January (Calendar Year)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#49332C] mb-2">Currency Symbol</label>
                <input
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full max-w-xs px-4 py-2 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                />
              </div>
            </div>
          )}

          {activeTab === 'Report Settings' && (
            <div className="space-y-6 max-w-2xl">
              <div className="flex items-center justify-between p-4 border border-[#EDE2CF] rounded-xl">
                <div>
                  <h4 className="font-bold text-[#49332C]">Auto-Email Daily Reports</h4>
                  <p className="text-xs text-[#49332C]/65 mt-1">Send day closing reports to Admin automatically.</p>
                </div>
                <input
                  type="checkbox"
                  checked={autoEmailReports}
                  onChange={(e) => setAutoEmailReports(e.target.checked)}
                  className="h-5 w-5 accent-[#652D27] cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-[#49332C] mb-2">Report Footer Text</label>
                <textarea
                  rows={3}
                  value={reportFooter}
                  onChange={(e) => setReportFooter(e.target.value)}
                  className="w-full px-4 py-2 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
