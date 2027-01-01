import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Clapperboard,
  Upload,
  User,
} from 'lucide-react';
import {
  AppTab,
  CustomerJob,
  PaymentSettings,
  PremiumPaymentRequest,
  RepairCategory,
  RepairVideo,
  ShopUser,
  ToastMessage,
} from './types';
import {
  generateTicketNo,
  loadAppLanguage,
  loadCustomers,
  loadFollows,
  loadLoginSkipped,
  loadPaymentRequests,
  loadPaymentSettings,
  loadSessionUserId,
  loadUsers,
  loadVideos,
  saveAppLanguage,
  saveCustomers,
  saveFollows,
  saveLoginSkipped,
  savePaymentRequests,
  savePaymentSettings,
  saveSessionUserId,
  saveUsers,
  saveVideos,
} from './lib/storage';
import { LanguageCode } from './lib/languages';
import { deleteVideoBlob } from './lib/videoStore';
import { deletePhotoBlob } from './lib/photoStore';
import { getInitials } from './lib/assets';
import { BrandLogo } from './components/BrandLogo';
import { ToastContainer } from './components/Toast';
import { AuthPanel } from './components/AuthModal';
import { CustomerDetailsView } from './components/CustomerDetailsView';
import { RepairingReelsView } from './components/RepairingReelsView';
import { UploadVideoView } from './components/UploadVideoView';
import { MyAccountView } from './components/MyAccountView';

