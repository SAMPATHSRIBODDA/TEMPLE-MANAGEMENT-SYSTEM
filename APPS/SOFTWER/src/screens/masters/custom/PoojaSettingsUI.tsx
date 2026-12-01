import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Calendar,
  Clock,
  Sparkles,
  Utensils,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Upload,
  Layers,
  ChevronDown,
  ChevronUp,
  Tag,
  ShieldAlert,
} from 'lucide-react';
import api from '../../../services/api';

interface ScheduleItem {
  dayNumber: number;
  date?: string;
  ritualName: string;
  startTime: string;
  endTime: string;
  description: string;
}

interface PrasadamSubscription {
  included: boolean;
  frequency: 'None' | 'Daily' | 'Weekly' | 'Monthly' | 'On Completion';
  items: string[];
  distributionTime: string;
  homeDeliveryAvailable: boolean;
}

interface PoojaItem {
  _id?: string;
  name: string;
  deityName: string;
  category: 'Daily' | 'Weekly' | 'Festival' | 'Monthly' | 'Personal' | 'Subscription' | 'Special';
  duration: 'Single Day' | 'Weekly (7 Days)' | 'Monthly (30 Days)' | 'Custom Days' | 'Saswatha (Annual)';
  durationDays: number;
  price: number;
  description: string;
  timing: string;
  startTime: string;
  endTime: string;
  startDate?: string;
  endDate?: string;
  scheduleBreakdown: ScheduleItem[];
  prasadamSubscription: PrasadamSubscription;
  images: string[];
  maxBookingsPerDay: number;
  maxAllowedPersons?: number;
  requiresDevoteeGotra?: boolean;
  requiresDevoteeNakshatra?: boolean;
  requiresDevoteeRashi?: boolean;
  requiresFamilyMembers?: boolean;
  isOnlineBookingAllowed: boolean;
  isCounterCashAllowed: boolean;
  status: 'active' | 'inactive';
}

const DEFAULT_PRASADAM_OPTIONS = [
  'Laddu (Special 175g)',
  'Vada Prasadam',
  'Sesha Vastram (Sacred Shawl)',
  'Kumkum & Akshantalu Packet',
  'Pulihora (Tamarind Rice)',
  'Chakkara Pongali',
  'Dry Fruits Box (Cashew & Almonds)',
  'Silver Dollar Coin (Vendi Thodu)',
];

