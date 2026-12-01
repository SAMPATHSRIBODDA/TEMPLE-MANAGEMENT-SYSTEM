import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Check, Monitor, Smartphone, Sparkles, Loader2 } from "lucide-react";

interface PlanItem {
  _id?: string;
  name: string;
  description?: string;
  planType?: string;
  monthlyPrice: number;
  yearlyPrice?: number;
  maxCounters?: number;
  hasMobileApp?: boolean;
  isPopular?: boolean;
  features: string[];
}

const DEFAULT_PLANS: PlanItem[] = [
  {
    name: "Starter Sanctuary",
    planType: "Software Only",
    monthlyPrice: 1999,
    maxCounters: 2,
    hasMobileApp: false,
    description: "Desktop Counter Software with 2 counter terminals for local puja & prasadam billing.",
    features: [
      "2 Desktop counter software terminals",
      "Offline-first POS ticketing & receipt printing",
      "Cash & UPI local counter ledger",
      "Pooja & Darshan counter management",
      "Thermal receipt printing & daily accounts report",
    ],
  },
  {
    name: "Standard Temple",
    planType: "Software + Mobile App",
    monthlyPrice: 4999,
    maxCounters: 5,
    hasMobileApp: true,
    isPopular: true,
    description: "Comprehensive sanctuary suite with 5 counter POS terminals plus devotee mobile app access.",
    features: [
      "5 Desktop counter software terminals",
      "TIRTHA Devotee Mobile App presence",
      "Online darshan, pooja & seva bookings",
      "Digital prasadam & inventory management",
      "Push announcements & YouTube Live Darshan feed",
      "Devotee registration & digital donation receipts",
    ],
  },
  {
    name: "Maha Sanctuary Enterprise",
    planType: "Software + Mobile App",
    monthlyPrice: 9999,
    maxCounters: 999,
    hasMobileApp: true,
    description: "Full enterprise platform with unlimited counter terminals, white label branding, and custom domain.",
    features: [
      "Unlimited counter terminals & multi-gate support",
      "Complete Devotee Mobile App & Web portal",
      "White Label branding (custom colors & logos)",
      "Multi-accountant audit & bank reconciliation",
      "Dedicated account manager & 24/7 priority SLA",
      "VIP darshan slot allocation & automated SMS alerts",
    ],
  },
];

