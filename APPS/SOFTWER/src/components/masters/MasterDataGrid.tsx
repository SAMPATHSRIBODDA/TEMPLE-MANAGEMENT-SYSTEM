import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import { useMasterDataStore } from '../../store/masterDataStore';
import Pagination from '../common/Pagination';
import ListToolbar from '../common/ListToolbar';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export interface FieldSchema {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'time';
  options?: string[];
  required?: boolean;
}

export interface MasterConfig {
  id: string;
  title: string;
  description: string;
  fields: FieldSchema[];
  initialData: any[];
}

interface Props {
  config: MasterConfig;
}

export default function MasterDataGrid({ config }: Props) {
  const { data: globalData, updateData } = useMasterDataStore();
  
  // Use global data if it exists for this config, otherwise fallback to initialData
  const activeData = globalData[config.id] || config.initialData;

  const [data, setData] = useState<any[]>(activeData);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formData, setFormData] = useState<any>({});
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const reloadData = useCallback(() => {
    setData(globalData[config.id] || config.initialData);
  }, [config.id, config.initialData, globalData]);

  // Reset data when config changes (switching modules)
  useEffect(() => {
    reloadData();
    setSearchQuery('');
    setCurrentPage(1);
  }, [reloadData]);

  useRealtimeSync(reloadData);

  // Sync local state changes to global store
  const syncToGlobal = (newData: any[]) => {
    setData(newData);
    updateData(config.id, newData);
  };

  const filteredData = useMemo(
    () => smartFilterAndSort(data, deferredQuery, (item) => config.fields.map((f) => item[f.key])),
    [data, deferredQuery, config.fields]
  );

  const paginatedData = useMemo(
    () => filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredData, currentPage, itemsPerPage]
  );

  const handleAdd = () => {
    setEditingItem(null);
    const initialForm: any = {};
    config.fields.forEach(f => {
      if (f.type === 'boolean') initialForm[f.key] = true;
      else if (f.type === 'number') initialForm[f.key] = 0;
      else initialForm[f.key] = '';
    });
    setFormData(initialForm);
    setIsModalOpen(true);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string | number) => {
    if (window.confirm('Are you sure you want to delete this record?')) {
      syncToGlobal(data.filter(item => item.id !== id));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingItem) {
      syncToGlobal(data.map(item => item.id === editingItem.id ? { ...formData, id: editingItem.id } : item));
    } else {
      syncToGlobal([...data, { ...formData, id: Date.now().toString() }]);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300 gap-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-xl px-4 py-3 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#49332C] dark:text-[#FAF7EF]">{config.title}</h2>
          <p className="text-[#49332C]/70 dark:text-[#FAF7EF]/70 text-xs">{config.description}</p>
        </div>
        
        <button 
          onClick={handleAdd}
          className="flex items-center px-3.5 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg hover:bg-[#49332C] transition-colors text-xs font-bold shadow-xs whitespace-nowrap cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Add New
        </button>
      </div>

      <div className="flex-1 bg-[#FFFFFF] dark:bg-[#361E1A] border border-[#EDE2CF] dark:border-[#C69A45]/30 rounded-xl shadow-xs flex flex-col min-h-0 overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder={`Fuzzy search ${config.title.toLowerCase()}...`}
          onRefresh={reloadData}
          totalCount={data.length}
          filteredCount={filteredData.length}
        />

        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-xs whitespace-nowrap min-w-max">
            <thead className="bg-[#FAF7EF] dark:bg-[#2B1815] sticky top-0 z-10 text-[#652D27] dark:text-[#C69A45] font-bold">
              <tr>
                {config.fields.map(field => (
                  <th key={field.key} className="px-4 py-2.5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 uppercase tracking-wider text-[11px]">{field.label}</th>
                ))}
                <th className="px-4 py-2.5 border-b border-[#EDE2CF] dark:border-[#C69A45]/25 text-right uppercase tracking-wider text-[11px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70 dark:divide-[#C69A45]/20">
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={config.fields.length + 1} className="px-4 py-10 text-center text-[#49332C]/60">
                    No records found.
                  </td>
                </tr>
              ) : (
                paginatedData.map(item => (
                  <tr key={item.id} className="hover:bg-[#FAF7EF]/70 dark:hover:bg-[#2B1815]/50 transition-colors">
                    {config.fields.map(field => (
                      <td key={field.key} className="px-4 py-2.5 text-[#49332C] dark:text-[#FAF7EF]">
                        {field.type === 'boolean' ? (
                          item[field.key] ? (
                            <span className="px-2 py-0.5 bg-[#EDE2CF] text-[#652D27] rounded-full text-[11px] font-bold">Active</span>
                          ) : (
                            <span className="px-2 py-0.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C]/70 rounded-full text-[11px] font-medium">Inactive</span>
                          )
                        ) : (
                          item[field.key]
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => handleEdit(item)} className="p-1.5 text-[#C69A45] hover:text-[#652D27] hover:bg-[#FAF7EF] rounded-lg mr-1 transition-colors">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(item.id)} className="p-1.5 text-[#652D27] hover:bg-[#FAF7EF] rounded-lg transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        <Pagination 
          currentPage={currentPage}
          totalItems={filteredData.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-900 rounded-2xl w-full max-w-md shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col max-h-[90vh]">
            <div className="p-5 border-b border-gray-100 dark:border-gray-800 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingItem ? 'Edit Record' : 'Add New Record'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex flex-col overflow-hidden">
              <div className="p-5 overflow-y-auto space-y-4 flex-1">
                {config.fields.map(field => (
                  <div key={field.key}>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {field.label} {field.required && <span className="text-red-500">*</span>}
                    </label>
                    
                    {field.type === 'boolean' ? (
                      <div className="flex items-center mt-2">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            className="sr-only peer" 
                            checked={!!formData[field.key]}
                            onChange={(e) => setFormData({...formData, [field.key]: e.target.checked})}
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 dark:peer-focus:ring-orange-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-orange-600"></div>
                          <span className="ml-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                            {formData[field.key] ? 'Active' : 'Inactive'}
                          </span>
                        </label>
                      </div>
                    ) : field.type === 'select' ? (
                      <select
                        required={field.required}
                        value={formData[field.key] || ''}
                        onChange={(e) => setFormData({...formData, [field.key]: e.target.value})}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-4 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                      >
                        <option value="">Select...</option>
                        {field.options?.map(opt => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={field.type === 'number' ? 'number' : field.type === 'time' ? 'time' : 'text'}
                        required={field.required}
                        value={formData[field.key] || ''}
                        onChange={(e) => setFormData({...formData, [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value})}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-4 py-2 focus:ring-2 focus:ring-orange-500 outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
              
              <div className="p-5 border-t border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 flex justify-end gap-3 mt-auto">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 font-medium text-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium text-sm transition-colors shadow-sm"
                >
                  {editingItem ? 'Save Changes' : 'Add Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
