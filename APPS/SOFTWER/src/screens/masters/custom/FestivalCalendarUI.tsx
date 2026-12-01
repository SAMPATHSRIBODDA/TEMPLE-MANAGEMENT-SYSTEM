import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Star, MapPin, Save, X, UploadCloud, Image as ImageIcon, Loader2 } from 'lucide-react';
import api from '../../../services/api';
import { getOptimizedImageUrl } from '../../../utils/imageOptimizer';

export default function FestivalCalendarUI() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [festivals, setFestivals] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [newFest, setNewFest] = useState({
    name: '',
    date: '',
    duration: '',
    type: 'Annual Brahmotsavam',
    location: '',
    expectedCrowd: '',
    imageUrl: '',
    description: '',
    notes: '',
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

  const loadFestivals = async () => {
    try {
      const res = await api.get('/temple/core-data');
      if (res.data?.success && res.data.data?.festivals) {
        setFestivals(res.data.data.festivals);
      }
    } catch (err) {
      console.error('Failed to load festivals:', err);
    }
  };

  useEffect(() => {
    loadFestivals();
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.data?.url) {
        const optimized = getOptimizedImageUrl(res.data.data.url, 800);
        setNewFest((prev) => ({ ...prev, imageUrl: optimized }));
      }
    } catch (err: any) {
      console.error('Upload failed:', err);
      alert(err.response?.data?.message || 'Image upload failed. Local fallback applied.');
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const fd = new FormData();
      fd.append('festivals', JSON.stringify(festivals));

      const res = await api.post('/temple/core-data', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success) {
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      } else {
        alert("Failed to save: " + res.data?.message);
      }
    } catch (e: any) {
      console.error(e);
      alert(e.response?.data?.message || "Error saving festivals");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddFest = () => {
    if (!newFest.name.trim() || !newFest.date) {
      alert('Please provide a festival name and date.');
      return;
    }
    const fest = {
      id: `fest_${Date.now()}`,
      ...newFest,
      startDate: newFest.date,
    };
    setFestivals([...festivals, fest]);
    setIsModalOpen(false);
    setNewFest({
      name: '',
      date: '',
      duration: '',
      type: 'Annual Brahmotsavam',
      location: '',
      expectedCrowd: '',
      imageUrl: '',
      description: '',
      notes: '',
    });
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentYear, currentMonth + 1, 1));
  };

  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrentDate(new Date(parseInt(e.target.value), currentMonth, 1));
  };

  const renderCalendar = () => {
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDay = new Date(currentYear, currentMonth, 1).getDay();

    return (
      <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm p-8 flex flex-col">
        {/* Simple Calendar Grid Header */}
        <div className="grid grid-cols-7 gap-4 mb-4 text-center font-bold text-gray-400 text-sm uppercase tracking-wider">
          <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
        </div>
        
        {/* Calendar Body */}
        <div className="flex-1 grid grid-cols-7 gap-4">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="p-3"></div>
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const dayFestivals = festivals.filter(f => f.date === dateStr || f.startDate === dateStr);
            const hasFest = dayFestivals.length > 0;

            return (
              <div 
                key={i} 
                className={`border border-gray-100 dark:border-gray-700 rounded-xl p-3 flex flex-col transition-colors min-h-[80px] ${
                  hasFest ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800' : 'hover:bg-gray-50 dark:hover:bg-gray-750'
                }`}
              >
                <span className={`text-sm font-bold ${hasFest ? 'text-orange-600 dark:text-orange-400' : 'text-gray-700 dark:text-gray-300'}`}>
                  {dayNum}
                </span>
                {dayFestivals.map(fest => (
                  <div key={fest.id} className="mt-1 bg-orange-100 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800 rounded px-1.5 py-0.5 text-[11px] font-bold text-orange-800 dark:text-orange-200 truncate">
                    {fest.name}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="p-8 h-full flex flex-col bg-[#FAF7EF] dark:bg-gray-900">
      {/* Top Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h2 className="text-3xl font-extrabold text-[#652D27] dark:text-white flex items-center">
            <CalendarIcon className="w-8 h-8 mr-3 text-[#C69A45]" />
            Temple Festival Calendar & Utsavams
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Schedule sacred annual utsavams, Brahmotsavams, and upload festival banner images for devotee mobile app.
          </p>
        </div>

        <div className="flex gap-4">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl shadow-sm transition-all"
          >
            <Plus className="w-5 h-5 mr-1.5 text-[#C69A45]" /> Add Festival
          </button>
          
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center px-5 py-2 bg-[#C69A45] hover:bg-[#B38734] text-[#FAF7EF] font-bold rounded-xl shadow-sm transition-all disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSaving ? 'Saving...' : 'Save Calendar'}
          </button>
        </div>
      </div>

      {showSuccess && (
        <div className="mb-4 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl flex items-center">
          <Star className="w-5 h-5 mr-2 text-green-500 fill-green-500" />
          Festivals and celebration posters successfully saved & synchronized with Devotee Mobile App!
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex gap-8 overflow-hidden">
        {/* Left Side: Calendar View */}
        <div className="flex-1 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-3">
              <span className="text-xl font-bold text-gray-800 dark:text-gray-100">
                {monthNames[currentMonth]}
              </span>
              <select 
                value={currentYear} 
                onChange={handleYearChange}
                className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 font-bold rounded-lg px-3 py-1 outline-none"
              >
                {Array.from({ length: 10 }).map((_, i) => {
                  const yr = new Date().getFullYear() - 2 + i;
                  return <option key={yr} value={yr}>{yr}</option>;
                })}
              </select>
            </div>
            <div className="flex gap-2">
              <button onClick={prevMonth} className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-white dark:hover:bg-gray-700 bg-white dark:bg-gray-800">
                <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
              <button onClick={nextMonth} className="p-2 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-white dark:hover:bg-gray-700 bg-white dark:bg-gray-800">
                <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            </div>
          </div>

          {renderCalendar()}
        </div>

        {/* Right Side: Upcoming Events List with Festival Images */}
        <div className="w-96 bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-sm overflow-y-auto p-6">
          <h3 className="font-bold text-gray-900 dark:text-white mb-6 uppercase tracking-wider text-sm flex items-center justify-between">
            <span className="flex items-center">
              <Star className="w-4 h-4 mr-2 text-[#C69A45]" /> All Festivals ({festivals.length})
            </span>
          </h3>

          <div className="space-y-4">
            {festivals.map((fest) => (
              <div key={fest.id} className="bg-gray-50 dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-sm hover:border-orange-300 transition-colors group relative overflow-hidden">
                <button 
                  onClick={() => setFestivals(festivals.filter((f) => f.id !== fest.id))}
                  className="absolute top-3 right-3 p-1.5 text-gray-400 hover:text-red-500 bg-white/90 dark:bg-gray-800/90 rounded-md shadow z-10"
                  title="Remove festival"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Festival Poster Thumbnail */}
                {fest.imageUrl ? (
                  <div className="w-full h-28 rounded-lg overflow-hidden mb-3 bg-gray-200">
                    <img 
                      src={getOptimizedImageUrl(fest.imageUrl, 400)} 
                      alt={fest.name} 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                ) : (
                  <div className="w-full h-16 rounded-lg mb-3 bg-[#FAF7EF] dark:bg-gray-800 border border-dashed border-[#C69A45]/40 flex items-center justify-center text-xs text-[#C69A45] font-semibold">
                    <ImageIcon className="w-4 h-4 mr-1.5" /> No Poster Uploaded
                  </div>
                )}

                <div className="flex justify-between items-start mb-1 pr-6">
                  <h4 className="font-bold text-gray-900 dark:text-white text-base group-hover:text-orange-600 transition-colors">
                    {fest.name}
                  </h4>
                </div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center text-xs text-gray-500">
                    <CalendarIcon className="w-3.5 h-3.5 mr-1 opacity-70" /> {fest.date}
                  </div>
                  <span className="px-2 py-0.5 bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 rounded text-[11px] font-bold">
                    {fest.type || fest.duration || 'Festival'}
                  </span>
                </div>

                {fest.description ? (
                  <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2 mb-3">
                    {fest.description}
                  </p>
                ) : null}
                
                <div className="pt-3 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                  {fest.location && (
                    <div className="flex items-center">
                      <MapPin className="w-3.5 h-3.5 mr-1.5 text-gray-400" /> {fest.location}
                    </div>
                  )}
                  {fest.expectedCrowd && (
                    <div className="flex items-center font-medium">
                      <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span> Expected Crowd: {fest.expectedCrowd}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {festivals.length === 0 && (
              <p className="text-gray-500 italic text-center mt-10">No festivals scheduled yet. Click 'Add Festival' to schedule.</p>
            )}
          </div>
        </div>
      </div>

      {/* Add Festival Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl w-full max-w-lg p-6 shadow-xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100 dark:border-gray-700">
              <h3 className="text-xl font-bold text-[#652D27] dark:text-white flex items-center">
                <Star className="w-5 h-5 mr-2 text-[#C69A45]" /> Add Festival / Utsavam
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              {/* Festival Poster Upload */}
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Festival Image / Celebration Poster
                </label>
                <div className="flex items-center gap-4">
                  {newFest.imageUrl ? (
                    <div className="relative w-24 h-20 rounded-lg overflow-hidden border border-gray-300 bg-gray-100">
                      <img src={newFest.imageUrl} alt="Festival Poster" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setNewFest((p) => ({ ...p, imageUrl: '' }))}
                        className="absolute top-1 right-1 bg-red-600 text-white rounded p-0.5 hover:bg-red-700"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ) : null}
                  <label className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-[#C69A45]/40 hover:border-[#C69A45] rounded-xl p-4 cursor-pointer bg-[#FAF7EF]/50 hover:bg-[#FAF7EF] transition-all">
                    {isUploadingImage ? (
                      <div className="flex items-center text-xs font-bold text-[#652D27]">
                        <Loader2 className="w-5 h-5 mr-2 animate-spin text-[#C69A45]" />
                        Optimizing & Uploading...
                      </div>
                    ) : (
                      <>
                        <UploadCloud className="w-6 h-6 text-[#C69A45] mb-1" />
                        <span className="text-xs font-bold text-[#49332C]">Click to upload poster image</span>
                        <span className="text-[10px] text-gray-500">Auto-compressed via Cloudinary for mobile speed</span>
                      </>
                    )}
                    <input type="file" accept="image/*" onChange={handleImageUpload} disabled={isUploadingImage} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Festival Name *</label>
                <input 
                  type="text" 
                  value={newFest.name} 
                  onChange={e => setNewFest({...newFest, name: e.target.value})} 
                  placeholder="e.g. Sri Vaikuntha Ekadashi & Brahmotsavam"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Date *</label>
                  <input 
                    type="date" 
                    value={newFest.date} 
                    onChange={e => setNewFest({...newFest, date: e.target.value})} 
                    className="w-full px-3 py-2 border rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Duration</label>
                  <input 
                    type="text" 
                    value={newFest.duration} 
                    onChange={e => setNewFest({...newFest, duration: e.target.value})} 
                    placeholder="e.g. 9 Days Grand Celebration"
                    className="w-full px-3 py-2 border rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Type / Category</label>
                  <select 
                    value={newFest.type} 
                    onChange={e => setNewFest({...newFest, type: e.target.value})}
                    className="w-full px-3 py-2 border rounded-xl bg-white text-sm"
                  >
                    <option value="Annual Brahmotsavam">Annual Brahmotsavam</option>
                    <option value="Major Festival">Major Festival</option>
                    <option value="Special Utsavam">Special Utsavam</option>
                    <option value="Rathotsavam">Rathotsavam</option>
                    <option value="Monthly Ritual">Monthly Ritual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Expected Crowd</label>
                  <input 
                    type="text" 
                    value={newFest.expectedCrowd} 
                    onChange={e => setNewFest({...newFest, expectedCrowd: e.target.value})} 
                    placeholder="e.g. 100,000+ Devotees"
                    className="w-full px-3 py-2 border rounded-xl text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Location / Mandapam</label>
                <input 
                  type="text" 
                  value={newFest.location} 
                  onChange={e => setNewFest({...newFest, location: e.target.value})} 
                  placeholder="e.g. Main Sannidhi & Temple Mada Streets"
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Spiritual Description & Agamic Significance</label>
                <textarea 
                  rows={2}
                  value={newFest.description} 
                  onChange={e => setNewFest({...newFest, description: e.target.value})} 
                  placeholder="Brief explanation shown on devotee mobile dashboard..."
                  className="w-full px-3 py-2 border rounded-xl text-sm"
                />
              </div>
            </div>

            <div className="flex gap-4 mt-6 pt-4 border-t border-gray-100 dark:border-gray-700">
              <button 
                type="button"
                onClick={() => setIsModalOpen(false)} 
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 text-sm"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleAddFest} 
                className="flex-1 px-4 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] font-bold rounded-xl text-sm shadow"
              >
                Add Festival to Calendar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
