import React, { useState } from 'react';
import { useAuthStore } from '../../store/useAuthStore';
import { User, Shield } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';

export const Settings = () => {
  const [activeTab, setActiveTab] = useState<'profile' | 'logs'>('profile');
  const user = useAuthStore((state) => state.user);

  const { data: health } = useQuery({
    queryKey: ['account-security-logs'],
    queryFn: async () => {
      const res = await api.get('/system/health');
      return res.data.data;
    },
    enabled: user?.role?.name === 'Super Admin',
  });

  const securityEvents = health?.securityEvents || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h2 className="text-2xl font-bold text-[#49332C] tracking-tight mb-1">Account Settings</h2>
        <p className="text-[#49332C]/70 text-sm">Signed-in user profile and recent authentication events.</p>
      </div>

      <div className="flex space-x-1 bg-[#EDE2CF]/60 p-1 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium cursor-pointer ${
            activeTab === 'profile' ? 'bg-[#FFFFFF] text-[#652D27] shadow-sm' : 'text-[#49332C]/70'
          }`}
        >
          <User size={16} /> Profile
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium cursor-pointer ${
            activeTab === 'logs' ? 'bg-[#FFFFFF] text-[#652D27] shadow-sm' : 'text-[#49332C]/70'
          }`}
        >
          <Shield size={16} /> Security Logs
        </button>
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] p-8 rounded-2xl shadow-sm">
        {activeTab === 'profile' ? (
          <div className="max-w-2xl space-y-6">
            <h3 className="text-lg font-bold text-[#49332C]">Profile Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="input-label">Full Name</label>
                <input
                  type="text"
                  readOnly
                  value={`${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'Admin'}
                  className="input-field bg-[#FAF7EF]"
                />
              </div>
              <div className="space-y-1">
                <label className="input-label">Email Address</label>
                <input type="email" readOnly value={user?.email || ''} className="input-field bg-[#FAF7EF]" />
              </div>
              <div className="space-y-1">
                <label className="input-label">Role</label>
                <input type="text" readOnly value={user?.role?.name || 'Admin'} className="input-field bg-[#FAF7EF]" />
              </div>
            </div>
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-bold text-[#49332C] mb-4">Authentication Audit Trail</h3>
            {securityEvents.length === 0 ? (
              <p className="text-sm text-[#49332C]/65">No security audit logs recorded yet.</p>
            ) : (
              <div className="space-y-3">
                {securityEvents.map((log: any) => (
                  <div key={log._id} className="p-4 rounded-xl border border-[#EDE2CF] bg-[#FAF7EF]">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold text-[#652D27] text-sm">{log.action}</span>
                      <span className="text-xs text-[#49332C]/60">{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-[#49332C]/80">
                      {log.userId?.email || 'User'} • IP: {log.ipAddress || 'local'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
