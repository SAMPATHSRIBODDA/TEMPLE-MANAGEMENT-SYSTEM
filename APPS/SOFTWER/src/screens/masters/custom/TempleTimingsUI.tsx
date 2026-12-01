import React, { useState, useEffect } from 'react';
import {
  Clock,
  Sun,
  Moon,
  Coffee,
  Plus,
  Save,
  Trash2,
  Calendar,
  AlertCircle,
  Flame,
  Utensils,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import api from '../../../services/api';
import { useToast } from '../../../components/common/ToastContext';

interface TimingSlot {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  dayType: 'all' | 'weekday' | 'weekend' | 'festival';
  type: 'Darshan' | 'Pooja' | 'Aarti' | 'Break' | 'Prasadam';
  breakDetails?: string;
  isActive: boolean;
}

const DEFAULT_TIMINGS: TimingSlot[] = [
  {
    id: '1',
    name: 'Suprabhata Seva (Morning Wakeup)',
    startTime: '04:00 AM',
    endTime: '05:00 AM',
    dayType: 'all',
    type: 'Pooja',
    isActive: true,
  },
  {
    id: '2',
    name: 'Pratahkaala Morning Darshan',
    startTime: '06:00 AM',
    endTime: '12:30 PM',
    dayType: 'weekday',
    type: 'Darshan',
    isActive: true,
  },
  {
    id: '3',
    name: 'Weekend Extended Morning Darshan',
    startTime: '05:30 AM',
    endTime: '01:00 PM',
    dayType: 'weekend',
    type: 'Darshan',
    isActive: true,
  },
  {
    id: '4',
    name: 'Sanctum Break (Maha Naivedyam & Cleaning)',
    startTime: '12:30 PM',
    endTime: '04:00 PM',
    dayType: 'all',
    type: 'Break',
    breakDetails: 'Sanctum doors closed for Maha Naivedyam & Deity Alankaram',
    isActive: true,
  },
  {
    id: '5',
    name: 'Nitya Annadanam Free Meals Distribution',
    startTime: '11:00 AM',
    endTime: '03:30 PM',
    dayType: 'all',
    type: 'Prasadam',
    breakDetails: 'Free sanctified food served to all visiting devotees',
    isActive: true,
  },
  {
    id: '6',
    name: 'Sayankala Evening Darshan',
    startTime: '04:00 PM',
    endTime: '09:00 PM',
    dayType: 'weekday',
    type: 'Darshan',
    isActive: true,
  },
  {
    id: '7',
    name: 'Weekend Night Extended Darshan',
    startTime: '03:30 PM',
    endTime: '09:30 PM',
    dayType: 'weekend',
    type: 'Darshan',
    isActive: true,
  },
  {
    id: '8',
    name: 'Maha Mangala Harathi',
    startTime: '07:30 PM',
    endTime: '08:00 PM',
    dayType: 'all',
    type: 'Aarti',
    isActive: true,
  },
  {
    id: '9',
    name: 'Ekantha Seva & Temple Closure',
    startTime: '09:30 PM',
    endTime: '10:00 PM',
    dayType: 'all',
    type: 'Pooja',
    isActive: true,
  },
];

export default function TempleTimingsUI() {
  const { showSuccess, showError } = useToast();

  const [timings, setTimings] = useState<TimingSlot[]>(DEFAULT_TIMINGS);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'weekday' | 'weekend' | 'festival'>('all');
  const [isSaving, setIsSaving] = useState(false);
  const [updatedAt, setUpdatedAt] = useState<string>('');

  // Top summary fields
  const [summary, setSummary] = useState({
    weekdayDarshan: '06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM',
    weekendDarshan: '05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM',
    breakTimings: '12:30 PM - 04:00 PM (Sanctum Closed for Alankaram & Naivedyam)',
    aartiTimings: 'Morning: 07:00 AM | Evening: 07:30 PM',
  });

  // Modal for new slot
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newSlot, setNewSlot] = useState<Omit<TimingSlot, 'id' | 'isActive'>>({
    name: '',
    startTime: '06:00 AM',
    endTime: '12:00 PM',
    dayType: 'all',
    type: 'Darshan',
    breakDetails: '',
  });

  const fetchTimings = async () => {
    try {
      const res = await api.get('/temple/core-data');
      if (res.data?.success && res.data?.data) {
        const t = res.data.data;
        if (Array.isArray(t.timings) && t.timings.length > 0) {
          setTimings(t.timings);
        }
        setSummary({
          weekdayDarshan: t.weekdayDarshan || '06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM',
          weekendDarshan: t.weekendDarshan || '05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM',
          breakTimings: t.breakTimings || '12:30 PM - 04:00 PM (Sanctum Closed for Alankaram & Naivedyam)',
          aartiTimings: t.aartiTimings || 'Morning: 07:00 AM | Evening: 07:30 PM',
        });
        setUpdatedAt(t.updatedAt || new Date().toISOString());
      }
    } catch (err: any) {
      console.error('Error fetching temple timings:', err);
    }
  };

  useEffect(() => {
    fetchTimings();
  }, []);

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const payload = {
        timings: JSON.stringify(timings),
        weekdayDarshan: summary.weekdayDarshan.trim(),
        weekendDarshan: summary.weekendDarshan.trim(),
        breakTimings: summary.breakTimings.trim(),
        aartiTimings: summary.aartiTimings.trim(),
      };

      const res = await api.post('/temple/core-data', payload);
      if (res.data?.success) {
        showSuccess('Temple schedule, weekday/weekend hours & break timings saved successfully.');
        setUpdatedAt(res.data.data?.updatedAt || new Date().toISOString());
      } else {
        showError(res.data?.message || 'Failed to update timings');
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Error saving timings');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlot.name.trim()) return;

    const slot: TimingSlot = {
      id: Date.now().toString(),
      ...newSlot,
      isActive: true,
    };
    setTimings([...timings, slot]);
    setIsModalOpen(false);
    setNewSlot({
      name: '',
      startTime: '06:00 AM',
      endTime: '12:00 PM',
      dayType: 'all',
      type: 'Darshan',
      breakDetails: '',
    });
    showSuccess(`Slot "${slot.name}" added to schedule.`);
  };

  const handleDeleteSlot = (id: string) => {
    setTimings(timings.filter((t) => t.id !== id));
  };

  const handleToggleSlot = (id: string) => {
    setTimings(
      timings.map((t) => (t.id === id ? { ...t, isActive: !t.isActive } : t))
    );
  };

  const filteredTimings = timings.filter((t) => {
    if (selectedFilter === 'all') return true;
    return t.dayType === selectedFilter || t.dayType === 'all';
  });

  const getIcon = (type: TimingSlot['type']) => {
    switch (type) {
      case 'Darshan':
        return <Sun className="h-4 w-4 text-[#C69A45]" />;
      case 'Pooja':
        return <Moon className="h-4 w-4 text-purple-600" />;
      case 'Aarti':
        return <Flame className="h-4 w-4 text-orange-600" />;
      case 'Break':
        return <Coffee className="h-4 w-4 text-[#9E2A2B]" />;
      case 'Prasadam':
        return <Utensils className="h-4 w-4 text-emerald-600" />;
      default:
        return <Clock className="h-4 w-4 text-blue-600" />;
    }
  };

  const getBadgeStyle = (type: TimingSlot['type']) => {
    switch (type) {
      case 'Darshan':
        return 'bg-amber-50 text-amber-900 border-amber-200';
      case 'Pooja':
        return 'bg-purple-50 text-purple-900 border-purple-200';
      case 'Aarti':
        return 'bg-orange-50 text-orange-900 border-orange-200';
      case 'Break':
        return 'bg-red-50 text-red-900 border-red-200 font-bold';
      case 'Prasadam':
        return 'bg-emerald-50 text-emerald-900 border-emerald-200';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200';
    }
  };

  const formatDateTime = (dateStr?: string) => {
    if (!dateStr) return 'Just now';
    try {
      const d = new Date(dateStr);
      return d.toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl shadow-sm border border-[#EDE2CF] dark:border-[#C69A45]/30 h-full overflow-y-auto animate-in fade-in duration-300">
      {/* Header */}
      <div className="p-6 border-b border-[#EDE2CF] dark:border-[#C69A45]/20 flex flex-wrap justify-between items-center gap-4 bg-[#FAF7EF] dark:bg-[#2A1612]">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-[#49332C] dark:text-[#FAF7EF]">
              Temple Timings, Weekday/Weekend & Break Schedule
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#652D27] text-[#FAF7EF]">
              Devotee & Web Live
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-1">
            <Clock className="w-3.5 h-3.5 text-[#C69A45]" />
            <span>Last Synced & Recorded:</span>
            <span className="font-mono font-bold text-[#652D27] dark:text-[#C69A45]">
              {formatDateTime(updatedAt)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center px-4 py-2 bg-white dark:bg-[#361E1A] border border-[#EDE2CF] text-[#652D27] dark:text-[#FAF7EF] rounded-xl font-bold text-xs hover:border-[#C69A45] shadow-xs cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4 mr-1.5 text-[#C69A45]" /> Add Time Slot
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-xl font-bold text-xs shadow-sm cursor-pointer active:scale-95 disabled:opacity-60 transition-all"
          >
            {isSaving ? (
              <span className="flex items-center">
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                Saving Schedule...
              </span>
            ) : (
              <>
                <Save className="w-4 h-4 mr-1.5 text-[#C69A45]" /> Save Schedule
              </>
            )}
          </button>
        </div>
      </div>

      <div className="p-6 max-w-5xl space-y-6">
        {/* Core Timings Summary Cards (Editable direct inputs) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#FAF7EF] dark:bg-[#2A1612] p-4 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25">
            <div className="flex items-center gap-2 mb-2">
              <Sun className="w-4 h-4 text-[#C69A45]" />
              <label className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] uppercase tracking-wide">
                Weekday Darshan Timings (Monday – Friday)
              </label>
            </div>
            <input
              type="text"
              value={summary.weekdayDarshan}
              onChange={(e) => setSummary({ ...summary, weekdayDarshan: e.target.value })}
              placeholder="e.g. 06:00 AM - 12:30 PM, 04:00 PM - 09:00 PM"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] bg-white font-medium"
            />
            <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60 mt-1">
              Shown on Mobile App hero and Official Web quick-bar.
            </p>
          </div>

          <div className="bg-[#FAF7EF] dark:bg-[#2A1612] p-4 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25">
            <div className="flex items-center gap-2 mb-2">
              <Sun className="w-4 h-4 text-[#C69A45]" />
              <label className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] uppercase tracking-wide">
                Weekend Darshan Timings (Saturday & Sunday)
              </label>
            </div>
            <input
              type="text"
              value={summary.weekendDarshan}
              onChange={(e) => setSummary({ ...summary, weekendDarshan: e.target.value })}
              placeholder="e.g. 05:30 AM - 01:00 PM, 03:30 PM - 09:30 PM"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] bg-white font-medium"
            />
            <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60 mt-1">
              Accommodates peak weekend pilgrim crowds.
            </p>
          </div>

          <div className="bg-red-50/70 dark:bg-red-950/20 p-4 rounded-xl border border-red-200 dark:border-red-900/40">
            <div className="flex items-center gap-2 mb-2">
              <Coffee className="w-4 h-4 text-[#9E2A2B]" />
              <label className="text-xs font-bold text-[#9E2A2B] uppercase tracking-wide">
                Sanctum Break Hours (Afternoon Closure / Naivedyam) *
              </label>
            </div>
            <input
              type="text"
              value={summary.breakTimings}
              onChange={(e) => setSummary({ ...summary, breakTimings: e.target.value })}
              placeholder="e.g. 12:30 PM - 04:00 PM (Sanctum Closed for Alankaram & Naivedyam)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-red-200 focus:border-[#9E2A2B] bg-white font-medium text-[#9E2A2B]"
            />
            <p className="text-[11px] text-[#9E2A2B]/80 mt-1">
              Devotee app alerts pilgrims when the main sanctum is closed during these hours.
            </p>
          </div>

          <div className="bg-[#FAF7EF] dark:bg-[#2A1612] p-4 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/25">
            <div className="flex items-center gap-2 mb-2">
              <Flame className="w-4 h-4 text-orange-600" />
              <label className="text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] uppercase tracking-wide">
                Daily Aarti & Mangala Harathi Hours
              </label>
            </div>
            <input
              type="text"
              value={summary.aartiTimings}
              onChange={(e) => setSummary({ ...summary, aartiTimings: e.target.value })}
              placeholder="e.g. Morning: 07:00 AM | Evening: 07:30 PM"
              className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] bg-white font-medium"
            />
            <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/60 mt-1">
              Timings when devotees can witness sacred lamp offerings.
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#EDE2CF]">
          <div className="flex items-center gap-1.5 bg-[#FAF7EF] p-1 rounded-xl border border-[#EDE2CF]">
            {[
              { id: 'all', label: 'All Daily Slots' },
              { id: 'weekday', label: 'Weekdays' },
              { id: 'weekend', label: 'Weekends' },
              { id: 'festival', label: 'Festivals' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setSelectedFilter(f.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  selectedFilter === f.id
                    ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                    : 'text-[#49332C] hover:bg-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-[#49332C]/70">
            Showing {filteredTimings.length} registered schedule slots
          </span>
        </div>

        {/* Slot Timeline List */}
        <div className="space-y-3">
          {filteredTimings.map((slot) => (
            <div
              key={slot.id}
              className={`p-4 rounded-xl border transition-all flex flex-wrap items-center justify-between gap-4 ${
                slot.type === 'Break'
                  ? 'bg-red-50/50 border-red-200'
                  : 'bg-white hover:bg-[#FAF7EF]/50 border-[#EDE2CF]'
              }`}
            >
              <div className="flex items-center gap-3.5 flex-1 min-w-[280px]">
                <div className="w-10 h-10 rounded-xl bg-white border border-[#EDE2CF] flex items-center justify-center shadow-xs">
                  {getIcon(slot.type)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-[#49332C]">{slot.name}</h4>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold border ${getBadgeStyle(
                        slot.type
                      )}`}
                    >
                      {slot.type}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#FAF7EF] text-[#652D27] border border-[#EDE2CF]">
                      {slot.dayType === 'all'
                        ? 'Everyday'
                        : slot.dayType === 'weekday'
                        ? 'Mon-Fri'
                        : slot.dayType === 'weekend'
                        ? 'Sat-Sun'
                        : 'Festival Days'}
                    </span>
                  </div>
                  {slot.breakDetails && (
                    <p className="text-[11px] text-[#9E2A2B] font-medium mt-0.5">
                      ⚠️ {slot.breakDetails}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-[#652D27]">
                    {slot.startTime} – {slot.endTime}
                  </div>
                  <div className="text-[10px] text-gray-400 font-medium">Standard Slot</div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleSlot(slot.id)}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                      slot.isActive
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-gray-100 text-gray-500 border border-gray-200'
                    }`}
                  >
                    {slot.isActive ? 'Active' : 'Paused'}
                  </button>
                  <button
                    onClick={() => handleDeleteSlot(slot.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Add Slot Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-[#EDE2CF] animate-in zoom-in-95">
            <h3 className="text-base font-bold text-[#49332C] mb-4">Add Sanctuary Timing Slot</h3>
            <form onSubmit={handleAddSlot} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#49332C] mb-1">Slot Name *</label>
                <input
                  type="text"
                  required
                  value={newSlot.name}
                  onChange={(e) => setNewSlot({ ...newSlot, name: e.target.value })}
                  placeholder="e.g. Afternoon Break / Kalyanotsavam"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#49332C] mb-1">Start Time</label>
                  <input
                    type="text"
                    required
                    value={newSlot.startTime}
                    onChange={(e) => setNewSlot({ ...newSlot, startTime: e.target.value })}
                    placeholder="06:00 AM"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#49332C] mb-1">End Time</label>
                  <input
                    type="text"
                    required
                    value={newSlot.endTime}
                    onChange={(e) => setNewSlot({ ...newSlot, endTime: e.target.value })}
                    placeholder="12:00 PM"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#49332C] mb-1">Slot Type</label>
                  <select
                    value={newSlot.type}
                    onChange={(e) => setNewSlot({ ...newSlot, type: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
                  >
                    <option value="Darshan">Darshan</option>
                    <option value="Pooja">Pooja / Seva</option>
                    <option value="Aarti">Aarti / Harathi</option>
                    <option value="Break">Break (Sanctum Closed)</option>
                    <option value="Prasadam">Prasadam Meals</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#49332C] mb-1">Day Schedule</label>
                  <select
                    value={newSlot.dayType}
                    onChange={(e) => setNewSlot({ ...newSlot, dayType: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#EDE2CF] focus:border-[#652D27] outline-none bg-white font-medium"
                  >
                    <option value="all">Everyday</option>
                    <option value="weekday">Weekdays (Mon-Fri)</option>
                    <option value="weekend">Weekends (Sat-Sun)</option>
                    <option value="festival">Festival Days Only</option>
                  </select>
                </div>
              </div>

              {newSlot.type === 'Break' && (
                <div>
                  <label className="block text-xs font-bold text-[#9E2A2B] mb-1">
                    Break Reason & Notes
                  </label>
                  <input
                    type="text"
                    value={newSlot.breakDetails}
                    onChange={(e) => setNewSlot({ ...newSlot, breakDetails: e.target.value })}
                    placeholder="e.g. Doors closed for Maha Naivedyam & Vishesha Alankaram"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-red-200 text-[#9E2A2B] outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#652D27] text-[#FAF7EF] rounded-xl text-xs font-bold shadow-xs hover:bg-[#49332C]"
                >
                  Add Slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
