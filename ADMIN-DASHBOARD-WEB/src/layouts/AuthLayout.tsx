import React from 'react';
import { Outlet } from 'react-router-dom';
import { Building2, ShieldCheck, TrendingUp } from 'lucide-react';

export const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-[#FAF7EF] dark:bg-[#2B1815] flex font-sans">
      {/* Left Divine Maroon Brand Showcase */}
      <div className="hidden lg:flex lg:w-[46%] bg-[#652D27] text-[#FAF7EF] relative overflow-hidden flex-col justify-between p-12 border-r border-[#C69A45]/35">
        <div className="relative z-10 flex items-center gap-4">
          <div className="px-4 py-2.5 rounded-2xl bg-[#FAF7EF] border border-[#C69A45]/60 shadow-lg">
            <img
              src="/tirtha-logo.png"
              alt="TIRTHA — Temple Management System"
              className="h-12 w-auto object-contain"
            />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C69A45]">TIRTHA Platform</p>
            <p className="text-sm font-medium text-[#FAF7EF]/85">Executive Control Portal</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6 my-auto py-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFFFFF]/10 border border-[#C69A45]/40 text-xs font-semibold text-[#C69A45]">
            <ShieldCheck className="h-3.5 w-3.5" /> Multi-Temple Governance Suite
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-[#FAF7EF] leading-tight">
            Centralized Temple Operations & Revenue Command
          </h1>
          <p className="text-sm leading-relaxed text-[#FAF7EF]/80">
            Manage registered temples, counter terminals, treasury analytics, subscriptions, and white-label mobile deployments from one unified console.
          </p>

          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#49332C]/45 border border-[#C69A45]/25">
              <div className="h-9 w-9 rounded-xl bg-[#FAF7EF] text-[#652D27] flex items-center justify-center shrink-0">
                <Building2 className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#FAF7EF]">Multi-Temple Oversight</p>
                <p className="text-xs text-[#FAF7EF]/75">Onboard temples, staff roles, and live counters</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#49332C]/45 border border-[#C69A45]/25">
              <div className="h-9 w-9 rounded-xl bg-[#C69A45] text-[#49332C] flex items-center justify-center shrink-0">
                <TrendingUp className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#FAF7EF]">Real-Time Collections</p>
                <p className="text-xs text-[#FAF7EF]/75">Live darshan, entry, laddu & donation telemetry</p>
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#FAF7EF]/70 border-t border-[#C69A45]/25 pt-5">
          <span>TIRTHA Temple Management System</span>
          <span className="text-[#C69A45] font-semibold">Admin Web Portal</span>
        </div>
      </div>

      {/* Right Login Surface */}
      <div className="flex-1 flex flex-col justify-center py-10 px-4 sm:px-8 lg:px-14 bg-[#FAF7EF] dark:bg-[#2B1815]">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex flex-col items-center mb-7">
            <div className="px-5 py-3 rounded-2xl bg-[#FFFFFF] border border-[#EDE2CF] shadow-sm">
              <img
                src="/tirtha-logo.png"
                alt="TIRTHA — Temple Management System"
                className="h-14 w-auto object-contain"
              />
            </div>
            <p className="mt-3 text-xs font-bold uppercase tracking-[0.16em] text-[#652D27]">
              Administrative Dashboard
            </p>
          </div>

          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] border-t-4 border-t-[#C69A45] dark:border-[#C69A45]/35 shadow-xl rounded-3xl p-8 sm:p-10">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};
