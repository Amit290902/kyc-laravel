'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  FileCheck2,
  MessageSquare,
  User as UserIcon,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  Clock,
  XCircle,
  Menu,
  Moon,
  Sun,
  Maximize,
  Bell,
  LogOut,
  ChevronDown,
  Scale,
  Receipt,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  FileText,
  EyeOff,
} from 'lucide-react';
import { clientApi, clearClientToken, getClientToken } from '@/lib/clientApi';
import { toast } from '@/lib/alerts';
import { formatDate, initials } from '@/lib/format';
import { deleteWebPushToken, initializeWebPush } from '@/lib/firebaseWebPush';
import type {
  ClientUser,
  ClientNotification,
  ClientMessageCard,
  ClientMessageItem,
  ClientExpiredAlert,
  ClientServiceAccess,
  KycProfile,
  ClientDashboardData,
  ApiResult,
} from '@/lib/types';
import ClientLogin from './ClientLogin';
import ClientMitcTab from './ClientMitcTab';
import ClientDashboardTab from './ClientDashboardTab';
import ClientKycTab from './ClientKycTab';
import ClientMessagesTab from './ClientMessagesTab';
import ClientInvoicesTab from './ClientInvoicesTab';
import ClientProfileTab from './ClientProfileTab';
import PanelLoader from './PanelLoader';

export type ClientTab = 'dashboard' | 'kyc' | 'mitc' | 'messages' | 'invoices' | 'profile';

function playNotificationChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // Ignore audio permission errors
  }
}

function getSecureDocUrl(url?: string | null): string {
  if (!url) return '';
  try {
    const token = getClientToken();
    if (token && !url.includes('token=')) {
      const sep = url.includes('?') ? '&' : '?';
      return `${url}${sep}token=${encodeURIComponent(token)}`;
    }
  } catch {}
  return url;
}

