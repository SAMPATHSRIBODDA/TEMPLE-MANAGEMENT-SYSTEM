import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  IndianRupee, Users, Ticket,
  Clock, Printer, Wifi, WifiOff, RefreshCw
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useDashboardStore } from '../../store/dashboardStore';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';

export default function CounterDashboard() {
  const { shift, counterNumber } = useAuthStore();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [dynamicSections, setDynamicSections] = useState<string[]>([]);
  const { stats, isLoading, lastUpdated, fetchStats, initializeRealtime, cleanupRealtime } = useDashboardStore();

  const loadSections = useCallback(() => {
    api
      .get('/ticket-categories')
      .then((res) => {
        const data = res.data;
        if (data.success && data.data) {
          const sections = Array.from(new Set(data.data.map((t: any) => t.sectionName)));
          setDynamicSections(sections as string[]);
        }
      })
      .catch(console.error);
  }, []);

  useEffect(() => {
    loadSections();
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    initializeRealtime();
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      cleanupRealtime();
    };
  }, [loadSections, initializeRealtime, cleanupRealtime]);

  useRealtimeSync(loadSections, ['pricing']);

  const fmt = (n: number) => `₹${n.toLocaleString('en-IN')}`;

  const statCards = [
    { label: "Today's Revenue", value: isLoading ? '...' : fmt(stats.todaysRevenue), icon: IndianRupee },
    { label: "Today's Visitors", value: isLoading ? '...' : stats.todaysVisitors.toLocaleString('en-IN'), icon: Users },
    ...dynamicSections.map((sec) => ({
      label: sec,
      value: isLoading ? '...' : ((stats.dynamicSectionsData && stats.dynamicSectionsData[sec]) ? stats.dynamicSectionsData[sec].count.toLocaleString('en-IN') : '0'),
      icon: Ticket,
    }))
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 pb-6 space-y-4">
      {/* Compact Counter Header Banner */}
      <div className="rounded-xl bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/40 p-4 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#C69A45]">
            <Ticket className="h-3 w-3" /> Active Station {lastUpdated ? `• Synced ${lastUpdated.toLocaleTimeString()}` : ''}
          </span>
          <h2 className="text-lg font-bold text-[#FAF7EF] mt-0.5">Counter Dashboard</h2>
          <p className="text-[#FAF7EF]/80 text-xs">Live statistics & counter math for {counterNumber}</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={() => { fetchStats(); loadSections(); }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF]/10 hover:bg-[#FFFFFF]/20 text-[#FAF7EF] border border-[#C69A45]/40 rounded-lg text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#C69A45] ${isLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
          <div className="flex items-center px-3 py-1.5 bg-[#FAF7EF] text-[#652D27] border border-[#C69A45]/40 rounded-lg text-xs font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#C69A45] mr-1.5" />
            {shift} Shift
          </div>
          <div className="flex items-center px-3 py-1.5 bg-[#FAF7EF]/15 text-[#FAF7EF] border border-[#C69A45]/35 rounded-lg text-xs font-semibold">
            <Printer className="h-3.5 w-3.5 text-[#C69A45] mr-1.5" /> Printer Ready
          </div>
          <div className="flex items-center px-3 py-1.5 bg-[#FAF7EF]/15 text-[#FAF7EF] border border-[#C69A45]/35 rounded-lg text-xs font-semibold">
            {isOnline ? <Wifi className="h-3.5 w-3.5 text-[#C69A45] mr-1.5" /> : <WifiOff className="h-3.5 w-3.5 text-[#FAF7EF] mr-1.5 animate-pulse" />}
            {isOnline ? 'Online' : 'Offline'}
          </div>
        </div>
      </div>

      {/* Compact Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div 
              key={index} 
              className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-xl shadow-xs border border-[#EDE2CF] border-t-2 border-t-[#C69A45] dark:border-[#C69A45]/30 p-3.5 flex items-center gap-3 hover:border-[#C69A45] transition-all"
            >
              <div className="h-10 w-10 rounded-lg bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center shrink-0">
                <Icon className="h-5 w-5 text-[#652D27]" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#49332C]/70 dark:text-[#FAF7EF]/75 truncate">{stat.label}</p>
                <h3 className="text-lg font-black text-[#49332C] dark:text-[#FAF7EF] truncate">{stat.value}</h3>
              </div>
            </div>
          );
        })}
      </div>
      
      {/* Compact Quick Actions */}
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-xl p-4 shadow-xs">
        <h3 className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF] mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#C69A45]" /> Quick Counter Modules
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
          {dynamicSections.map((section, i) => {
            let path = `/pos/${encodeURIComponent(section)}`;
            if (section === 'Entry Tickets') path = '/entry';
            if (section === 'Darshan') path = '/darshan';
            if (section === 'Laddu Sales') path = '/laddu';

            return (
              <Link 
                key={i} 
                to={path}
                className="flex items-center justify-center bg-[#FAF7EF] dark:bg-[#2B1815] p-3 rounded-lg border border-[#EDE2CF] dark:border-[#C69A45]/30 hover:bg-[#652D27] hover:text-[#FAF7EF] hover:border-[#652D27] text-[#49332C] dark:text-[#FAF7EF] font-bold transition-all text-xs text-center"
              >
                {section}
              </Link>
            );
          })}
          <button className="bg-[#FAF7EF] dark:bg-[#2B1815] p-3 rounded-lg border border-dashed border-[#C69A45] hover:bg-[#652D27] hover:text-[#FAF7EF] text-[#652D27] dark:text-[#C69A45] font-bold transition-all text-xs text-center cursor-pointer">
            Reprint Last Ticket
          </button>
        </div>
      </div>
    </div>
  );
}
