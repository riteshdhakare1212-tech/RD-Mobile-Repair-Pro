import React, { useState } from 'react';
import {
  LogOut,
  Crown,
  Shield,
  Download,
  Pencil,
  Check,
  X,
  Phone,
  MapPin,
  Trash2,
  Ban,
  Upload,
  Landmark,
  Clock,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  CustomerJob,
  PaymentSettings,
  PremiumPaymentRequest,
  RepairCategory,
  RepairVideo,
  ShopUser,
} from '../types';
import { formatCompactCount, formatRelativeDate, getInitials } from '../lib/assets';
import { INDIAN_LANGUAGES, LanguageCode } from '../lib/languages';
import { parseVideoUrl } from '../lib/videoUrl';
import { AuthPanel } from './AuthModal';
import { PWAInstallButton } from './PWAInstallButton';
import { PremiumPaymentModal } from './PremiumPaymentModal';

interface MyAccountViewProps {
  currentUser: ShopUser | null;
  users: ShopUser[];
  customers: CustomerJob[];
  videos: RepairVideo[];
  paymentSettings: PaymentSettings;
  paymentRequests: PremiumPaymentRequest[];
  onSignIn: (email: string, password: string) => boolean;
  onSignUp: (data: {
    ownerName: string;
    shopName: string;
    phone: string;
    email: string;
    password: string;
    city: string;
    specialty: RepairCategory;
  }) => { ok: boolean; error?: string };
  onSignOut: () => void;
  onUpdateProfile: (userId: string, patch: Partial<ShopUser>) => void;
  onDeleteUser: (userId: string) => void;
  onToggleVideoPremium: (videoId: string) => void;
  onDeleteVideo: (videoId: string) => void;
  onSubmitPaymentRequest: (data: {
    method: 'upi' | 'bank';
    utrNumber: string;
    note?: string;
  }) => void;
  onApprovePaymentRequest: (requestId: string) => void;
  onRejectPaymentRequest: (requestId: string) => void;
  onSavePaymentSettings: (settings: PaymentSettings) => void;
  onCancelPremium: () => void;
  onGoToUpload: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  onNotify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export const MyAccountView: React.FC<MyAccountViewProps> = ({
  currentUser,
  users,
  customers,
  videos,
  paymentSettings,
  paymentRequests,
  onSignIn,
  onSignUp,
  onSignOut,
  onUpdateProfile,
  onDeleteUser,
  onToggleVideoPremium,
  onDeleteVideo,
  onSubmitPaymentRequest,
  onApprovePaymentRequest,
  onRejectPaymentRequest,
  onSavePaymentSettings,
  onCancelPremium,
  onGoToUpload,
  language,
  onChangeLanguage,
  onNotify,
}) => {
  const [editing, setEditing] = useState(false);
  const [adminTab, setAdminTab] = useState<'users' | 'videos' | 'payments'>('users');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [payForm, setPayForm] = useState<PaymentSettings>(paymentSettings);
  const [editForm, setEditForm] = useState({
    ownerName: '',
    shopName: '',
    phone: '',
    city: '',
    specialty: RepairCategory.CPU,
    bio: '',
  });

  if (!currentUser) {
    return (
      <div className="py-6 sm:py-10">
        <AuthPanel
          users={users}
          onSignIn={onSignIn}
          onSignUp={onSignUp}
          heading="Shop Owner Account"
        />
      </div>
    );
  }

  const price = paymentSettings.monthlyPrice || 99;
  const myPaymentRequests = paymentRequests.filter((r) => r.userId === currentUser.id);
  const myPendingRequest = myPaymentRequests.find((r) => r.status === 'pending') ?? null;
  const pendingRequestsCount = paymentRequests.filter((r) => r.status === 'pending').length;

  const myJobsCount = customers.filter((c) => c.ownerId === currentUser.id).length;
  const myVideosCount = videos.filter((v) => v.authorId === currentUser.id).length;

  const handleSavePaySettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePaymentSettings({
      ...payForm,
      monthlyPrice: 99,
      upiId: payForm.upiId.trim(),
      accountHolderName: payForm.accountHolderName.trim(),
      bankName: payForm.bankName.trim(),
      accountNumber: payForm.accountNumber.trim(),
      ifscCode: payForm.ifscCode.trim().toUpperCase(),
      supportPhone: payForm.supportPhone.trim(),
    });
    onNotify('Receiving UPI & Bank Account details saved.', 'success');
  };