export default function PricingPage() {
  const [plans, setPlans] = useState<PlanItem[]>(DEFAULT_PLANS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("https://api.tirtha.live/api/v1/subscriptions/plans")
      .then((res) => res.json())
      .then((data) => {
        if (data && Array.isArray(data.data) && data.data.length > 0) {
          // Filter active plans
          const active = data.data.filter((p: any) => p.status !== "Inactive");
          if (active.length > 0) {
            setPlans(active);
          }
        }
      })
      .catch((err) => {
        console.warn("Using offline fallback plans:", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFFFFF]">
      <Header />
      <main className="flex-1">
        <section className="pt-20 pb-16 bg-[#FAF7EF] border-b border-[#EDE2CF]">
          <div className="container mx-auto px-4 md:px-8 text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-[#FFFFFF] text-[#652D27] border border-[#C69A45]/45 mb-4 shadow-xs">
                Sacred Sanctuary Licensing
              </span>
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight mb-4 text-[#49332C]">
                Simple, Transparent Sanctuary Pricing
              </h1>
              <p className="text-[#49332C]/75 text-lg md:text-xl max-w-2xl mx-auto">
                Choose between Counter Software Only or Software + Devotee Mobile App. Scale your counters as your footfall grows.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="py-20 bg-[#FFFFFF]">
          <div className="container mx-auto px-4 md:px-8">
            {loading ? (
              <div className="flex justify-center py-20">
                <Loader2 className="animate-spin text-[#652D27]" size={36} />
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
                {plans.map((plan, i) => {
                  const hasApp = Boolean(plan.hasMobileApp);
                  const maxCounters = plan.maxCounters ?? 2;
                  const isPopular = Boolean(plan.isPopular || (plan.monthlyPrice && plan.monthlyPrice >= 4000 && plan.monthlyPrice < 8000));

                  return (
                    <motion.div
                      key={plan.name}
                      initial={{ opacity: 0, y: 28 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.45, delay: i * 0.1 }}
                      className={`relative rounded-2xl border p-8 flex flex-col justify-between transition-all ${
                        isPopular
                          ? "border-2 border-[#C69A45] shadow-xl bg-[#FAF7EF] ring-1 ring-[#C69A45]/40"
                          : "border-[#EDE2CF] bg-[#FFFFFF] shadow-sm hover:border-[#C69A45]"
                      }`}
                      data-testid={`card-pricing-${plan.name.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      {isPopular && (
                        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                          <span className="bg-[#652D27] text-[#FAF7EF] border border-[#C69A45] text-[11px] font-extrabold uppercase px-4 py-1.5 rounded-full shadow flex items-center gap-1.5">
                            <Sparkles size={12} className="text-[#C69A45]" /> Most Popular Tier
                          </span>
                        </div>
                      )}

                      <div>
                        {/* Plan Architecture Badge */}
                        <div className="flex items-center justify-between mb-4">
                          <span
                            className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                              hasApp
                                ? "bg-purple-50 text-purple-800 border-purple-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {plan.planType || (hasApp ? "Software + Mobile App" : "Software Only")}
                          </span>
                          <span className="text-xs font-bold text-[#49332C]/60">
                            {maxCounters >= 900 ? "Unlimited Counters" : `${maxCounters} Counters`}
                          </span>
                        </div>

                        <h3 className="font-bold text-2xl text-[#49332C] mb-2">{plan.name}</h3>
                        <p className="text-[#49332C]/70 text-sm mb-6 min-h-[44px]">
                          {plan.description || "Operational temple management suite."}
                        </p>

                        <div className="flex items-baseline gap-1 pb-6 mb-6 border-b border-[#EDE2CF]">
                          <span className="text-4xl font-extrabold text-[#49332C]">
                            ₹{plan.monthlyPrice.toLocaleString()}
                          </span>
                          <span className="text-[#49332C]/60 text-sm font-semibold">/month</span>
                        </div>

                        <div className="mb-6 p-3 rounded-xl bg-[#FFFFFF] border border-[#EDE2CF] text-xs space-y-1.5">
                          <div className="flex items-center gap-2 text-[#49332C]">
                            <Monitor size={14} className="text-[#652D27]" />
                            <span className="font-semibold">
                              {maxCounters >= 900 ? "Unlimited Counter Terminals" : `${maxCounters} Counter Terminals`}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[#49332C]">
                            <Smartphone size={14} className={hasApp ? "text-emerald-600" : "text-gray-400"} />
                            <span className={`font-semibold ${hasApp ? "text-emerald-700" : "text-gray-500"}`}>
                              {hasApp ? "Devotee Mobile App Included" : "Software Only (No Mobile App)"}
                            </span>
                          </div>
                        </div>

                        <ul className="space-y-3 mb-8">
                          {plan.features.map((f) => (
                            <li key={f} className="flex items-start gap-2.5 text-xs text-[#49332C]/85">
                              <Check size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                              <span>{f}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <Button
                        size="lg"
                        asChild
                        className={`w-full text-xs font-bold ${
                          isPopular
                            ? "bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF]"
                            : "bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] hover:border-[#652D27]"
                        }`}
                        data-testid={`button-pricing-${plan.name.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        <Link href="/book-demo">Get Started with Plan</Link>
                      </Button>
                    </motion.div>
                  );
                })}
              </div>
            )}

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="text-center mt-14 p-8 rounded-2xl bg-[#FAF7EF] border border-[#EDE2CF] max-w-2xl mx-auto shadow-xs"
            >
              <p className="font-bold text-sm text-[#49332C] mb-2">Enterprise Sanctuary Assurance</p>
              <p className="text-[#49332C]/70 text-xs leading-relaxed">
                All plans include free onboarding, historical ledger data migration, automated receipt formatting, 99.9% uptime SLA, and temple staff training.
              </p>
            </motion.div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
