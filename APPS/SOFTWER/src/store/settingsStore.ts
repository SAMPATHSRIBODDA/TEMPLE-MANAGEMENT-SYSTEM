import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface SettingsState {
  theme: 'light' | 'dark' | 'system';
  printerType: '58mm' | '80mm' | 'a4' | 'a5';
  defaultPrinter: string;
  directPrint: boolean;
  receiptHeader: string;
  receiptSubtitle: string;
  receiptFooter: string;
  showLogo: boolean;
  showQr: boolean;
  showDevoteeDetails: boolean;
  showCounterStaff: boolean;
  showSlotTime: boolean;
  fontSize: 'compact' | 'standard' | 'large';
  activeCounterTarget: string; // 'All' | 'Counter 1' | 'Counter 2' ...
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  setPrinterType: (type: '58mm' | '80mm' | 'a4' | 'a5') => void;
  setDefaultPrinter: (printer: string) => void;
  setDirectPrint: (direct: boolean) => void;
  setReceiptDesign: (
    design: Partial<{
      receiptHeader: string;
      receiptSubtitle: string;
      receiptFooter: string;
      showLogo: boolean;
      showQr: boolean;
      showDevoteeDetails: boolean;
      showCounterStaff: boolean;
      showSlotTime: boolean;
      fontSize: 'compact' | 'standard' | 'large';
      activeCounterTarget: string;
    }>
  ) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'light',
      printerType: '80mm',
      defaultPrinter: 'POS-80 (Thermal)',
      directPrint: true,
      receiptHeader: 'SRI VENKATESWARA SWAMY TEMPLE',
      receiptSubtitle: 'Devasthanam Sacred Sanctuary • Tirtha Pos',
      receiptFooter: 'Om Namo Venkatesaya • Preserving Vedic Traditions',
      showLogo: true,
      showQr: true,
      showDevoteeDetails: true,
      showCounterStaff: true,
      showSlotTime: true,
      fontSize: 'standard',
      activeCounterTarget: 'All Counters (Global)',
      setTheme: (theme) => set({ theme }),
      setPrinterType: (type) => set({ printerType: type }),
      setDefaultPrinter: (printer) => set({ defaultPrinter: printer }),
      setDirectPrint: (directPrint) => set({ directPrint }),
      setReceiptDesign: (design) => set((state) => ({ ...state, ...design })),
    }),
    {
      name: 'settings-storage',
    }
  )
);
