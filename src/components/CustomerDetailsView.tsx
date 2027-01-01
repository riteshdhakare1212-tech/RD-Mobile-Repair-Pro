import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Phone,
  Pencil,
  Trash2,
  X,
  Copy,
  Printer,
  ChevronRight,
  Check,
  Clock,
  Wrench,
  Package,
  AlertCircle,
  Camera,
  ImagePlus,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  ALL_STATUSES,
  CustomerJob,
  DeviceLockType,
  RepairCategory,
  RepairStatus,
  ShopUser,
} from '../types';
import { formatINR, formatRelativeDate } from '../lib/assets';
import {
  compressImageFile,
  createPhotoKey,
  deletePhotoBlob,
  savePhotoBlob,
} from '../lib/photoStore';
import { CustomerPhotoTile } from './CustomerPhotoTile';
import {
  DeviceLockPicker,
  DevicePatternPreview,
  getLockTypeLabel,
} from './DeviceLockPicker';

interface CustomerDetailsViewProps {
  customers: CustomerJob[];
  currentUser: ShopUser | null;
  onAddCustomer: (data: Omit<CustomerJob, 'id' | 'ownerId' | 'ticketNo' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateCustomer: (id: string, patch: Partial<CustomerJob>) => void;
  onDeleteCustomer: (id: string) => void;
  onRequireAuth: () => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const STATUS_META: Record<
  RepairStatus,
  { textColor: string; icon: React.ComponentType<{ className?: string }> }
> = {
  [RepairStatus.RECEIVED]: { textColor: 'text-amber-400', icon: Clock },
  [RepairStatus.IN_PROGRESS]: { textColor: 'text-sky-400', icon: Wrench },
  [RepairStatus.WAITING_PARTS]: { textColor: 'text-orange-400', icon: AlertCircle },
  [RepairStatus.READY]: { textColor: 'text-emerald-400', icon: Check },
  [RepairStatus.DELIVERED]: { textColor: 'text-slate-400', icon: Package },
};

interface FormState {
  customerName: string;
  phone: string;
  model: string;
  imei: string;
  category: RepairCategory;
  problem: string;
  status: RepairStatus;
  partsCost: string;
  labourCost: string;
  warrantyDays: string;
  notes: string;
  lockType: DeviceLockType;
  lockValue: string;
}

const EMPTY_FORM: FormState = {
  customerName: '',
  phone: '',
  model: '',
  imei: '',
  category: RepairCategory.HARDWARE,
  problem: '',
  status: RepairStatus.RECEIVED,
  partsCost: '0',
  labourCost: '0',
  warrantyDays: '30',
  notes: '',
  lockType: 'none',
  lockValue: '',
};

export const CustomerDetailsView: React.FC<CustomerDetailsViewProps> = ({
  customers,
  currentUser,
  onAddCustomer,
  onUpdateCustomer,
  onDeleteCustomer,
  onRequireAuth,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RepairStatus>('All');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<CustomerJob | null>(null);
  const [selectedJob, setSelectedJob] = useState<CustomerJob | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [existingPhotoKeys, setExistingPhotoKeys] = useState<string[]>([]);
  const [removedPhotoKeys, setRemovedPhotoKeys] = useState<string[]>([]);
  const [pendingPhotos, setPendingPhotos] = useState<
    { id: string; blob: Blob; previewUrl: string }[]
  >([]);
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [showDetailLock, setShowDetailLock] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const clearPendingPhotos = (items: { previewUrl: string }[]) => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  };

  const scopedCustomers = useMemo(() => {
    if (!currentUser) return customers;
    if (currentUser.role === 'admin') return customers;
    return customers.filter(
      (c) => c.ownerId === currentUser.id || c.ownerId === 'local-guest'
    );
  }, [customers, currentUser]);

  const kpis = useMemo(() => {
    const active = scopedCustomers.filter(
      (c) =>
        c.status === RepairStatus.RECEIVED ||
        c.status === RepairStatus.IN_PROGRESS ||
        c.status === RepairStatus.WAITING_PARTS
    ).length;
    const ready = scopedCustomers.filter((c) => c.status === RepairStatus.READY).length;
    const delivered = scopedCustomers.filter((c) => c.status === RepairStatus.DELIVERED).length;
    const totalBilling = scopedCustomers.reduce(
      (sum, c) => sum + (Number(c.partsCost) || 0) + (Number(c.labourCost) || 0),
      0
    );
    return { active, ready, delivered, totalBilling };
  }, [scopedCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedCustomers
      .filter((job) => (statusFilter === 'All' ? true : job.status === statusFilter))
      .filter((job) => {
        if (!q) return true;
        return (
          job.customerName.toLowerCase().includes(q) ||
          job.phone.toLowerCase().includes(q) ||
          job.model.toLowerCase().includes(q) ||
          job.imei.toLowerCase().includes(q) ||
          job.problem.toLowerCase().includes(q) ||
          job.ticketNo.toLowerCase().includes(q) ||
          job.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  }, [scopedCustomers, search, statusFilter]);

  const resetPhotoState = (nextExisting: string[] = []) => {
    clearPendingPhotos(pendingPhotos);
    setPendingPhotos([]);
    setExistingPhotoKeys(nextExisting);
    setRemovedPhotoKeys([]);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const closeFormModal = () => {
    resetPhotoState([]);
    setIsFormOpen(false);
    setEditingJob(null);
  };

  const openNewForm = () => {
    setEditingJob(null);
    setForm(EMPTY_FORM);
    setFormError('');
    resetPhotoState([]);
    setIsFormOpen(true);
  };

  const openEditForm = (job: CustomerJob) => {
    setEditingJob(job);
    setForm({
      customerName: job.customerName,
      phone: job.phone,
      model: job.model,
      imei: job.imei,
      category: job.category,
      problem: job.problem,
      status: job.status,
      partsCost: String(job.partsCost),
      labourCost: String(job.labourCost),
      warrantyDays: String(job.warrantyDays),
      notes: job.notes ?? '',
      lockType: job.lockType ?? 'none',
      lockValue: job.lockValue ?? '',
    });
    setFormError('');
    resetPhotoState(job.photos ?? []);
    setSelectedJob(null);
    setShowDetailLock(false);
    setIsFormOpen(true);
  };

  const handlePhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setProcessingPhotos(true);
    setFormError('');
    try {
      const additions: { id: string; blob: Blob; previewUrl: string }[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const compressed = await compressImageFile(file);
        const previewUrl = URL.createObjectURL(compressed);
        additions.push({
          id: createPhotoKey(),
          blob: compressed,
          previewUrl,
        });
      }
      if (additions.length === 0) {
        setFormError('Please select valid image files (JPG, PNG, or WebP).');
      } else {
        setPendingPhotos((prev) => [...prev, ...additions]);
      }
    } catch {
      setFormError('Could not process selected photo. Please try again.');
    } finally {
      setProcessingPhotos(false);
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleRemovePendingPhoto = (id: string) => {
    setPendingPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleRemoveExistingPhoto = (key: string) => {
    setExistingPhotoKeys((prev) => prev.filter((k) => k !== key));
    setRemovedPhotoKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.customerName.trim() || !form.phone.trim() || !form.model.trim() || !form.problem.trim()) {
      setFormError('Please fill customer name, phone number, mobile model, and repair problem.');
      return;
    }
    const partsCost = Math.max(0, Number(form.partsCost) || 0);
    const labourCost = Math.max(0, Number(form.labourCost) || 0);
    const warrantyDays = Math.max(0, Math.round(Number(form.warrantyDays) || 0));

    setSavingForm(true);
    try {
      const savedNewKeys: string[] = [];
      for (const item of pendingPhotos) {
        await savePhotoBlob(item.id, item.blob);
        savedNewKeys.push(item.id);
      }

      if (removedPhotoKeys.length > 0) {
        for (const key of removedPhotoKeys) {
          await deletePhotoBlob(key);
        }
      }

      const finalPhotos = [...existingPhotoKeys, ...savedNewKeys];
      const cleanedLockValue = form.lockType === 'none' ? '' : form.lockValue.trim();
      const finalLockType: DeviceLockType = cleanedLockValue ? form.lockType : 'none';

      if (editingJob) {
        onUpdateCustomer(editingJob.id, {
          customerName: form.customerName.trim(),
          phone: form.phone.trim(),
          model: form.model.trim(),
          imei: form.imei.trim(),
          category: form.category,
          problem: form.problem.trim(),
          status: form.status,
          partsCost,
          labourCost,
          warrantyDays,
          notes: form.notes.trim(),
          photos: finalPhotos,
          lockType: finalLockType,
          lockValue: cleanedLockValue,
        });
        onNotify(`Updated ${editingJob.ticketNo} for ${form.customerName.trim()}`, 'success');
      } else {
        onAddCustomer({
          customerName: form.customerName.trim(),
          phone: form.phone.trim(),
          model: form.model.trim(),
          imei: form.imei.trim(),
          category: form.category,
          problem: form.problem.trim(),
          status: form.status,
          partsCost,
          labourCost,
          warrantyDays,
          notes: form.notes.trim(),
          photos: finalPhotos,
          lockType: finalLockType,
          lockValue: cleanedLockValue,
        });
        onNotify(`Registered repair job for ${form.customerName.trim()}`, 'success');
      }
      resetPhotoState([]);
      setIsFormOpen(false);
      setEditingJob(null);
    } catch {
      setFormError('Could not save photos on this device. Please try removing a photo and saving again.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleCopyReceipt = async (job: CustomerJob) => {
    const total = job.partsCost + job.labourCost;
    const shop = currentUser?.shopName ?? 'RD Mobile Repair Pro';
    const text = [
      `${shop} — Repair Job Slip`,
      `Ticket: ${job.ticketNo}`,
      `Customer: ${job.customerName} (${job.phone})`,
      `Device: ${job.model}`,
      job.imei ? `IMEI: ${job.imei}` : null,
      `Problem: ${job.problem}`,
      `Category: ${job.category}`,
      `Status: ${job.status}`,
      `Parts Cost: ${formatINR(job.partsCost)}`,
      `Labour Charges: ${formatINR(job.labourCost)}`,
      `Total Charges: ${formatINR(total)}`,
      job.warrantyDays > 0 ? `Warranty: ${job.warrantyDays} days` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      onNotify('Job slip copied — ready to share on WhatsApp or SMS.', 'success');
    } catch {
      onNotify('Could not copy automatically. Please copy manually.', 'error');
    }
  };

  const liveFormTotal =
    (Math.max(0, Number(form.partsCost) || 0)) + (Math.max(0, Number(form.labourCost) || 0));

  // Keep selectedJob synced with latest state updates
  const activeDetailJob = selectedJob
    ? customers.find((c) => c.id === selectedJob.id) ?? null
    : null;

  return (
    <div className="space-y-6 pb-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Customer Details
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {currentUser
              ? `${currentUser.shopName} · Register jobs, track IMEI & repair billing`
              : 'Register customer repairs, track status, parts cost & labour charges'}
          </p>
        </div>
        <button
          type="button"
          onClick={openNewForm}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] px-5 text-sm font-semibold text-white transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Customer
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-4">
          <p className="text-xs text-slate-400">Active Jobs</p>
          <p className="text-2xl sm:text-3xl font-bold text-white tabular-nums mt-1.5">
            {kpis.active}
          </p>
        </div>
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-4">
          <p className="text-xs text-slate-400">Ready for Pickup</p>
          <p className="text-2xl sm:text-3xl font-bold text-emerald-400 tabular-nums mt-1.5">
            {kpis.ready}
          </p>
        </div>
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-4">
          <p className="text-xs text-slate-400">Delivered</p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-200 tabular-nums mt-1.5">
            {kpis.delivered}
          </p>
        </div>
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-4">
          <p className="text-xs text-slate-400">Total Billing</p>
          <p className="text-2xl sm:text-3xl font-bold text-blue-400 tabular-nums mt-1.5">
            {formatINR(kpis.totalBilling)}
          </p>
        </div>
      </div>

      {/* Search + Status Filter Controls */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, model, IMEI or ticket no..."
            className="w-full min-h-[46px] rounded-xl bg-[#0D1526] border border-slate-800 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['All', ...ALL_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#0D1526] text-slate-300 border border-slate-800 hover:bg-[#131E36] hover:text-white'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>
      </div>

      {/* Customer Job List */}
      {filteredCustomers.length === 0 ? (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-10 text-center">
          <p className="text-base font-semibold text-white">
            {search || statusFilter !== 'All'
              ? 'No repair records found'
              : 'No customer records yet'}
          </p>
          <p className="text-sm text-slate-400 mt-1">
            {search || statusFilter !== 'All'
              ? 'Try clearing your search or status filter.'
              : 'Tap "Add New Customer" to register your first mobile repair job.'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (search || statusFilter !== 'All') {
                setSearch('');
                setStatusFilter('All');
              } else {
                openNewForm();
              }
            }}
            className="mt-4 min-h-[44px] inline-flex items-center justify-center rounded-xl bg-blue-600 hover:bg-blue-500 px-5 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            {search || statusFilter !== 'All' ? 'Clear Filters' : 'Add New Customer'}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 divide-y divide-slate-800/70 overflow-hidden">
          {filteredCustomers.map((job) => {
            const total = job.partsCost + job.labourCost;
            const meta = STATUS_META[job.status];
            const StatusIcon = meta.icon;

            return (
              <div
                key={job.id}
                onClick={() => {
                  setConfirmDeleteId(null);
                  setShowDetailLock(false);
                  setSelectedJob(job);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setShowDetailLock(false);
                    setSelectedJob(job);
                  }
                }}
                className="group flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 sm:p-5 hover:bg-[#131E36]/75 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1">
                    <span className="text-base font-semibold text-white truncate">
                      {job.customerName}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {job.ticketNo}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium ${meta.textColor}`}
                    >
                      <StatusIcon className="h-3.5 w-3.5" />
                      {job.status}
                    </span>
                  </div>

                  <p className="text-sm text-slate-200 font-medium">
                    {job.model}
                    <span className="text-slate-500 mx-2">·</span>
                    <span className="text-slate-400 font-normal">{job.category}</span>
                  </p>

                  <p className="text-xs text-slate-400 line-clamp-1">{job.problem}</p>

                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-400 pt-0.5 font-mono tabular-nums">
                    <span>{job.phone}</span>
                    {job.imei && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span>IMEI {job.imei}</span>
                      </>
                    )}
                    <span className="text-slate-600">·</span>
                    <span className="font-sans">{formatRelativeDate(job.updatedAt)}</span>
                    {job.photos && job.photos.length > 0 && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="font-sans text-blue-400">
                          {job.photos.length} {job.photos.length === 1 ? 'photo' : 'photos'}
                        </span>
                      </>
                    )}
                    {job.lockType && job.lockType !== 'none' && job.lockValue && (
                      <>
                        <span className="text-slate-600">·</span>
                        <span className="inline-flex items-center gap-1 font-sans text-amber-400">
                          <Lock className="h-3 w-3" />
                          {getLockTypeLabel(job.lockType)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between md:justify-end gap-5 pt-2 md:pt-0 border-t border-slate-800/60 md:border-t-0 shrink-0">
                  <div className="flex md:flex-col items-baseline md:items-end gap-3 md:gap-0.5">
                    <span className="text-lg font-bold text-white tabular-nums font-mono">
                      {formatINR(total)}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      Parts {formatINR(job.partsCost)} + Labour {formatINR(job.labourCost)}
                    </span>
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-500 group-hover:text-blue-400 transition-colors shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Job Detail Drawer / Modal */}
      {activeDetailJob && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0D1526] border border-slate-800 p-5 sm:p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono tabular-nums text-blue-400">
                  {activeDetailJob.ticketNo} · {activeDetailJob.category}
                </p>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  {activeDetailJob.customerName}
                </h2>
                <p className="text-sm text-slate-300">{activeDetailJob.model}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Key details grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-y border-slate-800/80 py-4">
              <div>
                <p className="text-xs text-slate-400">Phone Number</p>
                <a
                  href={`tel:${activeDetailJob.phone}`}
                  className="inline-flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-mono tabular-nums mt-0.5"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {activeDetailJob.phone}
                </a>
              </div>
              <div>
                <p className="text-xs text-slate-400">IMEI Number</p>
                <p className="text-slate-100 font-mono tabular-nums mt-0.5">
                  {activeDetailJob.imei || 'Not recorded'}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-400">Repair Problem</p>
                <p className="text-slate-100 mt-0.5 leading-relaxed">
                  {activeDetailJob.problem}
                </p>
              </div>
              {activeDetailJob.notes && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-400">Technician Notes</p>
                  <p className="text-slate-300 mt-0.5 leading-relaxed">
                    {activeDetailJob.notes}
                  </p>
                </div>
              )}
              {activeDetailJob.lockType &&
                activeDetailJob.lockType !== 'none' &&
                activeDetailJob.lockValue && (
                  <div className="sm:col-span-2 rounded-xl bg-[#060A12] border border-slate-800/80 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
                        <Lock className="h-3.5 w-3.5" />
                        {getLockTypeLabel(activeDetailJob.lockType)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowDetailLock((s) => !s)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer"
                      >
                        {showDetailLock ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            Reveal
                          </>
                        )}
                      </button>
                    </div>
                    {showDetailLock ? (
                      activeDetailJob.lockType === 'pattern' ? (
                        <DevicePatternPreview pattern={activeDetailJob.lockValue} />
                      ) : (
                        <p className="text-base font-mono font-bold tracking-widest text-white select-all">
                          {activeDetailJob.lockValue}
                        </p>
                      )
                    ) : (
                      <p className="text-xs text-slate-400">
                        Hidden for privacy — tap Reveal to view customer unlock code.
                      </p>
                    )}
                  </div>
                )}
            </div>

            {/* Saved Mobile Photos inside Job Details */}
            {activeDetailJob.photos && activeDetailJob.photos.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-400">
                  Mobile Photos ({activeDetailJob.photos.length})
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                  {activeDetailJob.photos.map((photoKey, idx) => (
                    <CustomerPhotoTile
                      key={photoKey}
                      photoRef={photoKey}
                      alt={`${activeDetailJob.model} photo ${idx + 1}`}
                      onView={(resolvedUrl) => setLightboxUrl(resolvedUrl)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Charges Breakdown */}
            <div className="rounded-xl bg-[#060A12] border border-slate-800/80 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Parts Cost</span>
                <span className="font-mono tabular-nums">
                  {formatINR(activeDetailJob.partsCost)}
                </span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Labour Charges</span>
                <span className="font-mono tabular-nums">
                  {formatINR(activeDetailJob.labourCost)}
                </span>
              </div>
              <div className="flex justify-between text-white font-bold text-base pt-2 border-t border-slate-800">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums text-blue-400">
                  {formatINR(activeDetailJob.partsCost + activeDetailJob.labourCost)}
                </span>
              </div>
              <p className="text-xs text-slate-500 pt-1">
                Warranty: {activeDetailJob.warrantyDays} days
              </p>
            </div>

            {/* Quick Status Update */}
            <div>
              <p className="text-xs font-medium text-slate-400 mb-2">Update Repair Status</p>
              <div className="flex flex-wrap gap-2">
                {ALL_STATUSES.map((status) => {
                  const active = activeDetailJob.status === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => {
                        onUpdateCustomer(activeDetailJob.id, { status });
                        onNotify(`Marked ${activeDetailJob.ticketNo} as ${status}`, 'success');
                      }}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#131E36] text-slate-300 border border-slate-700/70 hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleCopyReceipt(activeDetailJob)}
                className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-xs font-semibold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Slip
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-xs font-semibold text-slate-100 whitespace-nowrap cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
              <button
                type="button"
                onClick={() => openEditForm(activeDetailJob)}
                className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              {confirmDeleteId === activeDetailJob.id ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeleteCustomer(activeDetailJob.id);
                    setSelectedJob(null);
                    setConfirmDeleteId(null);
                    onNotify(`Deleted ${activeDetailJob.ticketNo}`, 'info');
                  }}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                >
                  Confirm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeDetailJob.id)}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 text-xs font-semibold text-rose-300 whitespace-nowrap cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Register / Edit Customer Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={closeFormModal}
        >
          <div
            className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#0D1526] border border-slate-800 p-5 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-slate-700 mx-auto mb-3 sm:hidden" />

            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {editingJob ? `Edit Job ${editingJob.ticketNo}` : 'Register Customer Repair'}
                </h2>
                <p className="text-xs text-slate-400">
                  Capture device details, IMEI, problem, status & charges
                </p>
              </div>
              <button
                type="button"
                onClick={closeFormModal}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                aria-label="Close form"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.customerName}
                    onChange={(e) => setForm({ ...form, customerName: e.target.value })}
                    placeholder="e.g. Rahul Verma"
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="10-digit mobile number"
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm font-mono tabular-nums text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Mobile Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.model}
                    onChange={(e) => setForm({ ...form, model: e.target.value })}
                    placeholder="e.g. Samsung S23 Ultra"
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="flex items-center justify-between text-xs font-medium text-slate-300 mb-1">
                    <span>IMEI Number</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {form.imei.length}/15
                    </span>
                  </label>
                  <input
                    type="text"
                    maxLength={17}
                    value={form.imei}
                    onChange={(e) =>
                      setForm({ ...form, imei: e.target.value.replace(/[^0-9]/g, '') })
                    }
                    placeholder="15-digit IMEI"
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm font-mono tabular-nums text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Repair Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as RepairCategory })
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Repair Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as RepairStatus })
                    }
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Repair Problem *
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.problem}
                  onChange={(e) => setForm({ ...form, problem: e.target.value })}
                  placeholder="Describe fault symptoms (e.g. No power, dead boot, broken display, slow charging)"
                  className="w-full rounded-xl bg-[#060A12] border border-slate-800 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Parts Cost (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.partsCost}
                    onChange={(e) => setForm({ ...form, partsCost: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Labour (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.labourCost}
                    onChange={(e) => setForm({ ...form, labourCost: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Warranty (d)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.warrantyDays}
                    onChange={(e) => setForm({ ...form, warrantyDays: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#060A12] border border-slate-800/80 px-4 py-3">
                <span className="text-xs font-medium text-slate-400">Estimated Total Charge</span>
                <span className="text-lg font-bold font-mono tabular-nums text-blue-400">
                  {formatINR(liveFormTotal)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="SIM tray received, back cover cracked, parts ordered..."
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Device Screen Lock (PIN / Pattern / Password) */}
              <DeviceLockPicker
                lockType={form.lockType}
                lockValue={form.lockValue}
                onChange={(nextType, nextValue) =>
                  setForm((prev) => ({ ...prev, lockType: nextType, lockValue: nextValue }))
                }
              />

              {/* Mobile Photos Section */}
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-300">
                    Mobile Photos
                  </label>
                  {(existingPhotoKeys.length + pendingPhotos.length) > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {existingPhotoKeys.length + pendingPhotos.length} attached
                    </span>
                  )}
                </div>

                {/* Hidden Android camera & gallery inputs */}
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handlePhotoFilesSelected(e.target.files)}
                  className="hidden"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handlePhotoFilesSelected(e.target.files)}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={processingPhotos}
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-3 text-xs font-semibold text-white transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <Camera className="h-4 w-4 text-blue-400 shrink-0" />
                    Take Photo
                  </button>
                  <button
                    type="button"
                    disabled={processingPhotos}
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[44px] flex items-center justify-center gap-2 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 px-3 text-xs font-semibold text-white transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <ImagePlus className="h-4 w-4 text-blue-400 shrink-0" />
                    Upload from Gallery
                  </button>
                </div>

                {processingPhotos && (
                  <p className="text-xs text-slate-400">Processing photo...</p>
                )}

                {(existingPhotoKeys.length > 0 || pendingPhotos.length > 0) && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 pt-1">
                    {existingPhotoKeys.map((key, idx) => (
                      <CustomerPhotoTile
                        key={key}
                        photoRef={key}
                        alt={`Saved mobile photo ${idx + 1}`}
                        onView={(resolvedUrl) => setLightboxUrl(resolvedUrl)}
                        onDelete={() => handleRemoveExistingPhoto(key)}
                      />
                    ))}
                    {pendingPhotos.map((item, idx) => (
                      <CustomerPhotoTile
                        key={item.id}
                        photoRef={item.previewUrl}
                        alt={`New mobile photo ${idx + 1}`}
                        onView={(resolvedUrl) => setLightboxUrl(resolvedUrl)}
                        onDelete={() => handleRemovePendingPhoto(item.id)}
                      />
                    ))}
                  </div>
                )}
              </div>

              {formError && <p className="text-xs text-rose-400 font-medium">{formError}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeFormModal}
                  className="min-h-[48px] flex-1 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-sm font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm || processingPhotos}
                  className="min-h-[48px] flex-[1.5] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
                >
                  {savingForm
                    ? 'Saving...'
                    : editingJob
                      ? 'Save Changes'
                      : 'Register Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-Size Photo Lightbox Viewer */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-black/70 border border-slate-700 text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Close photo preview"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Customer mobile phone preview"
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-full rounded-2xl object-contain border border-slate-800"
          />
        </div>
      )}
    </div>
  );
};