const NAV_ITEMS: {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: AppTab.CUSTOMERS,
    label: 'Customer Details',
    shortLabel: 'Customer Details',
    icon: ClipboardList,
  },
  {
    id: AppTab.REELS,
    label: 'Repairing Reels',
    shortLabel: 'Repairing Reels',
    icon: Clapperboard,
  },
  {
    id: AppTab.UPLOAD,
    label: 'Upload Video',
    shortLabel: 'Upload Video',
    icon: Upload,
  },
  {
    id: AppTab.ACCOUNT,
    label: 'My Account',
    shortLabel: 'My Account',
    icon: User,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.CUSTOMERS);
  const [users, setUsers] = useState<ShopUser[]>(() => loadUsers());
  const [sessionUserId, setSessionUserId] = useState<string | null>(() => loadSessionUserId());
  const [loginSkipped, setLoginSkipped] = useState<boolean>(() => loadLoginSkipped());
  const [customers, setCustomers] = useState<CustomerJob[]>(() => loadCustomers());
  const [videos, setVideos] = useState<RepairVideo[]>(() => loadVideos());
  const [followsMap, setFollowsMap] = useState<Record<string, string[]>>(() => loadFollows());
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(() =>
    loadPaymentSettings()
  );
  const [paymentRequests, setPaymentRequests] = useState<PremiumPaymentRequest[]>(() =>
    loadPaymentRequests()
  );
  const [appLanguage, setAppLanguage] = useState<LanguageCode>(
    () => loadAppLanguage() as LanguageCode
  );
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist updates to localStorage
  useEffect(() => saveUsers(users), [users]);
  useEffect(() => saveSessionUserId(sessionUserId), [sessionUserId]);
  useEffect(() => saveLoginSkipped(loginSkipped), [loginSkipped]);
  useEffect(() => saveCustomers(customers), [customers]);
  useEffect(() => saveVideos(videos), [videos]);
  useEffect(() => saveFollows(followsMap), [followsMap]);
  useEffect(() => savePaymentSettings(paymentSettings), [paymentSettings]);
  useEffect(() => savePaymentRequests(paymentRequests), [paymentRequests]);
  useEffect(() => saveAppLanguage(appLanguage), [appLanguage]);

  const currentUser = useMemo(() => {
    if (!sessionUserId) return null;
    const found = users.find((u) => u.id === sessionUserId);
    return found && !found.isSuspended ? found : null;
  }, [users, sessionUserId]);

  const followedIds = useMemo(() => {
    if (!currentUser) return [];
    return followsMap[currentUser.id] ?? [];
  }, [followsMap, currentUser]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Auth handlers
  const handleSignIn = useCallback(
    (email: string, password: string): boolean => {
      const normalized = email.toLowerCase();
      const matched = users.find(
        (u) => u.email.toLowerCase() === normalized && u.password === password && !u.isSuspended
      );
      if (!matched) return false;
      setSessionUserId(matched.id);
      setLoginSkipped(false);
      notify(`Welcome back, ${matched.ownerName}`, 'success');
      return true;
    },
    [users, notify]
  );

  const handleSignUp = useCallback(
    (data: {
      ownerName: string;
      shopName: string;
      phone: string;
      email: string;
      password: string;
      city: string;
      specialty: RepairCategory;
    }) => {
      const exists = users.some(
        (u) => u.email.toLowerCase() === data.email.toLowerCase()
      );
      if (exists) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const newUser: ShopUser = {
        id: `user-${Date.now()}`,
        ownerName: data.ownerName,
        shopName: data.shopName,
        phone: data.phone,
        email: data.email,
        password: data.password,
        city: data.city,
        specialty: data.specialty,
        bio: `${data.specialty} repair specialist at ${data.shopName}.`,
        role: 'owner',
        isPremium: false,
        followersCount: 0,
        createdAt: new Date().toISOString(),
      };
      setUsers((prev) => [...prev, newUser]);
      setSessionUserId(newUser.id);
      setLoginSkipped(false);
      notify(`Shop account created for ${data.shopName}`, 'success');
      return { ok: true };
    },
    [users, notify]
  );

  const handleSkipLogin = useCallback(() => {
    setLoginSkipped(true);
    setActiveTab(AppTab.CUSTOMERS);
  }, []);

  const handleSignOut = useCallback(() => {
    setSessionUserId(null);
    setLoginSkipped(true);
    notify('Signed out of your shop account.', 'info');
  }, [notify]);

  const handleUpdateProfile = useCallback((userId: string, patch: Partial<ShopUser>) => {
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, ...patch } : u))
    );
  }, []);

  const handleDeleteUser = useCallback(
    (userId: string) => {
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      if (sessionUserId === userId) setSessionUserId(null);
    },
    [sessionUserId]
  );

  // Customer job handlers
  const handleAddCustomer = useCallback(
    (
      data: Omit<CustomerJob, 'id' | 'ownerId' | 'ticketNo' | 'createdAt' | 'updatedAt'>
    ): CustomerJob => {
      const nowIso = new Date().toISOString();
      const nextJob: CustomerJob = {
        ...data,
        id: `job-${Date.now()}`,
        ownerId: currentUser?.id ?? 'local-guest',
        ticketNo: generateTicketNo(customers),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setCustomers((prev) => [nextJob, ...prev]);
      return nextJob;
    },
    [currentUser, customers]
  );

  const handleUpdateCustomer = useCallback((id: string, patch: Partial<CustomerJob>) => {
    const nowIso = new Date().toISOString();
    setCustomers((prev) =>
      prev.map((job) => (job.id === id ? { ...job, ...patch, updatedAt: nowIso } : job))
    );
  }, []);

  const handleDeleteCustomer = useCallback((id: string) => {
    setCustomers((prev) => {
      const target = prev.find((job) => job.id === id);
      if (target?.photos?.length) {
        target.photos.forEach((key) => {
          void deletePhotoBlob(key);
        });
      }
      return prev.filter((job) => job.id !== id);
    });
  }, []);

  // Video & social handlers
  const handlePublishVideo = useCallback(
    (
      data: Omit<
        RepairVideo,
        'id' | 'likes' | 'likedBy' | 'views' | 'shares' | 'comments' | 'createdAt'
      >
    ) => {
      const newVideo: RepairVideo = {
        ...data,
        id: `vid-${Date.now()}`,
        likes: 0,
        likedBy: [],
        views: 1,
        shares: 0,
        comments: [],
        createdAt: new Date().toISOString(),
      };
      setVideos((prev) => [newVideo, ...prev]);
    },
    []
  );

  const handleDeleteVideo = useCallback((videoId: string) => {
    setVideos((prev) => {
      const target = prev.find((v) => v.id === videoId);
      if (target?.localVideoKey) {
        void deleteVideoBlob(target.localVideoKey);
      }
      return prev.filter((v) => v.id !== videoId);
    });
  }, []);

  const handleToggleLike = useCallback(
    (videoId: string) => {
      if (!currentUser) return;
      setVideos((prev) =>
        prev.map((v) => {
          if (v.id !== videoId) return v;
          const already = v.likedBy.includes(currentUser.id);
          return {
            ...v,
            likes: Math.max(0, v.likes + (already ? -1 : 1)),
            likedBy: already
              ? v.likedBy.filter((uid) => uid !== currentUser.id)
              : [...v.likedBy, currentUser.id],
          };
        })
      );
    },
    [currentUser]
  );

  const handleAddComment = useCallback(
    (videoId: string, text: string) => {
      if (!currentUser) return;
      setVideos((prev) =>
        prev.map((v) =>
          v.id === videoId
            ? {
                ...v,
                comments: [
                  ...v.comments,
                  {
                    id: `c-${Date.now()}`,
                    userId: currentUser.id,
                    authorName: currentUser.ownerName,
                    shopName: currentUser.shopName,
                    text,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : v
        )
      );
    },
    [currentUser]
  );

  const handleShareVideo = useCallback((videoId: string) => {
    setVideos((prev) =>
      prev.map((v) => (v.id === videoId ? { ...v, shares: v.shares + 1 } : v))
    );
  }, []);

  const handleToggleVideoPremium = useCallback(
    (videoId: string) => {
      setVideos((prev) =>
        prev.map((v) => (v.id === videoId ? { ...v, isPremium: !v.isPremium } : v))
      );
      notify('Video access tier updated.', 'info');
    },
    [notify]
  );

  const handleToggleFollow = useCallback(
    (targetUserId: string) => {
      if (!currentUser || targetUserId === currentUser.id) return;
      const myFollows = followsMap[currentUser.id] ?? [];
      const isFollowing = myFollows.includes(targetUserId);
      setFollowsMap((prev) => ({
        ...prev,
        [currentUser.id]: isFollowing
          ? myFollows.filter((id) => id !== targetUserId)
          : [...myFollows, targetUserId],
      }));
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUserId
            ? { ...u, followersCount: Math.max(0, u.followersCount + (isFollowing ? -1 : 1)) }
            : u
        )
      );
      notify(isFollowing ? 'Unfollowed shop.' : 'Following shop!', 'success');
    },
    [currentUser, followsMap, notify]
  );

  const handleSubmitPaymentRequest = useCallback(
    (data: { method: 'upi' | 'bank'; utrNumber: string; note?: string }) => {
      if (!currentUser) return;
      const newRequest: PremiumPaymentRequest = {
        id: `pay-${Date.now()}`,
        userId: currentUser.id,
        ownerName: currentUser.ownerName,
        shopName: currentUser.shopName,
        phone: currentUser.phone,
        email: currentUser.email,
        amount: paymentSettings.monthlyPrice || 99,
        method: data.method,
        utrNumber: data.utrNumber.trim(),
        note: data.note?.trim() || undefined,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setPaymentRequests((prev) => [newRequest, ...prev]);
      notify('Transfer details submitted! Premium unlocks after verification.', 'success');
    },
    [currentUser, paymentSettings.monthlyPrice, notify]
  );

  const handleApprovePaymentRequest = useCallback(
    (requestId: string) => {
      const target = paymentRequests.find((r) => r.id === requestId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      setPaymentRequests((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, status: 'approved', reviewedAt: nowIso } : r
        )
      );
      handleUpdateProfile(target.userId, {
        isPremium: true,
        premiumExpiresAt: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
      });
      notify(`Approved ₹${target.amount} transfer — unlocked ${target.shopName}.`, 'success');
    },
    [paymentRequests, handleUpdateProfile, notify]
  );

  const handleRejectPaymentRequest = useCallback(
    (requestId: string) => {
      const target = paymentRequests.find((r) => r.id === requestId);
      if (!target) return;
      const nowIso = new Date().toISOString();
      setPaymentRequests((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, status: 'rejected', reviewedAt: nowIso } : r
        )
      );
      notify(`Rejected transfer request from ${target.shopName}.`, 'info');
    },
    [paymentRequests, notify]
  );

  const handleSavePaymentSettings = useCallback((nextSettings: PaymentSettings) => {
    setPaymentSettings(nextSettings);
  }, []);

  const handleCancelPremium = useCallback(() => {
    if (!currentUser) return;
    handleUpdateProfile(currentUser.id, { isPremium: false, premiumExpiresAt: undefined });
    notify('Premium plan cancelled.', 'info');
  }, [currentUser, handleUpdateProfile, notify]);

  if (!currentUser && !loginSkipped) {
    return (
      <div className="min-h-screen bg-[#060A12] text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <AuthPanel
            users={users}
            onSignIn={handleSignIn}
            onSignUp={handleSignUp}
            onSkip={handleSkipLogin}
            heading="Welcome to RD Mobile Repair Pro"
          />
        </div>
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060A12] text-slate-100 flex">
      {/* Desktop Left Navigation Rail (exact 4 tabs in exact order) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-[#080E1A] border-r border-slate-800/80 p-5 justify-between no-print">
        <div className="space-y-8">
          <button
            type="button"
            onClick={() => setActiveTab(AppTab.CUSTOMERS)}
            className="flex items-center gap-3 text-left w-full cursor-pointer"
          >
            <BrandLogo size="md" />
            <span className="text-base font-bold text-white leading-tight whitespace-nowrap truncate">
              RD Mobile Repair Pro
            </span>
          </button>

          <nav className="space-y-1.5" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full min-h-[46px] flex items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-[#131E36] hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab(AppTab.ACCOUNT)}
          className="flex items-center gap-3 rounded-xl bg-[#0D1526] hover:bg-[#131E36] border border-slate-800/80 p-3 text-left transition-colors cursor-pointer"
        >
          <div className="h-9 w-9 rounded-full bg-blue-600/25 border border-blue-500/30 text-blue-300 text-xs font-bold flex items-center justify-center shrink-0">
            {currentUser ? getInitials(currentUser.shopName) : 'RD'}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {currentUser ? currentUser.shopName : 'Sign In'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {currentUser ? currentUser.ownerName : 'Shop owner account'}
            </p>
          </div>
        </button>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Compact Mobile Top Bar (<=56px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#060A12]/90 backdrop-blur-md border-b border-slate-800/80 px-4 flex items-center justify-between gap-4 no-print">
          <button
            type="button"
            onClick={() => setActiveTab(AppTab.CUSTOMERS)}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <BrandLogo size="sm" />
            <span className="text-[15px] font-bold text-white whitespace-nowrap truncate">
              RD Mobile Repair Pro
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(AppTab.ACCOUNT)}
            className="h-9 w-9 rounded-full bg-blue-600/20 border border-blue-500/30 text-blue-300 text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer"
            aria-label="Open My Account"
          >
            {currentUser ? getInitials(currentUser.shopName) : <User className="h-4 w-4" />}
          </button>
        </header>

        {/* Main View Area */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-24 lg:py-8">
          {activeTab === AppTab.CUSTOMERS && (
            <CustomerDetailsView
              customers={customers}
              currentUser={currentUser}
              language={appLanguage}
              onChangeLanguage={setAppLanguage}
              onAddCustomer={handleAddCustomer}
              onUpdateCustomer={handleUpdateCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onRequireAuth={() => setShowAuthModal(true)}
              onNotify={notify}
            />
          )}

          {activeTab === AppTab.REELS && (
            <RepairingReelsView
              videos={videos}
              users={users}
              currentUser={currentUser}
              followedIds={followedIds}
              paymentSettings={paymentSettings}
              paymentRequests={paymentRequests}
              onToggleLike={handleToggleLike}
              onAddComment={handleAddComment}
              onShareVideo={handleShareVideo}
              onToggleFollow={handleToggleFollow}
              onSubmitPaymentRequest={handleSubmitPaymentRequest}
              onRequireAuth={() => setShowAuthModal(true)}
              onNotify={notify}
            />
          )}

          {activeTab === AppTab.UPLOAD && (
            <UploadVideoView
              currentUser={currentUser}
              users={users}
              videos={videos}
              onPublishVideo={handlePublishVideo}
              onDeleteVideo={handleDeleteVideo}
              onOpenReels={() => setActiveTab(AppTab.REELS)}
              onSignIn={handleSignIn}
              onSignUp={handleSignUp}
              onNotify={notify}
            />
          )}

          {activeTab === AppTab.ACCOUNT && (
            <MyAccountView
              currentUser={currentUser}
              users={users}
              customers={customers}
              videos={videos}
              paymentSettings={paymentSettings}
              paymentRequests={paymentRequests}
              onSignIn={handleSignIn}
              onSignUp={handleSignUp}
              onSignOut={handleSignOut}
              onUpdateProfile={handleUpdateProfile}
              onDeleteUser={handleDeleteUser}
              onToggleVideoPremium={handleToggleVideoPremium}
              onDeleteVideo={handleDeleteVideo}
              onSubmitPaymentRequest={handleSubmitPaymentRequest}
              onApprovePaymentRequest={handleApprovePaymentRequest}
              onRejectPaymentRequest={handleRejectPaymentRequest}
              onSavePaymentSettings={handleSavePaymentSettings}
              onCancelPremium={handleCancelPremium}
              onGoToUpload={() => setActiveTab(AppTab.UPLOAD)}
              language={appLanguage}
              onChangeLanguage={setAppLanguage}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Fixed 4-Tab Mobile Bottom Navigation Bar — Exact Required Order */}
      <nav
        aria-label="Primary bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#080E1A]/95 backdrop-blur-md border-t border-slate-800/90 pb-safe no-print"
      >
        <div className="grid grid-cols-4 h-16 items-center px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-xl px-1 transition-colors cursor-pointer ${
                  active ? 'text-blue-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap truncate max-w-full">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sign In / Signup Modal */}
      {showAuthModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAuthModal(false)}
        >
          <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <AuthPanel
              users={users}
              onSignIn={handleSignIn}
              onSignUp={handleSignUp}
              onClose={() => setShowAuthModal(false)}
            />
          </div>
        </div>
      )}

      {/* Toasts */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
