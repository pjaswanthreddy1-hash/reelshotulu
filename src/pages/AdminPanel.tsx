import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Film,
  Clapperboard,
  Package,
  MessageSquareQuote,
  Inbox,
  Settings,
  Save,
  Eye,
  LogOut,
  Plus,
  Trash2,
  Upload,
  Lock,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Phone,
  RotateCcw,
  Download,
  Cloud,
  HardDrive,
  Loader2,
  EyeOff,
  SlidersHorizontal,
  Video,
  Image as ImageIcon,
  Pencil,
  Check,
  X,
  ArrowLeft,
} from 'lucide-react';
import type {
  BookingInquiry,
  PackageItem,
  ReelItem,
  ServiceItem,
  SiteData,
  TestimonialItem,
} from '../types';
import {
  changeAdminPassword,
  deleteBookingApi,
  fetchBookings,
  loginAdmin,
  resetSiteDataApi,
  saveSiteDataApi,
  setStoredToken,
  updateBookingApi,
  uploadMediaFile,
  verifyAdminSession,
  type StorageMode,
} from '../lib/api';
import { BrandLogo } from '../components/BrandLogo';
import { parseReelMedia } from '../components/ReelPlayer';

interface AdminPanelProps {
  siteData: SiteData;
  storageMode: StorageMode;
  onSiteDataUpdated: (next: SiteData, mode: StorageMode) => void;
  onBackToSite: () => void;
}

