import React, { useState } from 'react';
import { Activity, Server, Smartphone, Building2, Terminal, RefreshCw, Loader2, BellRing, Send } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

export const SystemHealthHub = () => {
  const [activeTab, setActiveTab] = useState<'errors' | 'security'>('errors');
  const [alertTitle, setAlertTitle] = useState('');
  const [alertMsg, setAlertMsg] = useState('');
  const [showAlertModal, setShowAlertModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: health, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const res = await api.get('/system/health');
      return res.data.data;
    },
  });

  const broadcastMutation = useMutation({
    mutationFn: async () => {
      await api.post('/system/notifications', {
        title: alertTitle,
        message: alertMsg,
        type: 'Alert',
        targetRole: 'All',
      });
    },
    onSuccess: () => {
      setShowAlertModal(false);
      setAlertTitle('');
      setAlertMsg('');
      queryClient.invalidateQueries({ queryKey: ['system-notifications'] });
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="animate-spin text-[#652D27]" size={32} />
      </div>
    );
  }

  const auditLogs = health?.auditLogs || [];
  const securityEvents = health?.securityEvents || [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
      <div className="flex items-center justify-between gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-bold text-[#49332C] tracking-tight">System Monitoring & Support</h1>
          <p className="text-[#49332C]/70 text-sm mt-1">Live backend connectivity, MongoDB health, and security audit trail.</p>
        </div>
        <button
          onClick={() => refetch()}
          className="px-3.5 py-2 bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C] text-sm font-semibold rounded-xl hover:border-[#C69A45] flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw size={15} className={isFetching ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#EDE2CF] shadow-sm">
          <p className="text-xs font-semibold uppercase text-[#49332C]/65 mb-1">Active Sessions</p>
          <h2 className="text-3xl font-bold text-[#49332C]">{(health?.activeUsers || 0).toLocaleString()}</h2>
          <div className="flex items-center gap-2 mt-2 text-xs font-semibold text-[#652D27]">
            <Building2 size={14} /> {health?.onlineTemples || 0} / {health?.totalTemples || 0} Temples Active
          </div>
        </div>

        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#EDE2CF] shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Activity size={16} className="text-[#652D27]" />
            <p className="text-sm font-bold text-[#49332C]">API & MongoDB</p>
          </div>
          <h3 className="text-xl font-bold text-[#49332C]">{health?.services?.database || 'Connected'}</h3>
          <p className="text-xs text-[#652D27] mt-1 font-semibold uppercase">{health?.services?.api || 'Operational'}</p>
        </div>

        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#EDE2CF] shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Server size={16} className="text-[#652D27]" />
            <p className="text-sm font-bold text-[#49332C]">Socket Server</p>
          </div>
          <h3 className="text-xl font-bold text-[#49332C]">{health?.services?.realtimeSockets || 'Active'}</h3>
          <p className="text-xs text-[#49332C]/65 mt-1">Uptime: {Math.floor((health?.uptimeSeconds || 0) / 60)} mins</p>
        </div>

        <div className="bg-[#FFFFFF] p-5 rounded-2xl border border-[#EDE2CF] shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <Smartphone size={16} className="text-[#652D27]" />
            <p className="text-sm font-bold text-[#49332C]">Recorded Audits</p>
          </div>
          <h3 className="text-xl font-bold text-[#49332C]">{auditLogs.length}</h3>
          <p className="text-xs text-[#49332C]/65 mt-1">Recent system logs</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-[#49332C] rounded-2xl shadow-xl overflow-hidden flex flex-col border border-[#C69A45]/30 h-[400px]">
          <div className="flex items-center justify-between bg-[#652D27] px-4 h-12 border-b border-[#C69A45]/30">
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('errors')}
                className={`px-3 py-1 rounded text-xs font-semibold font-mono cursor-pointer ${
                  activeTab === 'errors' ? 'bg-[#49332C] text-[#FAF7EF]' : 'text-[#FAF7EF]/60'
                }`}
              >
                audit.log
              </button>
              <button
                onClick={() => setActiveTab('security')}
                className={`px-3 py-1 rounded text-xs font-semibold font-mono cursor-pointer ${
                  activeTab === 'security' ? 'bg-[#49332C] text-[#FAF7EF]' : 'text-[#FAF7EF]/60'
                }`}
              >
                auth_security.log
              </button>
            </div>
            <Terminal size={16} className="text-[#C69A45]" />
          </div>

          <div className="flex-1 p-4 overflow-y-auto font-mono text-xs space-y-2">
            {activeTab === 'errors' ? (
              auditLogs.length === 0 ? (
                <p className="text-[#FAF7EF]/60">No audit logs found.</p>
              ) : (
                auditLogs.map((log: any) => (
                  <div key={log._id} className="flex gap-3 p-1 rounded hover:bg-[#FFFFFF]/5">
                    <span className="text-[#FAF7EF]/55 shrink-0">{new Date(log.createdAt).toLocaleTimeString()}</span>
                    <span className="text-[#C69A45] font-bold shrink-0">[{log.action}]</span>
                    <span className="text-[#FAF7EF]">{log.entity} • {log.ipAddress || 'local'}</span>
                  </div>
                ))
              )
            ) : securityEvents.length === 0 ? (
              <p className="text-[#FAF7EF]/60">No security events logged yet.</p>
            ) : (
              securityEvents.map((ev: any) => (
                <div key={ev._id} className="flex gap-3 p-1 rounded hover:bg-[#FFFFFF]/5">
                  <span className="text-[#FAF7EF]/55 shrink-0">{new Date(ev.createdAt).toLocaleTimeString()}</span>
                  <span className="text-[#C69A45] font-bold shrink-0">[{ev.action}]</span>
                  <span className="text-[#FAF7EF]">{ev.userId?.email || 'System'} • {ev.ipAddress || 'local'}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#49332C] mb-2">Broadcast Alert</h3>
            <p className="text-xs text-[#49332C]/70 mb-4">
              Send a live platform notification saved in MongoDB and pushed to connected clients via Socket.IO.
            </p>
          </div>
          <button
            onClick={() => setShowAlertModal(true)}
            className="w-full flex items-center justify-center gap-2 py-3 bg-[#652D27] text-[#FAF7EF] rounded-xl font-semibold text-sm hover:bg-[#49332C] cursor-pointer"
          >
            <BellRing size={16} /> Send Platform Alert
          </button>
        </div>
      </div>

      {showAlertModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-[#49332C]">Broadcast Notification</h3>
            <input
              type="text"
              placeholder="Alert Title"
              value={alertTitle}
              onChange={(e) => setAlertTitle(e.target.value)}
              className="input-field"
            />
            <textarea
              placeholder="Alert Message..."
              rows={3}
              value={alertMsg}
              onChange={(e) => setAlertMsg(e.target.value)}
              className="input-field py-2 h-auto"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowAlertModal(false)} className="px-4 py-2 border border-[#EDE2CF] rounded-xl text-sm">
                Cancel
              </button>
              <button
                disabled={!alertTitle || !alertMsg || broadcastMutation.isPending}
                onClick={() => broadcastMutation.mutate()}
                className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-xl text-sm font-semibold flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                <Send size={14} /> Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
