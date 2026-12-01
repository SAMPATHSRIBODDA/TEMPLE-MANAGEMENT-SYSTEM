import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { QrCode, Calendar, ShoppingBag, HandCoins, Bell } from "lucide-react";
import { TirthaLogo } from "@/components/TirthaLogo";

const screens = [
  {
    title: "Booking Screens",
    icon: Calendar,
    color: "bg-[#652D27]",
    content: (
      <div className="space-y-3 p-4">
        <div className="bg-[#FFFFFF]/12 rounded-xl p-3 border border-[#C69A45]/35">
          <p className="text-[#FAF7EF]/75 text-xs mb-1">Select Date</p>
          <p className="text-[#FAF7EF] font-semibold text-sm">Tomorrow, 14 Jul</p>
        </div>
        <div className="bg-[#FFFFFF]/12 rounded-xl p-3 border border-[#C69A45]/35">
          <p className="text-[#FAF7EF]/75 text-xs mb-1">Slot</p>
          <p className="text-[#FAF7EF] font-semibold text-sm">6:00 AM - 8:00 AM</p>
        </div>
        <div className="bg-[#FAF7EF] rounded-xl p-3">
          <p className="text-[#652D27] font-semibold text-sm text-center">Confirm Booking →</p>
        </div>
      </div>
    ),
  },
  {
    title: "QR Tickets",
    icon: QrCode,
    color: "bg-[#652D27]",
    content: (
      <div className="flex flex-col items-center p-4 gap-3">
        <div className="w-28 h-28 bg-[#FFFFFF] rounded-xl flex items-center justify-center shadow-sm">
          <div className="grid grid-cols-5 gap-0.5">
            {Array.from({length: 25}).map((_, i) => (
              <div key={i} className={`w-4 h-4 rounded-sm ${[0,1,2,3,4,5,10,15,20,21,22,23,24,12,6].includes(i) ? "bg-[#652D27]" : "bg-[#FAF7EF]"}`} />
            ))}
          </div>
        </div>
        <p className="text-[#C69A45] text-xs font-mono font-semibold">TR-2026-00124</p>
        <p className="text-[#FAF7EF]/85 text-xs">General Darshan · 6 AM</p>
      </div>
    ),
  },
  {
    title: "Laddu Orders",
    icon: ShoppingBag,
    color: "bg-[#652D27]",
    content: (
      <div className="space-y-2 p-4">
        {[
          { item: "Laddu (500g)", qty: 2, price: "₹120" },
          { item: "Laddu (1kg)", qty: 1, price: "₹220" },
        ].map((o) => (
          <div key={o.item} className="bg-[#FFFFFF]/12 rounded-xl p-3 flex justify-between items-center border border-[#C69A45]/35">
            <div>
              <p className="text-[#FAF7EF] text-xs font-semibold">{o.item}</p>
              <p className="text-[#FAF7EF]/75 text-xs">Qty: {o.qty}</p>
            </div>
            <p className="text-[#C69A45] font-bold text-sm">{o.price}</p>
          </div>
        ))}
        <div className="bg-[#FAF7EF] rounded-xl p-3 flex justify-between items-center">
          <p className="text-[#652D27] font-semibold text-xs">Total</p>
          <p className="text-[#652D27] font-bold text-sm">₹460</p>
        </div>
      </div>
    ),
  },
  {
    title: "Pooja Booking",
    icon: HandCoins,
    color: "bg-[#652D27]",
    content: (
      <div className="space-y-2 p-4">
        {["Abhishekam","Archana","Sahasranama"].map((pooja) => (
          <div key={pooja} className="bg-[#FFFFFF]/12 rounded-xl p-3 flex justify-between items-center border border-[#C69A45]/35">
            <p className="text-[#FAF7EF] text-xs font-semibold">{pooja}</p>
            <span className="text-xs bg-[#C69A45] text-[#49332C] font-semibold rounded-full px-2.5 py-0.5">Book</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    title: "Notifications",
    icon: Bell,
    color: "bg-[#652D27]",
    content: (
      <div className="space-y-2 p-4">
        {[
          { msg: "Darshan confirmed for 6 AM", time: "2m ago" },
          { msg: "Laddu order ready for pickup", time: "1h ago" },
          { msg: "Pooja reminder: tomorrow 8 AM", time: "Yesterday" },
        ].map((n) => (
          <div key={n.msg} className="bg-[#FFFFFF]/12 rounded-xl p-3 border border-[#C69A45]/35">
            <p className="text-[#FAF7EF] text-xs">{n.msg}</p>
            <p className="text-[#C69A45] text-xs mt-1">{n.time}</p>
          </div>
        ))}
      </div>
    ),
  },
];

export function MobileAppShowcase() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setActive((v) => (v + 1) % screens.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const current = screens[active];

  return (
    <section className="py-24 bg-[#FAF7EF] overflow-hidden">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-[#FFFFFF] text-[#652D27] border border-[#C69A45]/45 mb-4">
              Devotee Mobile App
            </span>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-[#49332C] mb-4">
              In Every Devotee's Pocket
            </h2>
            <p className="text-[#49332C]/80 text-lg mb-8">
              The TIRTHA devotee app brings the temple experience to millions of smartphones. Book darshan, receive QR tickets, order prasadam, and stay updated — all from one app.
            </p>
            <div className="flex flex-wrap gap-2">
              {screens.map(({ title, icon: Icon }, i) => (
                <button
                  key={title}
                  onClick={() => setActive(i)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all border ${
                    active === i
                      ? "bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-md"
                      : "bg-[#FFFFFF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45]"
                  }`}
                  data-testid={`button-app-screen-${title.toLowerCase().replace(/ /g, "-")}`}
                >
                  <Icon size={14} />
                  {title}
                </button>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="flex justify-center"
          >
            <div className="relative w-64">
              <div className="w-64 h-[520px] rounded-[3rem] border-[8px] border-[#49332C] bg-[#49332C] shadow-2xl overflow-hidden relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-[#49332C] rounded-b-2xl z-10" />
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className={`absolute inset-0 ${current.color} flex flex-col`}
                  >
                    <div className="pt-10 pb-4 px-4 flex items-center justify-between">
                      <TirthaLogo variant="light" size="sm" />
                      <current.icon size={16} className="text-white/70" />
                    </div>
                    <div className="flex-1">
                      {current.content}
                    </div>
                    <div className="pb-6 flex justify-center">
                      <div className="w-20 h-1 rounded-full bg-[#FAF7EF]/40" />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
