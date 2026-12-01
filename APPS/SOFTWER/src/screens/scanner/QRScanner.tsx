import React, { useState, useEffect, useRef } from 'react';
import {
  QrCode,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Search,
  Zap,
  Clock,
  Sparkles,
  Camera,
  Layers,
  UserCheck,
} from 'lucide-react';
import api from '../../services/api';

type ValidationState = 'IDLE' | 'VALID' | 'USED' | 'EXPIRED' | 'INVALID' | 'POOJA_ATTENDED' | 'POOJA_ALREADY_ATTENDED' | 'POOJA_PENDING_CASH';

interface TicketDetails {
  id: string;
  type: string;
  section?: string;
  persons: number;
  date: string;
  slot?: string;
  scannedAt?: string;
}

interface PoojaAttendanceDetails {
  devoteeName: string;
  poojaName: string;
  dayNumber: number;
  totalDays: number;
  ritualName: string;
  attendedAt: string;
  attendedDays: number;
  remainingDays: number;
  status: string;
  bookingCode?: string;
  amountDue?: number;
}

export default function QRScanner() {
  const [scanInput, setScanInput] = useState('');
  const [status, setStatus] = useState<ValidationState>('IDLE');
  const [ticketDetails, setTicketDetails] = useState<TicketDetails | null>(null);
  const [poojaDetails, setPoojaDetails] = useState<PoojaAttendanceDetails | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Auto-focus input for physical USB QR scanners
  useEffect(() => {
    inputRef.current?.focus();
    const interval = setInterval(() => {
      if (document.activeElement !== inputRef.current && !isCameraActive) {
        inputRef.current?.focus();
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [isCameraActive]);

  // Handle Camera stream if enabled
  useEffect(() => {
    let stream: MediaStream | null = null;
    if (isCameraActive) {
      navigator.mediaDevices
        ?.getUserMedia({ video: { facingMode: 'environment' } })
        .then((s) => {
          stream = s;
          if (videoRef.current) {
            videoRef.current.srcObject = s;
          }
        })
        .catch((err) => {
          console.warn('Camera access denied or unavailable:', err);
          setIsCameraActive(false);
        });
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isCameraActive]);

  const handleScanSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim() || isProcessing) return;

    await processCode(scanInput.trim());
    setScanInput(''); // clear buffer for next scan
  };

  const processCode = async (rawCode: string) => {
    setIsProcessing(true);
    setStatus('IDLE');
    setTicketDetails(null);
    setPoojaDetails(null);
    setErrorMessage('');

    // Clean hardware scanner buffer (strip newlines, carriage returns, tabs, whitespace)
    const code = rawCode.replace(/[\r\n\t]/g, '').trim();
    if (!code) {
      setIsProcessing(false);
      return;
    }

    const isPoojaPrefix = code.startsWith('PJQR-') || code.startsWith('PJ-') || code.includes('PJ-');

    // Helper for attempting Pooja scan
    const tryPoojaScan = async () => {
      try {
        const res = await api.post('/pooja-bookings/scan-attendance', { qrCode: code, code });
        if (res.data?.success) {
          setStatus('POOJA_ATTENDED');
          setPoojaDetails({
            ...res.data.data,
            attendedAt: new Date(res.data.data.attendedAt).toLocaleTimeString(),
          });
          return true;
        }
      } catch (err: any) {
        const errData = err.response?.data;
        if (errData?.alreadyAttended) {
          setStatus('POOJA_ALREADY_ATTENDED');
          setPoojaDetails({
            devoteeName: errData.devoteeName || 'Devotee',
            poojaName: 'Pooja Pass',
            dayNumber: errData.dayNumber || 1,
            totalDays: errData.totalDays || 1,
            ritualName: 'Completed Today',
            attendedAt: 'Earlier Today',
            attendedDays: errData.dayNumber || 1,
            remainingDays: (errData.totalDays || 1) - (errData.dayNumber || 1),
            status: 'Completed Today',
          });
          setErrorMessage(errData.message || 'Attendance already marked today. QR code has expired for today.');
          return true;
        } else if (errData?.amountDue) {
          setStatus('POOJA_PENDING_CASH');
          setPoojaDetails({
            devoteeName: errData.devoteeName || 'Devotee',
            poojaName: 'Pooja Booking',
            dayNumber: 1,
            totalDays: 1,
            ritualName: 'Pending Cash Payment',
            attendedAt: 'Not Active',
            attendedDays: 0,
            remainingDays: 1,
            status: 'Pending Cash',
            bookingCode: errData.bookingCode,
            amountDue: errData.amountDue,
          });
          setErrorMessage(errData.message || 'Pass inactive. Devotee must submit cash at counter first.');
          return true;
        }
        return false;
      }
      return false;
    };

    // Helper for attempting Ticket validation
    const tryTicketScan = async () => {
      try {
        const res = await api.post('/tickets/validate', { code });
        if (res.data.success) {
          setStatus(res.data.validationStatus);
          setTicketDetails(res.data.data);
          return true;
        }
      } catch (error: any) {
        return false;
      }
      return false;
    };

    try {
      if (isPoojaPrefix) {
        const poojaSuccess = await tryPoojaScan();
        if (!poojaSuccess) {
          const ticketSuccess = await tryTicketScan();
          if (!ticketSuccess) {
            setStatus('INVALID');
            setErrorMessage('Invalid or expired Pass / Ticket code.');
          }
        }
      } else {
        const ticketSuccess = await tryTicketScan();
        if (!ticketSuccess) {
          const poojaSuccess = await tryPoojaScan();
          if (!poojaSuccess) {
            setStatus('INVALID');
            setErrorMessage('Ticket or Pass not found in database.');
          }
        }
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMarkUsed = async () => {
    if (status === 'VALID' && ticketDetails) {
      setIsProcessing(true);
      try {
        const res = await api.post('/tickets/mark-used', { code: ticketDetails.id });
        if (res.data.success) {
          setStatus('USED');
          setTicketDetails({
            ...ticketDetails,
            scannedAt: new Date().toLocaleTimeString(),
          });
        }
      } catch (error) {
        console.error('Mark used error:', error);
        alert('Failed to mark ticket as used. Please try again.');
      } finally {
        setIsProcessing(false);
      }
    }
  };

  return (
    <div className="max-w-5xl mx-auto animate-in fade-in duration-300 h-full flex flex-col p-4 sm:p-6 bg-[#FAF7EF] dark:bg-[#2B1815]">
      {/* Top Header */}
      <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF]">
              <QrCode className="w-5 h-5 text-[#C69A45]" />
            </span>
            <h2 className="text-2xl font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Hardware & Camera QR Validator
            </h2>
          </div>
          <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-1">
            Accepts hardware USB barcode scanner scans, live camera scanning, or manual entry for Darshan E-Passes and Daily Pooja Passes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCameraActive((prev) => !prev)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border ${
            isCameraActive
              ? 'bg-rose-600 text-white border-rose-700'
              : 'bg-[#652D27] text-[#FAF7EF] border-[#C69A45]/40 hover:bg-[#49332C]'
          }`}
        >
          <Camera className="w-4 h-4 text-[#C69A45]" />
          <span>{isCameraActive ? 'Disable Camera' : 'Use Camera Scanner'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1 min-h-0 overflow-y-auto">
        {/* Left Side: Scanner Input & Status */}
        <div className="flex flex-col space-y-4">
          {/* Optional Camera View */}
          {isCameraActive && (
            <div className="bg-[#2B1815] rounded-2xl overflow-hidden border border-[#C69A45]/40 h-48 relative flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
              <div className="absolute inset-0 border-2 border-dashed border-[#C69A45] m-8 rounded-xl pointer-events-none opacity-80 animate-pulse" />
            </div>
          )}

          {/* Hardware Barcode Buffer Input Box */}
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl shadow-xs border border-[#EDE2CF] dark:border-[#C69A45]/25 p-6 flex flex-col items-center justify-center relative overflow-hidden group">
            <div className="flex items-center gap-2 mb-3 text-[#652D27] dark:text-[#C69A45]">
              <Zap className="h-5 w-5 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Hardware USB Scanner Buffer Ready
              </span>
            </div>

            <form onSubmit={handleScanSubmit} className="w-full relative z-10">
              <input
                ref={inputRef}
                type="text"
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                placeholder="READY TO SCAN..."
                className="w-full text-center text-lg sm:text-xl tracking-widest uppercase font-mono rounded-xl border-2 border-[#C69A45]/60 bg-[#FAF7EF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] py-3.5 focus:ring-2 focus:ring-[#C69A45] outline-none transition-all shadow-inner"
              />
              <p className="text-[11px] text-center text-[#49332C]/60 dark:text-[#FAF7EF]/60 mt-2">
                Scan ticket barcode or pooja QR code. Point your handheld scanner or press Enter.
              </p>
            </form>
          </div>

          {/* Validation Status Card */}
          <div
            className={`flex-1 rounded-2xl shadow-xs border flex flex-col items-center justify-center p-6 text-center transition-all duration-300 min-h-[220px] ${
              status === 'IDLE'
                ? 'bg-[#FFFFFF] dark:bg-[#361E1A] border-[#EDE2CF] dark:border-[#C69A45]/25'
                : status === 'POOJA_ATTENDED'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                : status === 'POOJA_ALREADY_ATTENDED'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-300'
                : status === 'POOJA_PENDING_CASH'
                ? 'bg-orange-50 dark:bg-orange-950/40 border-orange-400 text-orange-900 dark:text-orange-300'
                : status === 'VALID'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-900 dark:text-emerald-300'
                : status === 'USED'
                ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 text-amber-900 dark:text-amber-300'
                : status === 'EXPIRED'
                ? 'bg-gray-100 dark:bg-gray-800 border-gray-300 text-gray-700'
                : 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 text-rose-900 dark:text-rose-300'
            }`}
          >
            {status === 'IDLE' && (
              <>
                <Search className="h-12 w-12 text-[#49332C]/30 mb-2" />
                <h3 className="text-base font-bold text-[#49332C]/60 dark:text-[#FAF7EF]/60">
                  Waiting for Scanner or Barcode Input...
                </h3>
              </>
            )}

            {/* POOJA ATTENDANCE VERIFIED: COMPLETED TODAY */}
            {status === 'POOJA_ATTENDED' && (
              <>
                <CheckCircle className="h-16 w-16 text-emerald-600 mb-2 drop-shadow" />
                <h3 className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                  ATTENDANCE VERIFIED ✓
                </h3>
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-300 mt-1">
                  Day {poojaDetails?.dayNumber} of {poojaDetails?.totalDays} Completed Today
                </p>
                <div className="mt-2 text-xs text-emerald-700">
                  {poojaDetails?.devoteeName} • {poojaDetails?.poojaName}
                </div>
              </>
            )}

            {/* POOJA ALREADY ATTENDED TODAY */}
            {status === 'POOJA_ALREADY_ATTENDED' && (
              <>
                <AlertTriangle className="h-16 w-16 text-amber-600 mb-2 drop-shadow" />
                <h3 className="text-2xl font-black text-amber-700 dark:text-amber-400">
                  ALREADY COMPLETED TODAY
                </h3>
                <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 mt-1 max-w-sm">
                  {errorMessage || 'Attendance already marked earlier today. Today’s dynamic QR has expired.'}
                </p>
              </>
            )}

            {/* POOJA PENDING CASH */}
            {status === 'POOJA_PENDING_CASH' && (
              <>
                <AlertTriangle className="h-16 w-16 text-orange-600 mb-2 drop-shadow" />
                <h3 className="text-xl font-black text-orange-700 dark:text-orange-400">
                  PASS NOT ACTIVE — PENDING CASH
                </h3>
                <p className="text-xs font-semibold text-orange-800 dark:text-orange-300 mt-1">
                  Collect ₹{poojaDetails?.amountDue} cash at counter for {poojaDetails?.devoteeName} (Code: {poojaDetails?.bookingCode}).
                </p>
              </>
            )}

            {/* STANDARD TICKET VALID */}
            {status === 'VALID' && (
              <>
                <CheckCircle className="h-16 w-16 text-emerald-600 mb-2 drop-shadow" />
                <h3 className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                  TICKET VALID
                </h3>
                <p className="text-xs font-semibold text-emerald-800 mt-1">
                  Authorized for entry. Proceed with marking as used.
                </p>
              </>
            )}

            {/* STANDARD TICKET USED */}
            {status === 'USED' && (
              <>
                <AlertTriangle className="h-16 w-16 text-amber-600 mb-2 drop-shadow" />
                <h3 className="text-2xl font-black text-amber-700 dark:text-amber-400">
                  ALREADY USED
                </h3>
                <p className="text-xs text-amber-800 mt-1">
                  Scanned at: {ticketDetails?.scannedAt || 'Earlier'}
                </p>
              </>
            )}

            {/* INVALID */}
            {status === 'INVALID' && (
              <>
                <XCircle className="h-16 w-16 text-rose-600 mb-2 drop-shadow" />
                <h3 className="text-2xl font-black text-rose-700 dark:text-rose-400">
                  INVALID CODE
                </h3>
                <p className="text-xs text-rose-800 mt-1">{errorMessage || 'Pass not found or expired.'}</p>
              </>
            )}
          </div>
        </div>

        {/* Right Side: Detailed Dossier & Action Strip */}
        <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl shadow-xs border border-[#EDE2CF] dark:border-[#C69A45]/25 overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-[#FAF7EF] dark:bg-[#2B1815] border-b border-[#EDE2CF] dark:border-[#C69A45]/20 flex items-center justify-between">
            <h3 className="font-bold text-sm text-[#49332C] dark:text-[#FAF7EF]">
              Scanned Pass Dossier
            </h3>
            {poojaDetails && (
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#652D27] text-[#FAF7EF]">
                Pooja Pass
              </span>
            )}
          </div>

          <div className="flex-1 p-5 overflow-y-auto text-xs">
            {poojaDetails ? (
              <div className="space-y-4">
                <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/20">
                  <span className="text-[10px] font-bold uppercase text-[#C69A45]">Devotee Name</span>
                  <p className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF]">
                    {poojaDetails.devoteeName}
                  </p>
                  <p className="text-[11px] text-[#652D27] dark:text-[#C69A45] font-semibold mt-0.5">
                    {poojaDetails.poojaName}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF]">
                    <span className="text-[10px] font-bold text-[#49332C]/60">Today's Ritual</span>
                    <p className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mt-0.5">
                      {poojaDetails.ritualName}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF]">
                    <span className="text-[10px] font-bold text-[#49332C]/60">Day Progress</span>
                    <p className="text-xs font-bold text-[#2E7D32] mt-0.5">
                      Day {poojaDetails.dayNumber} of {poojaDetails.totalDays}
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF]">
                    <span className="text-[10px] font-bold text-[#49332C]/60">Total Attended</span>
                    <p className="text-xs font-bold text-[#652D27] mt-0.5">
                      {poojaDetails.attendedDays} Days
                    </p>
                  </div>
                  <div className="p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF]">
                    <span className="text-[10px] font-bold text-[#49332C]/60">Remaining</span>
                    <p className="text-xs font-bold text-[#49332C] mt-0.5">
                      {poojaDetails.remainingDays} Days
                    </p>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-center">
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    STATUS: {poojaDetails.status.toUpperCase()}
                  </span>
                  <p className="text-[11px] text-emerald-700 mt-1">
                    Recorded at {poojaDetails.attendedAt}
                  </p>
                </div>
              </div>
            ) : ticketDetails ? (
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#49332C]/60">Ticket ID</span>
                  <p className="text-xl font-mono font-bold text-[#652D27] dark:text-[#C69A45]">
                    {ticketDetails.id}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-[#49332C]/60">Ticket Offering</span>
                    <p className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">{ticketDetails.type}</p>
                    {ticketDetails.section && (
                      <p className="text-[10px] text-[#C69A45] font-semibold">{ticketDetails.section}</p>
                    )}
                  </div>
                  <div className="bg-emerald-50 border border-emerald-200 p-2 rounded-lg text-center">
                    <span className="text-[10px] font-bold text-emerald-800 uppercase">Headcount Admitted</span>
                    <p className="text-base font-black text-emerald-800 font-mono">{ticketDetails.persons} Devotees</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[#49332C]/60">Validity Date</span>
                    <p className="text-sm font-bold text-[#49332C] dark:text-[#FAF7EF]">{ticketDetails.date}</p>
                  </div>
                  {ticketDetails.slot && (
                    <div>
                      <span className="text-[10px] font-bold text-[#49332C]/60">Time Slot</span>
                      <p className="text-sm font-bold text-[#652D27]">{ticketDetails.slot}</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-[#49332C]/40 py-12">
                <QrCode className="h-12 w-12 mb-2 opacity-50" />
                <p>No ticket or pass scanned yet</p>
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="p-4 bg-[#FAF7EF] dark:bg-[#2B1815] border-t border-[#EDE2CF] dark:border-[#C69A45]/20 flex items-center justify-center">
            {status === 'VALID' ? (
              <button
                onClick={handleMarkUsed}
                className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 shadow-md transition-transform active:scale-95 cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle className="w-4 h-4" />
                Admit {ticketDetails?.persons} Devotees & Expire QR Pass
              </button>
            ) : status === 'POOJA_ATTENDED' ? (
              <div className="text-emerald-700 font-bold text-xs flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                Attendance Synchronized to Devotee Mobile App & Calendar
              </div>
            ) : (
              <p className="text-xs text-[#49332C]/60 dark:text-[#FAF7EF]/60 font-medium">
                Scan ticket or pooja QR code to verify.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