  const startEditing = () => {
    setEditForm({
      ownerName: currentUser.ownerName,
      shopName: currentUser.shopName,
      phone: currentUser.phone,
      city: currentUser.city,
      specialty: currentUser.specialty,
      bio: currentUser.bio,
    });
    setEditing(true);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm.ownerName.trim() || !editForm.shopName.trim() || !editForm.phone.trim()) {
      onNotify('Owner name, shop name, and phone number are required.', 'error');
      return;
    }
    onUpdateProfile(currentUser.id, {
      ownerName: editForm.ownerName.trim(),
      shopName: editForm.shopName.trim(),
      phone: editForm.phone.trim(),
      city: editForm.city.trim() || 'India',
      specialty: editForm.specialty,
      bio: editForm.bio.trim(),
    });
    setEditing(false);
    onNotify('Shop profile updated.', 'success');
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      shop: {
        shopName: currentUser.shopName,
        ownerName: currentUser.ownerName,
        phone: currentUser.phone,
        email: currentUser.email,
        city: currentUser.city,
      },
      customers: customers.filter((c) =>
        currentUser.role === 'admin' ? true : c.ownerId === currentUser.id
      ),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rd-mobile-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    onNotify('Shop backup downloaded as JSON.', 'success');
  };

  const switchToAdminDemo = () => {
    const admin = users.find((u) => u.role === 'admin' && !u.isSuspended);
    if (admin) {
      onSignIn(admin.email, admin.password);
      onNotify('Switched to Admin Lab Lead account.', 'info');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Page Title */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            My Account
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Shop profile, phone number, subscription & account settings
          </p>
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="min-h-[42px] px-4 rounded-xl bg-[#0D1526] hover:bg-[#131E36] border border-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>

      {/* Shop Profile Card */}
      <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-5 sm:p-6">
        {editing ? (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Edit Shop Profile</h2>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Shop Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.shopName}
                  onChange={(e) => setEditForm({ ...editForm, shopName: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Owner Name
                </label>
                <input
                  type="text"
                  required
                  value={editForm.ownerName}
                  onChange={(e) => setEditForm({ ...editForm, ownerName: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  required
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm font-mono tabular-nums text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">City</label>
                <input
                  type="text"
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  className="w-full min-h-[44px] rounded-xl bg-[#060A12] border border-slate-800 px-3.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Primary Specialty
              </label>
              <select
                value={editForm.specialty}
                onChange={(e) =>
                  setEditForm({ ...editForm, specialty: e.target.value as RepairCategory })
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
                Shop Bio
              </label>
              <textarea
                rows={2}
                value={editForm.bio}
                onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                className="w-full rounded-xl bg-[#060A12] border border-slate-800 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[44px] px-5 rounded-xl bg-[#131E36] text-sm font-semibold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white inline-flex items-center gap-2 cursor-pointer"
              >
                <Check className="h-4 w-4" />
                Save Profile
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-blue-600 to-blue-900 border border-blue-400/30 text-white text-xl font-bold flex items-center justify-center shrink-0">
                  {getInitials(currentUser.shopName)}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold text-white truncate">
                    {currentUser.shopName}
                  </h2>
                  <p className="text-sm text-slate-300 mt-0.5">
                    {currentUser.ownerName} ·{' '}
                    <span className="text-blue-400">
                      {currentUser.role === 'admin' ? 'Admin' : 'Shop Owner'}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">{currentUser.email}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={startEditing}
                className="min-h-[42px] px-4 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-xs font-semibold text-slate-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            </div>

            {currentUser.bio && (
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {currentUser.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Phone className="h-4 w-4 text-blue-400" />
                {currentUser.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-blue-400" />
                {currentUser.city}
              </span>
              <span className="text-slate-400">Specialty: {currentUser.specialty}</span>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/80">
              <div>
                <p className="text-xl font-bold text-white tabular-nums">{myJobsCount}</p>
                <p className="text-xs text-slate-400">Customer Jobs</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white tabular-nums">{myVideosCount}</p>
                <p className="text-xs text-slate-400">Videos</p>
              </div>
              <div>
                <p className="text-xl font-bold text-white tabular-nums">
                  {formatCompactCount(currentUser.followersCount)}
                </p>
                <p className="text-xs text-slate-400">Followers</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Subscription & Tools Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Premium ₹99/mo card */}
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
              <Crown className="h-4 w-4" />
              Premium Learning Subscription
            </div>
            <h3 className="text-lg font-bold text-white">
              {currentUser.isPremium || currentUser.role === 'admin'
                ? `Active — ₹${price} / month`
                : `₹${price} / month (Google Drive Videos)`}
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              {currentUser.isPremium || currentUser.role === 'admin'
                ? 'All Google Drive & Premium training videos are unlocked for your account.'
                : 'YouTube & Instagram videos open FREE. Google Drive training videos unlock after ₹99 account transfer verification.'}
            </p>
            {myPendingRequest && !currentUser.isPremium && currentUser.role !== 'admin' && (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300 pt-1">
                <Clock className="h-3.5 w-3.5 shrink-0" />
                Transfer verification pending (UTR: {myPendingRequest.utrNumber})
              </p>
            )}
          </div>
          {currentUser.role === 'admin' ? (
            <p className="text-xs font-medium text-emerald-400">Included with Admin role</p>
          ) : currentUser.isPremium ? (
            <button
              type="button"
              onClick={onCancelPremium}
              className="min-h-[44px] w-full rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Cancel Subscription
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowPaymentModal(true)}
              className="min-h-[44px] w-full rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
            >
              {myPendingRequest
                ? 'View Verification Status'
                : `Pay ₹${price}/month to Unlock`}
            </button>
          )}
        </div>

        {/* Account Settings & Backup */}
        <div className="rounded-2xl bg-[#0D1526] border border-slate-800/80 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <h3 className="text-lg font-bold text-white">Shop Backup & Access</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Download your customer repair history as JSON for safe keeping or switch roles to
              test the Admin Panel.
            </p>
          </div>
          <div className="space-y-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Notice & Voice Language (India)
              </label>
              <select
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                className="w-full min-h-[42px] rounded-xl bg-[#060A12] border border-slate-800 px-3 text-xs font-medium text-white focus:outline-none focus:border-blue-500"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} ({lang.englishName})
                  </option>
                ))}
              </select>
            </div>
            <PWAInstallButton />
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                className="min-h-[44px] flex-1 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-slate-700/70 text-xs font-semibold text-slate-100 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </button>
              {currentUser.role !== 'admin' && (
                <button
                  type="button"
                  onClick={switchToAdminDemo}
                  className="min-h-[44px] flex-1 rounded-xl bg-[#131E36] hover:bg-[#1A2947] border border-amber-500/30 text-xs font-semibold text-amber-300 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Shield className="h-4 w-4" />
                  Open Admin Demo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Admin Panel (visible when role is admin) */}
      {currentUser.role === 'admin' && (
        <div className="rounded-2xl bg-[#0D1526] border border-amber-500/25 p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Admin Panel</h2>
                <p className="text-xs text-slate-400">
                  Manage registered shop owners and training videos
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoToUpload}
                className="min-h-[40px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Upload Training
              </button>
            </div>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#060A12] border border-slate-800 gap-1">
            <button
              type="button"
              onClick={() => setAdminTab('users')}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                adminTab === 'users' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Users ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('videos')}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                adminTab === 'videos' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Videos ({videos.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setPayForm(paymentSettings);
                setAdminTab('payments');
              }}
              className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                adminTab === 'payments' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Payments{pendingRequestsCount > 0 ? ` (${pendingRequestsCount})` : ''}
            </button>
          </div>

          {adminTab === 'users' ? (
            <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#060A12] overflow-hidden">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {u.shopName}
                      <span className="text-slate-500 mx-1.5">·</span>
                      <span className="font-normal text-slate-300">{u.ownerName}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                      {u.email} · {u.phone} · {u.city} · {u.role}
                      {u.isSuspended ? ' · Suspended' : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {u.role !== 'admin' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateProfile(u.id, { isPremium: !u.isPremium });
                            onNotify(
                              `${u.isPremium ? 'Revoked' : 'Granted'} Premium for ${u.shopName}`,
                              'info'
                            );
                          }}
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                            u.isPremium
                              ? 'bg-amber-950/60 border border-amber-700/60 text-amber-300'
                              : 'bg-[#131E36] border border-slate-700 text-slate-300'
                          }`}
                        >
                          {u.isPremium ? 'Premium On' : `Grant ₹${price}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateProfile(u.id, { isSuspended: !u.isSuspended });
                            onNotify(
                              `${u.isSuspended ? 'Reactivated' : 'Suspended'} ${u.shopName}`,
                              'info'
                            );
                          }}
                          className="min-h-[34px] px-3 rounded-lg bg-[#131E36] border border-slate-700 text-xs font-semibold text-slate-300 hover:text-amber-300 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {u.isSuspended ? 'Activate' : 'Suspend'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteUser(u.id);
                            onNotify(`Removed ${u.shopName}`, 'info');
                          }}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-rose-950/50 border border-rose-800/60 text-rose-300 hover:bg-rose-900/60 cursor-pointer"
                          aria-label={`Remove ${u.shopName}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : adminTab === 'videos' ? (
            <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#060A12] overflow-hidden">
              {videos.map((v) => {
                const parsedKind = v.videoUrl ? parseVideoUrl(v.videoUrl).kind : null;
                const lockedByRule = parsedKind === 'gdrive';
                const freeByRule = parsedKind === 'youtube' || parsedKind === 'instagram';
                const tierLabel = freeByRule
                  ? `Free (${parsedKind === 'youtube' ? 'YouTube' : 'Instagram'})`
                  : lockedByRule
                    ? `Premium ₹${price} (Google Drive)`
                    : v.isPremium
                      ? `Premium ₹${price}`
                      : 'Free';

                return (
                  <div
                    key={v.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        referrerPolicy="no-referrer"
                        className="h-12 w-16 rounded-lg object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white line-clamp-1">{v.title}</p>
                        <p className="text-xs text-slate-400 mt-0.5 truncate">
                          {v.shopName} · {v.category} · {tierLabel}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!freeByRule && !lockedByRule && (
                        <button
                          type="button"
                          onClick={() => onToggleVideoPremium(v.id)}
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                            v.isPremium
                              ? 'bg-amber-950/60 border border-amber-700/60 text-amber-300'
                              : 'bg-[#131E36] border border-slate-700 text-slate-300'
                          }`}
                        >
                          {v.isPremium ? 'Set Free' : 'Set Premium'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteVideo(v.id);
                          onNotify('Video removed.', 'info');
                        }}
                        className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-rose-950/50 border border-rose-800/60 text-rose-300 hover:bg-rose-900/60 cursor-pointer"
                        aria-label={`Delete ${v.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Receiving Account Settings */}
              <form
                onSubmit={handleSavePaySettings}
                className="rounded-xl border border-slate-800/80 bg-[#060A12] p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Landmark className="h-4 w-4 text-blue-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Your Receiving Account (₹{price} Google Drive Unlock)
                    </h3>
                    <p className="text-xs text-slate-400">
                      Users see these details when paying ₹{price} to unlock Google Drive videos.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      UPI ID (PhonePe / GPay / Paytm)
                    </label>
                    <input
                      type="text"
                      value={payForm.upiId}
                      onChange={(e) => setPayForm({ ...payForm, upiId: e.target.value })}
                      placeholder="yourname@okaxis"
                      className="w-full min-h-[42px] rounded-xl bg-[#0D1526] border border-slate-800 px-3 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={payForm.accountHolderName}
                      onChange={(e) =>
                        setPayForm({ ...payForm, accountHolderName: e.target.value })
                      }
                      placeholder="Full name as per bank"
                      className="w-full min-h-[42px] rounded-xl bg-[#0D1526] border border-slate-800 px-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={payForm.bankName}
                      onChange={(e) => setPayForm({ ...payForm, bankName: e.target.value })}
                      placeholder="e.g. State Bank of India"
                      className="w-full min-h-[42px] rounded-xl bg-[#0D1526] border border-slate-800 px-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Account Number
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={payForm.accountNumber}
                      onChange={(e) =>
                        setPayForm({ ...payForm, accountNumber: e.target.value.replace(/[^0-9]/g, '') })
                      }
                      placeholder="Bank account number"
                      className="w-full min-h-[42px] rounded-xl bg-[#0D1526] border border-slate-800 px-3 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      value={payForm.ifscCode}
                      onChange={(e) =>
                        setPayForm({ ...payForm, ifscCode: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. SBIN0001234"
                      className="w-full min-h-[42px] rounded-xl bg-[#0D1526] border border-slate-800 px-3 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Payment Help Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={payForm.supportPhone}
                      onChange={(e) => setPayForm({ ...payForm, supportPhone: e.target.value })}
                      placeholder="10-digit support number"
                      className="w-full min-h-[42px] rounded-xl bg-[#0D1526] border border-slate-800 px-3 text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Save Account Details
                </button>
              </form>

              {/* Transfer Verification Queue */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-300">
                  Transfer Verification Requests ({paymentRequests.length})
                </h3>
                {paymentRequests.length === 0 ? (
                  <div className="rounded-xl border border-slate-800/80 bg-[#060A12] p-6 text-center">
                    <p className="text-xs text-slate-400">
                      No payment transfer requests submitted yet.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-[#060A12] overflow-hidden">
                    {[...paymentRequests]
                      .sort(
                        (a, b) =>
                          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                      )
                      .map((req) => (
                        <div
                          key={req.id}
                          className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-semibold text-white truncate">
                              {req.shopName} · {req.ownerName}
                            </p>
                            <p className="text-xs text-slate-300 font-mono">
                              ₹{req.amount} · {req.method === 'upi' ? 'UPI' : 'Bank'} · UTR:{' '}
                              <span className="text-blue-300">{req.utrNumber}</span>
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {req.phone} · {formatRelativeDate(req.createdAt)}
                              {req.note ? ` · ${req.note}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {req.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onApprovePaymentRequest(req.id)}
                                  className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                                >
                                  Approve & Unlock
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onRejectPaymentRequest(req.id)}
                                  className="min-h-[34px] px-3 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-800/70 text-xs font-semibold text-rose-300 cursor-pointer"
                                >
                                  Reject
                                </button>
                              </>
                            ) : (
                              <span
                                className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                                  req.status === 'approved'
                                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50'
                                    : 'bg-rose-950/60 text-rose-300 border border-rose-800/50'
                                }`}
                              >
                                {req.status === 'approved' ? 'Approved' : 'Rejected'}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Premium ₹99 Account Transfer Modal */}
      {showPaymentModal && (
        <PremiumPaymentModal
          currentUser={currentUser}
          paymentSettings={paymentSettings}
          userRequests={myPaymentRequests}
          onSubmitRequest={onSubmitPaymentRequest}
          onRequireAuth={() => setShowPaymentModal(false)}
          onClose={() => setShowPaymentModal(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
};
