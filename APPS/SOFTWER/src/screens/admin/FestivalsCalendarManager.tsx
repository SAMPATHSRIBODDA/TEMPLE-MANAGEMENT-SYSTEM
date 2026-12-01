import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Video,
  Image as ImageIcon,
  Sparkles,
  MapPin,
  Clock,
  Loader2,
  X,
  UploadCloud,
  ExternalLink,
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../components/common/ToastContext';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

const YoutubeIcon = ({ className = 'w-6 h-6 text-red-600' }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

interface PreviousMedia {
  title: string;
  mediaType: 'image' | 'video' | 'youtube';
  url: string;
  thumbnailUrl?: string;
  year?: string;
  caption?: string;
}

interface FestivalItem {
  id: string;
  name: string;
  date: string;
  startDate?: string;
  endDate?: string;
  duration?: string;
  type?: string;
  location?: string;
  expectedCrowd?: string;
  description?: string;
  notes?: string;
  bannerUrl?: string;
  imageUrl?: string;
  youtubeUrl?: string;
  previousYearGallery?: PreviousMedia[];
  isActive?: boolean;
}

export default function FestivalsCalendarManager() {
  const { showSuccess, showError } = useToast();
  const [festivals, setFestivals] = useState<FestivalItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFestival, setSelectedFestival] = useState<FestivalItem | null>(null);

  // Calendar State: Year & Month
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    id: '',
    name: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
    type: 'Annual Brahmotsavam',
    location: 'Main Temple Sanctum & Prakaram',
    notes: '',
    bannerUrl: '',
    youtubeUrl: '',
    prevPhotoUrl: '',
    prevPhotoYear: '2025',
    prevPhotoCaption: 'Previous Year Rathotsavam Procession',
  });

  const fetchFestivals = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/temple/festivals');
      if (res.data?.success && Array.isArray(res.data.data)) {
        setFestivals(res.data.data);
        if (res.data.data.length > 0 && !selectedFestival) {
          setSelectedFestival(res.data.data[0]);
        }
      }
    } catch (err: any) {
      console.error('Failed to fetch festivals:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFestivals();
  }, [fetchFestivals]);

  useRealtimeSync(fetchFestivals, ['temple']);

  // Month navigation
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));
  const todayMonth = () => setCurrentDate(new Date());

  // Generate calendar days for current month view
  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sun
    const totalDays = new Date(year, month + 1, 0).getDate();
    const days = [];

    // Blank padding before 1st of month
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ dayNumber: null, dateString: '' });
    }

    // Actual month days
    for (let d = 1; d <= totalDays; d++) {
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      days.push({ dayNumber: d, dateString });
    }

    return days;
  }, [year, month]);

  // Map festivals to date strings
  const festivalsByDate = useMemo(() => {
    const map = new Map<string, FestivalItem[]>();
    festivals.forEach((f) => {
      const dateKey = f.startDate || f.date;
      if (dateKey) {
        // Normalize date key to YYYY-MM-DD
        const normalized = dateKey.split('T')[0];
        const existing = map.get(normalized) || [];
        existing.push(f);
        map.set(normalized, existing);
      }
    });
    return map;
  }, [festivals]);

  // Upload festival media via backend Cloudinary / data-saving service
  const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetField: 'bannerUrl' | 'prevPhotoUrl') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const data = new FormData();
    data.append('file', file);
    setIsUploading(true);

    try {
      const res = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.data?.url) {
        setForm((prev) => ({ ...prev, [targetField]: res.data.data.url }));
        showSuccess(
          res.data.cloudinaryActive
            ? 'Media uploaded & optimized with Cloudinary.'
            : 'Media uploaded with data-saving compression.'
        );
      }
    } catch (err: any) {
      showError('Failed to upload file');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveFestival = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      showError('Festival name is required');
      return;
    }

    setIsSubmitting(true);
    try {
      const gallery: PreviousMedia[] = [];

      // Add previous year photo if uploaded
      if (form.prevPhotoUrl) {
        gallery.push({
          title: `${form.name} (${form.prevPhotoYear})`,
          mediaType: 'image',
          url: form.prevPhotoUrl,
          year: form.prevPhotoYear,
          caption: form.prevPhotoCaption,
        });
      }

      // Add YouTube video if provided
      if (form.youtubeUrl) {
        gallery.push({
          title: `${form.name} Video Darshan`,
          mediaType: 'youtube',
          url: form.youtubeUrl,
          year: form.prevPhotoYear,
          caption: 'Watch previous year Utsavam on YouTube',
        });
      }

      const payload = {
        id: form.id || `fest_${Date.now()}`,
        name: form.name.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        date: form.startDate,
        type: form.type,
        location: form.location,
        notes: form.notes.trim(),
        description: form.notes.trim(),
        bannerUrl: form.bannerUrl,
        imageUrl: form.bannerUrl,
        youtubeUrl: form.youtubeUrl,
        previousYearGallery: gallery,
        isActive: true,
      };

      const res = await api.post('/temple/festivals', payload);
      if (res.data?.success) {
        showSuccess(`Festival "${form.name}" saved! Synced with Devotee Mobile App & Calendar.`);
        setIsModalOpen(false);
        setForm({
          id: '',
          name: '',
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 3 * 86400000).toISOString().split('T')[0],
          type: 'Annual Brahmotsavam',
          location: 'Main Temple Sanctum & Prakaram',
          notes: '',
          bannerUrl: '',
          youtubeUrl: '',
          prevPhotoUrl: '',
          prevPhotoYear: '2025',
          prevPhotoCaption: 'Previous Year Rathotsavam Procession',
        });
        fetchFestivals();
      }
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to save festival');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (festId: string) => {
    if (!window.confirm('Delete this festival from temple calendar?')) return;
    try {
      await api.delete(`/temple/festivals/${festId}`);
      showSuccess('Festival removed.');
      fetchFestivals();
    } catch (err: any) {
      showError('Failed to remove festival');
    }
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Top Banner & Action */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-[#EDE2CF] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#49332C] flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-[#C69A45]" /> Temple Festivals Calendar & Archive
          </h2>
          <p className="text-xs text-[#49332C]/70 mt-0.5">
            Manage upcoming temple festivals, dates, and previous year photos/YouTube highlights shown in the Devotee Mobile App.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs shadow-xs cursor-pointer transition-all"
        >
          <Plus className="h-4 w-4 mr-1.5 text-[#C69A45]" /> Add Temple Festival
        </button>
      </div>

      {/* Main Grid: Interactive Calendar on Left (60%), Details & Media Archive on Right (40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Calendar View */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
          {/* Calendar Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-[#652D27]">
                {monthNames[month]} {year}
              </h3>
              <button
                onClick={todayMonth}
                className="text-[11px] font-bold px-2 py-0.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27] rounded cursor-pointer"
              >
                Today
              </button>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={prevMonth}
                className="p-1.5 rounded-lg border border-[#EDE2CF] hover:bg-[#FAF7EF] text-[#49332C] cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={nextMonth}
                className="p-1.5 rounded-lg border border-[#EDE2CF] hover:bg-[#FAF7EF] text-[#49332C] cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Weekday Labels */}
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold uppercase tracking-wider text-[#652D27]/80 pb-1 border-b border-[#EDE2CF]">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((d, index) => {
              if (!d.dayNumber) {
                return <div key={`blank_${index}`} className="h-16 rounded-lg bg-transparent" />;
              }
              const hasFestivals = festivalsByDate.get(d.dateString);
              const isToday =
                new Date().toISOString().split('T')[0] === d.dateString;

              return (
                <div
                  key={d.dateString}
                  onClick={() => {
                    if (hasFestivals && hasFestivals.length > 0) {
                      setSelectedFestival(hasFestivals[0]);
                    }
                  }}
                  className={`h-16 p-1 rounded-xl border flex flex-col justify-between transition-all ${
                    hasFestivals
                      ? 'bg-[#FAF7EF] border-[#652D27] shadow-xs cursor-pointer hover:ring-2 hover:ring-[#C69A45]/50'
                      : 'bg-white border-[#EDE2CF]/60'
                  } ${isToday ? 'ring-2 ring-emerald-500' : ''}`}
                >
                  <div className="flex justify-between items-center">
                    <span
                      className={`text-xs font-bold ${
                        isToday ? 'text-emerald-700' : hasFestivals ? 'text-[#652D27]' : 'text-[#49332C]/60'
                      }`}
                    >
                      {d.dayNumber}
                    </span>
                    {hasFestivals && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C69A45]" />
                    )}
                  </div>

                  {hasFestivals && (
                    <div className="text-[9px] font-bold text-[#652D27] truncate leading-tight bg-[#EDE2CF]/70 px-1 py-0.5 rounded">
                      {hasFestivals[0].name}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-4 text-[11px] text-[#49332C]/70 pt-2 border-t border-[#EDE2CF]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#652D27]" /> Festival Scheduled
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Current Date
            </span>
          </div>
        </div>

        {/* Selected Festival & Previous Year Multimedia Archive View */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
          {selectedFestival ? (
            <div className="space-y-4">
              {/* Festival Banner Image */}
              {selectedFestival.bannerUrl ? (
                <div className="relative h-44 rounded-xl overflow-hidden border border-[#EDE2CF]">
                  <img
                    src={selectedFestival.bannerUrl}
                    alt={selectedFestival.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#652D27] text-[#FAF7EF]">
                      {selectedFestival.type || 'Brahmotsavam'}
                    </span>
                    <h4 className="font-bold text-base mt-1 text-white">{selectedFestival.name}</h4>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF]">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#652D27] text-[#FAF7EF]">
                    {selectedFestival.type || 'Brahmotsavam'}
                  </span>
                  <h4 className="font-bold text-base mt-1 text-[#652D27]">{selectedFestival.name}</h4>
                </div>
              )}

              {/* Timing & Dates */}
              <div className="grid grid-cols-2 gap-2 text-xs bg-[#FAF7EF] p-3 rounded-xl border border-[#EDE2CF]">
                <div className="space-y-0.5">
                  <div className="text-[10px] text-[#49332C]/60 uppercase font-bold flex items-center gap-1">
                    <CalendarIcon className="w-3 h-3 text-[#C69A45]" /> Schedule Dates
                  </div>
                  <div className="font-bold text-[#652D27]">
                    {selectedFestival.startDate || selectedFestival.date}
                    {selectedFestival.endDate ? ` → ${selectedFestival.endDate}` : ''}
                  </div>
                </div>
                <div className="space-y-0.5">
                  <div className="text-[10px] text-[#49332C]/60 uppercase font-bold flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#C69A45]" /> Venue
                  </div>
                  <div className="font-bold text-[#49332C] truncate">
                    {selectedFestival.location || 'Temple Complex'}
                  </div>
                </div>
              </div>

              {/* Devotee Notes */}
              <div>
                <h5 className="text-[11px] font-bold text-[#652D27] uppercase tracking-wider mb-1 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-[#C69A45]" /> Festival Notes & Darshan Guidelines
                </h5>
                <p className="text-xs text-[#49332C]/85 bg-[#FAF7EF] p-3 rounded-xl border border-[#EDE2CF] leading-relaxed">
                  {selectedFestival.notes || selectedFestival.description || 'No special notes provided.'}
                </p>
              </div>

              {/* Previous Year Multimedia Archive (Photos & YouTube Video) */}
              <div>
                <h5 className="text-[11px] font-bold text-[#652D27] uppercase tracking-wider mb-2 flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-[#C69A45]" /> Previous Year Multimedia & Highlights
                </h5>
                <div className="space-y-2">
                  {selectedFestival.previousYearGallery && selectedFestival.previousYearGallery.length > 0 ? (
                    selectedFestival.previousYearGallery.map((media, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 p-2.5 rounded-xl border border-[#EDE2CF] bg-white hover:border-[#652D27] transition-all"
                      >
                        {media.mediaType === 'youtube' ? (
                          <div className="h-12 w-16 bg-red-100 rounded-lg flex items-center justify-center shrink-0 border border-red-200">
                            <YoutubeIcon className="w-6 h-6 text-red-600" />
                          </div>
                        ) : (
                          <img
                            src={media.url}
                            alt="Archive"
                            className="h-12 w-16 object-cover rounded-lg border border-[#EDE2CF] shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-bold text-[#49332C] truncate">{media.title}</div>
                          <div className="text-[11px] text-[#49332C]/65 truncate">{media.caption || 'Archive Highlight'}</div>
                        </div>
                        {media.url && (
                          <a
                            href={media.url}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1.5 text-[#652D27] hover:bg-[#FAF7EF] rounded cursor-pointer"
                            title="Open Link"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>
                    ))
                  ) : selectedFestival.youtubeUrl ? (
                    <div className="flex items-center gap-3 p-2.5 rounded-xl border border-[#EDE2CF] bg-white">
                      <div className="h-12 w-16 bg-red-100 rounded-lg flex items-center justify-center shrink-0 border border-red-200">
                        <YoutubeIcon className="w-6 h-6 text-red-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-[#49332C]">YouTube Video Darshan</div>
                        <div className="text-[11px] text-[#49332C]/65 truncate">{selectedFestival.youtubeUrl}</div>
                      </div>
                      <a
                        href={selectedFestival.youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 text-[#652D27] hover:bg-[#FAF7EF] rounded cursor-pointer"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  ) : (
                    <div className="text-xs text-[#49332C]/60 bg-[#FAF7EF] p-3 rounded-xl border border-dashed border-[#EDE2CF] text-center">
                      No previous year multimedia uploaded yet for this festival.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => handleDelete(selectedFestival.id)}
                  className="text-xs text-red-700 hover:text-red-900 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove from Calendar
                </button>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-2">
              <CalendarIcon className="w-10 h-10 text-[#C69A45]/60" />
              <h4 className="font-bold text-[#49332C] text-sm">Select or Add a Festival</h4>
              <p className="text-xs text-[#49332C]/60 max-w-xs">
                Click any scheduled festival on the calendar to view notes, guidelines, and previous year video archives.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add Festival Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2.5">
              <div>
                <h3 className="font-bold text-[#49332C] text-sm">Schedule Temple Festival & Upload Archive</h3>
                <p className="text-[11px] text-[#49332C]/70">
                  Adds to the interactive calendar and displays in the Devotee Mobile App with notes and media.
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-[#49332C]/60 hover:text-[#652D27]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveFestival} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Festival Name *</label>
                  <input
                    required
                    placeholder="e.g. Sri Brahmotsavam 2026"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Festival Type</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  >
                    <option value="Annual Brahmotsavam">Annual Brahmotsavam</option>
                    <option value="Vaikunta Ekadasi">Vaikunta Ekadasi</option>
                    <option value="Rathotsavam">Rathotsavam</option>
                    <option value="Deepotsav">Deepotsav</option>
                    <option value="Navratri Utsav">Navratri Utsav</option>
                    <option value="Special Kalyanotsavam">Special Kalyanotsavam</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Start Date *</label>
                  <input
                    required
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-bold cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">End Date</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-bold cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">
                  Festival Notes & Devotee Instructions *
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Notes, religious significance, darshan token instructions, and prasadam timings for devotees..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                />
              </div>

              {/* Cover Banner Image */}
              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">
                  Festival Banner Image (Cloudinary Optimized)
                </label>
                {form.bannerUrl ? (
                  <div className="flex items-center gap-3 bg-[#FAF7EF] p-2 rounded-lg border border-[#EDE2CF]">
                    <img src={form.bannerUrl} alt="Cover" className="h-10 w-16 object-cover rounded" />
                    <span className="text-[11px] text-emerald-800 font-bold flex-1">Banner Uploaded</span>
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, bannerUrl: '' }))}
                      className="text-red-700 text-xs font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center p-2.5 border border-dashed border-[#EDE2CF] rounded-lg bg-[#FAF7EF]/60 cursor-pointer hover:bg-[#FAF7EF]">
                    <UploadCloud className="w-4 h-4 text-[#C69A45] mr-1.5" />
                    <span className="text-[11px] font-bold text-[#49332C]">
                      {isUploading ? 'Compressing & Uploading...' : 'Upload Festival Banner Image'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleMediaUpload(e, 'bannerUrl')}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {/* Previous Year Multimedia Archive */}
              <div className="p-3 rounded-xl bg-[#FAF7EF] border border-[#EDE2CF] space-y-2.5">
                <div className="font-bold text-[11px] text-[#652D27] uppercase tracking-wider flex items-center gap-1.5">
                  <Video className="w-3.5 h-3.5 text-[#C69A45]" /> Previous Year Multimedia Archive
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[#49332C]/75 mb-0.5">Previous Year Photos</label>
                    {form.prevPhotoUrl ? (
                      <div className="text-[10px] text-emerald-800 font-bold">✓ Photo Uploaded</div>
                    ) : (
                      <label className="flex items-center justify-center p-2 border border-dashed border-[#EDE2CF] bg-white rounded-lg cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5 text-[#C69A45] mr-1" />
                        <span className="text-[10px] font-bold">Pick Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleMediaUpload(e, 'prevPhotoUrl')}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] text-[#49332C]/75 mb-0.5">YouTube Video Link</label>
                    <input
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={form.youtubeUrl}
                      onChange={(e) => setForm({ ...form, youtubeUrl: e.target.value })}
                      className="w-full p-2 border border-[#EDE2CF] rounded-lg bg-white text-[#49332C]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE2CF] rounded-lg text-[#49332C] hover:bg-[#FAF7EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A45]" />}
                  {isSubmitting ? 'Saving...' : 'Add to Calendar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
