import React, { useState, useEffect, useMemo, useCallback, useDeferredValue } from 'react';
import { Plus, Trash2, Database, AlertCircle, Loader2, X } from 'lucide-react';
import ConfirmationDialog from './ConfirmationDialog';
import Pagination from '../common/Pagination';
import ListToolbar from '../common/ListToolbar';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import api from '../../services/api';

export interface AdminColumn {
  key: string;
  label: string;
  type?: 'text' | 'boolean' | 'date';
}

export interface AdminModuleConfig {
  id: string;
  title: string;
  description: string;
  columns: AdminColumn[];
  endpoint: string;
  dataSelector?: string;
  canAdd?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

interface Props {
  config: AdminModuleConfig;
}

export default function AdminDataView({ config }: Props) {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newMessage, setNewMessage] = useState('');

  const loadModuleData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await api.get(config.endpoint);
      let rows = res.data?.data;
      if (config.dataSelector && rows && !Array.isArray(rows)) {
        rows = rows[config.dataSelector];
      }
      if (!Array.isArray(rows)) rows = [];

      const normalized = rows.map((r: any) => ({
        ...r,
        id: r._id || r.id,
        templeName: r.templeId?.name || r.templeName || '-',
        planName: r.planId?.name || r.planName || '-',
      }));
      setData(normalized);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Unable to load records from backend.');
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, [config.endpoint, config.dataSelector]);

  useEffect(() => {
    setSearchQuery('');
    setCurrentPage(1);
    loadModuleData();
  }, [loadModuleData]);

  useRealtimeSync(loadModuleData);

  const filteredData = useMemo(
    () => smartFilterAndSort(data, deferredSearch, (item) => config.columns.map((c) => item[c.key])),
    [data, deferredSearch, config.columns]
  );

  const paginatedData = useMemo(
    () => filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredData, currentPage, itemsPerPage]
  );

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(config.endpoint, {
        title: newTitle,
        message: newMessage,
        type: 'Info',
        targetRole: 'All',
      });
      setAddOpen(false);
      setNewTitle('');
      setNewMessage('');
      loadModuleData();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to add record');
    }
  };

  return (
    <div className="flex flex-col h-full animate-in fade-in duration-300 gap-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl px-4 py-3 shadow-xs">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#49332C]">{config.title}</h2>
          <p className="text-[#49332C]/70 text-xs">{config.description}</p>
        </div>

        {config.canAdd !== false && (
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center px-3.5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Add New
          </button>
        )}
      </div>

      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden flex-1 flex flex-col relative min-h-[340px]">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder={`Fuzzy search ${config.title.toLowerCase()}...`}
          onRefresh={loadModuleData}
          isLoading={isLoading}
          totalCount={data.length}
          filteredCount={filteredData.length}
        />

        {isLoading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12">
            <Loader2 className="h-6 w-6 text-[#652D27] animate-spin mb-2" />
            <p className="text-xs font-medium text-[#49332C]/70">Loading records...</p>
          </div>
        ) : error ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <AlertCircle className="h-6 w-6 text-[#652D27] mb-2" />
            <h3 className="text-sm font-bold text-[#49332C] mb-1">Unable to load records</h3>
            <p className="text-xs text-[#49332C]/70 max-w-sm">{error}</p>
            <button onClick={loadModuleData} className="mt-4 px-3 py-1.5 bg-[#652D27] text-[#FAF7EF] rounded-lg text-xs font-bold">
              Retry
            </button>
          </div>
        ) : filteredData.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <Database className="h-6 w-6 text-[#C69A45] mb-2" />
            <h3 className="text-sm font-bold text-[#49332C] mb-1">No Records Found</h3>
            <p className="text-xs text-[#49332C]/70">No entries stored for this module yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                  {config.columns.map((col) => (
                    <th key={col.key} className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase tracking-wider whitespace-nowrap">
                      {col.label}
                    </th>
                  ))}
                  {config.canDelete !== false && (
                    <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CF]/70">
                {paginatedData.map((item, index) => (
                  <tr key={item.id || index} className="hover:bg-[#FAF7EF]/70 transition-colors">
                    {config.columns.map((col) => (
                      <td key={col.key} className="px-4 py-2.5 text-xs text-[#49332C] whitespace-nowrap">
                        {col.type === 'date' && item[col.key]
                          ? new Date(item[col.key]).toLocaleString()
                          : col.type === 'boolean'
                          ? item[col.key]
                            ? 'Yes'
                            : 'No'
                          : String(item[col.key] ?? '—')}
                      </td>
                    ))}
                    {config.canDelete !== false && (
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={() => setDeleteId(item.id)} className="p-1 text-[#652D27] hover:bg-[#FAF7EF] rounded">
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!isLoading && !error && filteredData.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onPageSizeChange={setItemsPerPage}
          />
        )}
      </div>

      {addOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-md w-full p-5 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-[#49332C]">Create Entry</h3>
              <button onClick={() => setAddOpen(false)}><X className="h-4 w-4 text-[#49332C]" /></button>
            </div>
            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <input required placeholder="Title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <textarea required rows={3} placeholder="Content / Message" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} className="w-full p-2.5 border border-[#EDE2CF] rounded-lg" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 border border-[#EDE2CF] rounded-lg">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-[#652D27] text-[#FAF7EF] rounded-lg font-bold">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationDialog
        isOpen={!!deleteId}
        title="Delete Record"
        message="Remove this record from view?"
        confirmText="Delete"
        onConfirm={() => {
          setData((prev) => prev.filter((item) => item.id !== deleteId));
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
