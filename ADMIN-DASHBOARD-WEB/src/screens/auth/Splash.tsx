import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { Loader2 } from 'lucide-react';

export const Splash = () => {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        navigate('/', { replace: true });
      } else {
        navigate('/login', { replace: true });
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, [isAuthenticated, navigate]);

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className="px-6 py-4 rounded-2xl bg-[#FAF7EF] border border-[#EDE2CF] shadow-sm mb-6 animate-pulse">
        <img src="/tirtha-logo.png" alt="TIRTHA" className="h-16 w-auto object-contain" />
      </div>
      <p className="text-[#49332C]/80 dark:text-[#FAF7EF]/80 mb-8 text-sm">Initializing TIRTHA secure environment...</p>
      <Loader2 className="animate-spin text-[#652D27] dark:text-[#C69A45]" size={24} />
    </div>
  );
};
