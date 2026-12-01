import React, { useState } from 'react';
import MasterDataGrid from '../../components/masters/MasterDataGrid';
import TempleInfoSettings from './custom/TempleInfoSettings';
import TempleTimingsUI from './custom/TempleTimingsUI';
import FestivalCalendarUI from './custom/FestivalCalendarUI';
import PoojaSettingsUI from './custom/PoojaSettingsUI';
import { 
  templeInfoConfig, templeTimingsConfig, festivalCalendarConfig,
  poojaCategoriesConfig, monthlyPoojaPlansConfig, donationCategoriesConfig,
  donationSchemesConfig,
  receiptSettingsConfig, printerSettingsConfig, qrSettingsConfig, paymentSettingsConfig
} from './masterConfigs';

import { useSearchParams } from 'react-router-dom';

const modules = [
  { group: 'Core Data', configs: [templeInfoConfig, templeTimingsConfig, festivalCalendarConfig] },
  { group: 'Poojas', configs: [poojaCategoriesConfig, monthlyPoojaPlansConfig] },
  { group: 'Donations', configs: [donationCategoriesConfig, donationSchemesConfig] },
  { group: 'Settings', configs: [receiptSettingsConfig, printerSettingsConfig, qrSettingsConfig, paymentSettingsConfig] }
];

export default function MastersDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || modules[0].group;
  const setActiveTab = (tab: string) => setSearchParams({ tab });
  const activeTabConfigs = modules.find(t => t.group === activeTab)?.configs || modules[0].configs;
  const [activeConfig, setActiveConfig] = useState(activeTabConfigs[0]);

  // Keep activeConfig in sync with tab changes
  React.useEffect(() => {
    if (!activeTabConfigs.some(c => c?.id === activeConfig?.id)) {
      setActiveConfig(activeTabConfigs[0]);
    }
  }, [activeTab, activeTabConfigs]);

  const currentConfig = activeConfig || activeTabConfigs[0] || modules[0].configs[0];

  return (
    <div className="flex h-full flex-col gap-6 animate-in fade-in duration-500">
      
      <div className="bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-2xl p-5 shadow-sm">
        <h2 className="text-xl font-bold text-[#49332C] dark:text-[#FAF7EF] mb-3">Master Data</h2>
        
        <div className="flex flex-wrap gap-2 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 pb-3">
          {modules.map((group) => {
            const isActive = activeTab === group.group;
            return (
              <button
                key={group.group}
                onClick={() => {
                  setActiveTab(group.group);
                  setActiveConfig(group.configs[0]);
                }}
                className={`px-4 py-2 text-sm font-bold rounded-xl border transition-all whitespace-nowrap ${
                  isActive 
                    ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm' 
                    : 'bg-[#FAF7EF] text-[#49332C] border-[#EDE2CF] hover:border-[#C69A45]'
                }`}
              >
                {group.group}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 mt-4">
          {activeTabConfigs.map(config => (
            <button
              key={config.id}
              onClick={() => setActiveConfig(config)}
              className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                currentConfig?.id === config.id 
                  ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300' 
                  : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
              }`}
            >
              {config.title}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm flex flex-col overflow-hidden min-h-0">
        {currentConfig?.id === 'temple-info' ? (
          <TempleInfoSettings />
        ) : currentConfig?.id === 'temple-timings' ? (
          <TempleTimingsUI />
        ) : currentConfig?.id === 'festival-calendar' ? (
          <FestivalCalendarUI />
        ) : currentConfig?.id === 'pooja-categories' || currentConfig?.id === 'monthly-pooja-plans' ? (
          <PoojaSettingsUI />
        ) : (
          <MasterDataGrid config={currentConfig} />
        )}
      </div>
      
    </div>
  );
}
