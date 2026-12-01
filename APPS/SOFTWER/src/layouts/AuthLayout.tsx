import React from 'react';
import { Outlet } from 'react-router-dom';

export default function AuthLayout() {
  return (
    <div className="flex h-screen w-full bg-[#FAF7EF] font-sans">
      {/* Left Pane - Divine Maroon (#652D27) & Antique Gold (#C69A45) */}
      <div className="hidden lg:flex w-1/2 bg-[#652D27] flex-col items-center justify-center p-12 text-[#FAF7EF] relative overflow-hidden">
        <div className="relative z-10 text-center flex flex-col items-center">
          <div className="bg-[#FAF7EF] px-8 py-5 rounded-3xl shadow-xl border border-[#C69A45]/50 mb-8">
            <img
              src="/tirtha-logo.png"
              alt="TIRTHA — Temple Management System"
              className="h-24 w-auto object-contain"
            />
          </div>
          <p className="text-xl text-[#FAF7EF]/90 max-w-md mx-auto leading-relaxed">
            Comprehensive Temple Management, Financial Accounting & Fast Counter POS Operations.
          </p>
        </div>
      </div>

      {/* Right Pane - Sacred Ivory (#FAF7EF) + Pure White Card (#FFFFFF) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 bg-[#FAF7EF]">
        <div className="w-full max-w-md bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-xl p-8 transform transition-all duration-300">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
