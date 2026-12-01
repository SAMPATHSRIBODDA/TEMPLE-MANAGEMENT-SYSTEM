import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Megaphone, Calendar, Sparkles, Building2, ChevronRight } from "lucide-react";

interface Announcement {
  _id: string;
  title: string;
  content: string;
  category: string;
  templeName?: string;
  publishDate?: string;
  createdAt: string;
}

export const LiveAnnouncements = () => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("https://api.tirtha.live/api/v1/announcements/public?audience=All")
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.data)) {
          setAnnouncements(data.data.slice(0, 3));
        }
      })
      .catch((err) => {
        console.warn("Announcements fetch fallback:", err);
      })
      .finally(() => setLoading(false));
  }, []);

  if (announcements.length === 0 && !loading) {
    return null;
  }

  return (
    <section className="py-12 bg-[#FAF7EF] border-y border-[#EDE2CF]">
      <div className="container mx-auto px-4 md:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#652D27] text-[#FAF7EF] mb-2 shadow-2xs">
              <Megaphone size={12} className="text-[#C69A45]" />
              <span>Live Sanctuary Bulletins</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#49332C]">
              Latest Sanctuary & Festival Announcements
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#49332C]/70">
            Real-time broadcasts from connected sanctuaries
          </span>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {announcements.map((item, idx) => (
            <motion.div
              key={item._id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:border-[#C69A45] transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                    {item.category}
                  </span>
                  <span className="text-[10px] text-[#49332C]/60 flex items-center gap-1">
                    <Calendar size={11} />
                    {new Date(item.publishDate || item.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </span>
                </div>

                <h3 className="font-bold text-base text-[#49332C] mb-2 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs text-[#49332C]/75 leading-relaxed line-clamp-3">
                  {item.content}
                </p>
              </div>

              <div className="pt-4 mt-4 border-t border-[#EDE2CF] flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#652D27] flex items-center gap-1">
                  <Building2 size={12} /> {item.templeName || "All Sanctuaries"}
                </span>
                <span className="font-bold text-[#C69A45] flex items-center">
                  Read Notice <ChevronRight size={12} />
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
