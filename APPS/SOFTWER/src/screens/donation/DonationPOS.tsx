import React, { useState, useEffect, useCallback } from 'react';
import {
  Heart,
  Plus,
  Printer,
  Search,
  CheckCircle2,
  Share2,
  Clock,
  User,
  Phone,
  Mail,
  ShieldCheck,
  Send,
  Building2,
  RefreshCw,
  Wallet,
  Receipt as ReceiptIcon,
  X,
  CreditCard,
  QrCode,
  Banknote,
  FileText,
} from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/common/ToastContext';

interface DonationItem {
  _id: string;
  receiptNumber: string;
  donorName: string;
  donorPhone: string;
  donorEmail?: string;
  gotra?: string;
  nakshatra?: string;
  panNumber?: string;
  address?: string;
  sankalpam?: string;
  amount: number;
  donationCategory: string;
  paymentMethod: string;
  transactionId?: string;
  source: string;
  collectedBy?: { name?: string; role?: string };
  submittedTo?: string;
  whatsAppReceiptStatus?: { sent: boolean; sentAt: string };
  createdAt: string;
}

export default function DonationPOS() {
  const { user } = useAuthStore();
  const { showSuccess, showError } = useToast();

  const [activeTab, setActiveTab] = useState<'create' | 'history'>('create');
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('Sri Venkateswara Nitya Annadanam');
  const [amount, setAmount] = useState<number>(501);
  const [customAmountStr, setCustomAmountStr] = useState<string>('501');

  // Devotee details
  const [formData, setFormData] = useState({
    donorName: '',
    donorPhone: '',
    donorEmail: '',
    gotra: '',
    nakshatra: '',
    panNumber: '',
    address: '',
    sankalpam: '',
    paymentMethod: 'Cash',
    submittedTo: 'Main Temple Treasury Vault',
    sendWhatsApp: true,
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issuedReceipt, setIssuedReceipt] = useState<any | null>(null);

  // History state
  const [donationsList, setDonationsList] = useState<DonationItem[]>([]);
  const [historySearch, setHistorySearch] = useState('');
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch Categories
  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/donations/categories');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setCategories(res.data.data);
        if (res.data.data.length > 0) {
          setSelectedCategory(res.data.data[0].name);
        }
      }
    } catch {
      // fallback
    }
  }, []);

  // Fetch History
  const fetchHistory = useCallback(async () => {
    setIsLoadingHistory(true);
    try {
      const res = await api.get('/donations', {
        params: { limit: 50, search: historySearch },
      });
      if (res.data?.success && Array.isArray(res.data.data)) {
        setDonationsList(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to load donations history', err);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [historySearch]);

  useEffect(() => {
    fetchCategories();
    fetchHistory();
  }, [fetchCategories, fetchHistory]);

  const handlePresetAmount = (val: number) => {
    setAmount(val);
    setCustomAmountStr(val.toString());
  };

  const handleCustomAmountChange = (val: string) => {
    setCustomAmountStr(val);
    const num = Number(val);
    if (!isNaN(num) && num > 0) {
      setAmount(num);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.donorName.trim()) {
      showError('Please provide the donor name');
      return;
    }
    if (amount <= 0) {
      showError('Please enter a valid donation amount');
      return;
    }

    setIsSubmitting(true);
    try {
      const roleName = user?.role === 'Accountant' ? 'Accountant' : 'Counter Staff';
      const source = user?.role === 'Accountant' ? 'Accountant Desk' : 'Counter Staff';

      const payload = {
        donorName: formData.donorName.trim(),
        donorPhone: formData.donorPhone.trim(),
        donorEmail: formData.donorEmail.trim(),
        gotra: formData.gotra.trim(),
        nakshatra: formData.nakshatra.trim(),
        panNumber: formData.panNumber.trim().toUpperCase(),
        address: formData.address.trim(),
        sankalpam: formData.sankalpam.trim(),
        amount,
        donationCategory: selectedCategory,
        paymentMethod: formData.paymentMethod,
        submittedTo: formData.submittedTo.trim(),
        source,
      };

      const res = await api.post('/donations', payload);

      if (res.data?.success) {
        const donationData = res.data.data;
        const receiptNumber = res.data.receiptNumber || donationData.receiptNumber;

        setIssuedReceipt({
          ...donationData,
          receiptNumber,
          templeName: 'Sri Venkateswara Swamy Temple',
          formattedDate: new Date().toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true,
          }),
        });

        showSuccess(
          `Donation of ₹${amount.toLocaleString('en-IN')} recorded successfully.${
            res.data.whatsAppSent ? ' WhatsApp receipt dispatched!' : ''
          }`
        );

        // Reset form
        setFormData({
          donorName: '',
          donorPhone: '',
          donorEmail: '',
          gotra: '',
          nakshatra: '',
          panNumber: '',
          address: '',
          sankalpam: '',
          paymentMethod: 'Cash',
          submittedTo: 'Main Temple Treasury Vault',
          sendWhatsApp: true,
        });

        fetchHistory();
      } else {
        showError(res.data?.message || 'Failed to record donation');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Error processing donation');
    } finally {
      setIsSubmitting(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

  return (
    <div className="h-full flex flex-col gap-4 animate-in fade-in duration-300 overflow-hidden pb-4">
      {/* Top Header Bar */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 flex flex-wrap justify-between items-center gap-3 shadow-xs shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#652D27] text-[#FAF7EF] flex items-center justify-center shadow-xs">
            <Heart className="w-5 h-5 text-[#C69A45]" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#49332C]">
              {user?.role === 'Accountant' ? 'Accountant Donation Registry' : 'Donations & Hundi Counter'}
            </h2>
            <p className="text-xs text-[#49332C]/70">
              Collect donations, manage causes, record treasury destinations & trigger WhatsApp receipts.
            </p>
          </div>
        </div>

        {/* Live Clock & Collector Info */}
        <div className="flex items-center gap-3">
          <div className="bg-[#FAF7EF] px-3 py-1.5 rounded-xl border border-[#EDE2CF] text-right">
            <div className="text-[11px] font-bold text-[#652D27] flex items-center justify-end gap-1">
              <Clock className="w-3.5 h-3.5 text-[#C69A45]" />
              <span className="font-mono">
                {currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
            <div className="text-[10px] text-[#49332C]/70">
              {currentTime.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          </div>

          <div className="bg-[#FAF7EF] px-3 py-1.5 rounded-xl border border-[#EDE2CF] text-xs font-semibold text-[#49332C]">
            <span className="text-[10px] text-gray-500 block uppercase">Operating Staff</span>
            <span className="font-bold text-[#652D27]">
              {user?.name || 'Temple Staff'} ({user?.role || 'Counter'})
            </span>
          </div>

          {/* Tab Switcher */}
          <div className="flex bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF]">
            <button
              onClick={() => setActiveTab('create')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'create'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'text-[#49332C] hover:bg-white'
              }`}
            >
              New Receipt
            </button>
            <button
              onClick={() => {
                setActiveTab('history');
                fetchHistory();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'history'
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'text-[#49332C] hover:bg-white'
              }`}
            >
              Donations Ledger ({donationsList.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {activeTab === 'create' ? (
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-0 overflow-hidden">
          {/* Left Column: Category & Amount Selection */}
          <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 flex flex-col gap-4 overflow-y-auto custom-scrollbar shadow-xs">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#652D27] mb-2 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-[#C69A45]" /> 1. Select Donation Cause / Scheme
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {categories.map((cat) => (
                  <button
                    type="button"
                    key={cat.id || cat._id || cat.name}
                    onClick={() => {
                      setSelectedCategory(cat.name);
                      if (cat.minAmount && amount < cat.minAmount) {
                        handlePresetAmount(cat.minAmount);
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all flex justify-between items-center ${
                      selectedCategory === cat.name
                        ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm'
                        : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">{cat.name}</div>
                      <div className={`text-[10px] ${selectedCategory === cat.name ? 'text-amber-200' : 'text-[#49332C]/60'}`}>
                        {cat.category || 'General Fund'} • {cat.taxExempt ? '80G Tax Exempt' : 'Standard'}
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold">
                      Min ₹{cat.minAmount || 100}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Cause Option */}
            <div className="pt-2 border-t border-[#EDE2CF]">
              <label className="text-[11px] font-bold text-[#49332C] mb-1 block">Or Custom Dedication Cause:</label>
              <input
                type="text"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                placeholder="Enter specific fund or seva cause..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] font-semibold focus:border-[#652D27] outline-none"
              />
            </div>

            {/* Amount Selection */}
            <div className="pt-2 border-t border-[#EDE2CF]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#652D27] mb-2">
                2. Sacred Contribution Amount (₹)
              </h3>
              <div className="grid grid-cols-4 gap-2 mb-3">
                {[101, 501, 1116, 5001].map((val) => (
                  <button
                    type="button"
                    key={val}
                    onClick={() => handlePresetAmount(val)}
                    className={`py-2 text-xs font-bold rounded-lg border transition-all ${
                      amount === val
                        ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27]'
                        : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45]'
                    }`}
                  >
                    ₹{val}
                  </button>
                ))}
              </div>

              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[#652D27]">₹</span>
                <input
                  type="number"
                  min={1}
                  value={customAmountStr}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  placeholder="Enter custom amount..."
                  className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-[#EDE2CF] bg-white font-mono text-lg font-black text-[#652D27] focus:border-[#652D27] outline-none shadow-inner"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Donor Details & Accounting / Treasury */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 flex flex-col justify-between overflow-y-auto custom-scrollbar shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#652D27] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#C69A45]" /> 3. Devotee Information & Sankalpam
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  80G Certified
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Donor Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.donorName}
                    onChange={(e) => setFormData({ ...formData, donorName: e.target.value })}
                    placeholder="e.g. Smt. & Sri Radhakrishna"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1 flex items-center justify-between">
                    <span>Mobile (for WhatsApp Receipt) *</span>
                    <span className="text-[10px] text-emerald-600 font-normal">WhatsApp Enabled</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.donorPhone}
                    onChange={(e) => setFormData({ ...formData, donorPhone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none font-mono font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Gotra (Sacred Lineage)
                  </label>
                  <input
                    type="text"
                    value={formData.gotra}
                    onChange={(e) => setFormData({ ...formData, gotra: e.target.value })}
                    placeholder="e.g. Kashyapa / Kaundinya"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Janma Nakshatra
                  </label>
                  <input
                    type="text"
                    value={formData.nakshatra}
                    onChange={(e) => setFormData({ ...formData, nakshatra: e.target.value })}
                    placeholder="e.g. Rohini / Swati"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    PAN Card (For 80G Tax Receipt)
                  </label>
                  <input
                    type="text"
                    value={formData.panNumber}
                    onChange={(e) => setFormData({ ...formData, panNumber: e.target.value.toUpperCase() })}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none font-mono uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Donor Email
                  </label>
                  <input
                    type="email"
                    value={formData.donorEmail}
                    onChange={(e) => setFormData({ ...formData, donorEmail: e.target.value })}
                    placeholder="devotee@example.com"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                    Sankalpam / Special Prayer Dedication
                  </label>
                  <input
                    type="text"
                    value={formData.sankalpam}
                    onChange={(e) => setFormData({ ...formData, sankalpam: e.target.value })}
                    placeholder="e.g. For Family Well-being & Ayushya Suktam"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none"
                  />
                </div>
              </div>

              {/* Payment & Treasury Destination */}
              <div className="pt-2 border-t border-[#EDE2CF]">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#652D27] mb-3 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-[#C69A45]" /> 4. Payment Mode & Treasury Destination
                </h3>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-3">
                  {[
                    { id: 'Cash', icon: Banknote },
                    { id: 'UPI', icon: QrCode },
                    { id: 'Card', icon: CreditCard },
                    { id: 'Online', icon: Wallet },
                    { id: 'Cheque', icon: FileText },
                  ].map((m) => {
                    const Icon = m.icon;
                    return (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setFormData({ ...formData, paymentMethod: m.id })}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          formData.paymentMethod === m.id
                            ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-xs'
                            : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{m.id}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#49332C] mb-1">
                      Submitted To Whom / Vault Destination *
                    </label>
                    <select
                      value={formData.submittedTo}
                      onChange={(e) => setFormData({ ...formData, submittedTo: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] bg-[#FAF7EF] text-[#49332C] font-semibold focus:border-[#652D27] outline-none"
                    >
                      <option value="Main Temple Treasury Vault">Main Temple Treasury Vault</option>
                      <option value="Executive Officer (EO) Desk">Executive Officer (EO) Desk</option>
                      <option value="Chief Archaka / Priest Office">Chief Archaka / Priest Office</option>
                      <option value="Daily Hundi Opening & Sorting Team">Daily Hundi Opening & Sorting Team</option>
                      <option value="State Bank of India (Temple Current A/C)">State Bank of India (Temple Current A/C)</option>
                    </select>
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#49332C]">
                      <input
                        type="checkbox"
                        checked={formData.sendWhatsApp}
                        onChange={(e) => setFormData({ ...formData, sendWhatsApp: e.target.checked })}
                        className="w-4 h-4 text-[#652D27] rounded border-[#EDE2CF] focus:ring-[#652D27]"
                      />
                      <Send className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Send Instant WhatsApp Cloud Receipt</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Submit & Summary Button */}
              <div className="pt-4 border-t border-[#EDE2CF] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#49332C]/70">Total Donation Amount:</div>
                  <div className="text-2xl font-black text-[#652D27] font-mono">
                    ₹{amount.toLocaleString('en-IN')}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-8 py-3 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl font-bold text-sm shadow-md cursor-pointer active:scale-95 disabled:opacity-60 transition-all flex items-center gap-2"
                >
                  {isSubmitting ? (
                    <span className="flex items-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                      Generating Receipt & Dispatches...
                    </span>
                  ) : (
                    <>
                      <ReceiptIcon className="w-4 h-4 text-[#C69A45]" />
                      Issue Official Donation Receipt
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* History & Ledger View */
        <div className="flex-1 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 flex flex-col gap-4 overflow-hidden shadow-xs">
          <div className="flex flex-wrap justify-between items-center gap-3 border-b border-[#EDE2CF] pb-3 shrink-0">
            <div className="flex items-center gap-2 flex-1 max-w-md">
              <div className="relative w-full">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search receipt #, donor name, phone, cause, gotra..."
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-[#EDE2CF] bg-[#FAF7EF] focus:border-[#652D27] outline-none"
                />
              </div>
              <button
                onClick={fetchHistory}
                className="p-2 border border-[#EDE2CF] rounded-xl hover:bg-[#FAF7EF] text-[#652D27]"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHistory ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="text-xs text-[#49332C]/80 font-bold">
              Showing {donationsList.length} recorded temple donations
            </div>
          </div>

          <div className="flex-1 overflow-x-auto overflow-y-auto custom-scrollbar">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF] sticky top-0 z-10">
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Receipt #</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Donor & Mobile</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Seva / Cause</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Amount</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Mode & Channel</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Collected By</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Submitted To</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Date & Time</th>
                  <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {donationsList.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-[#49332C]/60">
                      No donation entries found. Record a new receipt using the form.
                    </td>
                  </tr>
                ) : (
                  donationsList.map((d) => (
                    <tr key={d._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                      <td className="px-4 py-2.5 font-mono font-bold text-[#652D27]">
                        {d.receiptNumber || d._id.slice(-8).toUpperCase()}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-[#49332C]">{d.donorName}</div>
                        <div className="text-[10px] text-gray-500 font-mono">
                          {d.donorPhone || '—'} {d.gotra ? `• Gotra: ${d.gotra}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                          {d.donationCategory}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#49332C]">
                        ₹{d.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-[11px] text-[#49332C]">{d.paymentMethod}</div>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-gray-100 text-gray-600">
                          {d.source || 'Counter Staff'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-[#49332C]/80">
                        {d.collectedBy?.name || 'Staff'}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] text-[#49332C]/80">
                        {d.submittedTo || 'Main Temple Treasury'}
                      </td>
                      <td className="px-4 py-2.5 text-[11px] font-mono text-[#49332C]/80">
                        {new Date(d.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true,
                        })}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          onClick={() =>
                            setIssuedReceipt({
                              ...d,
                              formattedDate: new Date(d.createdAt).toLocaleString('en-IN'),
                            })
                          }
                          className="px-2.5 py-1 bg-white border border-[#EDE2CF] rounded-lg text-xs font-bold text-[#652D27] hover:border-[#C69A45]"
                        >
                          View Receipt
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Official Printable Receipt Modal */}
      {issuedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border-2 border-[#C69A45] relative animate-in zoom-in-95 print:p-0 print:border-none">
            <button
              onClick={() => setIssuedReceipt(null)}
              className="absolute top-4 right-4 p-1 rounded-full text-gray-400 hover:text-gray-700 print:hidden"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Sacred Receipt Header */}
            <div className="text-center pb-4 border-b border-[#EDE2CF]">
              <div className="text-xs font-serif font-bold text-[#C69A45] tracking-widest uppercase">
                ॥ SRI RAMA JAYAM ॥
              </div>
              <h3 className="text-lg font-serif font-black text-[#652D27] mt-1">
                SRI VENKATESWARA SWAMY TEMPLE
              </h3>
              <p className="text-[11px] text-[#49332C]/70">
                Tirumala Hills, Andhra Pradesh • Section 80G Certified
              </p>
              <div className="inline-block mt-2 px-3 py-0.5 rounded-full bg-[#FAF7EF] border border-[#EDE2CF] text-[11px] font-bold text-[#652D27] uppercase tracking-wider">
                Official Sacred Donation Receipt
              </div>
            </div>

            {/* Receipt Body */}
            <div className="py-4 space-y-2.5 text-xs text-[#49332C]">
              <div className="flex justify-between items-center font-mono">
                <span className="text-gray-500">Receipt No:</span>
                <span className="font-bold text-[#652D27]">{issuedReceipt.receiptNumber}</span>
              </div>
              <div className="flex justify-between items-center font-mono">
                <span className="text-gray-500">Date & Timestamp:</span>
                <span className="font-bold">{issuedReceipt.formattedDate}</span>
              </div>
              <div className="border-t border-dashed border-[#EDE2CF] my-2"></div>

              <div className="flex justify-between items-center">
                <span className="text-gray-500">Donor Name:</span>
                <span className="font-bold text-sm text-[#49332C]">{issuedReceipt.donorName}</span>
              </div>
              {issuedReceipt.donorPhone && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Mobile Number:</span>
                  <span className="font-mono">{issuedReceipt.donorPhone}</span>
                </div>
              )}
              {issuedReceipt.gotra && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Sacred Gotra:</span>
                  <span className="font-semibold">{issuedReceipt.gotra}</span>
                </div>
              )}
              {issuedReceipt.panNumber && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">PAN Card (80G Tax Exemption):</span>
                  <span className="font-mono font-bold text-[#652D27]">{issuedReceipt.panNumber}</span>
                </div>
              )}
              {issuedReceipt.sankalpam && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Sankalpam / Prayer:</span>
                  <span className="italic">{issuedReceipt.sankalpam}</span>
                </div>
              )}

              <div className="border-t border-dashed border-[#EDE2CF] my-2"></div>

              <div className="flex justify-between items-center">
                <span className="text-gray-500">Cause / Seva Category:</span>
                <span className="font-bold text-[#652D27]">{issuedReceipt.donationCategory}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Payment Mode:</span>
                <span className="font-semibold">{issuedReceipt.paymentMethod}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Deposited To:</span>
                <span className="font-medium text-gray-700">{issuedReceipt.submittedTo || 'Main Treasury Vault'}</span>
              </div>

              <div className="bg-[#FAF7EF] p-3 rounded-xl border border-[#EDE2CF] flex justify-between items-center mt-3">
                <span className="font-bold text-xs uppercase text-[#652D27]">Total Received:</span>
                <span className="text-xl font-black text-[#652D27] font-mono">
                  ₹{Number(issuedReceipt.amount).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Note & Footer */}
            <div className="text-center pt-3 border-t border-[#EDE2CF] text-[10px] text-gray-500">
              <p>May the divine blessings of Lord Venkateswara be with you and your family.</p>
              <p className="mt-1 font-mono text-[9px]">Digitally verified and recorded into Tirtha Temple Accounting System.</p>
            </div>

            {/* Modal Actions */}
            <div className="mt-6 flex gap-3 print:hidden">
              <button
                onClick={() => setIssuedReceipt(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#EDE2CF] text-xs font-bold text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
              <button
                onClick={printReceipt}
                className="flex-1 py-2.5 rounded-xl bg-[#652D27] text-[#FAF7EF] text-xs font-bold hover:bg-[#49332C] flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Printer className="w-4 h-4 text-[#C69A45]" />
                Print Official Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
