import React, { useState } from 'react';
import { useSettingsStore } from '../../store/settingsStore';
import {
  Printer,
  Settings2,
  Save,
  CheckCircle2,
  Sparkles,
  QrCode,
  Eye,
  Laptop,
  Maximize2,
  Sliders,
  Type,
  Store,
  Layers,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import ReceiptView from '../../printer/ReceiptView';

export default function PrinterSettings() {
  const {
    printerType,
    defaultPrinter,
    directPrint,
    receiptHeader,
    receiptSubtitle,
    receiptFooter,
    showLogo,
    showQr,
    showDevoteeDetails,
    showCounterStaff,
    fontSize,
    activeCounterTarget,
    setPrinterType,
    setDefaultPrinter,
    setDirectPrint,
    setReceiptDesign,
  } = useSettingsStore();

  const [headerText, setHeaderText] = useState(receiptHeader);
  const [subtitleText, setSubtitleText] = useState(receiptSubtitle || 'Devasthanam Sacred Sanctuary • Tirtha POS');
  const [footerText, setFooterText] = useState(receiptFooter);
  const [selectedCounter, setSelectedCounter] = useState(activeCounterTarget || 'All Counters (Global)');
  const [testReceipt, setTestReceipt] = useState<any>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleTestPrint = () => {
    setTestReceipt({
      id: `TKT-${Math.floor(100000 + Math.random() * 900000)}`,
      timestamp: new Date().toLocaleString(),
      total: 100,
      cashReceived: 100,
      change: 0,
      items: [{ ticket: { name: 'Special Quick Darshan (2 Persons)', price: 100 }, quantity: 1 }],
    });
  };

  const handleSaveDesign = () => {
    setReceiptDesign({
      receiptHeader: headerText,
      receiptSubtitle: subtitleText,
      receiptFooter: footerText,
      activeCounterTarget: selectedCounter,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Live thermal preview width
  const previewPaperWidth =
    printerType === '58mm'
      ? 'w-[230px]'
      : printerType === 'a4'
      ? 'w-[420px]'
      : 'w-[300px]';

  const previewTextScale =
    fontSize === 'compact'
      ? 'text-[10px]'
      : fontSize === 'large'
      ? 'text-xs'
      : printerType === '58mm'
      ? 'text-[11px]'
      : 'text-xs';

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-300 pb-12">
      {/* Page Header */}
      <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#652D27] flex items-center justify-center text-[#FAF7EF] shadow-inner">
            <Printer className="w-7 h-7 text-[#C69A45]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#652D27]">Ticket Design & Printer Setup</h1>
              <span className="text-xs bg-[#652D27]/10 text-[#652D27] px-2.5 py-0.5 rounded-full font-semibold border border-[#652D27]/20">
                Real-Time Config
              </span>
            </div>
            <p className="text-sm text-[#49332C]/80 mt-1">
              Customize ticket size (58mm/80mm), design layout, verification QR, and hardware printing per counter.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {saveSuccess && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Settings Saved!
            </div>
          )}
          <button
            type="button"
            onClick={handleSaveDesign}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl font-bold text-sm shadow-md transition active:scale-95 cursor-pointer"
          >
            <Save className="w-4 h-4 text-[#C69A45]" />
            <span>Save Settings</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Grid: Controls on Left, Live Thermal Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Side: Configuration Controls (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Counter Target Selector */}
          <div className="bg-white rounded-2xl border border-[#EDE2CF] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#652D27] uppercase tracking-wider">
                <Store className="w-4 h-4 text-[#C69A45]" />
                Select Station / Counter Target
              </div>
              <span className="text-[11px] text-[#49332C]/70 font-medium">Applied to POS Terminals</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                'All Counters (Global)',
                'Counter #1 (Main)',
                'Counter #2 (VIP)',
                'Counter #3 (Laddu)',
              ].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedCounter(c)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold text-center transition ${
                    selectedCounter === c
                      ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-xs'
                      : 'bg-[#FAF7EF]/40 text-[#49332C] border-[#EDE2CF] hover:bg-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Ticket Paper Dimensions */}
          <div className="bg-white rounded-2xl border border-[#EDE2CF] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#652D27] uppercase tracking-wider">
              <Layers className="w-4 h-4 text-[#C69A45]" />
              Ticket Dimensions & Thermal Roll Width
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: '58mm',
                  title: '58mm Thermal (2")',
                  sub: 'Compact handheld POS / Turnstile slip',
                  width: '58 mm',
                },
                {
                  id: '80mm',
                  title: '80mm Thermal (3")',
                  sub: 'Standard desktop POS receipt printer',
                  width: '80 mm',
                },
                {
                  id: 'a4',
                  title: 'A4 Sheet (Laser)',
                  sub: 'Full-page official seva certificate',
                  width: '210 mm',
                },
              ].map((p) => {
                const isSelected = printerType === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPrinterType(p.id as any)}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#652D27] bg-[#652D27]/10 text-[#652D27] shadow-xs ring-1 ring-[#652D27]'
                        : 'border-[#EDE2CF] hover:border-[#C69A45] text-[#49332C] bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{p.title}</span>
                      <span className="text-[10px] font-mono bg-white px-1.5 py-0.5 rounded border border-[#EDE2CF]">
                        {p.width}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-75 mt-1">{p.sub}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ticket Content & Visual Layout Toggles */}
          <div className="bg-white rounded-2xl border border-[#EDE2CF] p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#652D27] uppercase tracking-wider">
              <Sliders className="w-4 h-4 text-[#C69A45]" />
              Ticket Content & Layout Elements
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Show Official Temple Logo */}
              <label className="flex items-center justify-between p-3 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF]/40 hover:bg-white cursor-pointer transition">
                <div>
                  <div className="text-xs font-bold text-[#49332C]">Temple Sacred Emblem</div>
                  <div className="text-[10px] text-[#49332C]/65">Print official golden deity logo on top</div>
                </div>
                <input
                  type="checkbox"
                  checked={showLogo}
                  onChange={(e) => setReceiptDesign({ showLogo: e.target.checked })}
                  className="w-4 h-4 text-[#652D27] rounded accent-[#652D27]"
                />
              </label>

              {/* Show Turnstile Barcode / QR */}
              <label className="flex items-center justify-between p-3 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF]/40 hover:bg-white cursor-pointer transition">
                <div>
                  <div className="text-xs font-bold text-[#49332C]">Turnstile QR Code</div>
                  <div className="text-[10px] text-[#49332C]/65">Scannable barcode for automated gates</div>
                </div>
                <input
                  type="checkbox"
                  checked={showQr}
                  onChange={(e) => setReceiptDesign({ showQr: e.target.checked })}
                  className="w-4 h-4 text-[#652D27] rounded accent-[#652D27]"
                />
              </label>

              {/* Show Devotee Details */}
              <label className="flex items-center justify-between p-3 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF]/40 hover:bg-white cursor-pointer transition">
                <div>
                  <div className="text-xs font-bold text-[#49332C]">Devotee Sankalpam Info</div>
                  <div className="text-[10px] text-[#49332C]/65">Print Gotram, Nakshatram & Devotee Name</div>
                </div>
                <input
                  type="checkbox"
                  checked={showDevoteeDetails}
                  onChange={(e) => setReceiptDesign({ showDevoteeDetails: e.target.checked })}
                  className="w-4 h-4 text-[#652D27] rounded accent-[#652D27]"
                />
              </label>

              {/* Show Counter & Staff Details */}
              <label className="flex items-center justify-between p-3 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF]/40 hover:bg-white cursor-pointer transition">
                <div>
                  <div className="text-xs font-bold text-[#49332C]">Station & Operator Audit</div>
                  <div className="text-[10px] text-[#49332C]/65">Print Counter number and staff ID</div>
                </div>
                <input
                  type="checkbox"
                  checked={showCounterStaff}
                  onChange={(e) => setReceiptDesign({ showCounterStaff: e.target.checked })}
                  className="w-4 h-4 text-[#652D27] rounded accent-[#652D27]"
                />
              </label>
            </div>

            {/* Typography Scale */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-[#652D27] uppercase tracking-wider mb-2">
                Font Scaling / Density
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['compact', 'standard', 'large'] as const).map((fs) => (
                  <button
                    key={fs}
                    type="button"
                    onClick={() => setReceiptDesign({ fontSize: fs })}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold capitalize transition ${
                      fontSize === fs
                        ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27]'
                        : 'bg-white text-[#49332C] border-[#EDE2CF] hover:bg-[#FAF7EF]'
                    }`}
                  >
                    {fs} Font
                  </button>
                ))}
              </div>
            </div>

            {/* Header, Subtitle & Footer Text */}
            <div className="space-y-3 pt-2 border-t border-[#EDE2CF]">
              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Temple Header Title
                </label>
                <input
                  type="text"
                  value={headerText}
                  onChange={(e) => setHeaderText(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE2CF] px-3.5 py-2 text-xs font-semibold text-[#49332C] bg-[#FAF7EF]/40 focus:bg-white focus:border-[#C69A45] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Header Subtitle / Sanctuary Location
                </label>
                <input
                  type="text"
                  value={subtitleText}
                  onChange={(e) => setSubtitleText(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE2CF] px-3.5 py-2 text-xs font-semibold text-[#49332C] bg-[#FAF7EF]/40 focus:bg-white focus:border-[#C69A45] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">
                  Footer Sacred Blessings & Vedic Sloka
                </label>
                <input
                  type="text"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE2CF] px-3.5 py-2 text-xs font-semibold text-[#49332C] bg-[#FAF7EF]/40 focus:bg-white focus:border-[#C69A45] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Hardware & Direct Print Config */}
          <div className="bg-white rounded-2xl border border-[#EDE2CF] p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#652D27] uppercase tracking-wider">
              <Laptop className="w-4 h-4 text-[#C69A45]" />
              Hardware Printer & Direct Print Dispatch
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">Default USB / Network Printer</label>
                <select
                  value={defaultPrinter}
                  onChange={(e) => setDefaultPrinter(e.target.value)}
                  className="w-full rounded-xl border border-[#EDE2CF] px-3.5 py-2.5 text-xs text-[#49332C] bg-[#FAF7EF] font-semibold outline-none"
                >
                  <option value="POS-80 (Thermal)">POS-80 (USB / Network Thermal)</option>
                  <option value="POS-58 (Thermal)">POS-58 (USB Compact Thermal)</option>
                  <option value="TVS-RP3160">TVS Electronics RP3160 GOLD</option>
                  <option value="Epson-TM-T82">Epson TM-T82III Thermal</option>
                  <option value="Microsoft Print to PDF">Microsoft Print to PDF</option>
                </select>
              </div>

              <div className="flex flex-col justify-center p-3.5 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF]">
                <label className="flex items-center gap-2 cursor-pointer font-bold text-xs text-[#652D27]">
                  <input
                    type="checkbox"
                    checked={directPrint}
                    onChange={(e) => setDirectPrint(e.target.checked)}
                    className="w-4 h-4 text-[#652D27] rounded accent-[#652D27]"
                  />
                  Direct Print (No Dialog Popup)
                </label>
                <p className="text-[11px] text-[#49332C]/70 mt-1">
                  Automatically fires thermal printer on sale completion for 1-second rapid queue clearing.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Live Thermal Receipt Preview (5 Cols) */}
        <div className="lg:col-span-5 sticky top-6 space-y-4">
          <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
              <div className="flex items-center gap-2 text-xs font-bold text-[#652D27] uppercase tracking-wider">
                <Eye className="w-4 h-4 text-[#C69A45]" />
                Live Thermal Ticket Preview
              </div>
              <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-[#EDE2CF] text-[#652D27] font-bold">
                {printerType}
              </span>
            </div>

            {/* Simulated Paper Roll */}
            <div className="flex justify-center p-2 overflow-x-auto">
              <div
                className={`bg-white ${previewPaperWidth} rounded-lg shadow-xl border border-gray-300 p-4 space-y-3 relative font-sans text-black`}
              >
                {/* Jagged paper top */}
                <div
                  className="w-full h-2.5 bg-gradient-to-r from-gray-200 to-gray-100 absolute -top-2.5 left-0"
                  style={{
                    backgroundImage: 'radial-gradient(circle, transparent 3px, white 3px)',
                    backgroundSize: '8px 8px',
                    backgroundPosition: '-4px -4px',
                  }}
                />

                {/* Header */}
                <div className="text-center border-b-2 border-dashed border-gray-300 pb-2.5">
                  {showLogo && (
                    <div className="flex flex-col items-center mb-1">
                      <img
                        src="/temple-app-icon.png"
                        alt="Emblem"
                        className="w-9 h-9 object-contain mx-auto mb-1"
                      />
                      <div className="text-[9px] uppercase font-bold tracking-widest text-[#652D27]">
                        卐 TIRTHA TEMPLE SYSTEM 卐
                      </div>
                    </div>
                  )}
                  <h3 className="font-black text-sm uppercase leading-tight tracking-tight">
                    {headerText || 'SRI VENKATESWARA SWAMY TEMPLE'}
                  </h3>
                  {subtitleText && (
                    <p className="text-[10px] text-gray-600 font-medium mt-0.5">
                      {subtitleText}
                    </p>
                  )}
                  <div className="mt-1.5 inline-block px-2 py-0.5 bg-gray-100 rounded text-[10px] font-bold">
                    Official Thermal Darshan Token
                  </div>
                </div>

                {/* Metadata */}
                <div className={`space-y-1 border-b-2 border-dashed border-gray-300 pb-2.5 ${previewTextScale} font-mono`}>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Token ID:</span>
                    <span className="font-bold">TKT-849201</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Issued At:</span>
                    <span>30 Nov 2026, 05:30 PM</span>
                  </div>
                  {showCounterStaff && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Station / Staff:</span>
                      <span>{selectedCounter.split(' ')[0]} • Staff</span>
                    </div>
                  )}
                  {showDevoteeDetails && (
                    <div className="flex justify-between">
                      <span className="text-gray-500">Devotee Gotram:</span>
                      <span className="font-semibold">Kashyapa • 2 Persons</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-500">Payment Mode:</span>
                    <span className="font-bold">CASH (PAID)</span>
                  </div>
                </div>

                {/* Itemized Table */}
                <div className="border-b-2 border-dashed border-gray-300 pb-2.5">
                  <table className={`w-full ${previewTextScale}`}>
                    <thead>
                      <tr className="font-bold border-b border-black text-left">
                        <th className="pb-1">Seva / Ticket</th>
                        <th className="text-center pb-1">Qty</th>
                        <th className="text-right pb-1">Amt (₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="py-1 font-semibold truncate pr-1">Special Darshan Token</td>
                        <td className="text-center py-1">2</td>
                        <td className="text-right py-1 font-bold">₹100</td>
                      </tr>
                      <tr>
                        <td className="py-1 font-semibold truncate pr-1">Special Laddu Prasadam</td>
                        <td className="text-center py-1">2</td>
                        <td className="text-right py-1 font-bold">₹100</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Total */}
                <div className={`space-y-1 border-b-2 border-dashed border-gray-300 pb-2.5 ${previewTextScale} font-mono`}>
                  <div className="flex justify-between font-black text-sm">
                    <span>TOTAL NET:</span>
                    <span>₹200</span>
                  </div>
                  <div className="flex justify-between text-gray-500 text-[11px]">
                    <span>Cash Tended:</span>
                    <span>₹500</span>
                  </div>
                  <div className="flex justify-between text-gray-500 text-[11px]">
                    <span>Change Returned:</span>
                    <span>₹300</span>
                  </div>
                </div>

                {/* QR Barcode */}
                <div className="flex flex-col items-center pt-1 text-center">
                  {showQr && (
                    <>
                      <QRCodeSVG
                        value="TKT-849201"
                        size={printerType === '58mm' ? 70 : 95}
                        level="M"
                        includeMargin={false}
                      />
                      <p className={`mt-1 font-mono font-bold ${previewTextScale}`}>TKT-849201</p>
                    </>
                  )}
                  <p className={`mt-2 font-medium leading-tight ${previewTextScale} text-gray-800`}>
                    {footerText || 'Om Namo Venkatesaya • Preserving Vedic Traditions'}
                  </p>
                  <p className="text-[9px] text-gray-500 mt-1">
                    Scan this code at automated entrance turnstiles.
                  </p>
                </div>
              </div>
            </div>

            {/* Test Print Action */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleTestPrint}
                className="w-full flex items-center justify-center gap-2 py-3 bg-white border border-[#EDE2CF] rounded-xl text-xs font-bold text-[#652D27] hover:bg-white/80 transition shadow-sm cursor-pointer active:scale-98"
              >
                <Printer className="w-4 h-4 text-[#C69A45]" />
                <span>Test Print Thermal Slip ({printerType})</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <ReceiptView receipt={testReceipt} onClose={() => setTestReceipt(null)} isReprint={false} />
    </div>
  );
}
