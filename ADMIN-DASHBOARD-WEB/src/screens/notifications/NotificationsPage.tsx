import React, { useState } from 'react';
import {
  Bell,
  RefreshCw,
  Send,
  Smartphone,
  Monitor,
  Users,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Trash2,
  Sparkles,
  Radio,
  Flame,
  Info,
  Layers,
} from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../services/api';

type AudienceType = 'devotees' | 'temple_admins' | 'all';
type PriorityType = 'high' | 'normal';

export const NotificationsPage = () => {
  const queryClient = useQueryClient();

  // Form State
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState<AudienceType>('devotees');
  const [priority, setPriority] = useState<PriorityType>('high');
  const [category, setCategory] = useState('Festival Announcement');
  const [audienceFilter, setAudienceFilter] = useState<string>('all');
  const [broadcastSuccess, setBroadcastSuccess] = useState(false);

  // Fetch Notifications
  const { data: notifications = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['system-notifications'],
    queryFn: async () => {
      const res = await api.get('/system/notifications');
      return Array.isArray(res.data?.data) ? res.data.data : [];
    },
  });

  // Broadcast Mutation (FCM Firebase + MongoDB + Real-time WebSockets)
  const broadcastMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/system/notifications/broadcast', {
        title,
        message,
        audience,
        priority,
        category,
      });
      return res.data;
    },
    onSuccess: () => {
      setTitle('');
      setMessage('');
      setBroadcastSuccess(true);
      setTimeout(() => setBroadcastSuccess(false), 4000);
      queryClient.invalidateQueries({ queryKey: ['system-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['system-notifications-mini'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/system/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['system-notifications'] });
      queryClient.invalidateQueries({ queryKey: ['system-notifications-mini'] });
    },
  });

  // Filtered Notifications
  const filteredNotifications = notifications.filter((n: any) => {
    if (audienceFilter === 'all') return true;
    if (audienceFilter === 'devotees') return n.recipient === 'devotees' || n.targetRole === 'Devotee';
    if (audienceFilter === 'temple_admins') return n.recipient === 'temple_admins' || n.targetRole === 'TempleAdmin';
    return true;
  });

  const totalDevoteeBroadcasts = notifications.filter((n: any) => n.recipient === 'devotees' || n.targetRole === 'Devotee').length;
  const totalAdminBroadcasts = notifications.filter((n: any) => n.recipient === 'temple_admins' || n.targetRole === 'TempleAdmin').length;

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#EDE2CF]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#652D27] text-[#FAF7EF] flex items-center justify-center font-bold shadow-xs">
              <Radio size={20} className="text-[#C69A45]" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#49332C] tracking-tight">
                Push Notifications & Firebase Broadcast
              </h1>
              <p className="text-[#49332C]/70 text-xs sm:text-sm mt-0.5">
                Dispatch instant Firebase Cloud Messaging (FCM) push alerts to Devotee Mobile Apps & Temple Admin terminals.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => refetch()}
          className="px-3.5 py-2 bg-[#FFFFFF] border border-[#EDE2CF] text-[#49332C] text-xs font-bold rounded-xl hover:border-[#C69A45] transition-all shadow-2xs flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw size={14} className={isFetching ? 'animate-spin text-[#652D27]' : ''} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* KPI Stats Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#49332C]/70">Devotee App Broadcasts</span>
            <p className="text-2xl font-black text-[#652D27] mt-0.5">{totalDevoteeBroadcasts}</p>
            <p className="text-[11px] text-[#49332C]/60 mt-0.5">Pushed to mobile smartphones</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#652D27]">
            <Smartphone size={20} />
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#49332C]/70">Temple Admin Broadcasts</span>
            <p className="text-2xl font-black text-[#C69A45] mt-0.5">{totalAdminBroadcasts}</p>
            <p className="text-[11px] text-[#49332C]/60 mt-0.5">Pushed to counter staff terminals</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] flex items-center justify-center text-[#C69A45]">
            <Monitor size={20} />
          </div>
        </div>

        <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#49332C]/70">Firebase Gateway</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <p className="text-sm font-extrabold text-emerald-800">FCM Operational</p>
            </div>
            <p className="text-[11px] text-[#49332C]/60 mt-0.5">Real-time Cloud Messaging Active</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Radio size={20} />
          </div>
        </div>
      </div>

      {/* Main Broadcast Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Broadcast Composer (7 Cols) */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#EDE2CF]">
            <div className="flex items-center gap-2">
              <Send size={18} className="text-[#652D27]" />
              <h3 className="font-bold text-sm text-[#49332C]">Compose Push Notification Broadcast</h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FAF7EF] text-[#652D27] border border-[#C69A45]/40 uppercase tracking-wider">
              Firebase Gateway
            </span>
          </div>

          {broadcastSuccess && (
            <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold animate-in fade-in">
              <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
              <span>Broadcast dispatched successfully via Firebase Cloud Messaging & WebSockets!</span>
            </div>
          )}

          {/* 1. Target Audience Selector */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-[#49332C] uppercase tracking-wider">
              Target Audience
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setAudience('devotees')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  audience === 'devotees'
                    ? 'bg-[#FAF7EF] border-2 border-[#652D27] shadow-2xs'
                    : 'bg-[#FFFFFF] border-[#EDE2CF] hover:bg-[#FAF7EF]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Smartphone size={16} className={audience === 'devotees' ? 'text-[#652D27]' : 'text-[#49332C]/60'} />
                  {audience === 'devotees' && <span className="w-2 h-2 rounded-full bg-[#652D27]" />}
                </div>
                <p className="text-xs font-bold text-[#49332C] mt-2">Devotee App</p>
                <p className="text-[10px] text-[#49332C]/60">Mobile App Devotees</p>
              </button>

              <button
                type="button"
                onClick={() => setAudience('temple_admins')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  audience === 'temple_admins'
                    ? 'bg-[#FAF7EF] border-2 border-[#652D27] shadow-2xs'
                    : 'bg-[#FFFFFF] border-[#EDE2CF] hover:bg-[#FAF7EF]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Monitor size={16} className={audience === 'temple_admins' ? 'text-[#652D27]' : 'text-[#49332C]/60'} />
                  {audience === 'temple_admins' && <span className="w-2 h-2 rounded-full bg-[#652D27]" />}
                </div>
                <p className="text-xs font-bold text-[#49332C] mt-2">Temple Admins</p>
                <p className="text-[10px] text-[#49332C]/60">Counter Software Staff</p>
              </button>

              <button
                type="button"
                onClick={() => setAudience('all')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  audience === 'all'
                    ? 'bg-[#FAF7EF] border-2 border-[#652D27] shadow-2xs'
                    : 'bg-[#FFFFFF] border-[#EDE2CF] hover:bg-[#FAF7EF]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Users size={16} className={audience === 'all' ? 'text-[#652D27]' : 'text-[#49332C]/60'} />
                  {audience === 'all' && <span className="w-2 h-2 rounded-full bg-[#652D27]" />}
                </div>
                <p className="text-xs font-bold text-[#49332C] mt-2">Platform-Wide</p>
                <p className="text-[10px] text-[#49332C]/60">All Users & Terminals</p>
              </button>
            </div>
          </div>

          {/* 2. Priority & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#49332C]">Priority Level</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityType)}
                className="w-full h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-semibold text-[#49332C] focus:outline-none focus:border-[#652D27]"
              >
                <option value="high">High (Urgent Alert & Sound)</option>
                <option value="normal">Standard (Normal Delivery)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#49332C]">Broadcast Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-10 px-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs font-semibold text-[#49332C] focus:outline-none focus:border-[#652D27]"
              >
                <option value="Festival Announcement">Festival Announcement</option>
                <option value="Special Darshan Alert">Special Darshan Alert</option>
                <option value="Seva Booking Opening">Seva Booking Opening</option>
                <option value="Platform Maintenance">Platform Maintenance</option>
                <option value="General Directive">General Directive</option>
              </select>
            </div>
          </div>

          {/* 3. Title */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#49332C]">Notification Title</label>
            <input
              type="text"
              placeholder="e.g. Maha Shivaratri Special Darshan Passes Open Now!"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-10 px-3.5 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:bg-[#FFFFFF] focus:outline-none focus:border-[#652D27] transition-all"
            />
          </div>

          {/* 4. Message Body */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#49332C]">Notification Body / Details</label>
            <textarea
              rows={3}
              placeholder="Enter message text that will display on devotee lock screens or temple admin counter banners..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl text-xs text-[#49332C] focus:bg-[#FFFFFF] focus:outline-none focus:border-[#652D27] transition-all resize-none"
            />
          </div>

          {/* Dispatch Button */}
          <button
            type="button"
            disabled={!title.trim() || !message.trim() || broadcastMutation.isPending}
            onClick={() => broadcastMutation.mutate()}
            className="w-full py-3 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] text-xs font-bold rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {broadcastMutation.isPending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} className="text-[#C69A45]" />
            )}
            <span>
              {broadcastMutation.isPending
                ? 'Dispatching via Firebase FCM...'
                : `Broadcast to ${
                    audience === 'devotees'
                      ? 'Devotees (Mobile App)'
                      : audience === 'temple_admins'
                      ? 'Temple Admins'
                      : 'All Platforms'
                  }`}
            </span>
          </button>
        </div>

        {/* Right Column: Mobile Notification Lock Screen Preview (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-[#EDE2CF]">
              <span className="text-xs font-bold text-[#49332C] uppercase tracking-wider">
                Live Device Preview
              </span>
              <span className="text-[10px] text-[#C69A45] font-extrabold uppercase">
                {audience === 'devotees' ? 'Smartphone Lockscreen' : 'Terminal Alert'}
              </span>
            </div>

            {/* Lockscreen Card Mockup */}
            <div className="bg-gradient-to-br from-[#49332C] to-[#2B1B17] rounded-3xl p-5 text-white shadow-xl border-4 border-[#2B1B17] min-h-[260px] flex flex-col justify-between">
              {/* Top Phone Status */}
              <div className="flex items-center justify-between text-[11px] opacity-75 pb-4">
                <span>09:41</span>
                <span className="font-mono text-[10px]">5G • 100%</span>
              </div>

              {/* Push Notification Bubble */}
              <div className="bg-white/95 text-[#49332C] rounded-2xl p-3.5 shadow-2xl backdrop-blur-md border border-white/40 space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 rounded-md bg-[#652D27] flex items-center justify-center text-[#FAF7EF] text-[10px] font-bold">
                      T
                    </div>
                    <span className="text-[11px] font-extrabold text-[#652D27]">
                      {audience === 'temple_admins' ? 'TIRTHA COUNTER POS' : 'TIRTHA DEVOTEE APP'}
                    </span>
                  </div>
                  <span className="text-[9px] text-[#49332C]/60 font-semibold">now</span>
                </div>
                <p className="text-xs font-bold text-[#49332C] leading-snug">
                  {title.trim() || 'Maha Shivaratri Darshan Passes Available'}
                </p>
                <p className="text-[11px] text-[#49332C]/80 line-clamp-3 leading-relaxed">
                  {message.trim() || 'Special Darshan slots and Abhishekam tickets are now open for online booking.'}
                </p>
                <div className="pt-1 flex items-center gap-1.5 text-[9px] font-bold text-[#C69A45]">
                  <span>FCM TOPIC: {audience.toUpperCase()}</span>
                  <span>•</span>
                  <span>{priority === 'high' ? 'PRIORITY HIGH' : 'NORMAL'}</span>
                </div>
              </div>

              {/* Bottom Phone Bar */}
              <div className="flex justify-center pt-6 opacity-40">
                <div className="w-24 h-1 bg-white rounded-full" />
              </div>
            </div>

            <div className="p-3 bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl flex items-start gap-2.5 text-xs text-[#49332C]">
              <Info size={16} className="text-[#652D27] shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                Notifications dispatched here are routed via Firebase Cloud Messaging to registered mobile tokens and instantly pushed to connected clients via WebSockets.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Broadcast History & Sent Logs */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-[#EDE2CF] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF7EF]/60">
          <div>
            <h3 className="font-bold text-sm text-[#49332C]">Broadcast History & Dispatched Alerts</h3>
            <p className="text-xs text-[#49332C]/65">Live audit trail of platform push notifications stored in MongoDB</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={audienceFilter}
              onChange={(e) => setAudienceFilter(e.target.value)}
              className="px-3 py-1.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl text-xs font-semibold text-[#49332C]"
            >
              <option value="all">All Audiences</option>
              <option value="devotees">Devotees App Only</option>
              <option value="temple_admins">Temple Admins Only</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-[#EDE2CF]">
          {isLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="animate-spin text-[#652D27]" size={28} />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#49332C]/65 flex flex-col items-center gap-2">
              <Bell size={28} className="text-[#C69A45]" />
              <span className="font-semibold">No broadcast notifications found.</span>
              <span className="text-[11px]">Use the composer above to send your first Firebase push notification.</span>
            </div>
          ) : (
            filteredNotifications.map((note: any) => {
              const isDevotee = note.recipient === 'devotees' || note.targetRole === 'Devotee';
              const isAdmin = note.recipient === 'temple_admins' || note.targetRole === 'TempleAdmin';
              return (
                <div key={note._id} className="p-4 flex items-start justify-between gap-4 hover:bg-[#FAF7EF]/40 transition-colors">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          isDevotee
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : isAdmin
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        }`}
                      >
                        {isDevotee ? <Smartphone size={11} /> : isAdmin ? <Monitor size={11} /> : <Users size={11} />}
                        <span>{note.recipient || note.targetRole || 'Platform-Wide'}</span>
                      </span>

                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                        FCM PUSH
                      </span>

                      <span className="text-[11px] text-[#49332C]/60">
                        {new Date(note.createdAt || note.sentAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </span>
                    </div>

                    <h4 className="font-bold text-[#49332C] text-sm pt-0.5">{note.title}</h4>
                    <p className="text-xs text-[#49332C]/80 leading-relaxed max-w-3xl">{note.message || note.content}</p>
                  </div>

                  <button
                    onClick={() => {
                      if (window.confirm('Delete this notification log?')) {
                        deleteMutation.mutate(note._id);
                      }
                    }}
                    className="p-2 text-[#49332C]/50 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0"
                    title="Delete Notification"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
