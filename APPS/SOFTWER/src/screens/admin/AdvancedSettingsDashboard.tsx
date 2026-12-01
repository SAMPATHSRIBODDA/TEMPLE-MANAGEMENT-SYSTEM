import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { Image, Megaphone, Calendar as Cal, Shield } from 'lucide-react';
import BannersManager from './BannersManager';
import AnnouncementsBroadcastManager from './AnnouncementsBroadcastManager';
import FestivalsCalendarManager from './FestivalsCalendarManager';
import StaffAuditLogsViewer from './StaffAuditLogsViewer';

export default function AdvancedSettingsDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeModule = searchParams.get('tab') || 'banners';
  const setActiveModule = (tab: string) => setSearchParams({ tab });

  // 4 Essential Temple Admin Modules
  const tabs = [
    { id: 'banners', name: 'Banners', icon: Image },
    { id: 'announcements', name: 'Announcements', icon: Megaphone },
    { id: 'festivals', name: 'Festivals', icon: Cal },
    { id: 'audit', name: 'Audit Logs', icon: Shield },
  ];

  const renderContent = () => {
    switch (activeModule) {
      case 'banners':
        return <BannersManager />;
      case 'announcements':
        return <AnnouncementsBroadcastManager />;
      case 'festivals':
        return <FestivalsCalendarManager />;
      case 'audit':
        return <StaffAuditLogsViewer />;
      default:
        return <BannersManager />;
    }
  };

  return (
    <div className="flex flex-col h-full gap-4 animate-in fade-in duration-300 pb-10">
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl px-5 pt-4 pb-0 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
          <div>
            <h2 className="text-xl font-bold text-[#49332C]">Advanced Temple Administration</h2>
            <p className="text-xs text-[#49332C]/70">
              Manage festival banners, broadcast announcements to mobile & web, festivals calendar, and staff login audits.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
            Temple Admin Console
          </span>
        </div>

        {/* 4 Focused Tabs */}
        <div className="flex overflow-x-auto hide-scrollbar space-x-2 border-b border-[#EDE2CF]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveModule(tab.id)}
                className={`flex items-center px-4 py-3 text-xs font-bold border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-[#652D27] text-[#652D27] bg-[#FAF7EF]/60 rounded-t-lg'
                    : 'border-transparent text-[#49332C]/70 hover:text-[#652D27] hover:bg-[#FAF7EF]/30'
                }`}
              >
                <Icon className={`w-4 h-4 mr-2 ${isActive ? 'text-[#C69A45]' : 'text-[#49332C]/50'}`} />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl shadow-xs overflow-hidden flex flex-col min-h-0">
        {renderContent()}
      </div>
    </div>
  );
}
