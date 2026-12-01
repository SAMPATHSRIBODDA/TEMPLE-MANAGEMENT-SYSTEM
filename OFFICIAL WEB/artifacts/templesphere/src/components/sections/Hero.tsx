import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-20 pb-24 md:pt-28 md:pb-36 bg-[#FAF7EF]">
      <div className="container mx-auto px-4 md:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-2xl"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#FFFFFF] text-[#652D27] border border-[#C69A45]/45 mb-6 shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-[#C69A45]" />
              Sacred Heritage · Modern Temple OS
            </span>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-[#49332C] mb-6 leading-tight">
              Digitally Transform Your <span className="text-[#652D27]">Temple Operations</span>
            </h1>
            <p className="text-lg md:text-xl text-[#49332C]/80 mb-8">
              Manage Darshan, Laddu Sales, Donations, Poojas and Devotees with one powerful, secure, and easy-to-use platform.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button size="lg" asChild className="text-base px-8 bg-[#652D27] text-[#FAF7EF] hover:bg-[#652D27]/90 shadow-sm">
                <Link href="/book-demo">Book Demo</Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="text-base px-8 border-[#C69A45] text-[#652D27] bg-[#FFFFFF] hover:bg-[#FAF7EF]">
                <Link href="/features">Explore Features</Link>
              </Button>
            </div>
          </motion.div>
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-lg p-5 overflow-hidden">
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-[#EDE2CF]">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#652D27]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#C69A45]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#EDE2CF]"></div>
                </div>
                <span className="text-xs font-semibold text-[#652D27] bg-[#FAF7EF] border border-[#C69A45]/40 px-3 py-1 rounded-full">
                  Live Temple Console
                </span>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-[#49332C]/70 font-medium">Today's Collection</p>
                    <p className="text-2xl font-bold text-[#49332C]">₹4,82,950</p>
                  </div>
                  <span className="text-xs font-semibold text-[#FAF7EF] bg-[#652D27] px-2.5 py-1 rounded-full">+18.4% vs yesterday</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl">
                    <p className="text-[11px] text-[#49332C]/75">Darshan QR</p>
                    <p className="text-lg font-bold text-[#652D27] mt-0.5">6,420</p>
                  </div>
                  <div className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl">
                    <p className="text-[11px] text-[#49332C]/75">Laddu Packs</p>
                    <p className="text-lg font-bold text-[#652D27] mt-0.5">3,180</p>
                  </div>
                  <div className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl">
                    <p className="text-[11px] text-[#49332C]/75">Pooja Sevas</p>
                    <p className="text-lg font-bold text-[#652D27] mt-0.5">412</p>
                  </div>
                </div>
                <div className="h-44 bg-[#FAF7EF] rounded-xl border border-[#EDE2CF] p-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs text-[#49332C]/75">
                    <span>Hourly Devotee Footfall</span>
                    <span className="font-semibold text-[#652D27]">Peak: 9 AM – 11 AM</span>
                  </div>
                  <div className="h-28 flex items-end gap-2.5 pt-2">
                    <div className="w-full h-[45%] bg-[#EDE2CF] rounded-t-md"></div>
                    <div className="w-full h-[72%] bg-[#C69A45] rounded-t-md"></div>
                    <div className="w-full h-full bg-[#652D27] rounded-t-md"></div>
                    <div className="w-full h-[64%] bg-[#652D27]/80 rounded-t-md"></div>
                    <div className="w-full h-[84%] bg-[#C69A45] rounded-t-md"></div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
