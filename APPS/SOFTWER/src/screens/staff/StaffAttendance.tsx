import React, { useState, useEffect, useMemo, useDeferredValue, useCallback } from 'react';
import {
  Clock,
  Calendar,
  Plus,
  X,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Users,
  ShieldCheck,
  Building2,
  Search,
  Filter,
  Check,
  Coffee,
  Plane,
  Loader2,
} from 'lucide-react';
import ListToolbar from '../../components/common/ListToolbar';
import Pagination from '../../components/common/Pagination';
import { smartFilterAndSort } from '../../utils/smartSearch';
import { useRealtimeSync } from '../../hooks/useRealtimeSync';
import { useAuthStore } from '../../store/authStore';
import { useToast } from '../../components/common/ToastContext';
import api from '../../services/api';

type AttendanceStatus = 'present' | 'half_day' | 'absent' | 'leave';

interface WorkerEmployee {
  _id: string;
  firstName: string;
  lastName: string;
  employeeCode?: string;
  designation?: string;
  department?: string;
  contactDetails?: { phone?: string; email?: string };
  status?: string;
}

interface AttendanceRecord {
  _id: string;
  employeeId: WorkerEmployee | string;
  date: string;
  status: AttendanceStatus;
  checkInTime?: string;
  checkOutTime?: string;
  remarks?: string;
}