export default function PoojaSettingsUI() {
  const [poojas, setPoojas] = useState<PoojaItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterDuration, setFilterDuration] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PoojaItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'schedule' | 'prasadam' | 'media'>('general');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [deityName, setDeityName] = useState('Sri Venkateswara Swamy Moolavirat Sannidhi');
  const [category, setCategory] = useState<PoojaItem['category']>('Daily');
  const [duration, setDuration] = useState<PoojaItem['duration']>('Single Day');
  const [durationDays, setDurationDays] = useState(1);
  const [price, setPrice] = useState(150);
  const [description, setDescription] = useState('');
  const [timing, setTiming] = useState('06:00 AM - 07:30 AM');
  const [startTime, setStartTime] = useState('06:00 AM');
  const [endTime, setEndTime] = useState('07:30 AM');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [maxBookingsPerDay, setMaxBookingsPerDay] = useState(50);
  const [maxAllowedPersons, setMaxAllowedPersons] = useState(4);
  const [requiresDevoteeGotra, setRequiresDevoteeGotra] = useState(true);
  const [requiresDevoteeNakshatra, setRequiresDevoteeNakshatra] = useState(true);
  const [requiresDevoteeRashi, setRequiresDevoteeRashi] = useState(false);
  const [requiresFamilyMembers, setRequiresFamilyMembers] = useState(true);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  // Schedule breakdown state
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);

  // Prasadam state
  const [prasadamIncluded, setPrasadamIncluded] = useState(false);
  const [prasadamFrequency, setPrasadamFrequency] = useState<PrasadamSubscription['frequency']>('None');
  const [prasadamItems, setPrasadamItems] = useState<string[]>([]);
  const [prasadamDistributionTime, setPrasadamDistributionTime] = useState('Post Harathi (11:30 AM - 01:00 PM)');
  const [prasadamHomeDelivery, setPrasadamHomeDelivery] = useState(false);
  const [customPrasadamInput, setCustomPrasadamInput] = useState('');

  // Media
  const [images, setImages] = useState<string[]>([]);

  const fetchPoojas = async () => {
    try {
      setLoading(true);
      const res = await api.get('/pujas?limit=100');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setPoojas(res.data.data);
      }
    } catch (e) {
      console.error('Failed to fetch poojas:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPoojas();
  }, []);

  // Sync duration with durationDays
  const handleDurationChange = (selectedDuration: PoojaItem['duration']) => {
    setDuration(selectedDuration);
    let days = 1;
    if (selectedDuration === 'Weekly (7 Days)') days = 7;
    else if (selectedDuration === 'Monthly (30 Days)') days = 30;
    else if (selectedDuration === 'Saswatha (Annual)') days = 365;
    else if (selectedDuration === 'Custom Days') days = durationDays > 1 ? durationDays : 5;
    setDurationDays(days);
  };

  // Auto-generate Schedule Breakdown rows
  const generateDailyScheduleRows = () => {
    const daysCount = Math.min(Math.max(Number(durationDays) || 1, 1), 60);
    const newSchedules: ScheduleItem[] = [];
    for (let i = 1; i <= daysCount; i++) {
      let rName = `${name || 'Pooja'} - Day ${i} Nitya Seva`;
      if (i === 1) rName = `${name || 'Pooja'} - Day 1 Sankalpam & Abhishekam`;
      else if (i === daysCount && daysCount > 1) rName = `${name || 'Pooja'} - Final Day Maha Harathi & Purnahuti`;

      newSchedules.push({
        dayNumber: i,
        date: startDate ? new Date(new Date(startDate).getTime() + (i - 1) * 86400000).toISOString().split('T')[0] : `Day ${i}`,
        ritualName: rName,
        startTime: startTime || '06:00 AM',
        endTime: endTime || '07:30 AM',
        description: `Sacred rituals performed at ${deityName}`,
      });
    }
    setSchedules(newSchedules);
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    setName('');
    setDeityName('Sri Venkateswara Swamy Moolavirat Sannidhi');
    setCategory('Daily');
    setDuration('Single Day');
    setDurationDays(1);
    setPrice(150);
    setDescription('');
    setTiming('06:00 AM - 07:30 AM');
    setStartTime('06:00 AM');
    setEndTime('07:30 AM');
    setStartDate(new Date().toISOString().split('T')[0]);
    setEndDate('');
    setMaxBookingsPerDay(50);
    setMaxAllowedPersons(4);
    setRequiresDevoteeGotra(true);
    setRequiresDevoteeNakshatra(true);
    setRequiresDevoteeRashi(false);
    setRequiresFamilyMembers(true);
    setStatus('active');
    setSchedules([]);
    setPrasadamIncluded(false);
    setPrasadamFrequency('None');
    setPrasadamItems([]);
    setPrasadamDistributionTime('Post Harathi (11:30 AM - 01:00 PM)');
    setPrasadamHomeDelivery(false);
    setImages([]);
    setActiveTab('general');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: PoojaItem) => {
    setEditingItem(item);
    setName(item.name || '');
    setDeityName(item.deityName || 'Sri Venkateswara Swamy Moolavirat Sannidhi');
    setCategory(item.category || 'Daily');
    setDuration(item.duration || 'Single Day');
    setDurationDays(item.durationDays || 1);
    setPrice(item.price || 0);
    setDescription(item.description || '');
    setTiming(item.timing || '06:00 AM - 07:30 AM');
    setStartTime(item.startTime || '06:00 AM');
    setEndTime(item.endTime || '07:30 AM');
    setStartDate(item.startDate ? new Date(item.startDate).toISOString().split('T')[0] : '');
    setEndDate(item.endDate ? new Date(item.endDate).toISOString().split('T')[0] : '');
    setMaxBookingsPerDay(item.maxBookingsPerDay || 50);
    setMaxAllowedPersons(item.maxAllowedPersons || 4);
    setRequiresDevoteeGotra(item.requiresDevoteeGotra !== false);
    setRequiresDevoteeNakshatra(item.requiresDevoteeNakshatra !== false);
    setRequiresDevoteeRashi(!!item.requiresDevoteeRashi);
    setRequiresFamilyMembers(item.requiresFamilyMembers !== false);
    setStatus(item.status || 'active');
    setSchedules(item.scheduleBreakdown || []);
    setPrasadamIncluded(!!item.prasadamSubscription?.included);
    setPrasadamFrequency(item.prasadamSubscription?.frequency || 'None');
    setPrasadamItems(item.prasadamSubscription?.items || []);
    setPrasadamDistributionTime(item.prasadamSubscription?.distributionTime || 'Post Harathi (11:30 AM - 01:00 PM)');
    setPrasadamHomeDelivery(!!item.prasadamSubscription?.homeDeliveryAvailable);
    setImages(item.images || []);
    setActiveTab('general');
    setIsModalOpen(true);
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (window.confirm('Are you sure you want to deactivate or remove this pooja?')) {
      try {
        await api.delete(`/pujas/${id}`);
        fetchPoojas();
      } catch (e) {
        console.error('Delete failed:', e);
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.data?.url) {
        setImages((prev) => [...prev, res.data.data.url]);
      }
    } catch (err) {
      console.error('Image upload failed:', err);
      alert('Cloudinary upload failed. Check network or configuration.');
    } finally {
      setUploadingImage(false);
    }
  };

  const togglePrasadamItem = (item: string) => {
    setPrasadamItems((prev) => (prev.includes(item) ? prev.filter((i) => i !== item) : [...prev, item]));
  };

  const addCustomPrasadam = () => {
    if (!customPrasadamInput.trim()) return;
    if (!prasadamItems.includes(customPrasadamInput.trim())) {
      setPrasadamItems((prev) => [...prev, customPrasadamInput.trim()]);
    }
    setCustomPrasadamInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please provide a pooja name.');
      return;
    }

    setLoading(true);
    const payload: Partial<PoojaItem> = {
      name: name.trim(),
      deityName: deityName.trim(),
      category,
      duration,
      durationDays: Number(durationDays) || 1,
      price: Number(price) || 0,
      description: description.trim(),
      timing: `${startTime} - ${endTime}`,
      startTime,
      endTime,
      startDate: startDate ? startDate : undefined,
      endDate: endDate ? endDate : undefined,
      maxBookingsPerDay: Number(maxBookingsPerDay) || 50,
      maxAllowedPersons: Number(maxAllowedPersons) || 4,
      requiresDevoteeGotra,
      requiresDevoteeNakshatra,
      requiresDevoteeRashi,
      requiresFamilyMembers,
      scheduleBreakdown: schedules,
      prasadamSubscription: {
        included: prasadamIncluded,
        frequency: prasadamIncluded ? prasadamFrequency : 'None',
        items: prasadamIncluded ? prasadamItems : [],
        distributionTime: prasadamDistributionTime,
        homeDeliveryAvailable: prasadamHomeDelivery,
      },
      images,
      status,
    };

    try {
      if (editingItem?._id) {
        await api.put(`/pujas/${editingItem._id}`, payload);
      } else {
        await api.post('/pujas', payload);
      }
      await fetchPoojas();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error('Save failed:', err);
      alert(err.response?.data?.message || 'Failed to save Pooja details.');
    } finally {
      setLoading(false);
    }
  };

  // Filtered view
  const filteredData = useMemo(() => {
    return poojas.filter((item) => {
      const matchQuery =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.deityName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCat = filterCategory === 'All' || item.category === filterCategory;
      const matchDur = filterDuration === 'All' || item.duration === filterDuration;
      return matchQuery && matchCat && matchDur;
    });
  }, [poojas, searchQuery, filterCategory, filterDuration]);

  return (
    <div className="flex flex-col h-full bg-[#FAF7EF] dark:bg-[#2B1815] animate-in fade-in duration-300">
      {/* Top Banner & Control Strip */}
      <div className="p-4 sm:p-5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 bg-[#FFFFFF] dark:bg-[#361E1A] shrink-0 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-[#652D27]/10 text-[#652D27] dark:text-[#C69A45]">
                <Sparkles className="w-5 h-5" />
              </span>
              <h2 className="text-xl font-bold text-[#49332C] dark:text-[#FAF7EF]">
                Sacred Poojas & Prasadam Subscriptions
              </h2>
            </div>
            <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 mt-1">
              Configure daily sevas, multi-day/weekly ritual breakdowns, timings, deity shrines, and prasadam delivery tiers.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#49332C]/50" />
              <input
                type="text"
                placeholder="Search by pooja or deity..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-52 sm:w-64 pl-8.5 pr-3 py-1.5 bg-[#FAF7EF] dark:bg-[#2B1815] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg text-xs text-[#49332C] dark:text-[#FAF7EF] focus:ring-1 focus:ring-[#C69A45] outline-none"
              />
            </div>
            <button
              onClick={handleOpenAdd}
              className="px-3.5 py-1.5 bg-[#652D27] text-[#FAF7EF] hover:bg-[#49332C] border border-[#C69A45]/40 rounded-lg text-xs font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#C69A45]" />
              Add Pooja / Seva
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-2.5 border-t border-[#EDE2CF]/60 dark:border-[#C69A45]/20 text-xs">
          <span className="font-semibold text-[#49332C] dark:text-[#FAF7EF] mr-1">Duration:</span>
          {['All', 'Single Day', 'Weekly (7 Days)', 'Monthly (30 Days)', 'Custom Days', 'Saswatha (Annual)'].map((dur) => (
            <button
              key={dur}
              onClick={() => setFilterDuration(dur)}
              className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                filterDuration === dur
                  ? 'bg-[#652D27] text-[#FAF7EF] shadow-xs'
                  : 'bg-[#FAF7EF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]/80 border border-[#EDE2CF] hover:border-[#C69A45]'
              }`}
            >
              {dur}
            </button>
          ))}

          <span className="mx-2 text-[#EDE2CF]">|</span>

          <span className="font-semibold text-[#49332C] dark:text-[#FAF7EF] mr-1">Category:</span>
          {['All', 'Daily', 'Weekly', 'Monthly', 'Festival', 'Subscription'].map((cat) => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                filterCategory === cat
                  ? 'bg-[#C69A45] text-[#49332C] font-bold shadow-xs'
                  : 'bg-[#FAF7EF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]/80 border border-[#EDE2CF] hover:border-[#C69A45]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-5">
        {filteredData.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center border-2 border-dashed border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl bg-[#FFFFFF] dark:bg-[#361E1A] p-6 text-center">
            <Sparkles className="w-10 h-10 text-[#C69A45] mb-2 opacity-60" />
            <h4 className="text-base font-bold text-[#49332C] dark:text-[#FAF7EF]">No Poojas Matching Filter</h4>
            <p className="text-xs text-[#49332C]/60 dark:text-[#FAF7EF]/60 mt-1 max-w-sm">
              Create your temple's daily rituals, weekly abhishekam, or monthly saswatha subscriptions.
            </p>
            <button
              onClick={handleOpenAdd}
              className="mt-3.5 px-3 py-1.5 bg-[#652D27] text-[#FAF7EF] rounded-lg text-xs font-semibold"
            >
              Create New Pooja
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredData.map((item) => (
              <div
                key={item._id}
                className="group bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/25 hover:border-[#C69A45] rounded-xl shadow-xs overflow-hidden flex flex-col transition-all duration-200"
              >
                {/* Visual Thumbnail / Banner */}
                <div className="h-32 bg-[#FAF7EF] dark:bg-[#2B1815] relative overflow-hidden border-b border-[#EDE2CF] dark:border-[#C69A45]/20 flex items-center justify-center">
                  {item.images && item.images.length > 0 ? (
                    <img
                      src={item.images[0]}
                      alt={item.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-[#C69A45]">
                      <Sparkles className="w-8 h-8 opacity-40 mb-1" />
                      <span className="text-[10px] uppercase font-bold tracking-wider text-[#49332C]/50 dark:text-[#FAF7EF]/50">
                        {item.category} Seva
                      </span>
                    </div>
                  )}

                  {/* Price Tag Pill */}
                  <div className="absolute top-2.5 right-2.5 bg-[#652D27] text-[#FAF7EF] border border-[#C69A45]/60 px-2 py-0.5 rounded-full text-xs font-bold shadow-md">
                    ₹{item.price}
                  </div>

                  {/* Status Pill */}
                  <div className="absolute bottom-2 left-2 flex gap-1">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase ${
                        item.status === 'active'
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-red-600 text-white'
                      }`}
                    >
                      {item.status}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#49332C]/80 text-[#FAF7EF] backdrop-blur-xs">
                      {item.duration}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-sm text-[#49332C] dark:text-[#FAF7EF] truncate title={item.name}">
                      {item.name}
                    </h3>
                    <div className="text-[11px] text-[#C69A45] font-medium truncate mt-0.5" title={item.deityName}>
                      🏛️ {item.deityName || 'Moolavirat Sannidhi'}
                    </div>

                    <p className="text-xs text-[#49332C]/70 dark:text-[#FAF7EF]/70 line-clamp-2 mt-2 min-h-[32px]">
                      {item.description || 'Sacred ritual performed in accordance with Vedic traditions.'}
                    </p>

                    {/* Meta info tags */}
                    <div className="mt-2.5 space-y-1 text-[11px] text-[#49332C]/80 dark:text-[#FAF7EF]/80">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#C69A45]" />
                        <span>{item.timing || `${item.startTime || '06:00 AM'} - ${item.endTime || '07:30 AM'}`}</span>
                      </div>
                      {item.scheduleBreakdown && item.scheduleBreakdown.length > 0 && (
                        <div className="flex items-center gap-1.5 text-blue-700 dark:text-blue-300 font-medium">
                          <Layers className="w-3.5 h-3.5" />
                          <span>{item.scheduleBreakdown.length} Days Ritual Schedule Defined</span>
                        </div>
                      )}
                      {item.prasadamSubscription?.included && (
                        <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-medium truncate">
                          <Utensils className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Prasadam: {item.prasadamSubscription.items?.join(', ') || 'Included'}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-3 pt-2.5 border-t border-[#EDE2CF] dark:border-[#C69A45]/20 flex items-center justify-between">
                    <span className="text-[10px] text-[#49332C]/50 dark:text-[#FAF7EF]/50">
                      Cap: {item.maxBookingsPerDay || 50} / day
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 text-[#652D27] dark:text-[#C69A45] hover:bg-[#FAF7EF] dark:hover:bg-[#2B1815] rounded border border-transparent hover:border-[#C69A45]/40 transition-colors cursor-pointer"
                        title="Edit Pooja"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item._id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                        title="Delete / Deactivate"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Comprehensive Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-[#2B1815]/70 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5">
          <div className="bg-[#FFFFFF] dark:bg-[#361E1A] rounded-2xl w-full max-w-3xl border border-[#C69A45]/40 shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 flex items-center justify-between bg-[#49332C]/10 shrink-0">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-[#652D27] text-[#FAF7EF]">
                  <Sparkles className="w-4 h-4 text-[#C69A45]" />
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#49332C] dark:text-[#FAF7EF]">
                    {editingItem ? 'Edit Pooja & Subscription Seva' : 'Add New Sacred Pooja / Seva'}
                  </h3>
                  <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/70">
                    Syncs in real-time to Devotee Mobile App, Counter POS, and Official Website.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-[#49332C]/70 hover:bg-[#FAF7EF] dark:hover:bg-[#2B1815] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex border-b border-[#EDE2CF] dark:border-[#C69A45]/25 bg-[#FAF7EF] dark:bg-[#2B1815] px-4 text-xs font-bold shrink-0 overflow-x-auto">
              {[
                { id: 'general', label: '1. Basic Details & Pricing', icon: Tag },
                { id: 'schedule', label: '2. Day-by-Day Schedule', icon: Layers },
                { id: 'prasadam', label: '3. Prasadam Subscription', icon: Utensils },
                { id: 'media', label: '4. Visuals & Images', icon: ImageIcon },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-1.5 px-3 py-2.5 border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'border-[#652D27] text-[#652D27] dark:text-[#C69A45] bg-[#FFFFFF] dark:bg-[#361E1A]'
                        : 'border-transparent text-[#49332C]/70 dark:text-[#FAF7EF]/70 hover:text-[#49332C]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
              {/* TAB 1: General Info */}
              {activeTab === 'general' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                        Pooja / Seva Name *
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Srivari Kalyanotsavam"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] focus:ring-1 focus:ring-[#C69A45] outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                        Deity / Sanctum / Store Name *
                      </label>
                      <input
                        required
                        type="text"
                        placeholder="e.g. Sri Venkateswara Swamy Moolavirat Sannidhi"
                        value={deityName}
                        onChange={(e) => setDeityName(e.target.value)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] focus:ring-1 focus:ring-[#C69A45] outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Duration Type *</label>
                      <select
                        value={duration}
                        onChange={(e) => handleDurationChange(e.target.value as any)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      >
                        <option value="Single Day">Single Day</option>
                        <option value="Weekly (7 Days)">Weekly (7 Days)</option>
                        <option value="Monthly (30 Days)">Monthly (30 Days)</option>
                        <option value="Custom Days">Custom Days</option>
                        <option value="Saswatha (Annual)">Saswatha (Annual / 365 Days)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Total Days</label>
                      <input
                        type="number"
                        min={1}
                        max={365}
                        value={durationDays}
                        onChange={(e) => setDurationDays(Number(e.target.value))}
                        disabled={duration === 'Single Day'}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] disabled:opacity-60"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Pooja Amount (₹) *</label>
                      <input
                        required
                        type="number"
                        min={0}
                        value={price}
                        onChange={(e) => setPrice(Number(e.target.value))}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Start Time</label>
                      <input
                        type="text"
                        placeholder="e.g. 06:00 AM"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">End Time</label>
                      <input
                        type="text"
                        placeholder="e.g. 07:30 AM"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as any)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      >
                        <option value="Daily">Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Festival">Festival</option>
                        <option value="Subscription">Subscription</option>
                        <option value="Personal">Personal</option>
                        <option value="Special">Special</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Valid From (Start Date)</label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Valid Till (End Date)</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Daily Devotee Capacity</label>
                      <input
                        type="number"
                        min={1}
                        value={maxBookingsPerDay}
                        onChange={(e) => setMaxBookingsPerDay(Number(e.target.value))}
                        className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                      />
                    </div>
                  </div>

                  {/* Devotee & Family Member Quota Settings */}
                  <div className="p-4 rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30 bg-[#FAF7EF]/60 dark:bg-[#2B1815]/50 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-[#652D27] dark:text-[#E5C07B]">
                          Devotee & Family Sankalpam Quota
                        </h4>
                        <p className="text-xs text-[#49332C]/80 dark:text-[#FAF7EF]/70">
                          Configure how many family members are permitted per ticket and what info devotees must provide during booking.
                        </p>
                      </div>
                      <div className="w-36">
                        <label className="block text-xs font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                          Max Persons Allowed
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={maxAllowedPersons}
                          onChange={(e) => setMaxAllowedPersons(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                          className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] font-bold text-center"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-[#EDE2CF] dark:border-[#C69A45]/20">
                      <label className="flex items-center space-x-2 text-xs font-medium text-[#49332C] dark:text-[#FAF7EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresDevoteeGotra}
                          onChange={(e) => setRequiresDevoteeGotra(e.target.checked)}
                          className="rounded text-[#652D27] focus:ring-[#C69A45]"
                        />
                        <span>Require Gotra</span>
                      </label>
                      <label className="flex items-center space-x-2 text-xs font-medium text-[#49332C] dark:text-[#FAF7EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresDevoteeNakshatra}
                          onChange={(e) => setRequiresDevoteeNakshatra(e.target.checked)}
                          className="rounded text-[#652D27] focus:ring-[#C69A45]"
                        />
                        <span>Require Nakshatra</span>
                      </label>
                      <label className="flex items-center space-x-2 text-xs font-medium text-[#49332C] dark:text-[#FAF7EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresDevoteeRashi}
                          onChange={(e) => setRequiresDevoteeRashi(e.target.checked)}
                          className="rounded text-[#652D27] focus:ring-[#C69A45]"
                        />
                        <span>Ask Rashi / Moon Sign</span>
                      </label>
                      <label className="flex items-center space-x-2 text-xs font-medium text-[#49332C] dark:text-[#FAF7EF] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requiresFamilyMembers}
                          onChange={(e) => setRequiresFamilyMembers(e.target.checked)}
                          className="rounded text-[#652D27] focus:ring-[#C69A45]"
                        />
                        <span>Allow Family Names</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                      Detailed Pooja Description & Spiritual Significance
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Explain the rituals performed, significance according to Agamas, dress code, and what devotees experience..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF] focus:ring-1 focus:ring-[#C69A45] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as any)}
                      className="w-full border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-lg p-2.5 bg-[#FFFFFF] dark:bg-[#2B1815] text-[#49332C] dark:text-[#FAF7EF]"
                    >
                      <option value="active">Active (Visible in Devotee App & Counter)</option>
                      <option value="inactive">Inactive (Hidden)</option>
                    </select>
                  </div>
                </div>
              )}

              {/* TAB 2: Day-by-Day Schedule */}
              {activeTab === 'schedule' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 p-3 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
                    <div>
                      <h4 className="font-bold text-[#49332C] dark:text-[#FAF7EF]">
                        Day-by-Day Ritual Breakdown ({schedules.length} Days Defined)
                      </h4>
                      <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/70">
                        Specify what ritual happens on each day. This is shown to devotees on the mobile app and tracked at the counter.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={generateDailyScheduleRows}
                        className="px-3 py-1.5 bg-[#C69A45] text-[#49332C] font-bold rounded-lg hover:bg-[#C69A45]/90 transition-colors cursor-pointer"
                      >
                        Auto-Generate for {durationDays} Days
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSchedules((prev) => [
                            ...prev,
                            {
                              dayNumber: prev.length + 1,
                              date: `Day ${prev.length + 1}`,
                              ritualName: `Day ${prev.length + 1} Ritual`,
                              startTime: startTime || '06:00 AM',
                              endTime: endTime || '07:30 AM',
                              description: '',
                            },
                          ])
                        }
                        className="px-3 py-1.5 bg-[#652D27] text-[#FAF7EF] font-bold rounded-lg hover:bg-[#49332C] transition-colors cursor-pointer"
                      >
                        + Add Single Day
                      </button>
                    </div>
                  </div>

                  {schedules.length === 0 ? (
                    <div className="p-8 text-center border-2 border-dashed border-[#EDE2CF] dark:border-[#C69A45]/25 rounded-xl text-[#49332C]/60 dark:text-[#FAF7EF]/60">
                      Click <b>"Auto-Generate for {durationDays} Days"</b> to create the day-by-day ritual schedule.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      {schedules.map((row, idx) => (
                        <div
                          key={idx}
                          className="p-3 border border-[#EDE2CF] dark:border-[#C69A45]/25 rounded-xl bg-[#FAF7EF]/40 dark:bg-[#2B1815]/40 space-y-2"
                        >
                          <div className="flex items-center justify-between font-bold text-[#652D27] dark:text-[#C69A45]">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5" /> Day {row.dayNumber}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSchedules((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-red-500 hover:text-red-700 text-[11px]"
                            >
                              Remove
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                            <div className="sm:col-span-2">
                              <input
                                type="text"
                                placeholder="Ritual Name (e.g. Abhishekam & Homam)"
                                value={row.ritualName}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSchedules((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, ritualName: val } : r))
                                  );
                                }}
                                className="w-full border rounded-lg p-2 bg-white dark:bg-[#2B1815]"
                              />
                            </div>
                            <div>
                              <input
                                type="text"
                                placeholder="Timings (06:00 - 07:30)"
                                value={row.startTime}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSchedules((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, startTime: val } : r))
                                  );
                                }}
                                className="w-full border rounded-lg p-2 bg-white dark:bg-[#2B1815]"
                              />
                            </div>
                            <div>
                              <input
                                type="text"
                                placeholder="Date / Identifier"
                                value={row.date}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSchedules((prev) =>
                                    prev.map((r, i) => (i === idx ? { ...r, date: val } : r))
                                  );
                                }}
                                className="w-full border rounded-lg p-2 bg-white dark:bg-[#2B1815]"
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Prasadam Subscription */}
              {activeTab === 'prasadam' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3.5 bg-[#FAF7EF] dark:bg-[#2B1815] rounded-xl border border-[#EDE2CF] dark:border-[#C69A45]/30">
                    <div>
                      <h4 className="font-bold text-[#49332C] dark:text-[#FAF7EF]">
                        Include Sacred Prasadam Delivery / Subscription?
                      </h4>
                      <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/70">
                        Enable if this pooja rewards devotees with sanctified laddus, shawls, or dry fruits.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={prasadamIncluded}
                        onChange={(e) => setPrasadamIncluded(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#652D27]"></div>
                    </label>
                  </div>

                  {prasadamIncluded && (
                    <div className="space-y-4 p-4 border border-[#EDE2CF] dark:border-[#C69A45]/25 rounded-xl bg-white dark:bg-[#2B1815]">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                            Prasadam Distribution Frequency
                          </label>
                          <select
                            value={prasadamFrequency}
                            onChange={(e) => setPrasadamFrequency(e.target.value as any)}
                            className="w-full border rounded-lg p-2.5 bg-white dark:bg-[#361E1A]"
                          >
                            <option value="Daily">Daily (Every Day of Pooja)</option>
                            <option value="Weekly">Weekly</option>
                            <option value="On Completion">On Pooja Completion / Final Day</option>
                            <option value="Monthly">Monthly</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                            Distribution Window / Counter
                          </label>
                          <input
                            type="text"
                            value={prasadamDistributionTime}
                            onChange={(e) => setPrasadamDistributionTime(e.target.value)}
                            placeholder="e.g. Post Harathi (11:30 AM - 01:00 PM)"
                            className="w-full border rounded-lg p-2.5 bg-white dark:bg-[#361E1A]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-[#49332C] dark:text-[#FAF7EF] mb-1">
                          Prasadam Items Included
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                          {DEFAULT_PRASADAM_OPTIONS.map((item) => {
                            const isChecked = prasadamItems.includes(item);
                            return (
                              <label
                                key={item}
                                className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer text-xs transition-colors ${
                                  isChecked
                                    ? 'bg-[#FAF7EF] border-[#652D27] text-[#652D27] font-bold'
                                    : 'border-[#EDE2CF] text-[#49332C]/80'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => togglePrasadamItem(item)}
                                  className="accent-[#652D27]"
                                />
                                <span>{item}</span>
                              </label>
                            );
                          })}
                        </div>

                        {/* Custom Prasadam Input */}
                        <div className="flex gap-2 mt-3">
                          <input
                            type="text"
                            placeholder="Add custom item (e.g. Navadhanya Packet, Silver Coin)..."
                            value={customPrasadamInput}
                            onChange={(e) => setCustomPrasadamInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addCustomPrasadam();
                              }
                            }}
                            className="flex-1 border rounded-lg p-2 bg-white dark:bg-[#361E1A]"
                          />
                          <button
                            type="button"
                            onClick={addCustomPrasadam}
                            className="px-3 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold"
                          >
                            Add Item
                          </button>
                        </div>
                      </div>

                      <div className="pt-2">
                        <label className="flex items-center gap-2 font-semibold text-[#49332C] dark:text-[#FAF7EF] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={prasadamHomeDelivery}
                            onChange={(e) => setPrasadamHomeDelivery(e.target.checked)}
                            className="accent-[#652D27] w-4 h-4"
                          />
                          <span>Postal / Home Courier Dispatch Available for Devotee</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: Media & Images */}
              {activeTab === 'media' && (
                <div className="space-y-4">
                  <div className="p-4 border-2 border-dashed border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-xl bg-[#FAF7EF]/50 dark:bg-[#2B1815]/50 text-center">
                    <Upload className="w-8 h-8 text-[#C69A45] mx-auto mb-2 opacity-80" />
                    <h4 className="font-bold text-[#49332C] dark:text-[#FAF7EF]">
                      Upload Ceremony / Deity Photos (Cloudinary Optimized)
                    </h4>
                    <p className="text-[11px] text-[#49332C]/70 dark:text-[#FAF7EF]/70 max-w-md mx-auto mt-1 mb-3">
                      Images will be optimized to reduce bandwidth and displayed on the Devotee Mobile App and Official Website.
                    </p>

                    <label className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold cursor-pointer hover:bg-[#49332C] transition-colors">
                      <Upload className="w-3.5 h-3.5 text-[#C69A45]" />
                      <span>{uploadingImage ? 'Uploading to Cloudinary...' : 'Select Photo to Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {images.length > 0 && (
                    <div>
                      <h5 className="font-bold text-[#49332C] dark:text-[#FAF7EF] mb-2">Uploaded Images ({images.length})</h5>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {images.map((imgUrl, i) => (
                          <div key={i} className="relative group rounded-xl overflow-hidden border border-[#EDE2CF] h-28 bg-[#2B1815]">
                            <img src={imgUrl} alt={`Pooja ${i}`} className="w-full h-full object-cover" />
                            <button
                              type="button"
                              onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                              className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow"
                              title="Remove Image"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Modal Footer Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-[#EDE2CF] dark:border-[#C69A45]/20">
                <div className="flex gap-1.5">
                  {activeTab !== 'general' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'media') setActiveTab('prasadam');
                        else if (activeTab === 'prasadam') setActiveTab('schedule');
                        else if (activeTab === 'schedule') setActiveTab('general');
                      }}
                      className="px-3 py-1.5 border border-[#EDE2CF] rounded-lg text-xs font-semibold bg-white dark:bg-[#2B1815]"
                    >
                      Back
                    </button>
                  )}
                  {activeTab !== 'media' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'general') setActiveTab('schedule');
                        else if (activeTab === 'schedule') setActiveTab('prasadam');
                        else if (activeTab === 'prasadam') setActiveTab('media');
                      }}
                      className="px-3 py-1.5 bg-[#FAF7EF] border border-[#C69A45] text-[#652D27] rounded-lg text-xs font-bold"
                    >
                      Next Step →
                    </button>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-[#EDE2CF] rounded-lg bg-white dark:bg-[#2B1815] font-semibold text-[#49332C]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-5 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold shadow-md hover:bg-[#49332C] transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    {loading ? (
                      'Saving Pooja...'
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-[#C69A45]" />
                        <span>{editingItem ? 'Update Pooja' : 'Create Pooja'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