type AdminTab =
  | 'overview'
  | 'brand'
  | 'reels'
  | 'editingBay'
  | 'services'
  | 'packages'
  | 'testimonials'
  | 'bookings'
  | 'settings';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  siteData,
  storageMode,
  onSiteDataUpdated,
  onBackToSite,
}) => {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [draft, setDraft] = useState<SiteData>(siteData);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [bookings, setBookings] = useState<BookingInquiry[]>([]);
  const [bookingsFilter, setBookingsFilter] = useState<string>('all');
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [reelCategoryFilter, setReelCategoryFilter] = useState<string>('All');
  const [newCategoryName, setNewCategoryName] = useState<string>('');
  const [editingCategory, setEditingCategory] = useState<{ oldName: string; value: string } | null>(null);

  const [newPasscode, setNewPasscode] = useState('');
  const [currentMode, setCurrentMode] = useState<StorageMode>(storageMode);

  useEffect(() => {
    setDraft(siteData);
  }, [siteData]);

  useEffect(() => {
    setCurrentMode(storageMode);
  }, [storageMode]);

  useEffect(() => {
    verifyAdminSession()
      .then((res) => {
        setAuthenticated(res.authenticated);
        if (res.storageMode) setCurrentMode(res.storageMode);
      })
      .catch(() => setAuthenticated(false))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    setLoadingBookings(true);
    fetchBookings()
      .then((list) => setBookings(list))
      .catch(() => {})
      .finally(() => setLoadingBookings(false));
  }, [authenticated]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const updateDraft = (updater: (prev: SiteData) => SiteData) => {
    setDraft((prev) => updater(prev));
    setHasUnsaved(true);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await loginAdmin(passwordInput);
      setAuthenticated(true);
      setCurrentMode(res.storageMode);
      setPasswordInput('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Invalid passcode');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setStoredToken('');
    setAuthenticated(false);
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      const res = await saveSiteDataApi(draft);
      setHasUnsaved(false);
      setCurrentMode(res.storageMode);
      onSiteDataUpdated(res.site, res.storageMode);
      showToast('ok', 'Published! Changes are now live on the customer website.');
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Failed to publish changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset all website content back to default Reelshotulu settings?')) return;
    setSaving(true);
    try {
      const res = await resetSiteDataApi();
      setDraft(res.site);
      setHasUnsaved(false);
      onSiteDataUpdated(res.site, res.storageMode);
      showToast('ok', 'Website restored to default Reelshotulu template.');
    } catch {
      showToast('err', 'Failed to reset site data.');
    } finally {
      setSaving(false);
    }
  };

  const handleMediaUpload = async (
    file: File,
    reelId: string,
    field: 'posterUrl' | 'videoUrl'
  ) => {
    setUploadingId(`${reelId}-${field}`);
    try {
      const res = await uploadMediaFile(file);
      updateDraft((prev) => ({
        ...prev,
        reels: prev.reels.map((r) => (r.id === reelId ? { ...r, [field]: res.url } : r)),
      }));
      showToast(
        'ok',
        field === 'videoUrl'
          ? 'Video uploaded! Click Publish Changes Live to go live.'
          : res.mode === 'inline'
            ? 'Cover image saved! Click Publish Changes Live.'
            : 'Image uploaded! Click Publish Changes Live.'
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleBulkVideoUpload = async (files: FileList, targetCategory: string) => {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;
    setUploadingId('bulk-videos');
    try {
      const categoryName = targetCategory === 'All' ? 'Weddings' : targetCategory;
      const createdReels: ReelItem[] = [];
      for (const file of fileArray) {
        const res = await uploadMediaFile(file);
        const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        createdReels.push({
          id: `reel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle || `${categoryName} Reel`,
          client: `${categoryName} Shoot`,
          category: categoryName,
          location: draft.brand.city || 'Hyderabad',
          duration: '0:30',
          views: 'HD VIDEO',
          posterUrl: '',
          videoUrl: res.url,
          externalUrl: draft.brand.instagramUrl || '',
          storySummary: `${categoryName} reel shot & edited by ${draft.brand.name}.`,
          editTags: ['4K Vertical', 'Color Graded'],
          featured: false,
          visible: true,
        });
      }
      updateDraft((prev) => ({
        ...prev,
        reels: [...createdReels, ...prev.reels],
      }));
      showToast(
        'ok',
        `Uploaded ${createdReels.length} video(s) into "${categoryName}"! Click Publish Changes Live.`
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Bulk video upload failed.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleEditingBayUpload = async (
    file: File,
    field: 'rawVideoUrl' | 'finalVideoUrl' | 'posterUrl'
  ) => {
    setUploadingId(`editingBay-${field}`);
    try {
      const res = await uploadMediaFile(file);
      updateDraft((prev) => ({
        ...prev,
        editingBay: {
          rawVideoUrl: prev.editingBay?.rawVideoUrl || '',
          finalVideoUrl: prev.editingBay?.finalVideoUrl || '',
          posterUrl: prev.editingBay?.posterUrl || '/posters/car-delivery.jpg',
          title: prev.editingBay?.title || 'RAW CAMERA FOOTAGE VS. THE FINAL CUT',
          subtitle:
            prev.editingBay?.subtitle ||
            'Slide across the frame to compare ungraded raw camera footage against our color-graded, beat-synced final export.',
          [field]: res.url,
        },
      }));
      showToast(
        'ok',
        field === 'rawVideoUrl'
          ? 'RAW video uploaded! Click Publish Changes Live.'
          : field === 'finalVideoUrl'
            ? 'FINAL video uploaded! Click Publish Changes Live.'
            : 'Cover image uploaded! Click Publish Changes Live.'
      );
    } catch (err) {
      showToast('err', err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleBookingUpdate = async (
    id: string,
    updates: { status?: BookingInquiry['status']; notes?: string }
  ) => {
    try {
      const updated = await updateBookingApi(id, updates);
      setBookings(updated);
      showToast('ok', 'Booking status updated.');
    } catch {
      showToast('err', 'Could not update booking.');
    }
  };

  const handleBookingDelete = async (id: string) => {
    if (!window.confirm('Delete this booking inquiry permanently?')) return;
    try {
      const updated = await deleteBookingApi(id);
      setBookings(updated);
      showToast('ok', 'Booking removed.');
    } catch {
      showToast('err', 'Could not delete booking.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reelshotulu-site-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed.brand || !parsed.services || !parsed.reels) {
          throw new Error('Invalid Reelshotulu backup file');
        }
        setDraft(parsed);
        setHasUnsaved(true);
        showToast('ok', 'Backup imported into draft! Click Publish Live to apply.');
      } catch {
        showToast('err', 'Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
  };

  // Auth loading state
  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#141722] flex items-center justify-center text-zinc-300">
        <Loader2 className="w-6 h-6 animate-spin text-[#FF5747]" />
      </div>
    );
  }

  // Studio Admin Login Gate
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#141722] via-[#1B2030] to-[#121520] text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[540px] h-[540px] rounded-full bg-[#D9251A]/18 blur-[130px]" />

        <div className="relative z-10 w-full max-w-md border border-white/15 bg-[#191D2B]/95 backdrop-blur-xl p-8 shadow-2xl">
          <div className="flex justify-center mb-5">
            <BrandLogo name={siteData.brand.name} size="md" showPillars />
          </div>

          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E82A1E]/15 border border-[#E82A1E]/40 font-mono-tech text-[10px] tracking-[0.2em] text-[#FF5747] uppercase">
              <Lock className="w-3 h-3" /> DIRECTOR’S CONTROL ROOM
            </div>
            <h1 className="font-display text-3xl tracking-wide mt-3">STUDIO ADMIN LOGIN</h1>
            <p className="text-xs text-zinc-400 mt-1">
              Manage reels, services, pricing, client bookings &amp; live site visibility.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block font-mono-tech text-[10px] uppercase tracking-widest text-zinc-400 mb-1.5">
                Studio Passcode
              </label>
              <input
                type="password"
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Enter studio passcode"
                autoFocus
                className="w-full rounded-xl bg-black/60 border border-white/15 focus:border-[#E82A1E] outline-none px-4 py-3 text-sm text-white"
              />
            </div>

            {loginError && (
              <div className="rounded-xl bg-red-500/15 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3.5 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_0_24px_rgba(232,42,30,0.4)] transition cursor-pointer"
            >
              {loggingIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
              Unlock Control Room
            </button>
          </form>

          <div className="mt-5 rounded-xl bg-white/[0.03] border border-white/10 p-3 text-center">
            <div className="font-mono-tech text-[10px] text-zinc-400">
              DEFAULT PASSCODE: <span className="text-white font-semibold">reelshotulu2026</span>
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              Change anytime in Settings or via ADMIN_PASSWORD env var on Vercel.
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToSite}
            className="mt-5 w-full py-2.5 text-xs font-mono-tech text-zinc-400 hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Customer Website
          </button>
        </div>
      </div>
    );
  }

  const newBookingsCount = bookings.filter((b) => b.status === 'new').length;
  const filteredBookings =
    bookingsFilter === 'all' ? bookings : bookings.filter((b) => b.status === bookingsFilter);

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'brand', label: 'Brand & Hero', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'reels', label: 'Reels & Videos', icon: <Film className="w-4 h-4" />, badge: draft.reels.length },
    { id: 'editingBay', label: 'Raw vs Final Video', icon: <SlidersHorizontal className="w-4 h-4" /> },
    { id: 'services', label: 'Services', icon: <Clapperboard className="w-4 h-4" />, badge: draft.services.length },
    { id: 'packages', label: 'Packages', icon: <Package className="w-4 h-4" /> },
    { id: 'testimonials', label: 'Testimonials', icon: <MessageSquareQuote className="w-4 h-4" /> },
    { id: 'bookings', label: 'Bookings', icon: <Inbox className="w-4 h-4" />, badge: newBookingsCount },
    { id: 'settings', label: 'Visibility & Deploy', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#161925] text-[#F5F5F7] flex flex-col lg:flex-row">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-center gap-2.5 text-sm font-medium ${
            toast.type === 'ok'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-100'
              : 'bg-red-950/90 border-red-500/50 text-red-100'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )}
          {toast.text}
        </div>
      )}

      {/* Left Sidebar Navigation */}
      <aside className="lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#11141E] flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-white/10 flex items-center justify-between lg:block">
            <BrandLogo name={draft.brand.name} size="sm" />
            <div className="font-mono-tech text-[10px] tracking-[0.2em] text-[#FF5747] uppercase lg:mt-2">
              STUDIO ADMIN OS
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#E82A1E] text-white shadow-[0_0_20px_rgba(232,42,30,0.35)]'
                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono-tech text-[10px] ${
                      tab === item.id ? 'bg-black/30 text-white' : 'bg-white/10 text-zinc-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#E82A1E]" /> View Live Website
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-xl text-xs text-zinc-400 hover:text-red-300 flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top Command Bar */}
        <header className="sticky top-0 z-30 border-b border-white/10 bg-[#161925]/92 backdrop-blur-xl px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-syne font-bold text-lg sm:text-xl text-white capitalize">
              {navItems.find((n) => n.id === tab)?.label}
            </h2>
            <p className="font-mono-tech text-[10px] text-zinc-400 uppercase tracking-wider">
              {currentMode === 'github'
                ? 'GITHUB REPO SYNC ACTIVE (PERMANENT STORAGE)'
                : currentMode === 'vercel-kv'
                  ? 'CLOUD SYNC ACTIVE (VERCEL KV)'
                  : currentMode === 'local-file'
                    ? 'LOCAL PERSISTENT STORAGE ACTIVE'
                    : 'PREVIEW MODE (ADD GITHUB_TOKEN ON VERCEL FOR PERMANENT SYNC)'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToSite}
              className="lg:hidden px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Site
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="Sign Out"
              className="lg:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-zinc-400 hover:text-red-300 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handlePublish}
              disabled={saving}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer ${
                hasUnsaved
                  ? 'bg-[#E82A1E] hover:bg-[#ff3b2d] text-white glow-crimson'
                  : 'bg-white/10 hover:bg-white/15 text-zinc-200 border border-white/15'
              }`}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {hasUnsaved ? 'Publish Changes Live' : 'Saved & Live'}
            </button>
          </div>
        </header>

        <div className="p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-8">
          {/* ================= OVERVIEW TAB ================= */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: 'Published Reels',
                    val: draft.reels.filter((r) => r.visible).length,
                    sub: `${draft.reels.length} total in vault`,
                  },
                  {
                    label: 'Active Services',
                    val: draft.services.filter((s) => s.visible).length,
                    sub: 'Event + Digital',
                  },
                  {
                    label: 'New Inquiries',
                    val: newBookingsCount,
                    sub: `${bookings.length} total leads`,
                  },
                  {
                    label: 'Client Stories',
                    val: draft.testimonials.filter((t) => t.visible).length,
                    sub: 'Visible on site',
                  },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5"
                  >
                    <div className="font-mono-tech text-[10px] uppercase tracking-widest text-zinc-400">
                      {card.label}
                    </div>
                    <div className="font-display text-4xl text-white mt-2">{card.val}</div>
                    <div className="text-xs text-zinc-500 mt-1">{card.sub}</div>
                  </div>
                ))}
              </div>

              {/* Storage Status Banner */}
              <div className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[#E82A1E]/20 border border-[#E82A1E]/40 flex items-center justify-center text-[#FF5747] shrink-0">
                    {currentMode === 'github' || currentMode === 'vercel-kv' ? (
                      <Cloud className="w-5 h-5" />
                    ) : (
                      <HardDrive className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="font-syne font-bold text-white text-sm">
                      Storage Engine:{' '}
                      <span className="text-[#FF5747] uppercase">{currentMode}</span>
                    </div>
                    <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
                      {currentMode === 'github'
                        ? 'Connected directly to your GitHub Repository! Every change and booking is saved permanently to cms-data/ in GitHub and goes live immediately across all devices.'
                        : currentMode === 'vercel-kv'
                          ? 'Connected to Upstash Redis / Vercel KV! Every change published here instantly syncs globally across all customer devices.'
                          : currentMode === 'local-file'
                            ? 'Running on local Studio Server — all edits, bookings, and uploaded MP4/JPG files persist directly to server/data/ & server/uploads/.'
                            : 'Running in Vercel Preview mode. Add GITHUB_TOKEN in Vercel Environment Variables to save all Admin edits & bookings permanently in your GitHub repository.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-medium text-white shrink-0 cursor-pointer"
                >
                  Deploy &amp; Sync Guide
                </button>
              </div>

              {/* Recent Bookings Snapshot */}
              <div className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-syne font-bold text-white">Latest Client Call Sheets</h3>
                  <button
                    type="button"
                    onClick={() => setTab('bookings')}
                    className="text-xs font-mono-tech text-[#FF5747] hover:underline cursor-pointer"
                  >
                    Open Full Inbox →
                  </button>
                </div>
                {bookings.length === 0 ? (
                  <p className="text-xs text-zinc-500">No bookings yet.</p>
                ) : (
                  <div className="space-y-3">
                    {bookings.slice(0, 3).map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl bg-black/40 border border-white/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-sm text-white">
                            {b.name}{' '}
                            <span className="font-mono-tech text-[11px] text-zinc-400">
                              • {b.phone}
                            </span>
                          </div>
                          <div className="text-xs text-zinc-400">
                            {b.serviceType} • {b.location} {b.eventDate ? `• ${b.eventDate}` : ''}
                          </div>
                        </div>
                        <span className="self-start sm:self-center px-2.5 py-1 rounded-full bg-[#E82A1E]/20 border border-[#E82A1E]/40 font-mono-tech text-[10px] uppercase text-[#FF6152]">
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= BRAND & HERO TAB ================= */}
          {tab === 'brand' && (
            <div className="space-y-6">
              <section className="rounded-2xl border border-white/10 bg-[#0b0c12] p-6 space-y-4">
                <h3 className="font-syne font-bold text-white text-base border-b border-white/10 pb-3">
                  Brand Identity &amp; Contact (Syncs to Header, Footer &amp; 3D Digital Card!)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Brand Name
                    </label>
                    <input
                      value={draft.brand.name}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, brand: { ...p.brand, name: e.target.value } }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      City / Base
                    </label>
                    <input
                      value={draft.brand.city}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, brand: { ...p.brand, city: e.target.value } }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Signature Tagline (Script)
                    </label>
                    <input
                      value={draft.brand.tagline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, tagline: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Business Tagline
                    </label>
                    <input
                      value={draft.brand.businessTagline}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, businessTagline: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Phone Numbers (comma separated)
                    </label>
                    <input
                      value={draft.brand.phones.join(', ')}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: {
                            ...p.brand,
                            phones: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      WhatsApp Number (with country code, e.g. 917760382748)
                    </label>
                    <input
                      value={draft.brand.whatsappNumber}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, whatsappNumber: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Studio Email
                    </label>
                    <input
                      value={draft.brand.email}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, brand: { ...p.brand, email: e.target.value } }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Instagram URL
                    </label>
                    <input
                      value={draft.brand.instagramUrl}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, instagramUrl: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                {/* Top Announcement Banner */}
                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <label className="inline-flex items-center gap-2.5 text-xs text-zinc-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.brand.announcementEnabled}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          brand: { ...p.brand, announcementEnabled: e.target.checked },
                        }))
                      }
                      className="accent-[#E82A1E] w-4 h-4"
                    />
                    Show Top Announcement Ribbon on Customer Site
                  </label>
                  <input
                    value={draft.brand.announcementText}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, announcementText: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                  />
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-[#0b0c12] p-6 space-y-4">
                <h3 className="font-syne font-bold text-white text-base border-b border-white/10 pb-3">
                  Act I — Hero Storytelling Copy &amp; Counters
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Headline Line 1
                    </label>
                    <input
                      value={draft.hero.headlineLine1}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, headlineLine1: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Headline Line 2
                    </label>
                    <input
                      value={draft.hero.headlineLine2}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, headlineLine2: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Headline Crimson Accent
                    </label>
                    <input
                      value={draft.hero.headlineAccent}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, headlineAccent: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                    Hero Subheadline
                  </label>
                  <textarea
                    rows={2}
                    value={draft.hero.subheadline}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        hero: { ...p.hero, subheadline: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Featured Reel on Hero 3D Monitor
                    </label>
                    <select
                      value={draft.hero.featuredReelId}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, featuredReelId: e.target.value },
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    >
                      {draft.reels.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.category})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Hero Badge Text
                    </label>
                    <input
                      value={draft.hero.badge}
                      onChange={(e) =>
                        updateDraft((p) => ({ ...p, hero: { ...p.hero, badge: e.target.value } }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  {draft.hero.stats.map((st, idx) => (
                    <div key={st.id} className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-2">
                      <input
                        value={st.value}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            hero: {
                              ...p.hero,
                              stats: p.hero.stats.map((s, i) =>
                                i === idx ? { ...s, value: e.target.value } : s
                              ),
                            },
                          }))
                        }
                        className="w-full rounded-lg bg-black/60 border border-white/15 px-2.5 py-1.5 text-sm font-bold text-white"
                        placeholder="500+"
                      />
                      <input
                        value={st.label}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            hero: {
                              ...p.hero,
                              stats: p.hero.stats.map((s, i) =>
                                i === idx ? { ...s, label: e.target.value } : s
                              ),
                            },
                          }))
                        }
                        className="w-full rounded-lg bg-black/60 border border-white/15 px-2.5 py-1.5 text-xs text-zinc-300"
                        placeholder="Reels Delivered"
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* ================= REELS & MULTI-VIDEO VAULT TAB ================= */}
          {tab === 'reels' && (() => {
            const managedCategories = Array.from(
              new Set(
                (draft.reelCategories && draft.reelCategories.length > 0
                  ? draft.reelCategories
                  : ['Weddings', 'Car Delivery', 'Brand Promo', 'Corporate']
                ).concat(draft.reels.map((r) => r.category).filter(Boolean))
              )
            );

            const handleAddCategory = () => {
              const trimmed = newCategoryName.trim();
              if (!trimmed) return;
              if (managedCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
                showToast('err', `Category "${trimmed}" already exists.`);
                return;
              }
              updateDraft((p) => ({
                ...p,
                reelCategories: [...managedCategories, trimmed],
              }));
              setNewCategoryName('');
              setReelCategoryFilter(trimmed);
              showToast('ok', `Added category "${trimmed}". Click Publish Changes Live to save.`);
            };

            const handleSaveCategoryRename = () => {
              if (!editingCategory) return;
              const nextName = editingCategory.value.trim();
              const oldName = editingCategory.oldName;
              if (!nextName || nextName === oldName) {
                setEditingCategory(null);
                return;
              }
              if (
                managedCategories.some(
                  (c) => c !== oldName && c.toLowerCase() === nextName.toLowerCase()
                )
              ) {
                showToast('err', `Category "${nextName}" already exists.`);
                return;
              }
              updateDraft((p) => ({
                ...p,
                reelCategories: managedCategories.map((c) => (c === oldName ? nextName : c)),
                reels: p.reels.map((r) => (r.category === oldName ? { ...r, category: nextName } : r)),
              }));
              if (reelCategoryFilter === oldName) {
                setReelCategoryFilter(nextName);
              }
              setEditingCategory(null);
              showToast('ok', `Renamed "${oldName}" to "${nextName}" across all reels.`);
            };

            const handleDeleteCategory = (catName: string) => {
              const remaining = managedCategories.filter((c) => c !== catName);
              if (remaining.length === 0) {
                showToast('err', 'Keep at least one category.');
                return;
              }
              const countInCat = draft.reels.filter((r) => r.category === catName).length;
              const fallbackCat = remaining[0];
              if (
                countInCat > 0 &&
                !window.confirm(
                  `Delete category "${catName}"? Its ${countInCat} video(s) will be moved to "${fallbackCat}".`
                )
              ) {
                return;
              }
              updateDraft((p) => ({
                ...p,
                reelCategories: remaining,
                reels: p.reels.map((r) => (r.category === catName ? { ...r, category: fallbackCat } : r)),
              }));
              if (reelCategoryFilter === catName) {
                setReelCategoryFilter('All');
              }
              showToast('ok', `Deleted category "${catName}".`);
            };

            const filteredAdminReels =
              reelCategoryFilter === 'All'
                ? draft.reels
                : draft.reels.filter((r) => r.category === reelCategoryFilter);
            const activeCategoryForNew =
              reelCategoryFilter === 'All' ? managedCategories[0] || 'Weddings' : reelCategoryFilter;

            return (
              <div className="space-y-5">
                {/* Category Manager + Add Single / Bulk Multi-Video Upload */}
                <div className="rounded-2xl border border-white/10 bg-[#0b0c12] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-syne font-bold text-white text-sm sm:text-base">
                        Categories &amp; Multiple Videos
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Create, rename, or delete categories below, and upload as many videos as you want inside each category.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition">
                        {uploadingId === 'bulk-videos' ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#E82A1E]" />
                        ) : (
                          <Video className="w-4 h-4 text-[#FF5747]" />
                        )}
                        Bulk Upload Videos ({activeCategoryForNew})
                        <input
                          type="file"
                          accept="video/*"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files.length > 0) {
                              handleBulkVideoUpload(e.target.files, activeCategoryForNew);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          const newReel: ReelItem = {
                            id: `reel-${Date.now()}`,
                            title: `New ${activeCategoryForNew} Reel`,
                            client: 'Client Name',
                            category: activeCategoryForNew,
                            location: draft.brand.city || 'Hyderabad',
                            duration: '0:35',
                            views: '4K • 60FPS',
                            posterUrl: '',
                            videoUrl: '',
                            externalUrl: draft.brand.instagramUrl,
                            storySummary: 'Describe the shoot vibe, angles, and editing style here.',
                            editTags: ['4K Vertical', 'Color Graded'],
                            featured: false,
                            visible: true,
                          };
                          updateDraft((p) => ({ ...p, reels: [newReel, ...p.reels] }));
                        }}
                        className="px-4 py-2.5 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Add Reel to {activeCategoryForNew}
                      </button>
                    </div>
                  </div>

                  {/* Add New Category Bar */}
                  <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-white/10">
                    <input
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCategory();
                        }
                      }}
                      placeholder="New category name (e.g. Saree Ceremonies, Haldi, Birthdays...)"
                      className="flex-1 rounded-xl bg-black/60 border border-white/15 focus:border-[#E82A1E] outline-none px-3.5 py-2 text-xs text-white placeholder:text-zinc-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCategory}
                      className="px-4 py-2 rounded-xl bg-white/10 hover:bg-[#E82A1E] border border-white/15 hover:border-[#E82A1E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Category
                    </button>
                  </div>

                  {/* Editable Category Chips (Filter + Rename + Delete) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReelCategoryFilter('All')}
                      className={`px-3.5 py-1.5 rounded-full font-mono-tech text-[11px] uppercase tracking-wider transition cursor-pointer ${
                        reelCategoryFilter === 'All'
                          ? 'bg-[#E82A1E] text-white'
                          : 'bg-white/5 text-zinc-300 border border-white/10 hover:border-white/30'
                      }`}
                    >
                      All ({draft.reels.length})
                    </button>

                    {managedCategories.map((cat) => {
                      const count = draft.reels.filter((r) => r.category === cat).length;
                      const isEditingThis = editingCategory?.oldName === cat;
                      const isActive = reelCategoryFilter === cat;

                      if (isEditingThis) {
                        return (
                          <div
                            key={cat}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-black border border-[#E82A1E]"
                          >
                            <input
                              value={editingCategory.value}
                              onChange={(e) =>
                                setEditingCategory({ oldName: cat, value: e.target.value })
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveCategoryRename();
                                if (e.key === 'Escape') setEditingCategory(null);
                              }}
                              autoFocus
                              className="w-28 bg-transparent text-xs text-white outline-none px-1.5"
                            />
                            <button
                              type="button"
                              onClick={handleSaveCategoryRename}
                              className="p-1 text-emerald-400 hover:text-emerald-300 cursor-pointer"
                              title="Save category name"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCategory(null)}
                              className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                              title="Cancel"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={cat}
                          className={`inline-flex items-center rounded-full border transition ${
                            isActive
                              ? 'bg-[#E82A1E] border-[#E82A1E] text-white'
                              : 'bg-white/5 border-white/15 text-zinc-200 hover:border-white/35'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setReelCategoryFilter(cat)}
                            className="pl-3.5 pr-2 py-1.5 font-mono-tech text-[11px] uppercase tracking-wider cursor-pointer"
                          >
                            {cat} ({count})
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategory({ oldName: cat, value: cat })}
                            title={`Rename "${cat}"`}
                            className={`p-1.5 transition cursor-pointer ${
                              isActive ? 'text-white/80 hover:text-white' : 'text-zinc-400 hover:text-white'
                            }`}
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            title={`Delete "${cat}"`}
                            className={`pr-2.5 pl-1 py-1.5 transition cursor-pointer ${
                              isActive ? 'text-white/80 hover:text-white' : 'text-zinc-400 hover:text-red-400'
                            }`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredAdminReels.map((reel) => (
                    <div
                      key={reel.id}
                      className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5 grid grid-cols-1 md:grid-cols-12 gap-5"
                    >
                      {/* Live Video OR Poster Preview + Prominent Video & Cover Upload Buttons */}
                      <div className="md:col-span-3 space-y-2.5">
                        <div className="aspect-[9/14] rounded-2xl overflow-hidden border border-white/15 bg-black relative">
                          {reel.videoUrl ? (
                            <video
                              src={reel.videoUrl}
                              poster={reel.posterUrl || undefined}
                              controls
                              playsInline
                              className="w-full h-full object-cover"
                            />
                          ) : reel.posterUrl ? (
                            <img
                              src={reel.posterUrl}
                              alt={reel.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 text-xs gap-2 p-4 text-center">
                              <Video className="w-7 h-7 text-zinc-600" />
                              <span>Upload MP4 Video or Cover Image</span>
                            </div>
                          )}
                        </div>

                        {/* PROMINENT VIDEO UPLOAD BUTTON */}
                        <label className="w-full py-2.5 px-3 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-[11px] font-mono-tech font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition">
                          {uploadingId === `${reel.id}-videoUrl` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Video className="w-3.5 h-3.5" />
                          )}
                          {reel.videoUrl ? 'Replace Video (.MP4/.MOV)' : 'Upload Video (.MP4/.MOV)'}
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleMediaUpload(f, reel.id, 'videoUrl');
                              e.target.value = '';
                            }}
                          />
                        </label>

                        {/* COVER IMAGE UPLOAD BUTTON */}
                        <label className="w-full py-2 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-mono-tech text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer transition">
                          {uploadingId === `${reel.id}-posterUrl` ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ImageIcon className="w-3.5 h-3.5 text-zinc-400" />
                          )}
                          Upload Cover Image (Optional)
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleMediaUpload(f, reel.id, 'posterUrl');
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      {/* Editable Fields */}
                      <div className="md:col-span-9 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                          <div className="flex items-center gap-3">
                            <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={reel.visible}
                                onChange={(e) =>
                                  updateDraft((p) => ({
                                    ...p,
                                    reels: p.reels.map((r) =>
                                      r.id === reel.id ? { ...r, visible: e.target.checked } : r
                                    ),
                                  }))
                                }
                                className="accent-[#E82A1E]"
                              />
                              Visible on Site
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={reel.featured}
                                onChange={(e) =>
                                  updateDraft((p) => ({
                                    ...p,
                                    reels: p.reels.map((r) =>
                                      r.id === reel.id ? { ...r, featured: e.target.checked } : r
                                    ),
                                  }))
                                }
                                className="accent-[#E82A1E]"
                              />
                              Featured
                            </label>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.filter((r) => r.id !== reel.id),
                              }))
                            }
                            className="text-xs text-red-400 hover:text-red-300 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            value={reel.title}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, title: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Reel Title"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                          />
                          <input
                            value={reel.client}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, client: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Client / Occasion"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                          />
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <select
                            value={reel.category}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, category: e.target.value } : r
                                ),
                              }))
                            }
                            className="rounded-xl bg-[#0e1017] border border-white/15 px-3 py-2 text-xs text-white"
                          >
                            {managedCategories.map((catOption) => (
                              <option key={catOption} value={catOption}>
                                {catOption}
                              </option>
                            ))}
                          </select>
                          <input
                            value={reel.location}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, location: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Location"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                          />
                          <input
                            value={reel.views}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, views: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Badge (e.g. 4K • 60FPS)"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                          />
                          <input
                            value={reel.duration}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, duration: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Duration (0:40)"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            value={reel.videoUrl}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, videoUrl: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Direct MP4 Video URL (or use Upload Video button on left)"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                          />

                          <input
                            value={reel.externalUrl}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                reels: p.reels.map((r) =>
                                  r.id === reel.id ? { ...r, externalUrl: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Instagram Reel URL (instagram.com/reel/...) or YouTube Shorts"
                            className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                          />
                        </div>

                        {(() => {
                          const detected = parseReelMedia(reel.videoUrl, reel.externalUrl, reel.posterUrl);
                          return (
                            <div className="font-mono-tech text-[10px] px-3 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300">
                              {detected.type === 'direct-video'
                                ? '✓ Live Inline Player: Direct HD Video (.mp4) ready!'
                                : detected.type === 'instagram-embed'
                                  ? '✓ Live Inline Player: Instagram Reel Embed ready!'
                                  : detected.type === 'youtube-embed'
                                    ? '✓ Live Inline Player: YouTube Shorts Embed ready!'
                                    : 'ℹ Upload an MP4 video on the left OR paste a specific Instagram Reel link (instagram.com/reel/CODE) to play inline.'}
                            </div>
                          );
                        })()}

                        <textarea
                          rows={2}
                          value={reel.storySummary}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              reels: p.reels.map((r) =>
                                r.id === reel.id ? { ...r, storySummary: e.target.value } : r
                              ),
                            }))
                          }
                          placeholder="The story behind this reel..."
                          className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-200"
                        />

                        <input
                          value={reel.editTags.join(', ')}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              reels: p.reels.map((r) =>
                                r.id === reel.id
                                  ? {
                                      ...r,
                                      editTags: e.target.value
                                        .split(',')
                                        .map((t) => t.trim())
                                        .filter(Boolean),
                                    }
                                  : r
                              ),
                            }))
                          }
                          placeholder="Edit tags (comma separated: Speed Ramps, Color Grade, 4K Vertical)"
                          className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-300"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* ================= RAW VS FINAL VIDEO COMPARISON TAB ================= */}
          {tab === 'editingBay' && (() => {
            const eb = draft.editingBay || {
              rawVideoUrl: '',
              finalVideoUrl: '',
              posterUrl: '/posters/car-delivery.jpg',
              title: 'RAW CAMERA FOOTAGE VS. THE FINAL CUT',
              subtitle:
                'Slide across the frame to compare ungraded raw camera footage against our color-graded, beat-synced final export.',
            };
            const setEb = (patch: Partial<typeof eb>) =>
              updateDraft((p) => ({
                ...p,
                editingBay: { ...eb, ...patch },
              }));

            return (
              <div className="space-y-6">
                <div className="rounded-2xl border border-white/10 bg-[#0b0c12] p-6 space-y-4">
                  <div>
                    <h3 className="font-syne font-bold text-white text-base">
                      Raw vs. Final Video Comparison Slider
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      Upload both the ungraded RAW clip and the FINAL edited reel (same duration/timing works best). Visitors can drag the red slider live while both videos play in sync!
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* RAW VIDEO UPLOAD CARD */}
                    <div className="rounded-2xl border border-white/15 bg-black/40 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-xs text-zinc-200 font-semibold uppercase tracking-wider">
                          1. RAW CAMERA VIDEO (LEFT SIDE)
                        </span>
                        {eb.rawVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setEb({ rawVideoUrl: '' })}
                            className="text-[11px] text-red-400 hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="aspect-[9/12] max-h-[320px] mx-auto rounded-xl overflow-hidden bg-black border border-white/10 flex items-center justify-center">
                        {eb.rawVideoUrl ? (
                          <video
                            src={eb.rawVideoUrl}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-4 text-xs text-zinc-500 space-y-2">
                            <Video className="w-8 h-8 mx-auto text-zinc-600" />
                            <div>No RAW video uploaded yet</div>
                          </div>
                        )}
                      </div>

                      <label className="w-full py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs font-mono-tech font-semibold flex items-center justify-center gap-2 cursor-pointer transition">
                        {uploadingId === 'editingBay-rawVideoUrl' ? (
                          <Loader2 className="w-4 h-4 animate-spin text-[#E82A1E]" />
                        ) : (
                          <Upload className="w-4 h-4 text-[#FF5747]" />
                        )}
                        Upload RAW Video (.MP4 / .MOV)
                        <input
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleEditingBayUpload(f, 'rawVideoUrl');
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <input
                        value={eb.rawVideoUrl}
                        onChange={(e) => setEb({ rawVideoUrl: e.target.value })}
                        placeholder="Or paste direct RAW .mp4 video URL"
                        className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                    </div>

                    {/* FINAL VIDEO UPLOAD CARD */}
                    <div className="rounded-2xl border border-[#E82A1E]/40 bg-black/40 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-tech text-xs text-[#FF6152] font-semibold uppercase tracking-wider">
                          2. FINAL GRADED VIDEO (RIGHT SIDE)
                        </span>
                        {eb.finalVideoUrl && (
                          <button
                            type="button"
                            onClick={() => setEb({ finalVideoUrl: '' })}
                            className="text-[11px] text-red-400 hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      <div className="aspect-[9/12] max-h-[320px] mx-auto rounded-xl overflow-hidden bg-black border border-white/10 flex items-center justify-center">
                        {eb.finalVideoUrl ? (
                          <video
                            src={eb.finalVideoUrl}
                            controls
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="text-center p-4 text-xs text-zinc-500 space-y-2">
                            <Video className="w-8 h-8 mx-auto text-[#E82A1E]/70" />
                            <div>No FINAL video uploaded yet</div>
                          </div>
                        )}
                      </div>

                      <label className="w-full py-2.5 px-4 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-xs font-mono-tech font-semibold flex items-center justify-center gap-2 cursor-pointer transition">
                        {uploadingId === 'editingBay-finalVideoUrl' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                        Upload FINAL Graded Video (.MP4 / .MOV)
                        <input
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleEditingBayUpload(f, 'finalVideoUrl');
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <input
                        value={eb.finalVideoUrl}
                        onChange={(e) => setEb({ finalVideoUrl: e.target.value })}
                        placeholder="Or paste direct FINAL .mp4 video URL"
                        className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                    </div>
                  </div>

                  {/* Section Copy & Fallback Cover */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-white/10">
                    <div>
                      <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                        Section Heading
                      </label>
                      <input
                        value={eb.title}
                        onChange={(e) => setEb({ title: e.target.value })}
                        className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                        Fallback Poster Image
                      </label>
                      <div className="flex gap-2">
                        <input
                          value={eb.posterUrl}
                          onChange={(e) => setEb({ posterUrl: e.target.value })}
                          className="flex-1 rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-xs text-white"
                        />
                        <label className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0">
                          <ImageIcon className="w-3.5 h-3.5" /> Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleEditingBayUpload(f, 'posterUrl');
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono-tech text-[10px] text-zinc-400 uppercase mb-1">
                      Section Subtitle
                    </label>
                    <input
                      value={eb.subtitle}
                      onChange={(e) => setEb({ subtitle: e.target.value })}
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ================= SERVICES & STORYBOARDS TAB ================= */}
          {tab === 'services' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400">
                  Manage Event Coverage &amp; Digital Services along with their 3-Act Director’s Storyboard beats.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const newService: ServiceItem = {
                      id: `srv-${Date.now()}`,
                      category: 'event',
                      title: 'New Custom Service',
                      shortDesc: 'Cinematic vertical coverage tailored to your special occasion.',
                      storyHook: 'Every moment crafted into an unforgettable 60-second film.',
                      storyBeats: [
                        'Act 1: Pre-event establishing shots & mood lighting.',
                        'Act 2: Dynamic gimbal tracking & candid emotions.',
                        'Act 3: Beat-synced color-graded vertical cut.',
                      ],
                      turnaround: '24 Hours',
                      startingPrice: '₹3,999',
                      icon: 'sparkles',
                      featured: false,
                      visible: true,
                    };
                    updateDraft((p) => ({ ...p, services: [newService, ...p.services] }));
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Service
                </button>
              </div>

              <div className="space-y-4">
                {draft.services.map((srv) => (
                  <div key={srv.id} className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <span className="font-syne font-bold text-white text-sm">{srv.title}</span>
                        <select
                          value={srv.category}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              services: p.services.map((s) =>
                                s.id === srv.id
                                  ? { ...s, category: e.target.value as 'event' | 'digital' }
                                  : s
                              ),
                            }))
                          }
                          className="rounded-lg bg-black/60 border border-white/15 px-2.5 py-1 text-[11px] text-zinc-200"
                        >
                          <option value="event">Event Coverage</option>
                          <option value="digital">Digital Service</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={srv.visible}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                services: p.services.map((s) =>
                                  s.id === srv.id ? { ...s, visible: e.target.checked } : s
                                ),
                              }))
                            }
                            className="accent-[#E82A1E]"
                          />
                          Visible
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft((p) => ({
                              ...p,
                              services: p.services.filter((s) => s.id !== srv.id),
                            }))
                          }
                          className="text-xs text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        value={srv.title}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === srv.id ? { ...s, title: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="Service Title"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                      />
                      <input
                        value={srv.startingPrice}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === srv.id ? { ...s, startingPrice: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="Starting Price"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                      />
                      <input
                        value={srv.turnaround}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            services: p.services.map((s) =>
                              s.id === srv.id ? { ...s, turnaround: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder="Turnaround (e.g. 24 Hours)"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                      />
                    </div>

                    <input
                      value={srv.shortDesc}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          services: p.services.map((s) =>
                            s.id === srv.id ? { ...s, shortDesc: e.target.value } : s
                          ),
                        }))
                      }
                      placeholder="Short Card Description"
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-200"
                    />
                    <input
                      value={srv.storyHook}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          services: p.services.map((s) =>
                            s.id === srv.id ? { ...s, storyHook: e.target.value } : s
                          ),
                        }))
                      }
                      placeholder="Director's Story Hook Quote"
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-200"
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      {srv.storyBeats.map((beat, bIdx) => (
                        <input
                          key={bIdx}
                          value={beat}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              services: p.services.map((s) => {
                                if (s.id !== srv.id) return s;
                                const nextBeats: [string, string, string] = [...s.storyBeats] as [
                                  string,
                                  string,
                                  string,
                                ];
                                nextBeats[bIdx] = e.target.value;
                                return { ...s, storyBeats: nextBeats };
                              }),
                            }))
                          }
                          placeholder={`Story Beat ${bIdx + 1}`}
                          className="rounded-xl bg-black/40 border border-white/10 px-3 py-2 text-[11px] text-zinc-300"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= PACKAGES TAB ================= */}
          {tab === 'packages' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400">
                  Control your shoot packages, pricing, and deliverables.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const pkg: PackageItem = {
                      id: `pkg-${Date.now()}`,
                      name: 'CUSTOM SHOOT PASS',
                      badge: 'NEW',
                      price: '₹4,999',
                      subtitle: 'Tailored vertical reel package',
                      delivery: '24 Hours',
                      features: ['Up to 3 Hours Shoot', '2 Edited 4K Reels', 'Custom Color Grade'],
                      popular: false,
                      visible: true,
                    };
                    updateDraft((p) => ({ ...p, packages: [...p.packages, pkg] }));
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Package
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {draft.packages.map((pkg) => (
                  <div key={pkg.id} className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5 space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-white/10">
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pkg.visible}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                packages: p.packages.map((x) =>
                                  x.id === pkg.id ? { ...x, visible: e.target.checked } : x
                                ),
                              }))
                            }
                            className="accent-[#E82A1E]"
                          />
                          Visible
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={pkg.popular}
                            onChange={(e) =>
                              updateDraft((p) => ({
                                ...p,
                                packages: p.packages.map((x) =>
                                  x.id === pkg.id ? { ...x, popular: e.target.checked } : x
                                ),
                              }))
                            }
                            className="accent-[#E82A1E]"
                          />
                          Highlight Popular
                        </label>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            packages: p.packages.filter((x) => x.id !== pkg.id),
                          }))
                        }
                        className="text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <input
                        value={pkg.name}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            packages: p.packages.map((x) =>
                              x.id === pkg.id ? { ...x, name: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Package Name"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                      />
                      <input
                        value={pkg.price}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            packages: p.packages.map((x) =>
                              x.id === pkg.id ? { ...x, price: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Price"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        value={pkg.badge}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            packages: p.packages.map((x) =>
                              x.id === pkg.id ? { ...x, badge: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Badge"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <input
                        value={pkg.delivery}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            packages: p.packages.map((x) =>
                              x.id === pkg.id ? { ...x, delivery: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Delivery Time"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <input
                      value={pkg.subtitle}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          packages: p.packages.map((x) =>
                            x.id === pkg.id ? { ...x, subtitle: e.target.value } : x
                          ),
                        }))
                      }
                      placeholder="Short subtitle"
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-300"
                    />
                    <div>
                      <label className="block font-mono-tech text-[10px] text-zinc-500 uppercase mb-1">
                        Included Features (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={pkg.features.join('\n')}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            packages: p.packages.map((x) =>
                              x.id === pkg.id
                                ? {
                                    ...x,
                                    features: e.target.value
                                      .split('\n')
                                      .map((l) => l.trim())
                                      .filter(Boolean),
                                  }
                                : x
                            ),
                          }))
                        }
                        className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-200"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= TESTIMONIALS TAB ================= */}
          {tab === 'testimonials' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <p className="text-xs text-zinc-400">
                  Showcase real client reactions and viral milestones.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const t: TestimonialItem = {
                      id: `test-${Date.now()}`,
                      clientName: 'Happy Client',
                      eventOrBrand: 'Wedding / Car Delivery',
                      location: 'Hyderabad',
                      quote: 'Best reels studio in Hyderabad — super fast edit and unreal quality!',
                      impactBadge: '100K+ Views',
                      rating: 5,
                      visible: true,
                    };
                    updateDraft((p) => ({ ...p, testimonials: [t, ...p.testimonials] }));
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Add Story
                </button>
              </div>

              <div className="space-y-4">
                {draft.testimonials.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={t.visible}
                          onChange={(e) =>
                            updateDraft((p) => ({
                              ...p,
                              testimonials: p.testimonials.map((x) =>
                                x.id === t.id ? { ...x, visible: e.target.checked } : x
                              ),
                            }))
                          }
                          className="accent-[#E82A1E]"
                        />
                        Visible on Site
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.filter((x) => x.id !== t.id),
                          }))
                        }
                        className="text-red-400 hover:text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        value={t.clientName}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.map((x) =>
                              x.id === t.id ? { ...x, clientName: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Client Name"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-sm text-white"
                      />
                      <input
                        value={t.eventOrBrand}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.map((x) =>
                              x.id === t.id ? { ...x, eventOrBrand: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Event / Brand"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <input
                        value={t.location}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.map((x) =>
                              x.id === t.id ? { ...x, location: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Area"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                      <input
                        value={t.impactBadge}
                        onChange={(e) =>
                          updateDraft((p) => ({
                            ...p,
                            testimonials: p.testimonials.map((x) =>
                              x.id === t.id ? { ...x, impactBadge: e.target.value } : x
                            ),
                          }))
                        }
                        placeholder="Result Badge"
                        className="rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={t.quote}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          testimonials: p.testimonials.map((x) =>
                            x.id === t.id ? { ...x, quote: e.target.value } : x
                          ),
                        }))
                      }
                      className="w-full rounded-xl bg-black/60 border border-white/15 px-3 py-2 text-xs text-zinc-200"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ================= BOOKINGS INBOX TAB ================= */}
          {tab === 'bookings' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {['all', 'new', 'contacted', 'booked', 'completed', 'archived'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setBookingsFilter(st)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-mono-tech uppercase cursor-pointer transition ${
                        bookingsFilter === st
                          ? 'bg-[#E82A1E] text-white'
                          : 'bg-white/5 text-zinc-400 border border-white/10 hover:text-white'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoadingBookings(true);
                    fetchBookings()
                      .then(setBookings)
                      .finally(() => setLoadingBookings(false));
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/15 text-xs text-zinc-200 cursor-pointer"
                >
                  Refresh Inbox
                </button>
              </div>

              {loadingBookings ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#E82A1E]" />
                </div>
              ) : filteredBookings.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-[#0b0c12] p-10 text-center text-sm text-zinc-400">
                  No booking inquiries in this category yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredBookings.map((b) => {
                    const waPhone = b.phone.replace(/[^\d]/g, '');
                    const waLink = `https://wa.me/${waPhone.length === 10 ? `91${waPhone}` : waPhone}?text=${encodeURIComponent(
                      `Hi ${b.name}! This is Reelshotulu Hyderabad 🎬 Thanks for your inquiry for ${b.serviceType}. Let's plan your shoot!`
                    )}`;
                    return (
                      <div
                        key={b.id}
                        className="rounded-2xl border border-white/10 bg-[#0b0c12] p-5 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2.5">
                              <h4 className="font-syne font-bold text-white text-base">{b.name}</h4>
                              <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded bg-white/10 text-zinc-300">
                                {b.id}
                              </span>
                            </div>
                            <div className="font-mono-tech text-xs text-zinc-400 mt-1 flex flex-wrap gap-x-3 gap-y-1">
                              <span>{b.phone}</span>
                              {b.email && <span>• {b.email}</span>}
                              <span>• {b.serviceType}</span>
                              {b.eventDate && <span>• Date: {b.eventDate}</span>}
                              <span>• {b.location}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <select
                              value={b.status}
                              onChange={(e) =>
                                handleBookingUpdate(b.id, {
                                  status: e.target.value as BookingInquiry['status'],
                                })
                              }
                              className="rounded-xl bg-black/70 border border-white/15 px-3 py-1.5 text-xs text-white"
                            >
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="booked">Booked</option>
                              <option value="completed">Completed</option>
                              <option value="archived">Archived</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => handleBookingDelete(b.id)}
                              className="p-2 rounded-xl bg-white/5 hover:bg-red-500/20 text-red-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {b.storyBrief && (
                          <p className="text-sm text-zinc-200 bg-black/40 border border-white/10 rounded-xl p-3.5">
                            “{b.storyBrief}”
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                          <div className="flex items-center gap-2">
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" /> Reply on WhatsApp
                            </a>
                            <a
                              href={`tel:${b.phone.replace(/\s+/g, '')}`}
                              className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-zinc-200 text-xs inline-flex items-center gap-1.5"
                            >
                              <Phone className="w-3.5 h-3.5" /> Call
                            </a>
                          </div>
                          <span className="font-mono-tech text-[10px] text-zinc-500">
                            Budget: {b.budget}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ================= VISIBILITY, SECURITY & VERCEL DEPLOY TAB ================= */}
          {tab === 'settings' && (
            <div className="space-y-6">
              {/* Section Visibility Switches */}
              <section className="rounded-2xl border border-white/10 bg-[#0b0c12] p-6 space-y-4">
                <h3 className="font-syne font-bold text-white text-base">
                  Customer Website Section Visibility
                </h3>
                <p className="text-xs text-zinc-400">
                  Instantly turn any section ON or OFF on the public website, then hit Publish Live.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(
                    [
                      ['showHero', 'Hero 3D Cinema Stage'],
                      ['showPortfolio', 'Screening Room (Reels)'],
                      ['showServices', 'Services & Storyboards'],
                      ['showEditingBay', 'Color & Editing Bay'],
                      ['showProcess', 'Shoot • Edit • Create Process'],
                      ['showPackages', 'Shoot Plans & Pricing'],
                      ['showTestimonials', 'Client Feedback'],
                      ['showDigitalCard', 'Interactive 3D Studio Card'],
                      ['showBooking', 'Booking Call Sheet'],
                    ] as [keyof SiteData['sections'], string][]
                  ).map(([key, label]) => {
                    const enabled = draft.sections[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            sections: { ...p.sections, [key]: !enabled },
                          }))
                        }
                        className={`p-3.5 rounded-xl border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                          enabled
                            ? 'bg-[#E82A1E]/15 border-[#E82A1E]/50 text-white'
                            : 'bg-black/40 border-white/10 text-zinc-500'
                        }`}
                      >
                        <span className="text-xs font-medium">{label}</span>
                        {enabled ? (
                          <Eye className="w-4 h-4 text-[#FF5747] shrink-0" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-zinc-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Change Passcode + Backup/Restore */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <section className="rounded-2xl border border-white/10 bg-[#0b0c12] p-6 space-y-4">
                  <h3 className="font-syne font-bold text-white text-base">
                    Update Studio Passcode
                  </h3>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={newPasscode}
                      onChange={(e) => setNewPasscode(e.target.value)}
                      placeholder="New passcode (min 4 chars)"
                      className="flex-1 rounded-xl bg-black/60 border border-white/15 px-3.5 py-2.5 text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await changeAdminPassword(newPasscode);
                          setNewPasscode('');
                          showToast('ok', 'Studio passcode updated!');
                        } catch (err) {
                          showToast('err', err instanceof Error ? err.message : 'Failed');
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-[#E82A1E] hover:bg-[#ff3b2d] text-white text-xs font-semibold cursor-pointer"
                    >
                      Update
                    </button>
                  </div>
                </section>

                <section className="rounded-2xl border border-white/10 bg-[#0b0c12] p-6 space-y-4">
                  <h3 className="font-syne font-bold text-white text-base">
                    Backup, Import &amp; Reset
                  </h3>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-white inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export JSON
                    </button>
                    <label className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs text-white inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" /> Import JSON
                      <input
                        type="file"
                        accept="application/json"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleImportJson(f);
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={handleResetDefaults}
                      className="px-4 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs text-red-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
                    </button>
                  </div>
                </section>
              </div>

              {/* GitHub Token + Vercel Hosting Checklist */}
              <section className="rounded-2xl border border-[#E82A1E]/35 bg-gradient-to-br from-[#16090a] via-[#0b0c12] to-[#0b0c12] p-6 space-y-3">
                <div className="font-mono-tech text-[10px] tracking-[0.22em] text-[#FF5747] uppercase">
                  GITHUB TOKEN + VERCEL DEPLOYMENT READY
                </div>
                <h3 className="font-syne font-bold text-white text-lg">
                  Save All Admin Changes Directly to Your GitHub Repo (No Extra Database!)
                </h3>
                <ol className="list-decimal list-inside text-xs sm:text-sm text-zinc-300 space-y-1.5 leading-relaxed">
                  <li>
                    In GitHub → <strong>Settings → Developer settings → Fine-grained tokens → Generate new token</strong>.
                  </li>
                  <li>
                    Select <strong>Only select repositories → reelshotulu</strong>, and grant <strong>Contents: Read and write</strong>.
                  </li>
                  <li>
                    In Vercel → <strong>Settings → Environment Variables</strong>, add:
                    <code className="ml-1 text-[#FF7D6B]">GITHUB_TOKEN</code>,{' '}
                    <code className="text-[#FF7D6B]">GITHUB_REPO=pjaswanthreddy1-hash/reelshotulu</code>,{' '}
                    <code className="text-[#FF7D6B]">ADMIN_PASSWORD</code>, and{' '}
                    <code className="text-[#FF7D6B]">AUTH_SECRET</code>, then Redeploy.
                  </li>
                  <li>Done! Every edit, booking, and uploaded thumbnail/clip saves permanently to <code className="text-white">cms-data/</code> in GitHub and goes live immediately.</li>
                </ol>
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
