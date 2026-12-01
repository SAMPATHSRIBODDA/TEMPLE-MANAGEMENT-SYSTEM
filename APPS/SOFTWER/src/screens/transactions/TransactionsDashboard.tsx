import React, { useState, useEffect } from 'react';
import { Store, Smartphone, IndianRupee, Layers } from 'lucide-react';
import MasterRevenueRegister from './MasterRevenueRegister';
import CounterTransactions from '../../components/transactions/CounterTransactions';
import AppTransactions from '../../components/transactions/AppTransactions';
import api from '../../services/api';

export default function TransactionsDashboard() {
  const [activeView, setActiveView] = useState<'unified' | 'counter' | 'app'>('unified');
  const [dynamicCategories, setDynamicCategories] = useState<any[]>([]);

  useEffect(() => {
    // Fetch dynamic ticket categories so sections can be mapped dynamically
    const fetchCategories = async () => {
      try {
        const res = await api.get('/ticket-categories');
        if (res.data.success) {
          setDynamicCategories(res.data.data);
        }
      } catch (err) {
        console.error('Failed to fetch dynamic ticket categories', err);
      }
    };
    fetchCategories();
  }, []);

  return (
    <div className="flex flex-col min-h-screen animate-in fade-in duration-300 pb-12">
      {/* Header & View Switcher */}
      <div className="mb-4 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
              <IndianRupee className="w-5 h-5 text-[#C69A45]" />
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-[#49332C]">
              Revenue, Transactions & Audit Register
            </h2>
          </div>
          <p className="text-xs text-[#49332C]/70 mt-1">
            Complete temple financial ledger across Tickets, Poojas, Donations, Hall Bookings, Counter POS & Mobile App.
          </p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex gap-1.5 bg-[#FAF7EF] border border-[#EDE2CF] p-1 rounded-xl w-fit self-start md:self-auto">
          <button
            onClick={() => setActiveView('unified')}
            className={`flex items-center px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeView === 'unified'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'text-[#49332C]/75 hover:text-[#652D27]'
            }`}
          >
            <Layers className={`w-3.5 h-3.5 mr-1.5 ${activeView === 'unified' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`} />
            Unified Ledger
          </button>

          <button
            onClick={() => setActiveView('counter')}
            className={`flex items-center px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeView === 'counter'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'text-[#49332C]/75 hover:text-[#652D27]'
            }`}
          >
            <Store className={`w-3.5 h-3.5 mr-1.5 ${activeView === 'counter' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`} />
            Counter POS
          </button>

          <button
            onClick={() => setActiveView('app')}
            className={`flex items-center px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeView === 'app'
                ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                : 'text-[#49332C]/75 hover:text-[#652D27]'
            }`}
          >
            <Smartphone className={`w-3.5 h-3.5 mr-1.5 ${activeView === 'app' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`} />
            Mobile App
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1">
        {activeView === 'unified' ? (
          <MasterRevenueRegister dynamicCategories={dynamicCategories} />
        ) : activeView === 'counter' ? (
          <CounterTransactions dynamicCategories={dynamicCategories} />
        ) : (
          <AppTransactions dynamicCategories={dynamicCategories} />
        )}
      </div>
    </div>
  );
}
