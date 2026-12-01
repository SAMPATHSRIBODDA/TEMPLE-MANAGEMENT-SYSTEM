import { create } from 'zustand';
import api from '../services/api';
import { socket, connectSocket } from '../services/socket';
import { GLOBAL_REFRESH_EVENT } from '../hooks/useRealtimeSync';

interface DashboardStats {
  todaysRevenue: number;
  todaysVisitors: number;
  laddusSold: number;
  ladduRevenue: number;
  pendingPoojas: number;
  monthlyRevenue: number;

  entryTicketCount: number;
  darshanTicketCount: number;
  entryRevenue: number;
  darshanRevenue: number;

  donationRevenue: number;
  donationCount: number;

  cashCollection: number;
  onlineCollection: number;
  totalCollection: number;

  hourlyData: { time: string; amount: number }[];
  weeklyRevenue: { _id: string; amount: number }[];
  moduleRevenueData: { name: string; value: number; color: string }[];
  collectionData: { name: string; value: number; color: string }[];

  recentReceipts: any[];
  dynamicSectionsData?: Record<string, { count: number; revenue: number }>;
}

interface DashboardState {
  stats: DashboardStats;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  socketConnected: boolean;
  fetchStats: () => Promise<void>;
  initializeRealtime: () => void;
  cleanupRealtime: () => void;
}

const defaultStats: DashboardStats = {
  todaysRevenue: 0,
  todaysVisitors: 0,
  laddusSold: 0,
  ladduRevenue: 0,
  pendingPoojas: 0,
  monthlyRevenue: 0,
  entryTicketCount: 0,
  darshanTicketCount: 0,
  entryRevenue: 0,
  darshanRevenue: 0,
  donationRevenue: 0,
  donationCount: 0,
  cashCollection: 0,
  onlineCollection: 0,
  totalCollection: 0,
  hourlyData: [],
  weeklyRevenue: [],
  moduleRevenueData: [],
  collectionData: [],
  recentReceipts: [],
};

let activeRealtimeListeners = 0;

export const useDashboardStore = create<DashboardState>((set, get) => {
  const handleUpdate = () => {
    get().fetchStats();
  };
  const handleConnect = () => set({ socketConnected: true });
  const handleDisconnect = () => set({ socketConnected: false });

  return {
    stats: defaultStats,
    isLoading: false,
    error: null,
    lastUpdated: null,
    socketConnected: socket.connected,

    fetchStats: async () => {
      set({ isLoading: true, error: null });
      try {
        const response = await api.get('/dashboard/stats');
        if (response.data.success) {
          set({
            stats: { ...defaultStats, ...response.data.data },
            isLoading: false,
            lastUpdated: new Date(),
          });
        } else {
          set({ error: 'Failed to fetch stats', isLoading: false });
        }
      } catch (err: any) {
        set({ error: err.message, isLoading: false });
      }
    },

    initializeRealtime: () => {
      activeRealtimeListeners += 1;
      connectSocket();
      set({ socketConnected: socket.connected });

      if (activeRealtimeListeners === 1) {
        socket.on('connect', handleConnect);
        socket.on('disconnect', handleDisconnect);
        socket.on('DASHBOARD_UPDATE', handleUpdate);
        socket.on('DATA_UPDATED', handleUpdate);
        window.addEventListener(GLOBAL_REFRESH_EVENT, handleUpdate);
      }

      get().fetchStats();
    },

    cleanupRealtime: () => {
      activeRealtimeListeners = Math.max(0, activeRealtimeListeners - 1);
      if (activeRealtimeListeners === 0) {
        socket.off('connect', handleConnect);
        socket.off('disconnect', handleDisconnect);
        socket.off('DASHBOARD_UPDATE', handleUpdate);
        socket.off('DATA_UPDATED', handleUpdate);
        window.removeEventListener(GLOBAL_REFRESH_EVENT, handleUpdate);
      }
    },
  };
});
