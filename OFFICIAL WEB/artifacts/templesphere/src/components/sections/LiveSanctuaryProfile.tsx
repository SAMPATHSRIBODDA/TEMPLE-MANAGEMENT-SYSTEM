import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Clock,
  Sun,
  Coffee,
  Flame,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

export const LiveSanctuaryProfile = () => {
  const [temple, setTemple] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("https://api.tirtha.live/api/v1/temple/core-data")
      .then((res) => res.json())
      .then((data) => {
        if (data?.success && data?.data) {
          setTemple(data.data);
        }
      })
      .catch((err) => {
        console.warn("Error fetching live temple core-data:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  if (!temple || loading) return null;

  const addr = temple.address;
  const addressStr = addr
    ? typeof addr === "string"
      ? addr
      : [addr.street, addr.landmark, addr.city, addr.state, addr.zipCode, addr.country]
          .filter(Boolean)
          .join(", ")
    : "Temple Sanctum Premises";

  return (
    <section className="py-12 bg-white border-b border-[#EDE2CF]">
      <div className="container mx-auto px-4 md:px-8">
        <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-3xl overflow-hidden shadow-sm">
          {/* Top Banner Row */}
          <div className="relative h-48 md:h-64 w-full bg-[#652D27] overflow-hidden">
            {temple.bannerImage || temple.profileImage ? (
              <img
                src={temple.bannerImage || temple.profileImage}
                alt={temple.name}
                className="w-full h-full object-cover opacity-85"
              />
            ) : null}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

            {/* Overlaid Title & Logo */}
            <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-white border-2 border-[#C69A45] p-1 flex items-center justify-center shadow-lg overflow-hidden shrink-0">
                  {temple.profileImage ? (
                    <img
                      src={temple.profileImage}
                      alt="Logo"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full bg-[#652D27] flex items-center justify-center text-white font-bold text-xl">
                      {temple.name?.charAt(0) || "T"}
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#C69A45] text-black">
                      LIVE SANCTUARY
                    </span>
                    {temple.taxId && (
                      <span className="text-[11px] text-white/80 font-mono">
                        80G: {temple.taxId}
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl md:text-3xl font-extrabold text-white mt-1 drop-shadow-sm">
                    {temple.name}
                  </h2>
                  <p className="text-xs text-white/80 line-clamp-1 max-w-xl">
                    {temple.description || "Official daily worship schedule and pilgrim timings."}
                  </p>
                </div>
              </div>

              {addr?.mapsUrl && (
                <a
                  href={addr.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 transition-all"
                >
                  <MapPin size={14} className="text-[#C69A45]" /> Directions on Maps
                </a>
              )}
            </div>
          </div>

          {/* Schedule & Information Details */}
          <div className="p-6 md:p-8 space-y-6">
            <div>
              <h3 className="text-sm font-bold text-[#652D27] uppercase tracking-wide mb-3 flex items-center gap-1.5">
                <Clock size={16} className="text-[#C69A45]" /> Daily Darshan & Sanctum Break Timings
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                {/* Weekday Darshan */}
                <div className="bg-white p-4 rounded-2xl border border-[#EDE2CF] shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#49332C] mb-1">
                    <Sun size={14} className="text-[#C69A45]" />
                    <span>Weekday Darshan (Mon–Fri)</span>
                  </div>
                  <div className="text-xs font-bold text-[#652D27] font-mono">
                    {temple.weekdayDarshan || "06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM"}
                  </div>
                </div>

                {/* Weekend Darshan */}
                <div className="bg-white p-4 rounded-2xl border border-[#EDE2CF] shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#49332C] mb-1">
                    <Sun size={14} className="text-[#C69A45]" />
                    <span>Weekend Darshan (Sat–Sun)</span>
                  </div>
                  <div className="text-xs font-bold text-[#652D27] font-mono">
                    {temple.weekendDarshan || "05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM"}
                  </div>
                </div>

                {/* Sanctum Break Window */}
                <div className="bg-red-50/70 p-4 rounded-2xl border border-red-200 shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#9E2A2B] mb-1">
                    <Coffee size={14} className="text-[#9E2A2B]" />
                    <span>Sanctum Break / Closed</span>
                  </div>
                  <div className="text-xs font-bold text-[#9E2A2B] font-mono">
                    {temple.breakTimings || "12:30 PM - 04:00 PM"}
                  </div>
                </div>

                {/* Aarti Hours */}
                <div className="bg-white p-4 rounded-2xl border border-[#EDE2CF] shadow-2xs">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#49332C] mb-1">
                    <Flame size={14} className="text-orange-500" />
                    <span>Daily Aarti Timings</span>
                  </div>
                  <div className="text-xs font-bold text-[#652D27] font-mono">
                    {temple.aartiTimings || "Morning: 07:00 AM | Evening: 07:30 PM"}
                  </div>
                </div>
              </div>
            </div>

            {/* Devotee Helpdesk & Location Bar */}
            <div className="pt-4 border-t border-[#EDE2CF] flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex flex-wrap items-center gap-6 text-[#49332C]">
                {temple.phone && (
                  <a
                    href={`tel:${temple.phone}`}
                    className="flex items-center gap-1.5 font-bold hover:text-[#652D27]"
                  >
                    <Phone size={14} className="text-[#C69A45]" />
                    <span>Enquiry: {temple.phone}</span>
                  </a>
                )}
                {temple.emergencyPhone && (
                  <a
                    href={`tel:${temple.emergencyPhone}`}
                    className="flex items-center gap-1.5 font-bold text-[#9E2A2B]"
                  >
                    <AlertTriangle size={14} className="text-[#9E2A2B]" />
                    <span>Emergency: {temple.emergencyPhone}</span>
                  </a>
                )}
                {(temple.helpDeskEmail || temple.email) && (
                  <a
                    href={`mailto:${temple.helpDeskEmail || temple.email}`}
                    className="flex items-center gap-1.5 font-semibold hover:text-[#652D27]"
                  >
                    <Mail size={14} className="text-[#C69A45]" />
                    <span>{temple.helpDeskEmail || temple.email}</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-1.5 text-[#49332C]/80 font-medium">
                <MapPin size={14} className="text-[#C69A45] shrink-0" />
                <span>{addressStr}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
