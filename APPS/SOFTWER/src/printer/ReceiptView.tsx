import React, { useRef, useState, useEffect } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import { QRCodeSVG } from 'qrcode.react';
import { Printer, X } from 'lucide-react';
import api from '../services/api';

interface ReceiptItem {
  ticket: { name: string; price: number };
  quantity: number;
}

interface Receipt {
  id: string;
  timestamp: string;
  items: ReceiptItem[];
  total: number;
  cashReceived: number;
  change: number;
}

interface ReceiptViewProps {
  receipt: Receipt | null;
  onClose: () => void;
  isReprint?: boolean;
}

export default function ReceiptView({ receipt, onClose, isReprint = false }: ReceiptViewProps) {
  const {
    printerType,
    receiptHeader,
    receiptSubtitle,
    receiptFooter,
    showLogo,
    showQr,
    showDevoteeDetails,
    showCounterStaff,
    directPrint,
    fontSize,
  } = useSettingsStore();
  const receiptRef = useRef<HTMLDivElement>(null);
  const [templeProfile, setTempleProfile] = useState<any>(null);

  useEffect(() => {
    api
      .get('/temple/core-data')
      .then((res) => {
        if (res.data?.success && res.data.data) {
          setTempleProfile(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const handlePrint = () => {
    window.print();
  };

  // Direct Auto-Print on mount if enabled
  React.useEffect(() => {
    if (receipt && directPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [receipt, directPrint]);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'Enter' || e.key === 'F8' || (e.ctrlKey && e.key === 'p')) {
        e.preventDefault();
        handlePrint();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!receipt) return null;

  // Paper width sizing
  const containerWidth =
    printerType === '58mm'
      ? 'w-[220px]'
      : printerType === 'a5'
      ? 'w-[420px]'
      : printerType === 'a4'
      ? 'w-[560px]'
      : 'w-[320px]';

  const textScale =
    fontSize === 'compact'
      ? 'text-[10px]'
      : fontSize === 'large'
      ? 'text-sm'
      : printerType === '58mm'
      ? 'text-[11px]'
      : printerType === 'a4'
      ? 'text-base'
      : 'text-xs';

  const titleScale =
    printerType === '58mm'
      ? 'text-xs'
      : printerType === 'a4'
      ? 'text-2xl'
      : 'text-base';

  const qrSize = printerType === '58mm' ? 75 : 110;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/80 backdrop-blur-sm animate-in fade-in duration-200 print:bg-transparent print:backdrop-blur-none print:static print:block">
      {/* Container - hides on print so only receipt shows */}
      <div className="flex flex-col items-center print:block">
        {/* Receipt Wrapper (Simulates thermal paper) */}
        <div ref={receiptRef} className={`bg-white ${containerWidth} pb-8 shadow-2xl relative receipt-print-target`}>
          {/* Jagged top border */}
          <div
            className="w-full h-4 bg-gradient-to-r from-gray-200 to-gray-100"
            style={{
              backgroundImage: 'radial-gradient(circle, transparent 4px, white 4px)',
              backgroundSize: '10px 10px',
              backgroundPosition: '-5px -5px',
            }}
          />

          {isReprint && (
            <div className="w-full bg-gray-800 text-white text-center text-[10px] font-bold py-1 uppercase tracking-widest">
              *** Duplicate Copy ***
            </div>
          )}

          <div className="px-4 pt-3 pb-2 text-center border-b-2 border-dashed border-gray-300">
            {showLogo && (
              <div className="flex flex-col items-center mb-1.5">
                <img
                  src={templeProfile?.profileImage || '/temple-app-icon.png'}
                  alt="Emblem"
                  className="w-9 h-9 object-contain mx-auto mb-1"
                />
                <div className="text-[9px] uppercase font-bold tracking-widest text-[#652D27]">
                  卐 TIRTHA TEMPLE SYSTEM 卐
                </div>
              </div>
            )}
            <h2 className={`${titleScale} font-black text-black leading-tight uppercase`}>
              {templeProfile?.name || receiptHeader || 'SRI VENKATESWARA SWAMY TEMPLE'}
            </h2>
            <p className="text-[10px] text-gray-700 font-medium mt-0.5">
              {templeProfile?.address?.city
                ? `${templeProfile.address.city} • Sanctuary Counter`
                : (receiptSubtitle || 'Devasthanam Sacred Sanctuary • Tirtha POS')}
            </p>
            {templeProfile?.taxId && (
              <p className="text-[9px] text-gray-500 font-mono">
                Tax / 80G Exempt: {templeProfile.taxId}
              </p>
            )}
            <div className="mt-1.5 inline-block px-2.5 py-0.5 bg-gray-100 rounded text-[10px] font-bold uppercase tracking-wider">
              Official Thermal Darshan Token
            </div>
          </div>

          {/* Prominent Transaction Date & Time Header Box */}
          <div className="mx-3 my-2 px-3 py-1.5 bg-gray-50 border border-gray-300 rounded text-center">
            <div className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">
              TRANSACTION DATE & TIME
            </div>
            <div className="text-xs font-black text-black font-mono">
              📅 {receipt.timestamp}
            </div>
          </div>

          <div className={`px-4 py-2 space-y-1 border-b-2 border-dashed border-gray-300 ${textScale} text-black font-mono`}>
            <div className="flex justify-between">
              <span className="font-semibold text-gray-600">Token ID:</span>
              <span className="font-bold">{receipt.id}</span>
            </div>
            {showCounterStaff && (
              <div className="flex justify-between">
                <span className="font-semibold text-gray-600">Counter / Staff:</span>
                <span>Counter #1 • Staff</span>
              </div>
            )}
            {showDevoteeDetails && (
              <div className="flex justify-between">
                <span className="font-semibold text-gray-600">Devotee:</span>
                <span className="font-semibold">General Devotee</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="font-semibold text-gray-600">Payment:</span>
              <span className="font-bold">{receipt.cashReceived ? 'CASH (PAID)' : 'ONLINE / UPI (PAID)'}</span>
            </div>
          </div>

          <div className="px-4 py-3 border-b-2 border-dashed border-gray-300">
            <table className={`w-full ${textScale} text-black`}>
              <thead>
                <tr className="font-bold border-b border-black">
                  <th className="text-left pb-1">Item</th>
                  <th className="text-center pb-1">Qty</th>
                  <th className="text-right pb-1">Amt</th>
                </tr>
              </thead>
              <tbody>
                {receipt.items.map((item, i) => (
                  <tr key={i} className="mt-1">
                    <td className="py-1 truncate pr-1">{item.ticket.name}</td>
                    <td className="text-center py-1">{item.quantity}</td>
                    <td className="text-right py-1">₹{item.ticket.price * item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className={`px-4 py-3 space-y-1 ${textScale} text-black border-b-2 border-dashed border-gray-300`}>
             <div className={`flex justify-between font-black ${printerType === '58mm' ? 'text-sm' : 'text-lg'}`}>
              <span>TOTAL</span>
              <span>₹{receipt.total}</span>
            </div>
            <div className="flex justify-between">
              <span>Cash Recv:</span>
              <span>₹{receipt.cashReceived}</span>
            </div>
            <div className="flex justify-between">
              <span>Change:</span>
              <span>₹{receipt.change}</span>
            </div>
          </div>

          <div className="px-4 pt-4 flex flex-col items-center text-black">
            {showQr && (
              <>
                <QRCodeSVG value={receipt.id} size={qrSize} level="M" includeMargin={false} />
                <p className={`mt-2 font-mono font-bold ${textScale}`}>{receipt.id}</p>
              </>
            )}
            <p className={`mt-2 font-medium text-center ${textScale}`}>
              {receiptFooter || 'Om Namo Venkatesaya • Thank you for visiting.'}
            </p>
          </div>
          
          {/* Jagged bottom */}
           <div className="absolute bottom-[-10px] left-0 w-full h-4" style={{ backgroundImage: 'radial-gradient(circle, white 4px, transparent 4px)', backgroundSize: '10px 10px', backgroundPosition: '0px -4px', transform: 'rotate(180deg)' }}></div>
        </div>

        {/* Action Buttons (Hidden on Print) */}
        <div className="flex gap-4 mt-8 print:hidden">
          <button
            onClick={onClose}
            className="flex items-center px-6 py-3 bg-gray-800 text-white rounded-full font-bold hover:bg-gray-700 transition-colors shadow-lg"
          >
            <X className="h-5 w-5 mr-2" /> Close
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-full font-bold hover:bg-blue-700 transition-colors shadow-lg"
          >
            <Printer className="h-5 w-5 mr-2" /> Print Receipt
          </button>
        </div>

      </div>

      {/* Global Print Styles specific to this component */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          html, body {
            background: white !important;
          }
          body * {
            visibility: hidden;
          }
          .receipt-print-target, .receipt-print-target * {
            visibility: visible !important;
          }
          .receipt-print-target {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${printerType === '58mm' ? '58mm' : '80mm'} !important;
            box-shadow: none !important;
            margin: 0 !important;
            padding: 0 !important;
          }
        }
      `}} />
    </div>
  );
}
