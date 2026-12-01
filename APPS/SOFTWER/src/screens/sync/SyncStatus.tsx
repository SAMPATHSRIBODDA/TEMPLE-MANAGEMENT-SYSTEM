import React, { useState, useMemo, useDeferredValue, useCallback } from 'react';
import { useSyncStore } from '../../store/syncStore';
import { RefreshCw, CheckCircle, Clock, ServerCrash } from 'lucide-react';
import LoadingScreen from '../../components/common/LoadingScreen';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';

export default function SyncStatus() {
  const { queue, isSyncing, processQueue, clearQueue } = useSyncStore();
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);

  const triggerSyncRefresh = useCallback(() => {
    if (queue.length > 0 && !isSyncing) {
      processQueue();
    }
  }, [queue.length, isSyncing, processQueue]);

  useRealtimeSync(triggerSyncRefresh, ['sync']);

  const pendingCount = queue.filter((q) => q.status === 'PENDING').length;
  const failedCount = queue.filter((q) => q.status === 'FAILED').length;

  const filteredQueue = useMemo(
    () => smartFilterAndSort(queue, deferredSearch, (q) => [q.id, q.type, q.status, q.error]),
    [queue, deferredSearch]
  );

  const paginatedQueue = useMemo(
    () => filteredQueue.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredQueue, currentPage, itemsPerPage]
  );

  return (
    <div className="max-w-6xl mx-auto animate-in fade-in duration-300 space-y-4">
      {isSyncing && <LoadingScreen message="Synchronizing with cloud..." />}

      <div className="flex flex-wrap justify-between items-center gap-3 bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl p-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-[#49332C]">Offline Sync Queue</h2>
          <p className="text-xs text-[#49332C]/70">Manage queued transactions synced with Socket & MongoDB.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={clearQueue}
            disabled={queue.length === 0}
            className="px-3 py-1.5 bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C] rounded-lg text-xs font-bold hover:border-[#C69A45] disabled:opacity-50"
          >
            Clear Queue
          </button>
          <button
            onClick={processQueue}
            disabled={queue.length === 0 || isSyncing}
            className="flex items-center px-3.5 py-1.5 bg-[#652D27] text-[#FAF7EF] rounded-lg text-xs font-bold hover:bg-[#49332C] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 text-[#C69A45] ${isSyncing ? 'animate-spin' : ''}`} />
            Force Sync Now
          </button>
        </div>
      </div>

      {/* Summary Math */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE2CF] border-t-2 border-t-[#C69A45] flex items-center gap-3">
          <div className="h-9 w-9 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg flex items-center justify-center">
            <Clock className="h-4 w-4 text-[#652D27]" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#49332C]/70">Pending Syncs</p>
            <h3 className="text-lg font-black text-[#49332C]">{pendingCount}</h3>
          </div>
        </div>
        <div className="bg-[#FFFFFF] p-4 rounded-xl border border-[#EDE2CF] border-t-2 border-t-[#C69A45] flex items-center gap-3">
          <div className="h-9 w-9 bg-[#FAF7EF] border border-[#EDE2CF] rounded-lg flex items-center justify-center">
            <ServerCrash className="h-4 w-4 text-[#652D27]" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#49332C]/70">Failed Syncs</p>
            <h3 className="text-lg font-black text-[#49332C]">{failedCount}</h3>
          </div>
        </div>
        <div className="bg-[#652D27] text-[#FAF7EF] p-4 rounded-xl border border-[#C69A45]/45 flex items-center gap-3">
          <div className="h-9 w-9 bg-[#FAF7EF] rounded-lg flex items-center justify-center">
            <CheckCircle className="h-4 w-4 text-[#652D27]" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase text-[#C69A45]">System Status</p>
            <h3 className="text-sm font-bold">Online & Synced</h3>
          </div>
        </div>
      </div>

      {/* Queue Table */}
      <div className="bg-[#FFFFFF] rounded-xl shadow-xs border border-[#EDE2CF] overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Fuzzy search job ID, type, status..."
          onRefresh={processQueue}
          isLoading={isSyncing}
          totalCount={queue.length}
          filteredCount={filteredQueue.length}
        />

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#EDE2CF] text-xs">
            <thead className="bg-[#FAF7EF]">
              <tr>
                {['Job ID', 'Type', 'Created At', 'Status'].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-[11px] font-bold text-[#652D27] uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {paginatedQueue.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-[#49332C]/65">
                    <RefreshCw className="h-7 w-7 mx-auto text-[#C69A45]/50 mb-2" />
                    <p className="font-bold text-[#49332C]">Queue is empty</p>
                    <p className="text-[11px]">All transactions are synced with the server.</p>
                  </td>
                </tr>
              ) : (
                paginatedQueue.map((job) => (
                  <tr key={job.id} className="hover:bg-[#FAF7EF]/70">
                    <td className="px-4 py-2.5 whitespace-nowrap font-mono font-bold text-[#652D27]">{job.id}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap font-bold text-[#49332C]">
                      {job.type.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-[#49332C]/75">
                      {new Date(job.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 inline-flex text-[11px] font-bold rounded-full bg-[#EDE2CF] text-[#652D27]" title={job.error}>
                        {job.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={filteredQueue.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>
    </div>
  );
}