export default function ClientPanel({ adminLogo }: { adminLogo?: string }) {
  const [user, setUser] = useState<ClientUser | null>(null);
  const [checking, setChecking] = useState(true);

  // Helper to resolve active tab from URL path
  const getTabFromPath = (path: string): ClientTab => {
    const clean = path.toLowerCase();
    if (clean.includes('/client/kyc') || clean.endsWith('/kyc')) return 'kyc';
    if (clean.includes('/client/mitc') || clean.endsWith('/mitc')) return 'mitc';
    if (clean.includes('/client/messages') || clean.endsWith('/messages')) return 'messages';
    if (clean.includes('/client/invoices') || clean.endsWith('/invoices') || clean.endsWith('/invoice')) return 'invoices';
    if (clean.includes('/client/profile') || clean.endsWith('/profile')) return 'profile';
    return 'dashboard';
  };

  // Layout & Theme State
  const [currentTab, setCurrentTab] = useState<ClientTab>(() => {
    if (typeof window !== 'undefined') {
      return getTabFromPath(window.location.pathname);
    }
    return 'dashboard';
  });

  const navigateTab = useCallback((tab: ClientTab) => {
    setCurrentTab(tab);
    setMobileSidebarOpen(false);
    if (typeof window !== 'undefined') {
      const targetUrl = `/client/${tab}`;
      if (window.location.pathname !== targetUrl) {
        window.history.pushState({ tab }, '', targetUrl);
      }
    }
  }, []);

  // Sync tab on browser forward/back buttons
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = () => {
      const tab = getTabFromPath(window.location.pathname);
      setCurrentTab(tab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // When user is authenticated, sync URL if on /client/login or /client
  useEffect(() => {
    if (user && typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path === '/client/login' || path === '/client' || path === '/client/') {
        window.history.replaceState({ tab: currentTab }, '', `/client/${currentTab}`);
      }
    }
  }, [user, currentTab]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<ClientDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [isImpersonating, setIsImpersonating] = useState(false);

  // Strict Client Protection: Prevent Copying, Text Selection, Screenshots, Snipping Tool & PrintScreen
  const [isPrivacyProtected, setIsPrivacyProtected] = useState(false);
  const screenshotLockedRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Helper: overwrite OS clipboard so screenshots cannot be pasted
    const overwriteClipboard = () => {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
          void navigator.clipboard.writeText(
            '⚠️ [RESTRICTED] Screen captures and copying are strictly restricted on Moneyara Research Client Portal to protect proprietary market intelligence.'
          );
        }
      } catch {}
    };

    // 1. Prevent Copying / Cutting
    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      if (e.clipboardData) {
        e.clipboardData.setData('text/plain', '');
      }
      overwriteClipboard();
      void toast('Content copying is disabled for proprietary research and client protection.', 'error');
    };

    const handleCut = (e: ClipboardEvent) => {
      e.preventDefault();
      if (e.clipboardData) {
        e.clipboardData.setData('text/plain', '');
      }
      overwriteClipboard();
    };

    // 2. Prevent Right-Click Context Menu
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      e.preventDefault();
    };

    // 3. Prevent Text Selection on Non-Input Areas
    const handleSelectStart = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      e.preventDefault();
    };

    // 4. Intercept Keyboard Shortcuts for Printing, DevTools, Inspect & Screenshots
    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow Escape key to dismiss privacy shield
      if (e.key === 'Escape') {
        setIsPrivacyProtected(false);
        return;
      }

      const isPrtScn = e.key === 'PrintScreen' || e.code === 'PrintScreen' || e.keyCode === 44 || e.which === 44;
      const isSnippingTool = (e.metaKey || e.ctrlKey) && e.shiftKey && (e.key?.toLowerCase() === 's' || e.code === 'KeyS');
      const isMacScreenshot = (e.metaKey || e.ctrlKey) && e.shiftKey && ['3', '4', '5'].includes(e.key);
      const isAltPrtScn = e.altKey && isPrtScn;
      const isCtrlPrtScn = (e.ctrlKey || e.metaKey) && isPrtScn;
      const isWinGameBar = e.metaKey && (e.key?.toLowerCase() === 'g' || e.code === 'KeyG');

      if (isPrtScn || isSnippingTool || isMacScreenshot || isAltPrtScn || isCtrlPrtScn || isWinGameBar) {
        try {
          e.preventDefault();
          e.stopPropagation();
        } catch {}
        screenshotLockedRef.current = true;
        setIsPrivacyProtected(true);
        overwriteClipboard();
        void toast('Screen capture is restricted on Moneyara Research portal due to privacy concerns.', 'error');
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        const key = e.key.toLowerCase();

        // Save (Ctrl+S)
        if (key === 's') {
          e.preventDefault();
          return;
        }

        // Print (Ctrl+P)
        if (key === 'p') {
          e.preventDefault();
          e.stopPropagation();
          setIsPrivacyProtected(true);
          overwriteClipboard();
          void toast('Printing is restricted on Moneyara Research portal.', 'error');
          return;
        }

        // Copy (Ctrl+C)
        if (key === 'c') {
          const target = e.target as HTMLElement | null;
          if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA')) {
            e.preventDefault();
            overwriteClipboard();
            void toast('Content copying is restricted.', 'error');
            return;
          }
        }

        // DevTools: Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C
        if (e.shiftKey && ['i', 'j', 'c'].includes(key)) {
          e.preventDefault();
          return;
        }
      }

      // F12 Inspect
      if (e.key === 'F12') {
        e.preventDefault();
        return;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const isPrtScn = e.key === 'PrintScreen' || e.code === 'PrintScreen' || e.keyCode === 44 || e.which === 44;
      if (isPrtScn) {
        screenshotLockedRef.current = true;
        setIsPrivacyProtected(true);
        overwriteClipboard();
      }
    };

    // 5. Intercept Print Attempt (Ctrl+P or Browser Menu -> Print)
    const handleBeforePrint = () => {
      setIsPrivacyProtected(true);
      overwriteClipboard();
    };

    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCut);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('selectstart', handleSelectStart);
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('beforeprint', handleBeforePrint);

    return () => {
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('selectstart', handleSelectStart);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('beforeprint', handleBeforePrint);
    };
  }, []);

  // Notifications State
  const [notifications, setNotifications] = useState<ClientNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const prevKycStatusRef = useRef<string | null>(null);
  const prevMitcStatusRef = useRef<string | null>(null);
  const prevUnreadCountRef = useRef<number | null>(null);

  // KYC Tab State
  const [kycProfile, setKycProfile] = useState<KycProfile | null>(null);
  const [kycLoading, setKycLoading] = useState(false);

  // Document Viewer Modal State
  const [docModal, setDocModal] = useState<{ title: string; url: string } | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  // Messages Tab State
  const [messageCards, setMessageCards] = useState<ClientMessageCard[]>([]);
  const [messagesList, setMessagesList] = useState<ClientMessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [expiredAlert, setExpiredAlert] = useState<ClientExpiredAlert | null>(null);
  const [serviceAccess, setServiceAccess] = useState<ClientServiceAccess | null>(null);

  // Client Invoices State
  const [clientInvoices, setClientInvoices] = useState<any[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState<boolean>(false);

  // Theme Sync
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Moneyara Research';
    }
    try {
      const savedTheme = localStorage.getItem('trading_theme') || 'light';
      const isDark = savedTheme === 'dark';
      setDarkMode(isDark);
    } catch {
      setDarkMode(false);
    }
  }, []);

  function toggleTheme() {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    try {
      localStorage.setItem('trading_theme', nextDark ? 'dark' : 'light');
    } catch {}
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  // Close dropdowns on outside click
  useEffect(() => {
    function handleDocClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest('.user-dropdown') && !target.closest('.admin-profile-pill')) {
        setUserDropdownOpen(false);
      }
      if (!target.closest('.notif-dropdown') && !target.closest('.notif-wrapper')) {
        setNotificationsOpen(false);
      }
    }
    window.addEventListener('click', handleDocClick);
    return () => window.removeEventListener('click', handleDocClick);
  }, []);

  const [hasInitializedTab, setHasInitializedTab] = useState(false);

  // Fetch Authenticated Client Profile
  const fetchMe = useCallback(async (isPolling = false) => {
    try {
      const result = await clientApi<ApiResult<ClientUser>>('/me');
      const currentUser = result.data;
      setUser(currentUser);

      if (currentUser.kyc) {
        setKycProfile(currentUser.kyc);
      }

      // Check KYC status transition for real-time notification
      const currentStatus = (currentUser.kyc?.verification_status || currentUser.kyc_status || 'pending').toLowerCase();
      const isApproved = currentStatus === 'verified' || currentStatus === 'approved';

      if (!hasInitializedTab && !isPolling) {
        const urlTab = typeof window !== 'undefined' ? getTabFromPath(window.location.pathname) : 'dashboard';
        navigateTab(urlTab);
        setHasInitializedTab(true);
      }

      if (
        prevKycStatusRef.current &&
        prevKycStatusRef.current !== currentStatus &&
        isApproved
      ) {
        playNotificationChime();
        void toast('🎉 Congratulations! Your KYC Verification has been Approved by Compliance.', 'success');
      }
      prevKycStatusRef.current = currentStatus;

      // Check MITC status transition for real-time notification
      const currentMitcStatus = (currentUser.mitc?.status || currentUser.mitc?.verification_status || currentUser.mitc_status || '').toLowerCase();
      const isMitcApproved = currentMitcStatus === 'verified' || currentMitcStatus === 'approved';

      if (
        prevMitcStatusRef.current &&
        prevMitcStatusRef.current !== currentMitcStatus &&
        isMitcApproved
      ) {
        playNotificationChime();
        void toast('🎉 Congratulations! Your MITC Agreement has been Approved by Compliance.', 'success');
      }
      prevMitcStatusRef.current = currentMitcStatus;
    } catch {
      if (!isPolling) setUser(null);
    } finally {
      if (!isPolling) setChecking(false);
    }
  }, [hasInitializedTab, navigateTab]);

  // Fetch Notifications
  const fetchNotifications = useCallback(async () => {
    try {
      setNotifLoading(true);
      const res = await clientApi<ApiResult<{ notifications: ClientNotification[]; unread_count: number }>>(
        '/notifications'
      );
      const rawList = Array.isArray(res?.data?.notifications) ? res.data.notifications : [];
      const filtered = rawList.filter(
        n => !['message', 'broadcast', 'broadcast_message'].includes(String(n?.type || '').toLowerCase())
      );
      setNotifications(filtered);
      setUnreadNotifCount(res?.data?.unread_count || 0);

      if (
        prevUnreadCountRef.current !== null &&
        res?.data?.unread_count &&
        res.data.unread_count > prevUnreadCountRef.current
      ) {
        playNotificationChime();
      }
      prevUnreadCountRef.current = res?.data?.unread_count || 0;
    } catch {
      // Ignore background notification fetch errors
    } finally {
      setNotifLoading(false);
    }
  }, []);

  // Fetch KYC Profile
  const fetchKyc = useCallback(async () => {
    try {
      setKycLoading(true);
      const res = await clientApi<any>('/kyc');
      const profile: KycProfile | null = res?.data?.profile || res?.data?.kyc || res?.data || null;
      if (profile && (profile.id || profile.pan_number || profile.verification_status)) {
        setKycProfile(profile);
      } else if (!profile) {
        setKycProfile(null);
      }
    } catch {
      // No profile found or error
    } finally {
      setKycLoading(false);
    }
  }, []);

  // Fetch Messages & Advisory Cards
  const fetchMessages = useCallback(async () => {
    try {
      setMessagesLoading(true);
      const res = await clientApi<
        ApiResult<{
          cards: ClientMessageCard[];
          messages: ClientMessageItem[];
          isExpired?: boolean;
          expiredAlert?: ClientExpiredAlert | null;
          serviceAccess?: ClientServiceAccess;
        }>
      >('/messages');
      setMessageCards(Array.isArray(res?.data?.cards) ? res.data.cards : []);
      setMessagesList(Array.isArray(res?.data?.messages) ? res.data.messages : []);
      setIsExpired(Boolean(res?.data?.isExpired));
      setExpiredAlert(res?.data?.expiredAlert ?? null);
      setServiceAccess(res?.data?.serviceAccess ?? null);
    } catch {
      // Ignore
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  // Fetch Dynamic Client Dashboard
  const fetchDashboard = useCallback(async () => {
    try {
      setDashboardLoading(true);
      const res = await clientApi<ApiResult<ClientDashboardData>>('/dashboard');
      if (res?.data) {
        setDashboardData(res.data);
        if (res.data.kyc) {
          setKycProfile(res.data.kyc);
        }
        if (res.data.isExpired !== undefined) {
          setIsExpired(Boolean(res.data.isExpired));
        }
        if (res.data.expiredAlert !== undefined) {
          setExpiredAlert(res.data.expiredAlert ?? null);
        }
      }
    } catch {
      // Ignore
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const fetchClientInvoices = useCallback(async () => {
    if (!user) return;
    setInvoicesLoading(true);
    try {
      const res = await clientApi<ApiResult<{
        has_pending: boolean;
        pending_count: number;
        has_approved: boolean;
        approved_count: number;
        invoices: any[];
      }>>('/invoices');

      if (res?.data) {
        setClientInvoices(res.data.invoices || []);
      }
    } catch (err) {
      console.error('Error fetching client invoices:', err);
    } finally {
      setInvoicesLoading(false);
    }
  }, [user]);

  // Initial Load
  useEffect(() => {
    void fetchMe();
  }, [fetchMe]);

  // When User is logged in, fetch notifications and current tab data
  useEffect(() => {
    if (!user) return;
    void fetchNotifications();
    void fetchKyc();
    if (currentTab === 'dashboard') void fetchDashboard();
    if (currentTab === 'messages' || currentTab === 'dashboard') void fetchMessages();
    if (currentTab === 'invoices') void fetchClientInvoices();
  }, [user, currentTab, fetchNotifications, fetchDashboard, fetchKyc, fetchMessages, fetchClientInvoices]);

  // Real-time Background Polling
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      void fetchNotifications();
      if (currentTab === 'dashboard' || currentTab === 'messages') void fetchMessages();
      if (currentTab === 'dashboard') {
        void fetchMe(true);
        void fetchDashboard();
      }
    }, 15000);
    return () => clearInterval(interval);
  }, [user, currentTab, fetchNotifications, fetchDashboard, fetchMe, fetchMessages]);

  // Browser FCM: register this installation and refresh API-backed state on push.
  useEffect(() => {
    if (!user) return;
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void initializeWebPush(payload => {
      void fetchNotifications();
      playNotificationChime();
      const title = payload?.notification?.title || payload?.data?.title;
      const body = payload?.notification?.body || payload?.data?.body;
      if (title || body) {
        void toast(body ? `${title}: ${body}` : title || 'New notification', 'info');
      }
      if (currentTab === 'messages' || currentTab === 'dashboard') {
        void fetchMessages();
      }
      if (currentTab === 'dashboard') {
        void fetchMe(true);
        void fetchDashboard();
      }
    }).then(cleanup => {
      if (cancelled) cleanup?.();
      else unsubscribe = cleanup;
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [user, currentTab, fetchDashboard, fetchMe, fetchMessages, fetchNotifications]);

  // Catch up immediately after a suspended/background browser tab resumes.
  useEffect(() => {
    if (!user) return;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      void fetchNotifications();
      void fetchMessages();
      if (currentTab === 'dashboard') {
        void fetchMe(true);
        void fetchDashboard();
      }
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [user, currentTab, fetchDashboard, fetchMe, fetchMessages, fetchNotifications]);

  // Close notifications dropdown on outside click
  useEffect(() => {
    function handleClickOutside() {
      setNotificationsOpen(false);
    }
    if (notificationsOpen) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [notificationsOpen]);

  // Handle clicking a notification
  const handleNotificationClick = async (notif: ClientNotification) => {
    setNotificationsOpen(false);

    if (!notif.is_read) {
      try {
        void clientApi(`/notifications/${notif.id}/read`, { method: 'POST' });
        setNotifications(prev =>
          prev.map(n => (n.id === notif.id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n))
        );
        setUnreadNotifCount(c => Math.max(0, c - 1));
        if (prevUnreadCountRef.current !== null) {
          prevUnreadCountRef.current = Math.max(0, prevUnreadCountRef.current - 1);
        }
      } catch {
        // Continue navigation
      }
    }

    const type = String(notif.type || '').toLowerCase();
    const target = String(notif.target || notif.data?.target || notif.data?.tab || '').toLowerCase();
    const link = String(notif.link || '').toLowerCase();

    if (
      type.includes('mitc') ||
      target === 'mitc' ||
      link.includes('/mitc') ||
      Boolean(notif.data?.mitc_profile_id)
    ) {
      navigateTab('mitc');
    } else if (
      type.includes('kyc') ||
      target === 'kyc' ||
      link.includes('/kyc') ||
      Boolean(notif.data?.kyc_profile_id)
    ) {
      navigateTab('kyc');
    } else if (target && ['dashboard', 'kyc', 'mitc', 'profile', 'messages', 'invoices'].includes(target)) {
      navigateTab(target as ClientTab);
    } else {
      navigateTab('dashboard');
    }
  };

  // Mark all notifications read
  async function handleMarkAllNotifsRead() {
    try {
      await clientApi('/notifications/mark-all-read', { method: 'POST' });
      setUnreadNotifCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      void toast('All notifications marked as read.');
    } catch (err: any) {
      void toast(err?.message || 'Failed to mark notifications read', 'error');
    }
  }

  // Handle Logout
  async function handleLogout() {
    try {
      await deleteWebPushToken();
      await clientApi('/logout', { method: 'POST' });
      clearClientToken();
      setUser(null);
      if (typeof window !== 'undefined') {
        window.location.href = '/client/login?logout=1';
      }
      void toast('Logged out successfully.');
    } catch {
      clearClientToken();
      setUser(null);
      if (typeof window !== 'undefined') {
        window.location.href = '/client/login?logout=1';
      }
    }
  }

  useEffect(() => {
    if (user) {
      if (user.is_impersonating === true) {
        setIsImpersonating(true);
      } else {
        setIsImpersonating(false);
        try {
          localStorage.removeItem('admin_impersonating');
          sessionStorage.removeItem('admin_impersonating');
          localStorage.removeItem('impersonated_user_name');
          localStorage.removeItem('impersonated_user_id');
          document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        } catch {}
      }
    } else {
      setIsImpersonating(false);
    }
  }, [user]);

  // Return to Admin Panel from impersonation
  async function handleReturnToAdmin() {
    try {
      try {
        await fetch('/api/client/exit-impersonate', {
          method: 'POST',
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
        });
      } catch {}

      clearClientToken();
      try {
        localStorage.removeItem('admin_impersonating');
        sessionStorage.removeItem('admin_impersonating');
        localStorage.removeItem('impersonated_user_name');
        localStorage.removeItem('impersonated_user_id');
        document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      } catch {}

      window.location.href = '/return-to-admin';
    } catch {
      window.location.href = '/return-to-admin';
    }
  }

  const userStatus = String(user?.status || 'pending').toLowerCase();
  const hasKycRecord = !!kycProfile || !!user?.kyc;
  const kycStatus = String(
    kycProfile?.verification_status ||
    user?.kyc?.verification_status ||
    user?.kyc_status ||
    (hasKycRecord ? 'pending' : 'not_submitted')
  ).toLowerCase();
  const isKycApproved = userStatus === 'active' && (kycStatus === 'verified' || kycStatus === 'approved');
  const isKycRejected = kycStatus === 'rejected';
  const isKycPending = (
    userStatus === 'pending' ||
    kycStatus === 'pending' ||
    kycStatus === 'under_review' ||
    kycStatus === 'under review' ||
    hasKycRecord ||
    (!isKycApproved && !isKycRejected)
  ) && !isKycApproved && !isKycRejected;

  // Loading state
  if (checking) {
    return <PanelLoader message="Connecting securely to Client Portal…" />;
  }

  // Not logged in -> Render ClientLogin
  if (!user) {
    return (
      <ClientLogin
        logo={adminLogo}
        onLogin={(loggedInUser: ClientUser) => {
          setUser(loggedInUser);
          void fetchMe();
        }}
      />
    );
  }

  return (
    <div
      className={`upzet-dashboard client-portal-protected ${sidebarCollapsed ? 'sidebar-collapsed' : ''} ${darkMode ? 'dark-theme' : ''} ${isPrivacyProtected ? 'privacy-shield-active' : ''}`}
      style={{
        userSelect: 'none',
        WebkitUserSelect: 'none',
        msUserSelect: 'none',
      }}
    >
      {/* 1. UPZET SIDEBAR */}
      <aside className={`upzet-sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        {/* Brand Header */}
        <div className="upzet-sidebar-brand">
          <div className="moneyvia-sidebar-brand-box">
            <img
              src={adminLogo || "/client-logo.png"}
              alt="Moneyara Research"
              className={`moneyvia-sidebar-logo ${sidebarCollapsed ? 'compact' : ''}`}
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fallback) {
                  target.dataset.fallback = '1';
                  target.src = '/sidebar-logo.png';
                }
              }}
            />
          </div>
          <button
            type="button"
            className="mobile-sidebar-close-btn"
            onClick={() => setMobileSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Menu */}
        <div className="upzet-sidebar-content">
          <div className="upzet-menu-category">{!sidebarCollapsed ? 'MAIN MENU' : '—'}</div>
          <nav className="upzet-nav-list">
            {/* 1. Dashboard */}
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => navigateTab('dashboard')}
              title="Dashboard"
            >
              <LayoutDashboard size={18} className="nav-icon" />
              {!sidebarCollapsed && (
                <span className="nav-title">
                  <span>Dashboard</span>
                </span>
              )}
            </button>

            {/* 2. KYC */}
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'kyc' ? 'active' : ''}`}
              onClick={() => navigateTab('kyc')}
              title="KYC Verification"
            >
              <FileCheck2 size={18} className="nav-icon" />
              {!sidebarCollapsed && (
                <span className="nav-title">
                  <span>KYC</span>
                </span>
              )}
            </button>

            {/* 3. MITC (Commented out — handled inside KYC flow)
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'mitc' ? 'active' : ''}`}
              onClick={() => navigateTab('mitc')}
              title="MITC Compliance"
            >
              <Scale size={18} className="nav-icon" />
              {!sidebarCollapsed && (
                <span className="nav-title">
                  <span>MITC</span>
                </span>
              )}
            </button>
            */}

            {/* 4. Messages */}
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'messages' ? 'active' : ''}`}
              onClick={() => navigateTab('messages')}
              title="Messages & Advisory"
            >
              <MessageSquare size={18} className="nav-icon" />
              {!sidebarCollapsed && (
                <span className="nav-title">
                  <span>Messages</span>
                </span>
              )}
            </button>

            {/* 5. Invoices */}
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'invoices' ? 'active' : ''}`}
              onClick={() => navigateTab('invoices')}
              title="Subscription Invoices"
            >
              <Receipt size={18} className="nav-icon" />
              {!sidebarCollapsed && (
                <span className="nav-title">
                  <span>Invoices</span>
                </span>
              )}
            </button>

            {/* 6. Profile */}
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'profile' ? 'active' : ''}`}
              onClick={() => navigateTab('profile')}
              title="Profile Settings"
            >
              <UserIcon size={18} className="nav-icon" />
              {!sidebarCollapsed && (
                <span className="nav-title">
                  <span>Profile</span>
                </span>
              )}
            </button>
          </nav>
        </div>
      </aside>

      {/* 2. UPZET MAIN AREA */}
      <div className="upzet-main-area">
        {/* Top Navbar */}
        <header className="upzet-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth <= 992) {
                  setMobileSidebarOpen(prev => !prev);
                } else {
                  setSidebarCollapsed(prev => !prev);
                }
              }}
              aria-label="Toggle sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-mobile-brand">
              <img
                src={adminLogo || "/client-logo.png"}
                alt="Moneyara"
                className="topbar-mobile-logo"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallback) {
                    target.dataset.fallback = '1';
                    target.src = '/sidebar-logo.png';
                  }
                }}
              />
            </div>
          </div>

          <div className="topbar-right">
            {/* Dark Mode Switcher */}
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={toggleTheme}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              className="topbar-icon-btn topbar-fullscreen-btn"
              onClick={toggleFullscreen}
              title="Fullscreen"
            >
              <Maximize size={18} />
            </button>

            {/* Notifications Dropdown */}
            <div className="relative-wrapper notif-wrapper">
              <button
                type="button"
                className="topbar-icon-btn relative-btn"
                onClick={e => {
                  e.stopPropagation();
                  setNotificationsOpen(!notificationsOpen);
                }}
                title="Notifications"
              >
                <Bell size={18} />
                {unreadNotifCount > 0 ? (
                  <span className="notif-badge">{unreadNotifCount > 9 ? '9+' : unreadNotifCount}</span>
                ) : null}
              </button>

              {notificationsOpen && (
                <div className="upzet-dropdown notif-dropdown" onClick={e => e.stopPropagation()}>
                  <div className="dropdown-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '13.5px' }}>Notifications</strong>
                      {unreadNotifCount > 0 ? (
                        <span className="notif-count">{unreadNotifCount} New</span>
                      ) : (
                        <span className="notif-count" style={{ background: '#f1f5f9', color: '#64748b', borderColor: '#cbd5e1' }}>
                          0 New
                        </span>
                      )}
                    </div>
                    {unreadNotifCount > 0 && (
                      <button type="button" className="notif-clear-btn" onClick={handleMarkAllNotifsRead}>
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="notif-list">
                    {notifLoading && notifications.length === 0 ? (
                      <div className="notif-empty">
                        <Clock size={20} className="text-muted" />
                        <span>Checking notifications…</span>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="notif-empty">
                        <Bell size={24} className="text-muted" />
                        <p>No notifications yet</p>
                        <small className="text-muted">Updates regarding KYC verification and MITC compliance will appear here.</small>
                      </div>
                    ) : (
                      notifications.map(notif => {
                        const type = String(notif.type || '').toLowerCase();
                        const isKyc = type.includes('kyc');
                        const isMitc = type.includes('mitc');
                        const isApproved = type.includes('approved') || type.includes('verified');
                        const isRejected = type.includes('rejected');

                        return (
                          <div
                            key={notif.id}
                            className={`notif-item ${!notif.is_read ? 'unread' : ''}`}
                            onClick={() => void handleNotificationClick(notif)}
                            style={{ cursor: 'pointer' }}
                          >
                            <div className={`notif-avatar ${isApproved ? 'green' : isRejected ? 'rose' : isMitc ? 'gold' : isKyc ? 'blue' : 'teal'}`}>
                              {isApproved ? (
                                <CheckCircle2 size={16} />
                              ) : isRejected ? (
                                <XCircle size={16} />
                              ) : isMitc ? (
                                <Scale size={16} />
                              ) : isKyc ? (
                                <FileCheck2 size={16} />
                              ) : (
                                <Bell size={16} />
                              )}
                            </div>

                            <div className="notif-content-wrap">
                              <div className="notif-item-title">
                                <span>{notif.title}</span>
                                <span className="notif-item-time">{notif.time_ago || formatDate(notif.created_at)}</span>
                              </div>
                              <p className="notif-item-desc">{notif.message}</p>
                            </div>

                            {!notif.is_read && <div className="notif-unread-dot" title="Unread" />}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <div className="notif-footer">
                    <span className="text-muted">Total: {notifications.length} alerts</span>
                    <button
                      type="button"
                      className="notif-clear-btn"
                      onClick={() => {
                        navigateTab('messages');
                        setNotificationsOpen(false);
                      }}
                    >
                      View all feeds
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Client Profile Pill */}
            <div className="relative-wrapper">
              <button
                type="button"
                className="admin-profile-pill"
                onClick={e => {
                  e.stopPropagation();
                  setUserDropdownOpen(!userDropdownOpen);
                }}
              >
                <span className="profile-avatar">{initials(user.name)}</span>
                <span className="profile-name">{user.name || 'Client'}</span>
                <ChevronDown size={14} className="profile-arrow" />
              </button>

              {userDropdownOpen && (
                <div className="upzet-dropdown user-dropdown" onClick={e => e.stopPropagation()}>
                  <div className="user-dropdown-info">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </div>
                  <hr />
                  <button
                    type="button"
                    className="dropdown-menu-item"
                    onClick={() => {
                      navigateTab('profile');
                      setUserDropdownOpen(false);
                    }}
                  >
                    <UserIcon size={15} />
                    <span>My Profile</span>
                  </button>
                  {isKycApproved && (
                    <button
                      type="button"
                      className="dropdown-menu-item"
                      onClick={() => {
                        navigateTab('kyc');
                        setUserDropdownOpen(false);
                      }}
                    >
                      <FileCheck2 size={15} />
                      <span>KYC Status</span>
                    </button>
                  )}
                  {isImpersonating && user?.is_impersonating === true && (
                    <>
                      <hr style={{ margin: '6px 0', borderColor: 'var(--border-color, #e2e8f0)' }} />
                      <button
                        type="button"
                        className="dropdown-menu-item text-danger"
                        style={{
                          color: '#dc2626',
                          fontWeight: 700,
                          backgroundColor: 'rgba(239, 68, 68, 0.08)',
                          border: '1px solid rgba(239, 68, 68, 0.25)',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '8px 12px',
                          width: '100%',
                          textAlign: 'left',
                          margin: '4px 0',
                          cursor: 'pointer',
                        }}
                        onClick={() => {
                          setUserDropdownOpen(false);
                          handleReturnToAdmin();
                        }}
                        title="Return to Admin Panel"
                      >
                        <ShieldAlert size={15} style={{ color: '#dc2626' }} />
                        <span>Return to Admin Panel</span>
                      </button>
                    </>
                  )}
                  <hr />
                  <button type="button" className="dropdown-menu-item text-danger" onClick={handleLogout}>
                    <LogOut size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body Container */}
        <main className="upzet-page-body">
          {/* Breadcrumb Header */}
          <div className="upzet-breadcrumb-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px', marginBottom: '28px' }}>
            <div>
              <h1 className="page-main-title" style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-main, #0f172a)', letterSpacing: '-0.02em' }}>
                {currentTab === 'dashboard'
                  ? 'Client Dashboard'
                  : currentTab === 'kyc'
                  ? 'KYC Verification'
                  : currentTab === 'mitc'
                  ? 'Most Important Terms & Conditions (MITC)'
                  : currentTab === 'messages'
                  ? 'Messages & Announcements'
                  : currentTab === 'invoices'
                  ? 'Subscription Invoices'
                  : 'My Profile'}
              </h1>
              {currentTab === 'dashboard' && (
                <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: 'var(--text-muted, #64748b)' }}>
                  Overview of your research messages and account activity.
                </p>
              )}
              {currentTab === 'invoices' && (
                <p style={{ margin: '6px 0 0', fontSize: '13.5px', color: 'var(--text-muted, #64748b)' }}>
                  Official GST tax invoices issued for your active advisory service subscriptions.
                </p>
              )}
            </div>
            <div className="breadcrumb-trail" style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>Moneyara</span>
              <span>/</span>
              <span>Client Portal</span>
              <span>/</span>
              <strong style={{ color: 'var(--text-main, #0f172a)' }}>
                {currentTab === 'dashboard'
                  ? 'Dashboard'
                  : currentTab === 'kyc'
                  ? 'KYC'
                  : currentTab === 'mitc'
                  ? 'MITC'
                  : currentTab === 'messages'
                  ? 'Messages'
                  : currentTab === 'invoices'
                  ? 'Invoices'
                  : 'Profile'}
              </strong>
            </div>
          </div>

          {/* TAB 1: DASHBOARD */}
          {currentTab === 'dashboard' && (
            <ClientDashboardTab
              isKycApproved={isKycApproved}
              isKycPending={isKycPending}
              isKycRejected={isKycRejected}
              kycProfile={kycProfile}
              dashboardData={dashboardData}
              messageCards={messageCards}
              messagesList={messagesList}
              navigateTab={navigateTab}
              isExpired={isExpired}
              expiredAlert={expiredAlert}
            />
          )}

          {/* TAB 2: KYC VERIFICATION */}
          {currentTab === 'kyc' && (
            <ClientKycTab
              user={user}
              kycProfile={kycProfile}
              onViewDoc={(title, url) => setDocModal({ title, url: getSecureDocUrl(url) })}
              onKycUpdated={updated => {
                setKycProfile(updated);
                void fetchMe(true);
              }}
              onRefreshMe={fetchMe}
              onNavigateProfile={() => navigateTab('profile')}
            />
          )}

          {/* TAB 3: MITC COMPLIANCE (Commented out — handled inside KYC flow)
          {currentTab === 'mitc' && (
            <ClientMitcTab
              user={user}
              kycProfile={kycProfile}
              onViewDoc={(title, url) => setDocModal({ title, url: getSecureDocUrl(url) })}
              onNavigateKyc={() => navigateTab('kyc')}
            />
          )}
          */}

          {/* TAB 4: MESSAGES & ADVISORY */}
          {currentTab === 'messages' && (
            <ClientMessagesTab
              isKycApproved={isKycApproved}
              isKycPending={isKycPending}
              isKycRejected={isKycRejected}
              messageCards={messageCards}
              messagesList={messagesList}
              setMessagesList={setMessagesList}
              navigateTab={navigateTab}
              isExpired={isExpired}
              expiredAlert={expiredAlert}
              serviceAccess={serviceAccess}
            />
          )}

          {/* TAB 5: INVOICES */}
          {currentTab === 'invoices' && (
            <ClientInvoicesTab user={user} />
          )}

          {/* TAB 6: PROFILE SETTINGS */}
          {currentTab === 'profile' && (
            <ClientProfileTab
              user={user}
              setUser={setUser}
              isKycPending={isKycPending}
              isKycApproved={isKycApproved}
            />
          )}
        </main>
      </div>

      {/* Document Preview Modal */}
      {docModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 300,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setDocModal(null)}
        >
          <div
            className="upzet-card"
            style={{ maxWidth: '800px', width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', padding: '20px' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FileText size={18} style={{ color: '#0ea5e9' }} />
                <strong style={{ fontSize: '15px' }}>{docModal.title}</strong>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => {
                    const downloadUrl = docModal.url.includes('?') ? `${docModal.url}&download=1` : `${docModal.url}?download=1`;
                    const a = document.createElement('a');
                    a.href = downloadUrl;
                    a.target = '_blank';
                    a.download = `${docModal.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    toast('Downloading document...', 'success');
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    boxShadow: '0 3px 10px rgba(16, 185, 129, 0.35)',
                    color: '#ffffff',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    letterSpacing: '0.3px',
                    transition: 'all 0.15s ease',
                  }}
                  title="Download document / PDF"
                >
                  <Download size={14} />
                  <span>Download Document</span>
                </button>

                <button
                  type="button"
                  className="topbar-icon-btn"
                  onClick={() => setZoomScale(prev => Math.min(prev + 0.25, 2.5))}
                  title="Zoom In"
                >
                  <ZoomIn size={16} />
                </button>
                <button
                  type="button"
                  className="topbar-icon-btn"
                  onClick={() => setZoomScale(prev => Math.max(prev - 0.25, 0.5))}
                  title="Zoom Out"
                >
                  <ZoomOut size={16} />
                </button>
                <button
                  type="button"
                  className="topbar-icon-btn"
                  onClick={() => setZoomScale(1)}
                  title="Reset Zoom"
                >
                  <RotateCcw size={16} />
                </button>
                <button
                  type="button"
                  className="topbar-icon-btn"
                  onClick={() => setDocModal(null)}
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div
              style={{
                flex: 1,
                overflow: 'auto',
                display: 'grid',
                placeItems: 'center',
                background: '#0f172a',
                borderRadius: '8px',
                padding: '16px',
                minHeight: '360px',
              }}
            >
              {docModal.url.toLowerCase().split('?')[0].endsWith('.pdf') || docModal.url.includes('agreement-pdf') || docModal.url.includes('/pdf') ? (
                <iframe src={docModal.url} style={{ width: '100%', height: '580px', border: 0, borderRadius: '6px', background: '#ffffff' }} title={docModal.title} />
              ) : (
                <img
                  src={docModal.url}
                  alt={docModal.title}
                  style={{
                    maxWidth: '100%',
                    maxHeight: '65vh',
                    objectFit: 'contain',
                    transform: `scale(${zoomScale})`,
                    transition: 'transform 0.15s ease',
                  }}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* 8. Screenshot & Privacy Shield Protection */}
      {isPrivacyProtected && (
        <div
          className="client-privacy-shield"
          onClick={() => setIsPrivacyProtected(false)}
        >
          <div className="client-privacy-card" onClick={(e) => e.stopPropagation()}>
            <div className="client-privacy-icon">
              <ShieldAlert size={38} />
            </div>
            <div className="client-privacy-caution-badge">
              <ShieldAlert size={13} />
              <span>Caution: Screenshot Disabled</span>
            </div>
            <h3>Moneyara Protected Workspace</h3>
            <p>
              Content is shielded to protect confidential trading information and personal data. Screenshots and screen capture are strictly disabled on the Client Portal due to privacy and proprietary research security concerns.
            </p>
            <button
              type="button"
              className="client-privacy-resume-btn"
              onClick={() => setIsPrivacyProtected(false)}
            >
              <ShieldCheck size={18} style={{ marginRight: '8px' }} />
              <span>Resume Workspace</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
