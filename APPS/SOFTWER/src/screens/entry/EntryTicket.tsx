import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTicketStore } from '../../store/ticketStore';
import { useAuthStore } from '../../store/authStore';
import api from '../../services/api';
import PaymentModal from './PaymentModal';
import ReceiptView from '../../printer/ReceiptView';
import {
  Trash2,
  Plus,
  Minus,
  History,
  ShoppingCart,
  Maximize2,
  Minimize2,
  Printer,
  Zap,
  Calendar,
  Clock,
  CheckCircle2,
  Store,
  Layers,
  Banknote,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export default function EntryTicket() {
  const navigate = useNavigate();
  const location = useLocation();
  const { sectionName } = useParams();
  const { user, counterNumber } = useAuthStore();
  const { cart, addItem, updateQuantity, clearCart, getCartTotal, saveReceipt } = useTicketStore();

  // Safely initialize total right at the top to prevent any TDZ ReferenceError
  const total = typeof getCartTotal === 'function' ? getCartTotal() : 0;

  const [allTickets, setAllTickets] = useState<any[]>([]);
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [focusedIndex, setFocusedIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Route-based active category selection
  useEffect(() => {
    if (sectionName) {
      setSelectedSection(decodeURIComponent(sectionName));
    } else if (location.pathname.includes('/darshan')) {
      setSelectedSection('Darshan');
    } else if (location.pathname.includes('/laddu')) {
      setSelectedSection('Laddu Sales');
    }
  }, [sectionName, location.pathname]);

  // Shift Telemetry
  const [shiftStats, setShiftStats] = useState<{
    cashSales: number;
    onlineSales: number;
    totalSales: number;
    ticketsSold: number;
    hasActiveShift: boolean;
  }>({
    cashSales: 0,
    onlineSales: 0,
    totalSales: 0,
    ticketsSold: 0,
    hasActiveShift: true,
  });

  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<any>(null);
  const [lastActionToast, setLastActionToast] = useState<string | null>(null);

  // Live ticking clock
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  // Fetch ticket types across all active categories (General Entry, Darshan, etc.)
  const fetchTickets = useCallback(async () => {
    try {
      const { data } = await api.get('/ticket-categories');
      if (data.success && Array.isArray(data.data)) {
        setAllTickets(data.data.filter((t: any) => t.isActive));
      }
    } catch (err) {
      console.error('Failed to load ticket categories:', err);
    }
  }, []);

  // Fetch current shift telemetry for live counter display
  const fetchShiftTelemetry = useCallback(async () => {
    try {
      const res = await api.get('/shifts/current');
      if (res.data?.success && res.data.data) {
        const s = res.data.data;
        const cash = s.systemCashSales || 0;
        const online = s.systemOnlineSales || 0;
        setShiftStats({
          cashSales: cash,
          onlineSales: online,
          totalSales: cash + online,
          ticketsSold: s.totalTicketsSold || 0,
          hasActiveShift: s.status === 'Open',
        });
      } else {
        setShiftStats((prev) => ({ ...prev, hasActiveShift: false }));
      }
    } catch {
      // Counter might not have shift open
    }
  }, []);

  useEffect(() => {
    fetchTickets();
    fetchShiftTelemetry();
  }, [fetchTickets, fetchShiftTelemetry]);

  useRealtimeSync(() => {
    fetchTickets();
    fetchShiftTelemetry();
  }, ['pricing', 'transactions', 'shifts']);

  // Extract unique categories for top ribbon tabs
  const availableSections = useMemo(() => {
    const sections = Array.from(new Set(allTickets.map((t) => t.sectionName || 'General Entry')));
    return ['All', ...sections];
  }, [allTickets]);

  // Filter tickets by selected category tab
  const displayedTickets = useMemo(() => {
    if (selectedSection === 'All') return allTickets;
    return allTickets.filter((t) => (t.sectionName || 'General Entry') === selectedSection);
  }, [allTickets, selectedSection]);

  // Show temporary action toast
  const triggerToast = (msg: string) => {
    setLastActionToast(msg);
    setTimeout(() => setLastActionToast(null), 3000);
  };

  // Execute payment & instant thermal ticket issue
  const handlePaymentConfirm = async (
    cashReceived: number,
    paymentMethod: 'Cash' | 'UPI' | 'Card' = 'Cash'
  ) => {
    if (cart.length === 0) return;
    const currentTotal = total;
    const change = Math.max(0, cashReceived - currentTotal);

    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });

    const receipt = {
      id: `RCT-${Date.now().toString().slice(-6)}`,
      timestamp: formattedDate,
      items: [...cart],
      total: currentTotal,
      cashReceived: paymentMethod === 'Cash' ? cashReceived : currentTotal,
      change: paymentMethod === 'Cash' ? change : 0,
      paymentMethod,
    };

    saveReceipt(receipt);
    setActiveReceipt(receipt);
    setIsPaymentOpen(false);
    clearCart();

    triggerToast(`⚡ Ticket Issued & Printed! (${paymentMethod} ₹${currentTotal})`);

    // Sync transaction to backend + automatically link to active shift
    try {
      await api.post('/transactions', {
        paymentMethod,
        totalAmount: currentTotal,
        items: receipt.items.map((i) => ({
          type: 'Ticket',
          categoryId: i.ticket._id || i.ticket.id,
          name: i.ticket.name,
          sectionName: i.ticket.sectionName || 'Entry Tickets',
          price: i.ticket.price,
          quantity: i.quantity,
        })),
      });

      // Update local shift telemetry immediately
      setShiftStats((prev) => ({
        ...prev,
        cashSales: paymentMethod === 'Cash' ? prev.cashSales + currentTotal : prev.cashSales,
        onlineSales: paymentMethod !== 'Cash' ? prev.onlineSales + currentTotal : prev.onlineSales,
        totalSales: prev.totalSales + currentTotal,
        ticketsSold: prev.ticketsSold + receipt.items.reduce((s, it) => s + it.quantity, 0),
      }));
    } catch (err) {
      console.warn('Backend transaction sync warning:', err);
    }
  };

  // Master High-Speed Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept if user is typing in an input
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      const currentTotal = getCartTotal();

      // Enter for Instant Cash Print
      if (e.key === 'Enter' && !e.shiftKey && !isPaymentOpen && !activeReceipt) {
        if (currentTotal > 0) {
          e.preventDefault();
          handlePaymentConfirm(currentTotal, 'Cash');
          return;
        }
      }

      // Shift + Enter for Instant Online / UPI Print
      if (e.key === 'Enter' && e.shiftKey && !isPaymentOpen && !activeReceipt) {
        if (currentTotal > 0) {
          e.preventDefault();
          handlePaymentConfirm(currentTotal, 'UPI');
          return;
        }
      }

      // F1 for Quick Cash
      if (e.key === 'F1' && !isPaymentOpen && !activeReceipt) {
        if (currentTotal > 0) {
          e.preventDefault();
          handlePaymentConfirm(currentTotal, 'Cash');
          return;
        }
      }

      // F2 for Quick UPI
      if (e.key === 'F2' && !isPaymentOpen && !activeReceipt) {
        if (currentTotal > 0) {
          e.preventDefault();
          handlePaymentConfirm(currentTotal, 'UPI');
          return;
        }
      }

      // F4 to Clear Cart
      if (e.key === 'F4') {
        e.preventDefault();
        clearCart();
        triggerToast('Cart Cleared (F4)');
        return;
      }

      // F8 or Space to Open Tender Calculator Modal
      if ((e.key === 'F8' || e.code === 'Space') && !isPaymentOpen && !activeReceipt && currentTotal > 0) {
        e.preventDefault();
        setIsPaymentOpen(true);
        return;
      }

      // F11 for Fullscreen Mode
      if (e.key === 'F11') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      // Arrow navigation between tickets
      if (!isPaymentOpen && !activeReceipt && displayedTickets.length > 0) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'Tab') {
          e.preventDefault();
          setFocusedIndex((prev) => (prev + 1) % displayedTickets.length);
          return;
        }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          setFocusedIndex((prev) => (prev - 1 + displayedTickets.length) % displayedTickets.length);
          return;
        }

        // '+' or '=' to Increase Quantity of currently focused ticket
        if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          const target = displayedTickets[focusedIndex];
          if (target) {
            addItem(target);
            triggerToast(`+1 ${target.name}`);
          }
          return;
        }

        // '-' to Decrease Quantity of currently focused ticket
        if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          const target = displayedTickets[focusedIndex];
          if (target) {
            updateQuantity(target._id || target.id, -1);
            triggerToast(`-1 ${target.name}`);
          }
          return;
        }

        // Number keys 1-9 to select ticket by direct number
        if (/^[1-9]$/.test(e.key)) {
          const idx = parseInt(e.key, 10) - 1;
          if (displayedTickets[idx]) {
            e.preventDefault();
            setFocusedIndex(idx);
            addItem(displayedTickets[idx]);
            triggerToast(`Selected #${idx + 1}: ${displayedTickets[idx].name}`);
          }
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isPaymentOpen,
    activeReceipt,
    getCartTotal,
    total,
    displayedTickets,
    focusedIndex,
    addItem,
    updateQuantity,
    clearCart,
  ]);

  return (
    <div className="h-full w-full flex flex-col gap-2 animate-in fade-in duration-200 overflow-hidden text-xs sm:text-sm select-none">
      {/* Toast Alert Feedback */}
      {lastActionToast && (
        <div className="fixed top-3 right-3 z-50 flex items-center gap-2 px-3 py-2 bg-[#652D27] text-[#FAF7EF] border border-[#C69A45] rounded-xl shadow-xl font-bold text-xs animate-in slide-in-from-top-2">
          <Sparkles className="w-3.5 h-3.5 text-[#C69A45]" />
          <span>{lastActionToast}</span>
        </div>
      )}

      {/* TOP HEADER: Ultra-Compact Live Date/Time, Terminal ID & Shift Telemetry */}
      <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 shadow-xs shrink-0">
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#652D27] flex items-center justify-center text-[#FAF7EF] shadow-inner shrink-0">
            <Zap className="w-4 h-4 text-[#C69A45]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-xs sm:text-sm font-black text-[#652D27]">Counter POS</h2>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-[#652D27]/10 text-[#652D27] border border-[#652D27]/20">
                {counterNumber || 'Counter 1'}
              </span>
              <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-1.5 py-0.2 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                Shift: OPEN
              </span>
            </div>

            {/* Prominent Live Date & Time */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono font-bold text-[#49332C] mt-0.5">
              <Calendar className="w-3 h-3 text-[#C69A45]" />
              <span>
                {currentTime.toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span className="text-[#C69A45]">•</span>
              <Clock className="w-3 h-3 text-[#C69A45]" />
              <span className="text-[#652D27]">
                {currentTime.toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })}
              </span>
            </div>
          </div>
        </div>

        {/* Live Session Telemetry Counters */}
        <div className="flex items-center gap-1.5 text-xs">
          <div className="px-2 py-1 bg-white border border-[#EDE2CF] rounded-lg flex items-center gap-1.5">
            <Banknote className="w-3 h-3 text-emerald-600" />
            <div className="leading-none">
              <span className="text-[9px] text-[#49332C]/60 block">Cash</span>
              <span className="font-mono font-black text-emerald-700 text-xs">₹{shiftStats.cashSales}</span>
            </div>
          </div>

          <div className="px-2 py-1 bg-white border border-[#EDE2CF] rounded-lg flex items-center gap-1.5">
            <Smartphone className="w-3 h-3 text-blue-600" />
            <div className="leading-none">
              <span className="text-[9px] text-[#49332C]/60 block">UPI</span>
              <span className="font-mono font-black text-blue-700 text-xs">₹{shiftStats.onlineSales}</span>
            </div>
          </div>

          {/* Action Buttons: Fullscreen & History */}
          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-1 px-2.5 py-1 bg-white border border-[#EDE2CF] rounded-lg text-xs font-bold text-[#49332C] hover:bg-[#FAF7EF] transition cursor-pointer shadow-xs"
            title="Toggle Fullscreen POS (F11)"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-3 h-3 text-[#C69A45]" /> <span className="hidden sm:inline">Exit (F11)</span>
              </>
            ) : (
              <>
                <Maximize2 className="w-3 h-3 text-[#C69A45]" /> <span className="hidden sm:inline">Fullscreen (F11)</span>
              </>
            )}
          </button>

          <button
            onClick={() => navigate('/entry/history')}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#652D27] text-[#FAF7EF] rounded-lg text-xs font-bold hover:bg-[#49332C] transition cursor-pointer shadow-xs"
          >
            <History className="w-3 h-3 text-[#C69A45]" /> <span className="hidden sm:inline">History</span>
          </button>
        </div>
      </div>

      {/* Category Tabs Ribbon & Keyboard Hints */}
      <div className="flex items-center justify-between gap-2 px-0.5 shrink-0">
        <div className="flex items-center gap-1 overflow-x-auto py-0.5 custom-scrollbar min-w-0">
          {availableSections.map((sec) => {
            const isSelected = selectedSection === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setSelectedSection(sec);
                  setFocusedIndex(0);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                    : 'bg-white border border-[#EDE2CF] text-[#49332C] hover:bg-[#FAF7EF]'
                }`}
              >
                {sec}
              </button>
            );
          })}
        </div>

        {/* Hotkey Quick-Cheat Bar */}
        <div className="hidden lg:flex items-center gap-1.5 text-[10px] font-mono text-[#49332C]/80 shrink-0">
          <span className="bg-white border border-[#EDE2CF] px-1.5 py-0.5 rounded">
            <b>[← / →]</b> Move
          </span>
          <span className="bg-white border border-[#EDE2CF] px-1.5 py-0.5 rounded">
            <b>[+ / -]</b> Qty
          </span>
          <span className="bg-[#652D27] text-[#FAF7EF] px-2 py-0.5 rounded font-bold">
            [Enter] Cash
          </span>
          <span className="bg-blue-700 text-white px-2 py-0.5 rounded font-bold">
            [Shift+Enter] UPI
          </span>
          <span className="bg-white border border-[#EDE2CF] px-1.5 py-0.5 rounded">
            <b>[F4]</b> Clear
          </span>
        </div>
      </div>

      {/* MAIN WORKSPACE: Grid of Tickets (Left) + High-Speed Order Cart (Right) */}
      <div className="flex-1 flex gap-2.5 min-h-0 min-w-0 overflow-hidden">
        {/* Left: Ticket Cards Grid */}
        <div className="flex-1 min-w-0 overflow-y-auto pr-1 space-y-2 custom-scrollbar">
          {displayedTickets.length === 0 ? (
            <div className="h-48 flex flex-col items-center justify-center bg-white border border-dashed border-[#C69A45]/40 rounded-xl text-center p-4">
              <Zap className="w-8 h-8 text-[#C69A45] mb-1.5 opacity-60" />
              <p className="font-bold text-xs text-[#49332C]">No Active Tickets in this Section</p>
              <p className="text-[11px] text-[#49332C]/70 mt-0.5">
                Configure ticket pricing under Master Data or choose "All" categories.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-2 sm:gap-2.5">
              {displayedTickets.map((ticket, index) => {
                const isFocused = focusedIndex === index;
                const inCartItem = cart.find(
                  (c) => (c.ticket._id || c.ticket.id) === (ticket._id || ticket.id)
                );
                const inCartQty = inCartItem?.quantity || 0;

                return (
                  <div
                    key={ticket._id || ticket.id || index}
                    onClick={() => {
                      setFocusedIndex(index);
                      addItem(ticket);
                    }}
                    className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                      isFocused
                        ? 'border-[#C69A45] bg-[#FFFDF9] ring-3 ring-[#C69A45]/30 shadow-md scale-[1.01]'
                        : 'border-[#EDE2CF] bg-white hover:border-[#C69A45]/70 hover:shadow-xs'
                    }`}
                  >
                    {/* Top Row: Hotkey Badge & Section Tag */}
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      {index < 9 ? (
                        <span className="font-mono text-[9px] font-black bg-[#652D27] text-[#FAF7EF] px-1.5 py-0.2 rounded">
                          Key [{index + 1}]
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono text-[#49332C]/50">#{index + 1}</span>
                      )}

                      <span className="text-[9px] font-semibold text-[#652D27] bg-[#FAF7EF] px-1.5 py-0.2 rounded-full border border-[#EDE2CF] truncate max-w-[100px]">
                        {ticket.sectionName || 'Entry'}
                      </span>
                    </div>

                    {/* Ticket Title */}
                    <h3 className="font-bold text-xs sm:text-sm text-[#49332C] leading-snug line-clamp-2">
                      {ticket.name}
                    </h3>

                    {/* Price & In-Cart Counter Row */}
                    <div className="mt-2 pt-1.5 border-t border-[#EDE2CF]/60 flex items-center justify-between">
                      <div className="flex items-baseline gap-0.5">
                        <span className="text-base sm:text-lg font-black text-[#652D27]">₹{ticket.price}</span>
                        <span className="text-[9px] text-[#49332C]/60">/ea</span>
                      </div>

                      {inCartQty > 0 ? (
                        <div className="flex items-center gap-1 bg-[#FAF7EF] border border-[#C69A45] px-1.5 py-0.2 rounded-md">
                          <span className="text-[11px] font-black text-[#652D27]">{inCartQty} in cart</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-[#C69A45] font-bold group-hover:underline">
                          + Add
                        </span>
                      )}
                    </div>

                    {/* Visual Focus Indicator */}
                    {isFocused && (
                      <div className="absolute -top-2 right-2 bg-[#C69A45] text-white text-[8px] font-black uppercase px-1.5 py-0.2 rounded-full shadow-xs">
                        ● Selected
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Cart / POS Checkout Terminal */}
        <div className="w-72 sm:w-80 lg:w-[310px] xl:w-[330px] bg-white rounded-xl border border-[#EDE2CF] shadow-xs flex flex-col overflow-hidden shrink-0">
          {/* Cart Header */}
          <div className="px-3 py-2 bg-[#FAF7EF] border-b border-[#EDE2CF] flex justify-between items-center">
            <div className="flex items-center gap-1.5 font-bold text-xs text-[#652D27]">
              <ShoppingCart className="w-3.5 h-3.5 text-[#C69A45]" />
              <span>Current Order ({cart.reduce((s, it) => s + it.quantity, 0)})</span>
            </div>
            <button
              onClick={clearCart}
              disabled={cart.length === 0}
              className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 disabled:opacity-30 transition flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear (F4)</span>
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1.5 custom-scrollbar min-h-0">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-[#49332C]/40 text-center p-3">
                <ShoppingCart className="w-8 h-8 mb-1.5 text-[#C69A45]/40" />
                <p className="font-bold text-xs text-[#49332C]">Cart is Empty</p>
                <p className="text-[10px] text-[#49332C]/60 mt-0.5">
                  Use keys <b>[1-9]</b> or <b>[+ / -]</b> to add tickets.
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.ticket._id || item.ticket.id}
                  className="flex justify-between items-center p-2 bg-[#FAF7EF]/40 rounded-lg border border-[#EDE2CF]"
                >
                  <div className="flex-1 pr-1.5 min-w-0">
                    <h4 className="font-bold text-xs text-[#49332C] truncate">{item.ticket.name}</h4>
                    <p className="text-[10px] text-[#49332C]/70">
                      ₹{item.ticket.price} × {item.quantity}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <div className="flex items-center bg-white border border-[#EDE2CF] rounded-md shadow-xs">
                      <button
                        onClick={() => updateQuantity(item.ticket._id || item.ticket.id, -1)}
                        className="px-1.5 py-0.5 text-[#652D27] hover:bg-[#FAF7EF] rounded-l-md font-bold"
                      >
                        <Minus className="w-2.5 h-2.5" />
                      </button>
                      <span className="w-5 text-center font-bold text-xs text-[#49332C]">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.ticket._id || item.ticket.id, 1)}
                        className="px-1.5 py-0.5 text-[#652D27] hover:bg-[#FAF7EF] rounded-r-md font-bold"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>

                    <span className="font-black text-xs text-[#652D27] w-10 text-right">
                      ₹{item.ticket.price * item.quantity}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Tender Currency Pills */}
          {total > 0 && (
            <div className="px-2.5 py-1.5 bg-[#FAF7EF] border-t border-[#EDE2CF] flex items-center justify-between text-[11px]">
              <span className="text-[10px] font-bold text-[#49332C]/70">Tender:</span>
              <div className="flex gap-1">
                {[100, 200, 500, 2000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      if (amt >= total) handlePaymentConfirm(amt, 'Cash');
                    }}
                    className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold border transition ${
                      amt >= total
                        ? 'bg-white border-[#EDE2CF] text-[#652D27] hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer'
                        : 'opacity-40 border-transparent text-gray-400 cursor-not-allowed'
                    }`}
                    title={amt >= total ? `Tender ₹${amt} (Change: ₹${amt - total})` : 'Less than total'}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Checkout Footer & Fast Printing Actions */}
          <div className="p-2.5 bg-[#FAF7EF] border-t border-[#EDE2CF] space-y-1.5 shrink-0">
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-bold text-[#49332C]/70">TOTAL AMOUNT</span>
              <span className="text-xl sm:text-2xl font-black text-[#652D27] font-mono">₹{total}</span>
            </div>

            {/* Instant Cash Print Action (Enter) */}
            <button
              onClick={() => handlePaymentConfirm(total, 'Cash')}
              disabled={cart.length === 0}
              className="w-full py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-98"
            >
              <Printer className="w-3.5 h-3.5 text-[#C69A45]" />
              <span>⚡ Cash Print (Enter)</span>
            </button>

            {/* Instant Online / UPI Print Action (Shift + Enter) */}
            <button
              onClick={() => handlePaymentConfirm(total, 'UPI')}
              disabled={cart.length === 0}
              className="w-full py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-98"
            >
              <Smartphone className="w-3 h-3 text-[#C69A45]" />
              <span>📱 UPI QR Print (Shift+Enter)</span>
            </button>

            <button
              onClick={() => setIsPaymentOpen(true)}
              disabled={cart.length === 0}
              className="w-full py-0.5 text-center text-[10px] font-semibold text-[#49332C]/70 hover:text-[#652D27] hover:underline transition"
            >
              Custom Tender Calc (F8)
            </button>
          </div>
        </div>
      </div>

      {/* Tender / Change Calculator Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        total={total}
        onClose={() => setIsPaymentOpen(false)}
        onConfirm={handlePaymentConfirm}
      />

      {/* Thermal Receipt Print View */}
      <ReceiptView receipt={activeReceipt} onClose={() => setActiveReceipt(null)} />
    </div>
  );
}