export default function StaffAttendance() {
  const { user } = useAuthStore();
  const { showSuccess, showError } = useToast();

  const isAccountant = user?.role === 'Accountant' || user?.backendRole === 'Accountant';
  const isAdmin = user?.role === 'Admin' || user?.backendRole === 'Temple Admin' || user?.backendRole === 'Super Admin';

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [staffList, setStaffList] = useState<WorkerEmployee[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<'All' | AttendanceStatus | 'unmarked'>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearch = useDeferredValue(searchQuery);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Modal: Detail Shift Mark
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<{ employeeId: string; status: AttendanceStatus; remarks: string }>({
    employeeId: '',
    status: 'present',
    remarks: 'Regular Temple Shift',
  });

  // Modal: Add New Temple Worker / Personnel
  const [workerModalOpen, setWorkerModalOpen] = useState(false);
  const [isSubmittingWorker, setIsSubmittingWorker] = useState(false);
  const [workerForm, setWorkerForm] = useState({
    firstName: '',
    lastName: '',
    designation: 'Priest / Archaka',
    department: 'Rituals & Sevas',
    phone: '',
    baseSalary: 12000,
  });

  const fetchAttendance = useCallback(async () => {
    setIsLoading(true);
    try {
      const [attRes, stfRes] = await Promise.all([
        api.get('/staff/attendance', { params: { date } }),
        api.get('/staff', { params: { limit: 300 } }),
      ]);
      if (attRes.data?.success && Array.isArray(attRes.data.data)) {
        setRecords(attRes.data.data);
      }
      if (stfRes.data?.success && Array.isArray(stfRes.data.data)) {
        setStaffList(stfRes.data.data);
      }
    } catch (err: any) {
      console.error('Failed to fetch attendance roster:', err);
    } finally {
      setIsLoading(false);
    }
  }, [date]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  useRealtimeSync(fetchAttendance, ['staff', 'shifts']);

  // Map employee ID to today's record
  const recordsByEmpId = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    records.forEach((r) => {
      const empId = typeof r.employeeId === 'object' ? r.employeeId?._id : r.employeeId;
      if (empId) map.set(empId, r);
    });
    return map;
  }, [records]);

  // Combined Roster: every active staff member + their status for selected date
  const rosterItems = useMemo(() => {
    return staffList.map((emp) => {
      const rec = recordsByEmpId.get(emp._id);
      return {
        employee: emp,
        attendanceId: rec?._id,
        status: (rec?.status || 'unmarked') as AttendanceStatus | 'unmarked',
        checkInTime: rec?.checkInTime,
        remarks: rec?.remarks,
      };
    });
  }, [staffList, recordsByEmpId]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    staffList.forEach((e) => {
      if (e.department) set.add(e.department);
    });
    return ['All', ...Array.from(set)];
  }, [staffList]);

  // Filter and fuzzy search
  const filteredRoster = useMemo(() => {
    let list = rosterItems;
    if (statusFilter !== 'All') {
      list = list.filter((item) => item.status === statusFilter);
    }
    if (departmentFilter !== 'All') {
      list = list.filter((item) => item.employee.department === departmentFilter);
    }
    return smartFilterAndSort(list, deferredSearch, (item) => [
      `${item.employee.firstName || ''} ${item.employee.lastName || ''}`,
      item.employee.employeeCode,
      item.employee.designation,
      item.employee.department,
      item.employee.contactDetails?.phone,
      item.status,
      item.remarks,
    ]);
  }, [rosterItems, statusFilter, departmentFilter, deferredSearch]);

  const paginatedRoster = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRoster.slice(start, start + itemsPerPage);
  }, [filteredRoster, currentPage, itemsPerPage]);

  // Summary Metrics
  const totalCount = staffList.length;
  const presentCount = records.filter((r) => r.status === 'present').length;
  const halfDayCount = records.filter((r) => r.status === 'half_day').length;
  const absentCount = records.filter((r) => r.status === 'absent').length;
  const leaveCount = records.filter((r) => r.status === 'leave').length;
  const attendanceRate = totalCount > 0 ? Math.round(((presentCount + halfDayCount * 0.5) / totalCount) * 100) : 0;

  // Quick 1-Click Status Update (Accountant or Admin)
  const handleQuickMark = async (employeeId: string, newStatus: AttendanceStatus) => {
    setActionLoadingId(employeeId);
    try {
      await api.post('/staff/attendance', {
        employeeId,
        date,
        status: newStatus,
        remarks: `Marked by ${isAccountant ? 'Accountant' : 'Admin'}`,
        checkInTime: newStatus === 'present' ? new Date().toISOString() : undefined,
      });
      showSuccess(`Attendance recorded as ${newStatus.toUpperCase()}`);
      fetchAttendance();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to update attendance');
    } finally {
      setActionLoadingId(null);
    }
  };

  // Detailed Modal Submit
  const handleDetailedSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/staff/attendance', {
        employeeId: form.employeeId,
        date,
        status: form.status,
        remarks: form.remarks,
        checkInTime: form.status === 'present' ? new Date().toISOString() : undefined,
      });
      setModalOpen(false);
      showSuccess('Attendance details saved successfully');
      fetchAttendance();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to log attendance');
    }
  };

  // Add Worker Submit
  const handleAddWorker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingWorker) return;
    setIsSubmittingWorker(true);
    try {
      await api.post('/staff', {
        firstName: workerForm.firstName.trim(),
        lastName: workerForm.lastName.trim(),
        designation: workerForm.designation,
        department: workerForm.department,
        phone: workerForm.phone.trim(),
        baseSalary: Number(workerForm.baseSalary) || 0,
        contactDetails: {
          phone: workerForm.phone.trim(),
        },
        status: 'active',
      });
      setWorkerModalOpen(false);
      showSuccess(`Worker "${workerForm.firstName}" added to temple roster.`);
      setWorkerForm({
        firstName: '',
        lastName: '',
        designation: 'Priest / Archaka',
        department: 'Rituals & Sevas',
        phone: '',
        baseSalary: 12000,
      });
      fetchAttendance();
    } catch (err: any) {
      showError(err?.response?.data?.message || 'Failed to add temple worker');
    } finally {
      setIsSubmittingWorker(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-300 space-y-4">
      {/* Role Notice & Guidance */}
      <div className="bg-[#FAF7EF] border border-[#EDE2CF] rounded-xl p-3.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-[#652D27] text-[#FAF7EF]">
            <Clock className="h-4 w-4 text-[#C69A45]" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-[#49332C]">
              {isAccountant
                ? 'Accountant Duty: Daily Staff & Worker Attendance Registry'
                : 'Temple Administration: Universal Personnel Attendance & Shifts'}
            </h3>
            <p className="text-[11px] text-[#49332C]/70">
              Track, mark, and audit daily attendance for all temple workers, priests, cashiers, accountants, and staff.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#EDE2CF] text-[#652D27]">
            {isAccountant ? 'Accountant Mode' : 'Admin Oversight'}
          </span>
        </div>
      </div>

      {/* Top Controls: Date Picker & Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#C69A45]" />
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setCurrentPage(1);
              }}
              className="pl-8 pr-3 py-1.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg text-xs font-bold text-[#49332C] shadow-xs cursor-pointer"
            />
          </div>

          {/* Department Filter */}
          <div className="relative">
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 bg-[#FFFFFF] border border-[#EDE2CF] rounded-lg text-xs font-semibold text-[#49332C] shadow-xs"
            >
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  Dept: {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Add Worker / Staff Member Button */}
          <button
            onClick={() => setWorkerModalOpen(true)}
            className="flex items-center px-3 py-1.5 bg-[#FAF7EF] hover:bg-[#EDE2CF] border border-[#EDE2CF] text-[#652D27] rounded-lg font-bold text-xs shadow-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 mr-1 text-[#C69A45]" /> Add Personnel / Worker
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center px-3.5 py-1.5 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold text-xs shadow-xs cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 mr-1.5 text-[#C69A45]" /> Detailed Shift Log
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
        <button
          onClick={() => setStatusFilter('All')}
          className={`p-3 rounded-xl border text-left transition-all ${
            statusFilter === 'All'
              ? 'bg-[#652D27] text-[#FAF7EF] border-[#652D27] shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-[#652D27]'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={statusFilter === 'All' ? 'text-[#FAF7EF]/80 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Total Roster
            </span>
            <Users className={`h-3.5 w-3.5 ${statusFilter === 'All' ? 'text-[#C69A45]' : 'text-[#652D27]'}`} />
          </div>
          <p className="text-xl font-black mt-1">{totalCount}</p>
          <span className={`text-[10px] ${statusFilter === 'All' ? 'text-[#C69A45]' : 'text-[#49332C]/60'}`}>
            Rate: {attendanceRate}%
          </span>
        </button>

        <button
          onClick={() => setStatusFilter('present')}
          className={`p-3 rounded-xl border text-left transition-all ${
            statusFilter === 'present'
              ? 'bg-emerald-800 text-white border-emerald-800 shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-emerald-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={statusFilter === 'present' ? 'text-emerald-100 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Present
            </span>
            <CheckCircle2 className={`h-3.5 w-3.5 ${statusFilter === 'present' ? 'text-emerald-200' : 'text-emerald-600'}`} />
          </div>
          <p className="text-xl font-black text-emerald-700 mt-1">{presentCount}</p>
          <span className="text-[10px] text-emerald-700/80">Active On Site</span>
        </button>

        <button
          onClick={() => setStatusFilter('half_day')}
          className={`p-3 rounded-xl border text-left transition-all ${
            statusFilter === 'half_day'
              ? 'bg-amber-700 text-white border-amber-700 shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-amber-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={statusFilter === 'half_day' ? 'text-amber-100 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Half Day
            </span>
            <Coffee className={`h-3.5 w-3.5 ${statusFilter === 'half_day' ? 'text-amber-200' : 'text-amber-600'}`} />
          </div>
          <p className="text-xl font-black text-amber-700 mt-1">{halfDayCount}</p>
          <span className="text-[10px] text-amber-700/80">Partial Shift</span>
        </button>

        <button
          onClick={() => setStatusFilter('absent')}
          className={`p-3 rounded-xl border text-left transition-all ${
            statusFilter === 'absent'
              ? 'bg-rose-800 text-white border-rose-800 shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-rose-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={statusFilter === 'absent' ? 'text-rose-100 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              Absent
            </span>
            <XCircle className={`h-3.5 w-3.5 ${statusFilter === 'absent' ? 'text-rose-200' : 'text-rose-600'}`} />
          </div>
          <p className="text-xl font-black text-rose-700 mt-1">{absentCount}</p>
          <span className="text-[10px] text-rose-700/80">Unexcused</span>
        </button>

        <button
          onClick={() => setStatusFilter('leave')}
          className={`p-3 rounded-xl border text-left transition-all ${
            statusFilter === 'leave'
              ? 'bg-indigo-800 text-white border-indigo-800 shadow-sm'
              : 'bg-[#FFFFFF] border-[#EDE2CF] hover:border-indigo-600'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className={statusFilter === 'leave' ? 'text-indigo-100 font-medium' : 'text-[#49332C]/70 font-semibold'}>
              On Leave
            </span>
            <Plane className={`h-3.5 w-3.5 ${statusFilter === 'leave' ? 'text-indigo-200' : 'text-indigo-600'}`} />
          </div>
          <p className="text-xl font-black text-indigo-700 mt-1">{leaveCount}</p>
          <span className="text-[10px] text-indigo-700/80">Approved</span>
        </button>
      </div>

      {/* Main Roster Table */}
      <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-xl shadow-xs overflow-hidden">
        <ListToolbar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Search personnel, role, phone, code..."
          onRefresh={fetchAttendance}
          isLoading={isLoading}
          totalCount={staffList.length}
          filteredCount={filteredRoster.length}
          rightSlot={
            statusFilter !== 'All' && (
              <button
                onClick={() => setStatusFilter('All')}
                className="text-xs font-bold text-[#652D27] underline cursor-pointer"
              >
                Reset Filter ({statusFilter})
              </button>
            )
          }
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF7EF] border-b border-[#EDE2CF]">
                <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Personnel / Staff</th>
                <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Role & Department</th>
                <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Contact</th>
                <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Clock-In / Remarks</th>
                <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase">Current Status</th>
                <th className="px-4 py-2.5 text-[11px] font-bold text-[#652D27] uppercase text-right">
                  Quick Attendance Mark
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CF]/70">
              {paginatedRoster.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-[#49332C]/60">
                    No temple workers or staff records match your current filter.
                  </td>
                </tr>
              ) : (
                paginatedRoster.map((item) => {
                  const emp = item.employee;
                  const isBusy = actionLoadingId === emp._id;
                  return (
                    <tr key={emp._id} className="hover:bg-[#FAF7EF]/60 transition-colors">
                      <td className="px-4 py-2.5">
                        <div className="font-bold text-[#49332C]">
                          {emp.firstName} {emp.lastName}
                        </div>
                        <div className="text-[10px] font-mono text-[#652D27]">
                          {emp.employeeCode || emp._id.slice(-6).toUpperCase()}
                        </div>
                      </td>

                      <td className="px-4 py-2.5">
                        <div className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-[#FAF7EF] border border-[#EDE2CF] text-[#652D27]">
                          {emp.designation || 'Staff'}
                        </div>
                        <div className="text-[10px] text-[#49332C]/65 mt-0.5">{emp.department || 'Operations'}</div>
                      </td>

                      <td className="px-4 py-2.5 text-[#49332C]/75 font-mono">
                        {emp.contactDetails?.phone || '-'}
                      </td>

                      <td className="px-4 py-2.5">
                        {item.checkInTime ? (
                          <div className="font-semibold text-emerald-700 font-mono text-[11px]">
                            {new Date(item.checkInTime).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                              hour12: true,
                            })}
                          </div>
                        ) : (
                          <div className="text-[#49332C]/50 text-[11px]">—</div>
                        )}
                        <div className="text-[10px] text-[#49332C]/60 truncate max-w-[150px]">
                          {item.remarks || 'Standard Shift'}
                        </div>
                      </td>

                      <td className="px-4 py-2.5">
                        {item.status === 'present' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Present
                          </span>
                        )}
                        {item.status === 'half_day' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <Coffee className="w-3 h-3 mr-1" /> Half Day
                          </span>
                        )}
                        {item.status === 'absent' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                            <XCircle className="w-3 h-3 mr-1" /> Absent
                          </span>
                        )}
                        {item.status === 'leave' && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-300">
                            <Plane className="w-3 h-3 mr-1" /> On Leave
                          </span>
                        )}
                        {item.status === 'unmarked' && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FAF7EF] border border-[#EDE2CF] text-[#49332C]/60">
                            Not Marked
                          </span>
                        )}
                      </td>

                      {/* One-Click Quick Mark Buttons */}
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {isBusy ? (
                            <span className="px-3 py-1 text-[11px] text-[#652D27] flex items-center gap-1 font-semibold">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                            </span>
                          ) : (
                            <>
                              <button
                                onClick={() => handleQuickMark(emp._id, 'present')}
                                title="Mark Present"
                                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                                  item.status === 'present'
                                    ? 'bg-emerald-700 text-white shadow-xs'
                                    : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                                }`}
                              >
                                ✓ Present
                              </button>

                              <button
                                onClick={() => handleQuickMark(emp._id, 'half_day')}
                                title="Mark Half Day"
                                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                                  item.status === 'half_day'
                                    ? 'bg-amber-600 text-white shadow-xs'
                                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                                }`}
                              >
                                ½ Half
                              </button>

                              <button
                                onClick={() => handleQuickMark(emp._id, 'absent')}
                                title="Mark Absent"
                                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                                  item.status === 'absent'
                                    ? 'bg-rose-700 text-white shadow-xs'
                                    : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                                }`}
                              >
                                ✕ Absent
                              </button>

                              <button
                                onClick={() => handleQuickMark(emp._id, 'leave')}
                                title="Mark Leave"
                                className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer transition-all ${
                                  item.status === 'leave'
                                    ? 'bg-indigo-700 text-white shadow-xs'
                                    : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200'
                                }`}
                              >
                                ✈ Leave
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={filteredRoster.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onPageSizeChange={setItemsPerPage}
        />
      </div>

      {/* Modal: Detailed Shift Log */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-md w-full p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2.5">
              <h3 className="font-bold text-[#49332C] text-sm">Detailed Shift & Attendance Log</h3>
              <button onClick={() => setModalOpen(false)} className="text-[#49332C]/60 hover:text-[#652D27]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleDetailedSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Select Temple Personnel *</label>
                <select
                  required
                  value={form.employeeId}
                  onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                >
                  <option value="">-- Choose Employee / Worker --</option>
                  {staffList.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.firstName} {emp.lastName} ({emp.designation || 'Staff'} — {emp.department || 'General'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Status *</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as AttendanceStatus })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                >
                  <option value="present">Present (Full Day)</option>
                  <option value="half_day">Half Day</option>
                  <option value="absent">Absent</option>
                  <option value="leave">Approved Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#652D27] mb-1">Shift / Remarks</label>
                <input
                  placeholder="e.g. Morning Pooja Shift, Counter #1, Sanitation Audit"
                  value={form.remarks}
                  onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                  className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE2CF] rounded-lg text-[#49332C] hover:bg-[#FAF7EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold shadow-xs cursor-pointer"
                >
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Temple Worker / Personnel */}
      {workerModalOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#EDE2CF] rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-xl">
            <div className="flex justify-between items-center border-b border-[#EDE2CF] pb-2.5">
              <div>
                <h3 className="font-bold text-[#49332C] text-sm">Add Temple Worker / Personnel</h3>
                <p className="text-[11px] text-[#49332C]/70">
                  Register priests, cleaners, cooks, or security guards to the temple attendance roster.
                </p>
              </div>
              <button onClick={() => setWorkerModalOpen(false)} className="text-[#49332C]/60 hover:text-[#652D27]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddWorker} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">First Name *</label>
                  <input
                    required
                    placeholder="First Name"
                    value={workerForm.firstName}
                    onChange={(e) => setWorkerForm({ ...workerForm, firstName: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Last Name *</label>
                  <input
                    required
                    placeholder="Last Name"
                    value={workerForm.lastName}
                    onChange={(e) => setWorkerForm({ ...workerForm, lastName: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Role / Designation *</label>
                  <select
                    value={workerForm.designation}
                    onChange={(e) => {
                      const des = e.target.value;
                      let dept = workerForm.department;
                      if (des.includes('Priest')) dept = 'Rituals & Sevas';
                      else if (des.includes('Clean') || des.includes('Sanitation')) dept = 'Sanitation & Hygiene';
                      else if (des.includes('Kitchen') || des.includes('Prasadam')) dept = 'Prasadam Kitchen';
                      else if (des.includes('Security')) dept = 'Security & Safety';
                      setWorkerForm({ ...workerForm, designation: des, department: dept });
                    }}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C] font-semibold"
                  >
                    <option value="Priest / Archaka">Priest / Archaka</option>
                    <option value="Assistant Priest">Assistant Priest</option>
                    <option value="Prasadam Cook / Kitchen Sevak">Prasadam Cook / Kitchen Sevak</option>
                    <option value="Sanitation & Cleaning Worker">Sanitation & Cleaning Worker</option>
                    <option value="Security Guard">Security Guard</option>
                    <option value="Maintenance Technician">Maintenance Technician</option>
                    <option value="General Temple Sevak">General Temple Sevak</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Department</label>
                  <input
                    placeholder="Department"
                    value={workerForm.department}
                    onChange={(e) => setWorkerForm({ ...workerForm, department: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Phone Number *</label>
                  <input
                    required
                    placeholder="+91 9876543210"
                    value={workerForm.phone}
                    onChange={(e) => setWorkerForm({ ...workerForm, phone: e.target.value })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#652D27] mb-1">Base Monthly Salary (₹)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    placeholder="12000"
                    value={workerForm.baseSalary}
                    onChange={(e) => setWorkerForm({ ...workerForm, baseSalary: Number(e.target.value) })}
                    className="w-full p-2.5 border border-[#EDE2CF] rounded-lg bg-[#FAF7EF] text-[#49332C]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EDE2CF]">
                <button
                  type="button"
                  onClick={() => setWorkerModalOpen(false)}
                  className="px-4 py-2 border border-[#EDE2CF] rounded-lg text-[#49332C] hover:bg-[#FAF7EF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingWorker}
                  className="px-5 py-2 bg-[#652D27] hover:bg-[#49332C] text-[#FAF7EF] rounded-lg font-bold shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmittingWorker && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#C69A45]" />}
                  {isSubmittingWorker ? 'Adding...' : 'Add to Roster'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
