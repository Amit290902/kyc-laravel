'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Briefcase,
  FolderKanban,
  FileText,
  Mail,
  Image as ImageIcon,
  Scale,
  Menu,
  Search,
  Moon,
  Sun,
  Maximize,
  Bell,
  Settings,
  ChevronRight,
  Plus,
  Eye,
  Pencil,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  X,
  ShieldCheck,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  UserCheck,
  UserX,
  Layers,
  Grid,
  FileCheck2,
  Globe,
  SlidersHorizontal,
  CheckCircle2,
  Clock,
  XCircle,
  FolderTree,
  Tag,
  Package,
  MapPin,
  BookOpen,
  MoreVertical,
  CreditCard,
  FileSpreadsheet,
  UserCog,
  LogIn,
  MailPlus,
  FileCode2,
  EyeOff,
  PackageCheck,
  Receipt,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  MessageSquare,
  BarChart3,
  MessageSquareText,
  HelpCircle,
} from 'lucide-react';
import { LogoutIcon, ChevIcon, TrashIcon } from '@/components/v1/skiper42';
import { MenuIcon as SkiperMenuIcon } from '@/components/ui/skiper-ui/skiper99';
import { api, ApiError, errorMessage, getAdminToken, clearAdminToken, isSuperAdminImpersonating, exitSuperAdminImpersonation } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate, initials, timeAgo } from '@/lib/format';
import { encodeSecureId } from '@/lib/secureId';
import { hasPermission, canAccessModule, canAccessTab, hasAnyPermission } from '@/lib/permissions';
import type {
  Admin,
  AdminDashboardData,
  AdminNotification,
  ApiResult,
  User,
  UserList,
  SortBy,
  SortDir,
  KycProfile,
  KycProfileList,
  KycSortBy,
  MitcProfile,
  Service,
  ServiceList,
  ServiceSortBy,
  ServiceCategory,
  ServiceCategoryList,
  CategorySortBy,
  Location,
  LocationList,
  LocationSortBy,
  Project,
  ProjectList,
  ProjectSortBy,
  AboutSection,
  AboutSectionList,
  AboutSectionSortBy,
  ContentType,
  ContentItem,
  ContactInquiry,
  BlogPost,
  LegalPage,
  Faq,
} from '@/lib/types';
import Login from './Login';
import Avatar from './Avatar';
import ShimmerTable from './ShimmerTable';
import UserForm from './UserForm';
import UserShowView from './UserShowView';
import AssignedServicesManager from './AssignedServicesManager';
import KycProfileForm from './KycProfileForm';
import KycProfileShowView from './KycProfileShowView';
import MitcManager from './MitcManager';
import MitcForm from './MitcForm';
import MitcShowView from './MitcShowView';
import ServiceForm from './ServiceForm';
import ServiceShowView from './ServiceShowView';
import ServiceCategoryForm from './ServiceCategoryForm';
import ServiceCategoryShowView from './ServiceCategoryShowView';
import LocationForm from './LocationForm';
import LocationShowView from './LocationShowView';
import ProjectForm from './ProjectForm';
import ProjectShowView from './ProjectShowView';
import AboutSectionForm from './AboutSectionForm';
import AboutSectionShowView from './AboutSectionShowView';
import WebsiteContentManager from './WebsiteContentManager';
import ContentForm from './ContentForm';
import ContentShowView from './ContentShowView';
import ContentTypeManager from './ContentTypeManager';
import ContentTypeForm from './ContentTypeForm';
import ServicePricingManager from './ServicePricingManager';
import SettingsManager from './SettingsManager';
import ContactInquiryManager from './ContactInquiryManager';
import ContactInquiryShowView from './ContactInquiryShowView';
import BlogManager from './BlogManager';
import BlogForm from './BlogForm';
import BlogShowView from './BlogShowView';
import LegalPageManager from './LegalPageManager';
import LegalPageForm from './LegalPageForm';
import LegalPageShowView from './LegalPageShowView';
import FaqManager from './FaqManager';
import FaqForm from './FaqForm';
import FaqShowView from './FaqShowView';
import AdminAccountManager from './AdminAccountManager';
import MessageCenter from './MessageCenter';
import ApiDocumentationView, { type ApiCredentials } from './ApiDocumentationView';
import DualAnalyticsChart, { type DualChartDataPoint } from './DualAnalyticsChart';
import PermissionDeniedCard from './PermissionDeniedCard';
import PanelLoader from './PanelLoader';
import InvoiceManager from './InvoiceManager';
import ServiceReportsView from './ServiceReportsView';
import AdminMessagesView from './AdminMessagesView';
import { SuperAdminMetricCard, SuperAdminMetricGrid } from './SuperAdminMetricCard';
import TablePagination from './TablePagination';

type NavTab =
  | 'dashboard'
  | 'send-messages'
  | 'api-documentation'
  | 'users'
  | 'assign-services'
  | 'kyc'
  | 'mitc'
  | 'invoices'
  | 'service-reports'
  | 'message-reports'
  | 'services'
  | 'service-categories'
  | 'service-pricings'
  | 'website-content'
  | 'content-types'
  | 'locations'
  | 'projects'
  | 'about-sections'
  | 'blog'
  | 'inquiries'
  | 'gallery'
  | 'legal'
  | 'faqs'
  | 'settings'
  | 'admins';

function getTabDisplayName(tab: NavTab): string {
  switch (tab) {
    case 'users':
      return 'Users & Clients';
    case 'assign-services':
      return 'Assign Services';
    case 'kyc':
      return 'KYC Verifications';
    case 'mitc':
      return 'MITC Profiles';
    case 'invoices':
      return 'Invoices';
    case 'service-reports':
      return 'Service Reports';
    case 'message-reports':
      return 'Message Reports';
    case 'services':
      return 'Advisory Services';
    case 'service-categories':
      return 'Service Categories';
    case 'service-pricings':
      return 'Service Pricing';
    case 'website-content':
      return 'Website Content';
    case 'content-types':
      return 'Content Types';
    case 'locations':
      return 'Locations';
    case 'projects':
      return 'Projects';
    case 'about-sections':
      return 'About Sections';
    case 'blog':
      return 'Blog Posts';
    case 'legal':
      return 'Legal Pages';
    case 'faqs':
      return 'FAQs';
    case 'inquiries':
      return 'Contact Inquiries';
    case 'send-messages':
      return 'Send Messages (Broadcast)';
    case 'api-documentation':
      return 'API Documentation';
    case 'admins':
      return 'Admin Management';
    case 'settings':
      return 'Website Settings';
    default:
      return 'Module';
  }
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 note
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08); // A5 note
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Ignore audio permission/context errors
  }
}

type AdminPanelProps = {
  portalType?: 'super_admin' | 'admin';
};

export default function AdminPanel({
  portalType = 'super_admin',
}: AdminPanelProps = {}) {
  const isRegularAdminPortal = portalType === 'admin';
  const superAdminSecretRoute = process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'mYtQpWvNzK';
  const regularAdminSecretRoute = process.env.NEXT_PUBLIC_ADMIN_PANEL_ROUTE_CODE || 'bRkXwTnVzP';
  const activeSecretRoute = isRegularAdminPortal ? regularAdminSecretRoute : superAdminSecretRoute;
  const [admin, setAdmin] = useState<Admin | null>(null);
  const isSuperAdmin = !isRegularAdminPortal && (admin ? admin.role === 'super_admin' : true);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [apiDocs, setApiDocs] = useState<ApiCredentials | null>(null);
  const [loadingDocs, setLoadingDocs] = useState(false);

  // UI state
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState<boolean>(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const prevUnreadCountRef = useRef<number | null>(null);
  const [dashboardData, setDashboardData] = useState<AdminDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const todayHourlyData = useMemo(() => {
    if (dashboardData?.hourly_stats && dashboardData.hourly_stats.length > 0) {
      return dashboardData.hourly_stats;
    }
    const slots = [];
    for (let h = 0; h < 24; h += 2) {
      slots.push({
        time: `${h}:00`,
        hour: h,
        messages: 0,
        clients: 0,
      });
    }
    return slots;
  }, [dashboardData?.hourly_stats]);

  const thisYearMonthlyData = useMemo(() => {
    if (dashboardData?.monthly_stats && dashboardData.monthly_stats.length > 0) {
      return dashboardData.monthly_stats;
    }
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return monthNames.map((label, idx) => ({
      month: idx + 1,
      label,
      messages: 0,
      clients: 0,
    }));
  }, [dashboardData?.monthly_stats]);

  // Users CRUD state
  const [userSubView, setUserSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [activeUserMenu, setActiveUserMenu] = useState<string | null>(null);
  const [activeKycMenu, setActiveKycMenu] = useState<string | null>(null);
  const [activeServiceMenu, setActiveServiceMenu] = useState<string | null>(null);
  const [activeCategoryMenu, setActiveCategoryMenu] = useState<string | null>(null);
  const [activeLocationMenu, setActiveLocationMenu] = useState<string | null>(null);
  const [activeProjectMenu, setActiveProjectMenu] = useState<string | null>(null);
  const [activeAboutSectionMenu, setActiveAboutSectionMenu] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortBy>('id');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [result, setResult] = useState<UserList | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [reload, setReload] = useState(0);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Close 3-dot menus on outside click
  useEffect(() => {
    function handleDocClick() {
      setActiveUserMenu(null);
      setActiveKycMenu(null);
      setActiveServiceMenu(null);
      setActiveCategoryMenu(null);
      setActiveLocationMenu(null);
      setActiveProjectMenu(null);
      setActiveAboutSectionMenu(null);
    }
    if (
      activeUserMenu ||
      activeKycMenu ||
      activeServiceMenu ||
      activeCategoryMenu ||
      activeLocationMenu ||
      activeProjectMenu ||
      activeAboutSectionMenu
    ) {
      window.addEventListener('click', handleDocClick);
      return () => window.removeEventListener('click', handleDocClick);
    }
  }, [
    activeUserMenu,
    activeKycMenu,
    activeServiceMenu,
    activeCategoryMenu,
    activeLocationMenu,
    activeProjectMenu,
    activeAboutSectionMenu,
  ]);

  // Close mobile sidebar on window resize to desktop
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth > 992 && mobileSidebarOpen) {
        setMobileSidebarOpen(false);
      }
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileSidebarOpen]);

  // Ensure tab title shows KYC Portal
  useEffect(() => {
    document.title = 'KYC Portal';
  }, []);

  // Lock body scroll when mobile sidebar is open
  useEffect(() => {
    if (mobileSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileSidebarOpen]);

  // KYC Quick Accept state
  const [kycActionBusy, setKycActionBusy] = useState(false);

  // KYC Profiles CRUD state
  const [kycSubView, setKycSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingKyc, setEditingKyc] = useState<KycProfile | null>(null);
  const [viewingKyc, setViewingKyc] = useState<KycProfile | null>(null);
  const [kycSortBy, setKycSortBy] = useState<KycSortBy>('id');
  const [kycSortDir, setKycSortDir] = useState<SortDir>('desc');
  const [kycResult, setKycResult] = useState<KycProfileList | null>(null);
  const [kycLoading, setKycLoading] = useState(false);
  const [kycLoadError, setKycLoadError] = useState('');
  const [kycSearch, setKycSearch] = useState('');
  const [kycQuery, setKycQuery] = useState('');
  const [kycStatus, setKycStatus] = useState('');
  const [kycPage, setKycPage] = useState(1);
  const [kycPerPage, setKycPerPage] = useState(10);
  const [kycReload, setKycReload] = useState(0);
  const [deletingKyc, setDeletingKyc] = useState<string | null>(null);

  // MITC Profiles state
  const [mitcSubView, setMitcSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingMitc, setEditingMitc] = useState<MitcProfile | null>(null);
  const [viewingMitc, setViewingMitc] = useState<MitcProfile | null>(null);
  const [mitcReload, setMitcReload] = useState(0);

  const sequence = useRef(0);
  const kycSequence = useRef(0);
  const serviceSequence = useRef(0);
  const categorySequence = useRef(0);

  // Services CRUD state
  const [serviceSubView, setServiceSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [viewingService, setViewingService] = useState<Service | null>(null);
  const [serviceSortBy, setServiceSortBy] = useState<ServiceSortBy>('sort_order');
  const [serviceSortDir, setServiceSortDir] = useState<SortDir>('asc');
  const [serviceResult, setServiceResult] = useState<ServiceList | null>(null);
  const [serviceLoading, setServiceLoading] = useState(false);
  const [serviceLoadError, setServiceLoadError] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceQuery, setServiceQuery] = useState('');
  const [serviceStatus, setServiceStatus] = useState('');
  const [serviceCategoryId, setServiceCategoryId] = useState('');
  const [servicePage, setServicePage] = useState(1);
  const [servicePerPage, setServicePerPage] = useState(10);
  const [serviceReload, setServiceReload] = useState(0);
  const [deletingService, setDeletingService] = useState<string | null>(null);

  // Service Categories CRUD state
  const [categorySubView, setCategorySubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingCategory, setEditingCategory] = useState<ServiceCategory | null>(null);
  const [viewingCategory, setViewingCategory] = useState<ServiceCategory | null>(null);
  const [categorySortBy, setCategorySortBy] = useState<CategorySortBy>('sort_order');
  const [categorySortDir, setCategorySortDir] = useState<SortDir>('asc');
  const [categoryResult, setCategoryResult] = useState<ServiceCategoryList | null>(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryLoadError, setCategoryLoadError] = useState('');
  const [categorySearch, setCategorySearch] = useState('');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [categoryStatus, setCategoryStatus] = useState('');
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryPerPage, setCategoryPerPage] = useState(10);
  const [categoryReload, setCategoryReload] = useState(0);
  const [deletingCategory, setDeletingCategory] = useState<string | null>(null);

  const locationSequence = useRef(0);

  // Locations CRUD state
  const [locationSubView, setLocationSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [viewingLocation, setViewingLocation] = useState<Location | null>(null);
  const [locationSortBy, setLocationSortBy] = useState<LocationSortBy>('id');
  const [locationSortDir, setLocationSortDir] = useState<SortDir>('desc');
  const [locationResult, setLocationResult] = useState<LocationList | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationLoadError, setLocationLoadError] = useState('');
  const [locationSearch, setLocationSearch] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [locationStatus, setLocationStatus] = useState('');
  const [locationPage, setLocationPage] = useState(1);
  const [locationPerPage, setLocationPerPage] = useState(10);
  const [locationReload, setLocationReload] = useState(0);
  const [deletingLocation, setDeletingLocation] = useState<string | null>(null);

  const projectSequence = useRef(0);

  // Projects CRUD state
  const [projectSubView, setProjectSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [projectSortBy, setProjectSortBy] = useState<ProjectSortBy>('sort_order');
  const [projectSortDir, setProjectSortDir] = useState<SortDir>('asc');
  const [projectResult, setProjectResult] = useState<ProjectList | null>(null);
  const [projectLoading, setProjectLoading] = useState(false);
  const [projectLoadError, setProjectLoadError] = useState('');
  const [projectSearch, setProjectSearch] = useState('');
  const [projectQuery, setProjectQuery] = useState('');
  const [projectStatus, setProjectStatus] = useState('');
  const [projectCategory, setProjectCategory] = useState('');
  const [projectPage, setProjectPage] = useState(1);
  const [projectPerPage, setProjectPerPage] = useState(10);
  const [projectReload, setProjectReload] = useState(0);
  const [deletingProject, setDeletingProject] = useState<string | null>(null);

  const aboutSectionSequence = useRef(0);

  // About Sections CRUD state
  const [aboutSectionSubView, setAboutSectionSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingAboutSection, setEditingAboutSection] = useState<AboutSection | null>(null);
  const [viewingAboutSection, setViewingAboutSection] = useState<AboutSection | null>(null);
  const [aboutSectionSortBy, setAboutSectionSortBy] = useState<AboutSectionSortBy>('sort_order');
  const [aboutSectionSortDir, setAboutSectionSortDir] = useState<SortDir>('asc');
  const [aboutSectionResult, setAboutSectionResult] = useState<AboutSectionList | null>(null);
  const [aboutSectionLoading, setAboutSectionLoading] = useState(false);
  const [aboutSectionLoadError, setAboutSectionLoadError] = useState('');
  const [aboutSectionSearch, setAboutSectionSearch] = useState('');
  const [aboutSectionQuery, setAboutSectionQuery] = useState('');
  const [aboutSectionStatus, setAboutSectionStatus] = useState('');
  const [aboutSectionType, setAboutSectionType] = useState('');
  const [aboutSectionPage, setAboutSectionPage] = useState(1);
  const [aboutSectionPerPage, setAboutSectionPerPage] = useState(10);
  const [aboutSectionReload, setAboutSectionReload] = useState(0);
  const [deletingAboutSection, setDeletingAboutSection] = useState<string | null>(null);

  // All categories for selection dropdowns
  const [allCategories, setAllCategories] = useState<ServiceCategory[]>([]);

  // Content Types CRUD state
  const [contentTypeSubView, setContentTypeSubView] = useState<'list' | 'create' | 'edit'>('list');
  const [editingContentType, setEditingContentType] = useState<ContentType | null>(null);
  const [contentTypeReload, setContentTypeReload] = useState(0);

  // Website Content CRUD state
  const [contentSubView, setContentSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingContent, setEditingContent] = useState<ContentItem | null>(null);
  const [viewingContent, setViewingContent] = useState<ContentItem | null>(null);
  const [selectedContentTypeFilter, setSelectedContentTypeFilter] = useState<number | null>(null);
  const [contentReload, setContentReload] = useState(0);

  // Website Inquiries CRUD state
  const [inquirySubView, setInquirySubView] = useState<'list' | 'show'>('list');
  const [viewingInquiry, setViewingInquiry] = useState<ContactInquiry | null>(null);
  const [inquiryReload, setInquiryReload] = useState(0);

  // Blog Posts CRUD state
  const [blogSubView, setBlogSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingBlog, setEditingBlog] = useState<BlogPost | null>(null);
  const [viewingBlog, setViewingBlog] = useState<BlogPost | null>(null);
  const [blogReload, setBlogReload] = useState(0);

  // Legal Pages CRUD state
  const [legalSubView, setLegalSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingLegalPage, setEditingLegalPage] = useState<LegalPage | null>(null);
  const [viewingLegalPage, setViewingLegalPage] = useState<LegalPage | null>(null);
  const [legalReload, setLegalReload] = useState(0);

  // FAQs CRUD state
  const [faqSubView, setFaqSubView] = useState<'list' | 'create' | 'edit' | 'show'>('list');
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);
  const [viewingFaq, setViewingFaq] = useState<Faq | null>(null);
  const [faqReload, setFaqReload] = useState(0);

  // Dynamic Branding Assets
  const logoSettingKey = isRegularAdminPortal ? 'regular_admin_logo' : 'admin_logo';
  const [adminLogo, setAdminLogo] = useState<string>(`/branding-asset/${logoSettingKey}`);
  const [adminFavicon, setAdminFavicon] = useState<string>('/favicon.ico');

  useEffect(() => {
    fetch('/api/website/settings')
      .then(res => res.json())
      .then(res => {
        const map = res?.settings || {};
        const logo = isRegularAdminPortal
          ? (map['regular_admin_logo'] || map['sub_admin_logo'] || map['admin_logo'])
          : map['admin_logo'];
        const favicon = isRegularAdminPortal
          ? (map['regular_admin_favicon'] || map['sub_admin_favicon'] || map['admin_favicon'] || map['site_favicon'])
          : (map['admin_favicon'] || map['site_favicon']);
        setAdminLogo(`/branding-asset/${logoSettingKey}?v=${Date.now()}`);
        if (favicon) setAdminFavicon(favicon);
      })
      .catch(() => {});

    const handleBrandingUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<Record<string, string>>;
      const map = customEvent.detail || {};
      const logo = isRegularAdminPortal
        ? (map['regular_admin_logo'] || map['sub_admin_logo'] || map['admin_logo'])
        : map['admin_logo'];
      const favicon = isRegularAdminPortal
        ? (map['regular_admin_favicon'] || map['sub_admin_favicon'] || map['admin_favicon'] || map['site_favicon'])
        : (map['admin_favicon'] || map['site_favicon']);
      setAdminLogo(`/branding-asset/${logoSettingKey}?v=${Date.now()}`);
      if (favicon) setAdminFavicon(favicon);
    };

    window.addEventListener('branding-updated', handleBrandingUpdated);
    return () => window.removeEventListener('branding-updated', handleBrandingUpdated);
  }, [isRegularAdminPortal]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const faviconUrl = adminFavicon || '/favicon.ico';
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = faviconUrl;
  }, [adminFavicon]);

  const syncUrl = useCallback((routePath: string, replace = false) => {
    if (typeof window === 'undefined') return;
    const cleanRoute = routePath.replace(/^\//, '');
    const targetUrl = cleanRoute ? `/${activeSecretRoute}/${cleanRoute}` : `/${activeSecretRoute}/dashboard`;
    if (window.location.pathname !== targetUrl) {
      if (replace) {
        window.history.replaceState(null, '', targetUrl);
      } else {
        window.history.pushState(null, '', targetUrl);
      }
    }
  }, [activeSecretRoute]);

  const applyRouteFromUrl = useCallback(async () => {
    if (typeof window === 'undefined') return;
    const pathname = window.location.pathname;
    const secretCode = process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'mYtQpWvNzK';
    const regularSecretCode = process.env.NEXT_PUBLIC_ADMIN_PANEL_ROUTE_CODE || 'bRkXwTnVzP';
    const normalizeSecret = (val: string) => val.replace(/[lL]/g, 'I').toLowerCase().trim();

    // Strip leading /admin and secretCode segments
    const segments = pathname.replace(/^\/|\/$/g, '').split('/').filter(Boolean);
    if (segments[0] && segments[0].toLowerCase() === 'admin') {
      segments.shift();
    }
    if (segments[0] && (normalizeSecret(segments[0]) === normalizeSecret(secretCode) || normalizeSecret(segments[0]) === normalizeSecret(regularSecretCode))) {
      segments.shift();
    }

    const module = segments[0]?.toLowerCase();
    const action = segments[1]?.toLowerCase();
    const idParam = segments[2];

    if (!module || module === 'dashboard') {
      setCurrentTab('dashboard');
      return;
    }

    if (module === 'send-messages' || module === 'messages' || module === 'send-message') {
      setCurrentTab('send-messages');
      return;
    }

    if (module === 'api-documentation' || module === 'api-docs' || module === 'api') {
      setCurrentTab('api-documentation');
      return;
    }

    if (module === 'admins' || module === 'admin-accounts') {
      if (isSuperAdmin) {
        setCurrentTab('admins');
      } else {
        setCurrentTab('dashboard');
      }
    } else if (module === 'users' || module === 'user') {
      setCurrentTab('users');
      if (action === 'create') {
        setEditingUser(null);
        setViewingUser(null);
        setUserSubView('create');
      } else if (action === 'edit' && idParam) {
        setUserSubView('edit');
        setViewingUser(null);
        try {
          const res = await api<ApiResult<User>>(`/users/${idParam}`);
          setEditingUser(res.data);
        } catch {
          setUserSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setUserSubView('show');
        try {
          const res = await api<ApiResult<User>>(`/users/${idParam}`);
          setViewingUser(res.data);
        } catch {}
      } else {
        setUserSubView('list');
        setEditingUser(null);
        setViewingUser(null);
      }
    } else if (module === 'assign-services' || module === 'assigned-services') {
      setCurrentTab('assign-services');
      return;
    } else if (module === 'kyc' || module === 'kyc-profiles' || module === 'kyc-profile' || module === 'admin-kyc') {
      setCurrentTab('kyc');
      if (action === 'create') {
        setEditingKyc(null);
        setViewingKyc(null);
        setKycSubView('create');
      } else if (action === 'edit' && idParam) {
        setKycSubView('edit');
        setViewingKyc(null);
        try {
          const res = await api<ApiResult<KycProfile>>(`/kyc-profiles/${idParam}`);
          setEditingKyc(res.data);
        } catch {
          setKycSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setKycSubView('show');
        try {
          const res = await api<ApiResult<KycProfile>>(`/kyc-profiles/${idParam}`);
          setViewingKyc(res.data);
        } catch {}
      } else {
        setKycSubView('list');
        setEditingKyc(null);
        setViewingKyc(null);
      }
    } else if (module === 'mitc' || module === 'mitc-profiles' || module === 'mitc-profile' || module === 'admin-mitc') {
      setCurrentTab('mitc');
      if (action === 'create') {
        setEditingMitc(null);
        setViewingMitc(null);
        setMitcSubView('create');
      } else if (action === 'edit' && idParam) {
        setMitcSubView('edit');
        setViewingMitc(null);
        try {
          const res = await api<ApiResult<MitcProfile>>(`/mitc-profiles/${idParam}`);
          setEditingMitc(res.data);
        } catch {
          setMitcSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setMitcSubView('show');
        try {
          const res = await api<ApiResult<MitcProfile>>(`/mitc-profiles/${idParam}`);
          setViewingMitc(res.data);
        } catch {}
      } else {
        setMitcSubView('list');
        setEditingMitc(null);
        setViewingMitc(null);
      }
    } else if (module === 'invoices' || module === 'invoice' || module === 'orders') {
      setCurrentTab('invoices');
    } else if (module === 'service-reports' || module === 'service-report') {
      setCurrentTab('service-reports');
    } else if (module === 'message-reports' || module === 'message-report') {
      setCurrentTab('message-reports');
    } else if (module === 'services' || module === 'service') {
      setCurrentTab('services');
      if (action === 'create') {
        setEditingService(null);
        setViewingService(null);
        setServiceSubView('create');
      } else if (action === 'edit' && idParam) {
        setServiceSubView('edit');
        setViewingService(null);
        try {
          const res = await api<ApiResult<Service>>(`/services/${idParam}`);
          setEditingService(res.data);
        } catch {
          setServiceSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setServiceSubView('show');
        try {
          const res = await api<ApiResult<Service>>(`/services/${idParam}`);
          setViewingService(res.data);
        } catch {}
      } else {
        setServiceSubView('list');
        setEditingService(null);
        setViewingService(null);
      }
    } else if (
      module === 'service-categories' ||
      module === 'service-category' ||
      module === 'categories' ||
      module === 'category'
    ) {
      setCurrentTab('service-categories');
      if (action === 'create') {
        setEditingCategory(null);
        setViewingCategory(null);
        setCategorySubView('create');
      } else if (action === 'edit' && idParam) {
        setCategorySubView('edit');
        setViewingCategory(null);
        try {
          const res = await api<ApiResult<ServiceCategory>>(`/service-categories/${idParam}`);
          setEditingCategory(res.data);
        } catch {
          setCategorySubView('list');
        }
      } else if (action === 'show' && idParam) {
        setCategorySubView('show');
        try {
          const res = await api<ApiResult<ServiceCategory>>(`/service-categories/${idParam}`);
          setViewingCategory(res.data);
        } catch {}
      } else {
        setCategorySubView('list');
        setEditingCategory(null);
        setViewingCategory(null);
      }
    } else if (module === 'locations' || module === 'location') {
      setCurrentTab('locations');
      if (action === 'create') {
        setEditingLocation(null);
        setViewingLocation(null);
        setLocationSubView('create');
      } else if (action === 'edit' && idParam) {
        setLocationSubView('edit');
        setViewingLocation(null);
        try {
          const res = await api<ApiResult<Location>>(`/locations/${idParam}`);
          setEditingLocation(res.data);
        } catch {
          setLocationSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setLocationSubView('show');
        try {
          const res = await api<ApiResult<Location>>(`/locations/${idParam}`);
          setViewingLocation(res.data);
        } catch {}
      } else {
        setLocationSubView('list');
        setEditingLocation(null);
        setViewingLocation(null);
      }
    } else if (module === 'projects' || module === 'project') {
      setCurrentTab('projects');
      if (action === 'create') {
        setEditingProject(null);
        setViewingProject(null);
        setProjectSubView('create');
      } else if (action === 'edit' && idParam) {
        setProjectSubView('edit');
        setViewingProject(null);
        try {
          const res = await api<ApiResult<Project>>(`/projects/${idParam}`);
          setEditingProject(res.data);
        } catch {
          setProjectSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setProjectSubView('show');
        try {
          const res = await api<ApiResult<Project>>(`/projects/${idParam}`);
          setViewingProject(res.data);
        } catch {}
      } else {
        setProjectSubView('list');
        setEditingProject(null);
        setViewingProject(null);
      }
    } else if (module === 'about-sections' || module === 'about-section' || module === 'about') {
      setCurrentTab('about-sections');
      if (action === 'create') {
        setEditingAboutSection(null);
        setViewingAboutSection(null);
        setAboutSectionSubView('create');
      } else if (action === 'edit' && idParam) {
        setAboutSectionSubView('edit');
        setViewingAboutSection(null);
        try {
          const res = await api<ApiResult<AboutSection>>(`/about-sections/${idParam}`);
          setEditingAboutSection(res.data);
        } catch {
          setAboutSectionSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setAboutSectionSubView('show');
        try {
          const res = await api<ApiResult<AboutSection>>(`/about-sections/${idParam}`);
          setViewingAboutSection(res.data);
        } catch {}
      } else {
        setAboutSectionSubView('list');
        setEditingAboutSection(null);
        setViewingAboutSection(null);
      }
    } else if (module === 'content-types' || module === 'content-type') {
      setCurrentTab('content-types');
      if (action === 'create') {
        setContentTypeSubView('create');
      } else if (action === 'edit' && idParam) {
        setContentTypeSubView('edit');
        try {
          const res = await api<ApiResult<ContentType>>(`/content-types/${idParam}`);
          setEditingContentType(res.data);
        } catch {}
      } else {
        setContentTypeSubView('list');
        setEditingContentType(null);
      }
    } else if (module === 'website-content' || module === 'website-contents' || module === 'content' || module === 'contents') {
      setCurrentTab('website-content');
      if (action === 'create') {
        setContentSubView('create');
      } else if (action === 'edit' && idParam) {
        setContentSubView('edit');
        try {
          const res = await api<ApiResult<ContentItem>>(`/contents/${idParam}`);
          setEditingContent(res.data);
        } catch {}
      } else if (action === 'show' && idParam) {
        setContentSubView('show');
        try {
          const res = await api<ApiResult<ContentItem>>(`/contents/${idParam}`);
          setViewingContent(res.data);
        } catch {}
      } else {
        setContentSubView('list');
        setEditingContent(null);
        setViewingContent(null);
      }
    } else if (module === 'service-pricings' || module === 'service-pricing') {
      setCurrentTab('service-pricings');
    } else if (module === 'settings' || module === 'setting') {
      setCurrentTab('settings');
    } else if (module === 'inquiries' || module === 'inquiry' || module === 'contact-inquiries' || module === 'contact-inquiry') {
      setCurrentTab('inquiries');
      if (action === 'show' && idParam) {
        setInquirySubView('show');
        try {
          const res = await api<{ success: boolean; data: ContactInquiry }>(`/contact-inquiries/${idParam}`);
          setViewingInquiry(res.data);
        } catch {}
      } else if (action && !isNaN(Number(action))) {
        setInquirySubView('show');
        try {
          const res = await api<{ success: boolean; data: ContactInquiry }>(`/contact-inquiries/${action}`);
          setViewingInquiry(res.data);
        } catch {}
      } else {
        setInquirySubView('list');
        setViewingInquiry(null);
      }
    } else if (module === 'blog' || module === 'blogs') {
      setCurrentTab('blog');
      if (action === 'create') {
        setEditingBlog(null);
        setViewingBlog(null);
        setBlogSubView('create');
      } else if (action === 'edit' && idParam) {
        setBlogSubView('edit');
        setViewingBlog(null);
        try {
          const res = await api<{ data: BlogPost }>(`/blogs/${idParam}`);
          setEditingBlog(res.data);
        } catch {
          setBlogSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setBlogSubView('show');
        try {
          const res = await api<{ data: BlogPost }>(`/blogs/${idParam}`);
          setViewingBlog(res.data);
        } catch {
          setBlogSubView('list');
        }
      } else {
        setBlogSubView('list');
        setEditingBlog(null);
        setViewingBlog(null);
      }
    } else if (module === 'legal' || module === 'legal-pages' || module === 'legal-page') {
      setCurrentTab('legal');
      if (action === 'create') {
        setEditingLegalPage(null);
        setViewingLegalPage(null);
        setLegalSubView('create');
      } else if (action === 'edit' && idParam) {
        setLegalSubView('edit');
        setViewingLegalPage(null);
        try {
          const res = await api<{ data: LegalPage }>(`/legal-pages/${idParam}`);
          setEditingLegalPage(res.data);
        } catch {
          setLegalSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setLegalSubView('show');
        try {
          const res = await api<{ data: LegalPage }>(`/legal-pages/${idParam}`);
          setViewingLegalPage(res.data);
        } catch {
          setLegalSubView('list');
        }
      } else {
        setLegalSubView('list');
        setEditingLegalPage(null);
        setViewingLegalPage(null);
      }
    } else if (module === 'faqs' || module === 'faq') {
      setCurrentTab('faqs');
      if (action === 'create') {
        setEditingFaq(null);
        setViewingFaq(null);
        setFaqSubView('create');
      } else if (action === 'edit' && idParam) {
        setFaqSubView('edit');
        setViewingFaq(null);
        try {
          const res = await api<{ data: Faq }>(`/faqs/${idParam}`);
          setEditingFaq(res.data);
        } catch {
          setFaqSubView('list');
        }
      } else if (action === 'show' && idParam) {
        setFaqSubView('show');
        try {
          const res = await api<{ data: Faq }>(`/faqs/${idParam}`);
          setViewingFaq(res.data);
        } catch {
          setFaqSubView('list');
        }
      } else {
        setFaqSubView('list');
        setEditingFaq(null);
        setViewingFaq(null);
      }
    } else if (['gallery'].includes(module)) {
      setCurrentTab(module as NavTab);
    }
  }, []);

  // Sync state with URL on admin auth & popstate
  useEffect(() => {
    if (admin) {
      const path = window.location.pathname.replace(/^\/|\/$/g, '');
      const secretCode = process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'mYtQpWvNzK';
      const regularSecretCode = process.env.NEXT_PUBLIC_ADMIN_PANEL_ROUTE_CODE || 'bRkXwTnVzP';
      const normalizeSecret = (val: string) => val.replace(/[lL]/g, 'I').toLowerCase().trim();
      const firstSegment = path.split('/')[0] || '';

      if ((normalizeSecret(firstSegment) === normalizeSecret(secretCode) || normalizeSecret(firstSegment) === normalizeSecret(regularSecretCode)) && !path.includes('/')) {
        syncUrl('dashboard', true);
      } else if (path.toLowerCase() === `admin/${secretCode.toLowerCase()}` || path.toLowerCase() === `admin/${regularSecretCode.toLowerCase()}` || path === '') {
        syncUrl('dashboard', true);
      } else {
        void applyRouteFromUrl();
      }
    }
  }, [admin, applyRouteFromUrl, syncUrl]);

  useEffect(() => {
    const handlePopState = () => {
      void applyRouteFromUrl();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [applyRouteFromUrl]);

  // Check existing session
  const checkSession = useCallback(async () => {
    setChecking(true);
    setAuthError('');
    try {
      const response = await api<ApiResult<Admin>>('/me');
      setAdmin(response.data);
      if (response.data?.is_impersonating !== true) {
        try {
          localStorage.removeItem('super_admin_impersonating');
          sessionStorage.removeItem('super_admin_impersonating');
          document.cookie = 'super_admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        } catch {}
      }
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearAdminToken();
        setAdmin(null);
      } else {
        setAuthError(errorMessage(error));
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    if (!admin) return;

    // Keep the Super Admin's Settings module reachable alongside the core admin tabs.
    const superAdminAllowedTabs: NavTab[] = ['dashboard', 'message-reports', 'api-documentation', 'users', 'kyc', 'mitc', 'settings'];
    if (isSuperAdmin && !superAdminAllowedTabs.includes(currentTab)) {
      setCurrentTab('dashboard');
      syncUrl('dashboard');
      return;
    }

    // Redirect Normal Admin away if attempting to open admins tab
    if (!isSuperAdmin && currentTab === 'admins') {
      setCurrentTab('dashboard');
      syncUrl('dashboard');
      return;
    }
  }, [admin, currentTab, isSuperAdmin, syncUrl]);

  const loadApiDocs = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const response = await api<ApiResult<{ company_details: ApiCredentials }>>('/api-credentials');
      setApiDocs(response.data.company_details);
    } catch {
      // Handled gracefully in view
    } finally {
      setLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    if (admin && currentTab === 'api-documentation' && !apiDocs) {
      void loadApiDocs();
    }
  }, [admin, currentTab, apiDocs, loadApiDocs]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  // Fetch Notifications
  const fetchNotifications = useCallback(async (isPolling = false) => {
    try {
      if (!isPolling) setNotifLoading(true);
      const res = await api<ApiResult<{ notifications: AdminNotification[]; unread_count: number }>>('/notifications');
      const newNotifications = res.data?.notifications || [];
      const newUnreadCount = res.data?.unread_count ?? 0;

      // Real-time audio chime & toast on new notification arrival
      if (prevUnreadCountRef.current !== null && newUnreadCount > prevUnreadCountRef.current) {
        playNotificationChime();
        const newest = newNotifications[0];
        const clientName = newest?.data?.client_name || newest?.user?.name || 'A client';
        if (newest?.type === 'mitc_submission' || newest?.data?.mitc_profile_id) {
          void toast(`New MITC Agreement Submitted by ${clientName}!`, 'success');
        } else {
          void toast(`New KYC Submitted by ${clientName}!`, 'success');
        }
      }
      prevUnreadCountRef.current = newUnreadCount;

      setNotifications(newNotifications);
      setUnreadNotifCount(newUnreadCount);
    } catch {
      // Ignore background notification fetch errors
    } finally {
      if (!isPolling) setNotifLoading(false);
    }
  }, []);

  // Real-time polling for notifications (every 15s)
  useEffect(() => {
    if (!admin) return;
    void fetchNotifications();
    const interval = setInterval(() => {
      void fetchNotifications(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [admin, fetchNotifications]);

  // Fetch Dashboard Stats & Recent Activity
  const fetchDashboard = useCallback(async () => {
    try {
      setDashboardLoading(true);
      const res = await api<ApiResult<AdminDashboardData>>('/dashboard');
      if (res?.data) {
        setDashboardData(res.data);
      }
    } catch {
      // Fallback or ignore
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  // Enforce Light Theme
  useEffect(() => {
    try {
      localStorage.setItem('trading_theme', 'light');
    } catch {}
  }, []);

  // Fetch overview metrics only while the dashboard is active.
  useEffect(() => {
    if (!admin || currentTab !== 'dashboard') return;
    void fetchDashboard();
  }, [admin, currentTab, fetchDashboard, reload]);

  // Close notifications dropdown on outside click
  useEffect(() => {
    function handleDocClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest('.notif-wrapper')) {
        setNotificationsOpen(false);
      }
    }
    if (notificationsOpen) {
      window.addEventListener('click', handleDocClick);
      return () => window.removeEventListener('click', handleDocClick);
    }
  }, [notificationsOpen]);

  // Handle clicking a notification
  const handleNotificationClick = async (notif: AdminNotification) => {
    setNotificationsOpen(false);

    // Mark as read in backend
    if (!notif.is_read) {
      try {
        void api(`/notifications/${notif.id}/read`, { method: 'POST' });
        setNotifications(prev =>
          prev.map(n => (n.id === notif.id ? { ...n, is_read: true } : n))
        );
        setUnreadNotifCount(c => Math.max(0, c - 1));
        if (prevUnreadCountRef.current !== null) {
          prevUnreadCountRef.current = Math.max(0, prevUnreadCountRef.current - 1);
        }
      } catch {
        // Continue navigation
      }
    }

    // Direct redirection to MITC or KYC Verification module show page
    const mitcId = notif.mitc_profile_id || notif.data?.mitc_profile_id;
    const kycId = notif.kyc_profile_id || notif.data?.kyc_profile_id;
    if (mitcId || notif.type === 'mitc_submission') {
      const targetMitcId = mitcId || (notif.link ? notif.link.split('/').pop() : null);
      setCurrentTab('mitc');
      if (targetMitcId) {
        const targetMitcSecureId = typeof targetMitcId === 'number' ? encodeSecureId(targetMitcId) : (parseInt(targetMitcId, 10) > 0 ? encodeSecureId(parseInt(targetMitcId, 10)) : targetMitcId);
        setMitcSubView('show');
        syncUrl(`mitc-profiles/show/${targetMitcSecureId}`);
        try {
          const res = await api<ApiResult<MitcProfile>>(`/mitc-profiles/${targetMitcSecureId}`);
          setViewingMitc(res.data);
        } catch {
          void toast('Unable to load MITC Profile details.', 'error');
        }
      } else {
        setMitcSubView('list');
        syncUrl('mitc-profiles');
      }
    } else if (kycId) {
      const kycSecureId = typeof kycId === 'number' ? encodeSecureId(kycId) : kycId;
      setCurrentTab('kyc');
      setKycSubView('show');
      syncUrl(`kyc-profiles/show/${kycSecureId}`);
      try {
        const res = await api<ApiResult<KycProfile>>(`/kyc-profiles/${kycSecureId}`);
        setViewingKyc(res.data);
      } catch {
        void toast('Unable to load KYC Profile details.', 'error');
      }
    } else if (notif.link) {
      syncUrl(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api('/notifications/mark-all-read', { method: 'POST' });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadNotifCount(0);
      prevUnreadCountRef.current = 0;
      void toast('All notifications marked as read.');
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  };

  const handleClearRead = async () => {
    try {
      await api('/notifications/clear-all', { method: 'DELETE' });
      setNotifications(prev => prev.filter(n => !n.is_read));
      void toast('Read notifications cleared.');
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setKycQuery(kycSearch.trim());
      setKycPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [kycSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setServiceQuery(serviceSearch.trim());
      setServicePage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [serviceSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCategoryQuery(categorySearch.trim());
      setCategoryPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [categorySearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setLocationQuery(locationSearch.trim());
      setLocationPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [locationSearch]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setProjectQuery(projectSearch.trim());
      setProjectPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [projectSearch]);

  useEffect(() => {
    const expired = () => {
      setAdmin(null);
      setResult(null);
      setViewingUser(null);
      setEditingUser(null);
      setUserSubView('list');
      setKycResult(null);
      setViewingKyc(null);
      setEditingKyc(null);
      setKycSubView('list');
      setServiceResult(null);
      setViewingService(null);
      setEditingService(null);
      setServiceSubView('list');
      setCategoryResult(null);
      setViewingCategory(null);
      setEditingCategory(null);
      setCategorySubView('list');
      setLocationResult(null);
      setViewingLocation(null);
      setEditingLocation(null);
      setLocationSubView('list');
      setProjectResult(null);
      setViewingProject(null);
      setEditingProject(null);
      setProjectSubView('list');
      setViewingAboutSection(null);
      setEditingAboutSection(null);
      setAboutSectionSubView('list');
      setViewingContent(null);
      setEditingContent(null);
      setContentSubView('list');
      void toast('Session expired. Please sign in again.', 'error');
    };
    window.addEventListener('session-expired', expired);
    return () => window.removeEventListener('session-expired', expired);
  }, []);

  // Fetch users when on users tab or for stats
  useEffect(() => {
    if (!admin) return;
    const controller = new AbortController();
    const request = ++sequence.current;
    setLoading(true);
    setLoadError('');

    const params = new URLSearchParams({
      search: query,
      status,
      page: String(page),
      per_page: String(perPage),
      sort_by: sortBy,
      sort_dir: sortDir,
    });

    api<UserList>(`/users?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== sequence.current) return;
        if (page > data.meta.last_page && data.meta.last_page > 0) {
          setPage(data.meta.last_page);
          return;
        }
        setResult(data);
      })
      .catch(error => {
        if (!controller.signal.aborted && request === sequence.current) {
          setLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === sequence.current) setLoading(false);
      });

    return () => controller.abort();
  }, [admin, query, status, page, perPage, sortBy, sortDir, reload]);

  // Fetch KYC profiles
  useEffect(() => {
    if (!admin) return;
    const controller = new AbortController();
    const request = ++kycSequence.current;
    setKycLoading(true);
    setKycLoadError('');

    const params = new URLSearchParams({
      search: kycQuery,
      verification_status: kycStatus,
      page: String(kycPage),
      per_page: String(kycPerPage),
      sort_by: kycSortBy,
      sort_dir: kycSortDir,
    });

    api<KycProfileList>(`/kyc-profiles?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== kycSequence.current) return;
        if (kycPage > data.meta.last_page && data.meta.last_page > 0) {
          setKycPage(data.meta.last_page);
          return;
        }
        setKycResult(data);
      })
      .catch(error => {
        if (!controller.signal.aborted && request === kycSequence.current) {
          setKycLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === kycSequence.current) setKycLoading(false);
      });

    return () => controller.abort();
  }, [admin, kycQuery, kycStatus, kycPage, kycPerPage, kycSortBy, kycSortDir, kycReload]);

  // Fetch services (disabled in kyc-laravel)
  useEffect(() => {
    return;
    if (!admin) return;
    const controller = new AbortController();
    const request = ++serviceSequence.current;
    setServiceLoading(true);
    setServiceLoadError('');

    const params = new URLSearchParams({
      search: serviceQuery,
      status: serviceStatus,
      category_id: serviceCategoryId,
      page: String(servicePage),
      per_page: String(servicePerPage),
      sort_by: serviceSortBy,
      sort_dir: serviceSortDir,
    });

    api<ServiceList>(`/services?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== serviceSequence.current) return;
        if (servicePage > data.meta.last_page && data.meta.last_page > 0) {
          setServicePage(data.meta.last_page);
          return;
        }
        setServiceResult(data);
      })
      .catch(error => {
        if (!controller.signal.aborted && request === serviceSequence.current) {
          setServiceLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === serviceSequence.current) setServiceLoading(false);
      });

    return () => controller.abort();
  }, [admin, serviceQuery, serviceStatus, serviceCategoryId, servicePage, servicePerPage, serviceSortBy, serviceSortDir, serviceReload]);

  // Fetch categories (disabled in kyc-laravel)
  useEffect(() => {
    return;
    if (!admin) return;
    const controller = new AbortController();
    const request = ++categorySequence.current;
    setCategoryLoading(true);
    setCategoryLoadError('');

    const params = new URLSearchParams({
      search: categoryQuery,
      status: categoryStatus,
      page: String(categoryPage),
      per_page: String(categoryPerPage),
      sort_by: categorySortBy,
      sort_dir: categorySortDir,
    });

    api<ServiceCategoryList>(`/service-categories?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== categorySequence.current) return;
        if (categoryPage > data.meta.last_page && data.meta.last_page > 0) {
          setCategoryPage(data.meta.last_page);
          return;
        }
        setCategoryResult(data);
        if (!categoryQuery && !categoryStatus) {
          setAllCategories(data.data);
        }
      })
      .catch(error => {
        if (!controller.signal.aborted && request === categorySequence.current) {
          setCategoryLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === categorySequence.current) setCategoryLoading(false);
      });

    return () => controller.abort();
  }, [admin, categoryQuery, categoryStatus, categoryPage, categoryPerPage, categorySortBy, categorySortDir, categoryReload]);


  function handleSort(col: SortBy) {
    if (sortBy === col) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
    setPage(1);
  }

  function renderSortIcon(col: SortBy) {
    if (sortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{sortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeUser(user: User) {
    if (!(await confirmDelete())) return;
    setDeleting(user.uuid);
    try {
      const response = await api<ApiResult<null>>(`/users/${user.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'Record deleted successfully.');
      setReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeleting(null);
    }
  }

  async function handleLoginAsUser(targetUser: User) {
    try {
      setActiveUserMenu(null);
      const res = await api<{
        success: boolean;
        message?: string;
        data?: {
          token: string;
          redirect?: string;
          user?: { id: number; uuid: string; name: string; email: string };
        };
      }>(`/users/${targetUser.id || targetUser.uuid}/login-as`, { method: 'POST' });

      const token = res?.data?.token;
      if (token) {
        // Ensure admin token remains safely preserved in storage and cookie
        const adminTok = getAdminToken();
        if (adminTok) {
          try {
            localStorage.setItem('admin_token', adminTok);
            sessionStorage.setItem('admin_token', adminTok);
            document.cookie = `admin_token=${encodeURIComponent(adminTok)}; path=/; max-age=7776000; SameSite=Lax`;
          } catch {}
        }

        // Set client token
        try {
          localStorage.setItem('client_token', token);
          sessionStorage.setItem('client_token', token);
          document.cookie = `client_token=${encodeURIComponent(token)}; path=/; max-age=7776000; SameSite=Lax`;

          // Set impersonation markers
          localStorage.setItem('admin_impersonating', 'true');
          sessionStorage.setItem('admin_impersonating', 'true');
          localStorage.setItem('impersonated_user_name', targetUser.name || 'Client');
          localStorage.setItem('impersonated_user_id', String(targetUser.id));
          document.cookie = 'admin_impersonating=true; path=/; max-age=7776000; SameSite=Lax';
        } catch {}

        void toast(res?.message || `Logging in as ${targetUser.name || 'Client'}...`);

        setTimeout(() => {
          window.location.href = res?.data?.redirect || '/client';
        }, 200);
      } else {
        void toast('Could not authenticate as client.', 'error');
      }
    } catch (error) {
      void toast(errorMessage(error), 'error');
    }
  }

  function handleKycSort(col: KycSortBy) {
    if (kycSortBy === col) {
      setKycSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setKycSortBy(col);
      setKycSortDir('asc');
    }
    setKycPage(1);
  }

  function renderKycSortIcon(col: KycSortBy) {
    if (kycSortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{kycSortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeKyc(item: KycProfile) {
    if (!(await confirmDelete())) return;
    setDeletingKyc(item.uuid);
    try {
      const response = await api<ApiResult<null>>(`/kyc-profiles/${item.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'KYC profile deleted successfully.');
      setKycReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingKyc(null);
    }
  }

  function handleServiceSort(col: ServiceSortBy) {
    if (serviceSortBy === col) {
      setServiceSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setServiceSortBy(col);
      setServiceSortDir('asc');
    }
    setServicePage(1);
  }

  function renderServiceSortIcon(col: ServiceSortBy) {
    if (serviceSortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{serviceSortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeService(item: Service) {
    if (!(await confirmDelete())) return;
    setDeletingService(item.uuid);
    try {
      const response = await api<ApiResult<null>>(`/services/${item.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'Service deleted successfully.');
      setServiceReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingService(null);
    }
  }

  function handleCategorySort(col: CategorySortBy) {
    if (categorySortBy === col) {
      setCategorySortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setCategorySortBy(col);
      setCategorySortDir('asc');
    }
    setCategoryPage(1);
  }

  function renderCategorySortIcon(col: CategorySortBy) {
    if (categorySortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{categorySortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeCategory(item: ServiceCategory) {
    if (!(await confirmDelete())) return;
    setDeletingCategory(item.uuid);
    try {
      const response = await api<ApiResult<null>>(`/service-categories/${item.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'Service category deleted successfully.');
      setCategoryReload(v => v + 1);
      setServiceReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingCategory(null);
    }
  }

  // Fetch locations (disabled in kyc-laravel)
  useEffect(() => {
    return;
    if (!admin) return;
    const controller = new AbortController();
    const request = ++locationSequence.current;
    setLocationLoading(true);
    setLocationLoadError('');

    const params = new URLSearchParams({
      search: locationQuery,
      status: locationStatus,
      page: String(locationPage),
      per_page: String(locationPerPage),
      sort_by: locationSortBy,
      sort_dir: locationSortDir,
    });

    api<LocationList>(`/locations?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== locationSequence.current) return;
        if (locationPage > data.meta.last_page && data.meta.last_page > 0) {
          setLocationPage(data.meta.last_page);
          return;
        }
        setLocationResult(data);
      })
      .catch(error => {
        if (!controller.signal.aborted && request === locationSequence.current) {
          setLocationLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === locationSequence.current) setLocationLoading(false);
      });

    return () => controller.abort();
  }, [admin, locationQuery, locationStatus, locationPage, locationPerPage, locationSortBy, locationSortDir, locationReload]);

  function handleLocationSort(col: LocationSortBy) {
    if (locationSortBy === col) {
      setLocationSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setLocationSortBy(col);
      setLocationSortDir('asc');
    }
    setLocationPage(1);
  }

  function renderLocationSortIcon(col: LocationSortBy) {
    if (locationSortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{locationSortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeLocation(item: Location) {
    if (!(await confirmDelete())) return;
    setDeletingLocation(item.uuid);
    try {
      const response = await api<ApiResult<null>>(`/locations/${item.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'Location deleted successfully.');
      setLocationReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingLocation(null);
    }
  }

  // Fetch projects (disabled in kyc-laravel)
  useEffect(() => {
    return;
    if (!admin) return;
    const controller = new AbortController();
    const request = ++projectSequence.current;
    setProjectLoading(true);
    setProjectLoadError('');

    const params = new URLSearchParams({
      search: projectQuery,
      status: projectStatus,
      category: projectCategory,
      page: String(projectPage),
      per_page: String(projectPerPage),
      sort_by: projectSortBy,
      sort_dir: projectSortDir,
    });

    api<ProjectList>(`/projects?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== projectSequence.current) return;
        if (projectPage > data.meta.last_page && data.meta.last_page > 0) {
          setProjectPage(data.meta.last_page);
          return;
        }
        setProjectResult(data);
      })
      .catch(error => {
        if (!controller.signal.aborted && request === projectSequence.current) {
          setProjectLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === projectSequence.current) setProjectLoading(false);
      });

    return () => controller.abort();
  }, [admin, projectQuery, projectStatus, projectCategory, projectPage, projectPerPage, projectSortBy, projectSortDir, projectReload]);

  function handleProjectSort(col: ProjectSortBy) {
    if (projectSortBy === col) {
      setProjectSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setProjectSortBy(col);
      setProjectSortDir('asc');
    }
    setProjectPage(1);
  }

  function renderProjectSortIcon(col: ProjectSortBy) {
    if (projectSortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{projectSortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeProject(item: Project) {
    if (!(await confirmDelete())) return;
    setDeletingProject(item.uuid);
    try {
      const response = await api<ApiResult<null>>(`/projects/${item.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'Project deleted successfully.');
      setProjectReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingProject(null);
    }
  }

  // Fetch about sections (disabled in kyc-laravel)
  useEffect(() => {
    return;
    if (!admin) return;
    const controller = new AbortController();
    const request = ++aboutSectionSequence.current;
    setAboutSectionLoading(true);
    setAboutSectionLoadError('');

    const params = new URLSearchParams({
      search: aboutSectionQuery,
      status: aboutSectionStatus,
      section_type: aboutSectionType,
      page: String(aboutSectionPage),
      per_page: String(aboutSectionPerPage),
      sort_by: aboutSectionSortBy,
      sort_dir: aboutSectionSortDir,
    });

    api<AboutSectionList>(`/about-sections?${params}`, { signal: controller.signal })
      .then(data => {
        if (request !== aboutSectionSequence.current) return;
        if (aboutSectionPage > data.meta.last_page && data.meta.last_page > 0) {
          setAboutSectionPage(data.meta.last_page);
          return;
        }
        setAboutSectionResult(data);
      })
      .catch(error => {
        if (!controller.signal.aborted && request === aboutSectionSequence.current) {
          setAboutSectionLoadError(errorMessage(error));
          void toast(errorMessage(error), 'error');
        }
      })
      .finally(() => {
        if (request === aboutSectionSequence.current) setAboutSectionLoading(false);
      });

    return () => controller.abort();
  }, [admin, aboutSectionQuery, aboutSectionStatus, aboutSectionType, aboutSectionPage, aboutSectionPerPage, aboutSectionSortBy, aboutSectionSortDir, aboutSectionReload]);

  function handleAboutSectionSort(col: AboutSectionSortBy) {
    if (aboutSectionSortBy === col) {
      setAboutSectionSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setAboutSectionSortBy(col);
      setAboutSectionSortDir('asc');
    }
    setAboutSectionPage(1);
  }

  function renderAboutSectionSortIcon(col: AboutSectionSortBy) {
    if (aboutSectionSortBy !== col) {
      return <span className="gridjs-sort-neutral">⇅</span>;
    }
    return <span className="gridjs-sort-active">{aboutSectionSortDir === 'asc' ? '▲' : '▼'}</span>;
  }

  async function removeAboutSection(item: AboutSection) {
    if (!(await confirmDelete())) return;
    setDeletingAboutSection(item.uuid);
    try {
      const response = await api<ApiResult<null>>(`/about-sections/${item.uuid}`, { method: 'DELETE' });
      void toast(response.message || 'About section deleted successfully.');
      setAboutSectionReload(v => v + 1);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingAboutSection(null);
    }
  }

  async function logout() {
    setSigningOut(true);
    clearAdminToken();
    try {
      await api('/logout', { method: 'POST' }, '/api/super-admin');
      setAdmin(null);
      setResult(null);
      setViewingUser(null);
      setEditingUser(null);
      setUserSubView('list');
      setKycResult(null);
      setViewingKyc(null);
      setEditingKyc(null);
      setKycSubView('list');
      setServiceResult(null);
      setViewingService(null);
      setEditingService(null);
      setServiceSubView('list');
      setCategoryResult(null);
      setViewingCategory(null);
      setEditingCategory(null);
      setCategorySubView('list');
      void toast('Signed out successfully.');
      window.location.href = '/';
    } catch (error) {
      clearAdminToken();
      window.location.href = '/';
    } finally {
      clearAdminToken();
      setSigningOut(false);
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  }

  if (checking) {
    return (
      <PanelLoader
        message="Loading Admin…"
      />
    );
  }

  if (authError) {
    return (
      <main className="upzet-center-screen">
        <h2>Unable to connect</h2>
        <p>{authError}</p>
        <button className="upzet-btn-primary" onClick={checkSession}>
          Try again
        </button>
      </main>
    );
  }

  if (!admin) {
    return <Login portalType={portalType} adminLogo={adminLogo} onLogin={val => {
      setPage(1);
      setAdmin(val);
      if (val?.is_impersonating !== true) {
        try {
          localStorage.removeItem('super_admin_impersonating');
          sessionStorage.removeItem('super_admin_impersonating');
          document.cookie = 'super_admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        } catch {}
      }
      syncUrl('dashboard', true);
    }} />;
  }

  const stats = result?.stats;
  const totalUsersDisplay = stats?.total !== undefined ? stats.total.toLocaleString() : '2,248';

  const handleNavNavigate = (tab: NavTab, action?: () => void) => {
    setCurrentTab(tab);
    if (action) action();
    if (tab === 'kyc') {
      syncUrl('kyc-profiles');
    } else if (tab === 'mitc') {
      syncUrl('mitc-profiles');
    } else {
      syncUrl(tab);
    }
    setMobileSidebarOpen(false);
  };

  return (
    <div className={`upzet-layout ${sidebarCollapsed ? 'sidebar-compact' : ''} ${mobileSidebarOpen ? 'mobile-sidebar-active' : ''}`}>
      {/* Mobile Drawer Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="sidebar-mobile-backdrop"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* 1. SIDEBAR */}
      <aside className={`upzet-sidebar ${mobileSidebarOpen ? 'mobile-open' : ''}`}>
        {/* Brand header */}
        <div className="upzet-sidebar-brand">
          <div className="kycportal-sidebar-brand-box">
            <img
              src={adminLogo || "/admin-logo-white.png"}
              alt="KYC Portal"
              className={`kycportal-sidebar-logo ${sidebarCollapsed ? 'compact' : ''}`}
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
          <div className="upzet-menu-category">{!sidebarCollapsed ? 'OVERVIEW' : '—'}</div>
          <nav className="upzet-nav-list">
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'dashboard' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('dashboard')}
              title="Dashboard"
            >
              <LayoutDashboard size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">Dashboard</span>}
            </button>

            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'message-reports' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('message-reports')}
              title="Messages"
            >
              <MessageSquareText size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">Messages</span>}
            </button>

            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'api-documentation' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('api-documentation')}
              title="API Documentation"
            >
              <FileCode2 size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">API Documentation</span>}
            </button>
          </nav>

          {/* SECTION 1: COMPLIANCE & CLIENTS */}
          <div className="upzet-menu-category">{!sidebarCollapsed ? 'COMPLIANCE & CLIENTS' : '—'}</div>
          <nav className="upzet-nav-list">
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'users' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('users', () => setUserSubView('list'))}
              title="Clients"
            >
              <Users size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">Clients</span>}
            </button>

            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'kyc' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('kyc', () => setKycSubView('list'))}
              title="KYC Verification"
            >
              <FileCheck2 size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">KYC Verification</span>}
            </button>

            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'mitc' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('mitc', () => setMitcSubView('list'))}
              title="MITC Profiles"
            >
              <FileSpreadsheet size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">MITC Profiles</span>}
            </button>
          </nav>

          <div className="upzet-menu-category">{!sidebarCollapsed ? 'SETTINGS' : '—'}</div>
          <nav className="upzet-nav-list">
            <button
              type="button"
              className={`upzet-nav-item ${currentTab === 'settings' ? 'active' : ''}`}
              onClick={() => handleNavNavigate('settings')}
              title="Settings"
            >
              <Settings size={18} className="nav-icon" />
              {!sidebarCollapsed && <span className="nav-title">Settings</span>}
            </button>
          </nav>
        </div>
      </aside>

      {/* 2. MAIN CONTAINER */}
      <div className="upzet-main-area">
        {/* Top Navbar */}
        <header className="upzet-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth <= 992) {
                  setMobileSidebarOpen((prev) => !prev);
                } else {
                  setSidebarCollapsed((prev) => !prev);
                }
              }}
              aria-label="Toggle sidebar"
            >
              <SkiperMenuIcon className="w-5 h-5" isOpen={mobileSidebarOpen} />
            </button>
            <div className="topbar-mobile-brand">
              <img
                src={adminLogo || "/admin-logo-white.png"}
                alt="KYC Portal"
                className="topbar-mobile-logo"
              />
            </div>
          </div>

          <div className="topbar-right">
            {/* Fullscreen */}
            <button
              type="button"
              className="topbar-icon-btn topbar-fullscreen-btn"
              onClick={toggleFullscreen}
              title="Fullscreen"
            >
              <Maximize size={18} />
            </button>

            {/* Notifications */}
            <div className="relative-wrapper notif-wrapper">
              <button
                type="button"
                className="topbar-icon-btn relative-btn"
                onClick={(e) => {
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
                <div className="upzet-dropdown notif-dropdown" onClick={(e) => e.stopPropagation()}>
                  <div className="dropdown-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <strong style={{ fontSize: '13.5px' }}>Notifications</strong>
                      {unreadNotifCount > 0 ? (
                        <span className="notif-count">{unreadNotifCount} New</span>
                      ) : (
                        <span className="notif-count" style={{ background: '#f1f5f9', color: '#64748b', borderColor: '#cbd5e1' }}>0 New</span>
                      )}
                    </div>
                    {unreadNotifCount > 0 && (
                      <button
                        type="button"
                        className="notif-clear-btn"
                        onClick={() => void handleMarkAllRead()}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="notif-list">
                    {notifLoading && notifications.length === 0 ? (
                      <div className="notif-empty">
                        <Clock size={20} className="text-muted" />
                        <span>Checking notifications...</span>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="notif-empty">
                        <Bell size={24} className="text-muted" />
                        <p>No notifications yet</p>
                        <small className="text-muted">You will be notified here when clients submit KYC or MITC agreements</small>
                      </div>
                    ) : (
                      notifications.map((notif) => {
                        const isKyc = notif.type === 'kyc_submission';
                        const isMitc = notif.type === 'mitc_submission' || !!notif.data?.mitc_profile_id;
                        const clientName = notif.data?.client_name || notif.user?.name || 'Client';

                        return (
                          <div
                            key={notif.id}
                            className={`notif-item ${!notif.is_read ? 'unread' : ''}`}
                            onClick={() => void handleNotificationClick(notif)}
                          >
                            <div className={`notif-avatar ${isMitc ? 'purple' : isKyc ? 'teal' : 'blue'}`}>
                              {isMitc ? <FileSpreadsheet size={16} /> : isKyc ? <ShieldCheck size={16} /> : <FileCheck2 size={16} />}
                            </div>

                            <div className="notif-content-wrap">
                              <div className="notif-item-title">
                                <span>{notif.title}</span>
                                <span className="notif-item-time">{timeAgo(notif.created_at)}</span>
                              </div>

                              <p className="notif-item-desc">
                                {isMitc ? (
                                  <><strong>{clientName}</strong> submitted MITC agreement.</>
                                ) : (
                                  <><strong>{clientName}</strong> submitted KYC verification.</>
                                )}
                              </p>
                            </div>

                            {!notif.is_read && (
                              <div className="notif-unread-dot" title="Unread" />
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {notifications.some((n) => n.is_read) && (
                    <div className="notif-footer">
                      <span className="text-muted">Total: {notifications.length} alerts</span>
                      <button
                        type="button"
                        className="notif-clear-btn"
                        onClick={() => void handleClearRead()}
                      >
                        Clear read
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Admin User Profile */}
            <div className="relative-wrapper">
              <button
                type="button"
                className="admin-profile-pill"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              >
                <span className="profile-avatar">{initials(admin.name)}</span>
                <span className="profile-name">{admin.name || 'Kevin'}</span>
                <ChevIcon size={14} isOpen={userDropdownOpen} className="profile-arrow" />
              </button>

              {userDropdownOpen && (
                <div className="upzet-dropdown user-dropdown">
                  <div className="user-dropdown-info">
                    <strong>{admin.name}</strong>
                    <small>{admin.email}</small>
                  </div>
                  <hr />
                  {admin?.is_impersonating === true && admin?.role === 'admin' && (
                    <>
                      <button
                        type="button"
                        className="dropdown-menu-item"
                        style={{
                          color: '#059669',
                          fontWeight: 600,
                          background: 'rgba(16, 185, 129, 0.09)',
                          border: '1px solid rgba(16, 185, 129, 0.24)',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          width: '100%',
                          textAlign: 'left',
                          padding: '7px 10px',
                          margin: '4px 0',
                          fontSize: '13px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.background = 'rgba(16, 185, 129, 0.16)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.38)';
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.background = 'rgba(16, 185, 129, 0.09)';
                          e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.24)';
                        }}
                        onClick={async () => {
                          try {
                            await exitSuperAdminImpersonation();
                            window.location.href = `/${process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'mYtQpWvNzK'}/admins`;
                          } catch {
                            window.location.href = `/${process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'mYtQpWvNzK'}/admins`;
                          }
                        }}
                      >
                        <UserCheck size={15} style={{ color: '#059669' }} />
                        <span>Return to Super Admin</span>
                      </button>
                      <hr />
                    </>
                  )}
                  <button
                    type="button"
                    className="dropdown-menu-item"
                    onClick={() => {
                      setCurrentTab('settings');
                      setUserDropdownOpen(false);
                      syncUrl('settings');
                    }}
                  >
                    <Settings size={15} />
                    <span>Settings</span>
                  </button>
                  <hr />
                  <button
                    type="button"
                    className="dropdown-menu-item text-danger"
                    onClick={logout}
                    disabled={signingOut}
                  >
                    <LogoutIcon size={15} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Area */}
        {(() => {
          const topMetrics = dashboardData?.metrics;
          const topTotalUsersCount = topMetrics?.users.total ?? (result?.meta.total ?? 0);
          const topActiveUsersCount = topMetrics?.users.active ?? 0;
          const topPendingUsersCount = topMetrics?.users.pending ?? 0;

          const topTotalKycCount = topMetrics?.kyc.total ?? (kycResult?.meta.total ?? 0);
          const topPendingKycCount = topMetrics?.kyc.pending ?? 0;
          const topVerifiedKycCount = topMetrics?.kyc.verified ?? 0;

          const topTotalMitcCount = topMetrics?.mitc.total ?? 0;
          const topPendingMitcCount = topMetrics?.mitc.pending ?? 0;
          const topAcceptedMitcCount = topMetrics?.mitc.accepted ?? 0;

          const topTotalInquiriesCount = topMetrics?.inquiries.total ?? 0;
          const topNewInquiriesCount = topMetrics?.inquiries.new ?? 0;
          const topResolvedInquiriesCount = topMetrics?.inquiries.resolved ?? 0;

          const topTotalServicesCount = topMetrics?.services.total ?? (serviceResult?.meta.total ?? 0);
          const topActiveServicesCount = topMetrics?.services.active ?? 0;
          const topTotalPricingsCount = topMetrics?.pricings.total ?? 0;
          const topKycVerifiedPct = topTotalKycCount > 0 ? Math.round((topVerifiedKycCount / topTotalKycCount) * 100) : 0;

          const topCanUsers = isSuperAdmin || canAccessModule(admin, 'users');
          const topCanKyc = isSuperAdmin || canAccessModule(admin, 'kyc');
          const topCanMitc = isSuperAdmin || canAccessModule(admin, 'mitc');
          const topCanInquiries = isSuperAdmin || canAccessModule(admin, 'inquiries');

          return (
            <main className="upzet-page-body">
              {/* Breadcrumb Header (Admin Management has its own rich header inside AdminAccountManager) */}
              {currentTab === 'dashboard' ? (
                <div className="dashboard-hero-header">
                  <div>
                    <h1 className="dashboard-hero-title" style={{ color: '#000000' }}>Dashboard</h1>
                    <p className="dashboard-hero-subtitle">
                      Welcome back! Here&apos;s what&apos;s happening at KYC Portal.
                    </p>
                  </div>
                  <div className="dashboard-date-badge">
                    <Calendar size={15} />
                    <span>
                      {new Date().toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                    <ChevronDown size={14} style={{ opacity: 0.7 }} />
                  </div>
                </div>
              ) : currentTab !== 'admins' && canAccessTab(admin, currentTab) ? (
                <div className="upzet-breadcrumb-row">
                  <h1 className="page-main-title">
                    {currentTab === 'send-messages'
                      ? 'Client Message Center'
                      : currentTab === 'api-documentation'
                      ? 'REST API Documentation'
                      : currentTab === 'users'
                      ? 'User Management'
                      : currentTab === 'assign-services'
                      ? 'Assigned Services Management'
                      : currentTab === 'kyc'
                      ? 'KYC Verification'
                      : currentTab === 'mitc'
                      ? 'MITC Compliance Management'
                      : currentTab === 'invoices'
                      ? 'Order Management • Invoices'
                      : currentTab === 'services'
                      ? 'Services Management'
                      : currentTab === 'service-categories'
                      ? 'Service Categories Management'
                      : currentTab === 'service-pricings'
                      ? 'Service Pricing Management'
                      : currentTab === 'website-content'
                      ? 'Website Content CMS'
                      : currentTab === 'content-types'
                      ? 'Content Types Management'
                      : currentTab === 'settings'
                      ? 'Global Website Settings'
                      : currentTab === 'locations'
                      ? 'Locations Management'
                      : currentTab === 'projects'
                      ? 'Projects Management'
                      : currentTab === 'about-sections'
                      ? 'About Sections Management'
                      : currentTab === 'blog'
                      ? 'Blog & Research Management'
                      : currentTab === 'legal'
                      ? 'Legal Pages Management'
                      : currentTab === 'faqs'
                      ? 'FAQs Management'
                      : `${currentTab.toUpperCase()} Module`}
                  </h1>
                </div>
              ) : null}

              {/* Cross-module overview belongs on the dashboard, not inside every module. */}
              {currentTab === 'dashboard' && isSuperAdmin && (
                <SuperAdminMetricGrid>
                  <SuperAdminMetricCard
                    label="KYC Verifications"
                    value={topTotalKycCount}
                    detail={`${topPendingKycCount} Pending • ${topVerifiedKycCount} Verified`}
                    icon={FileCheck2}
                    theme="theme-indigo"
                    title="Click to view KYC Profiles"
                    onClick={() => {
                      setCurrentTab('kyc');
                      syncUrl('kyc-profiles');
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Verified KYC"
                    value={topVerifiedKycCount}
                    detail={`${topKycVerifiedPct}% approval rate`}
                    icon={CheckCircle2}
                    theme="theme-emerald"
                    title="Click to view Verified KYC"
                    onClick={() => {
                      setCurrentTab('kyc');
                      syncUrl('kyc-profiles');
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Advisory Services"
                    value={topActiveServicesCount}
                    detail={`${topTotalServicesCount} Total Services`}
                    icon={Briefcase}
                    theme="theme-cyan"
                    title="Click to view Services"
                    onClick={() => {
                      setCurrentTab('services');
                      syncUrl('services');
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Service Pricing"
                    value={topTotalPricingsCount}
                    detail="Active website pricing plans"
                    icon={CreditCard}
                    theme="theme-light-yellow"
                    title="Click to view Service Pricing"
                    onClick={() => {
                      setCurrentTab('service-pricings');
                      syncUrl('service-pricings');
                    }}
                  />
                </SuperAdminMetricGrid>
              )}

              {currentTab === 'dashboard' && !isSuperAdmin && (topCanUsers || topCanKyc || topCanMitc || topCanInquiries) && (
                <SuperAdminMetricGrid>
                  {topCanUsers && (
                    <SuperAdminMetricCard
                      label="Registered Clients"
                      value={topTotalUsersCount}
                      detail={`${topActiveUsersCount} Active • ${topPendingUsersCount} Pending`}
                      icon={Users}
                      theme="theme-indigo"
                      title="Click to view Users"
                      onClick={() => {
                        setCurrentTab('users');
                        syncUrl('users');
                      }}
                    />
                  )}

                  {topCanKyc && (
                    <SuperAdminMetricCard
                      label="KYC Verifications"
                      value={topTotalKycCount}
                      detail={`${topPendingKycCount} Pending Audit • ${topVerifiedKycCount} Verified`}
                      icon={FileCheck2}
                      theme={topPendingKycCount > 0 ? 'theme-light-yellow' : 'theme-emerald'}
                      title="Click to view KYC Profiles"
                      onClick={() => {
                        setCurrentTab('kyc');
                        syncUrl('kyc-profiles');
                      }}
                    />
                  )}

                  {topCanMitc && (
                    <SuperAdminMetricCard
                      label="MITC Declarations"
                      value={topTotalMitcCount}
                      detail={`${topAcceptedMitcCount} Verified • ${topPendingMitcCount} Pending`}
                      icon={Scale}
                      theme={topPendingMitcCount > 0 ? 'theme-light-red' : 'theme-emerald'}
                      title="Click to view MITC Profiles"
                      onClick={() => {
                        setCurrentTab('mitc');
                        syncUrl('mitc-profiles');
                      }}
                    />
                  )}

                  {topCanInquiries && (
                    <SuperAdminMetricCard
                      label="Desk Inquiries"
                      value={topTotalInquiriesCount}
                      detail={`${topNewInquiriesCount} New • ${topResolvedInquiriesCount} Resolved`}
                      icon={Mail}
                      theme="theme-cyan"
                      title="Click to view Inquiries"
                      onClick={() => {
                        setCurrentTab('inquiries');
                        syncUrl('inquiries');
                      }}
                    />
                  )}
                </SuperAdminMetricGrid>
              )}

          {/* TAB 1: DYNAMIC ADMIN DASHBOARD */}
          {currentTab === 'dashboard' && (() => {
            const metrics = dashboardData?.metrics;
            const totalUsersCount = metrics?.users.total ?? (result?.meta.total ?? 0);
            const activeUsersCount = metrics?.users.active ?? 0;
            const pendingUsersCount = metrics?.users.pending ?? 0;

            const totalKycCount = metrics?.kyc.total ?? (kycResult?.meta.total ?? 0);
            const pendingKycCount = metrics?.kyc.pending ?? 0;
            const verifiedKycCount = metrics?.kyc.verified ?? 0;
            const rejectedKycCount = metrics?.kyc.rejected ?? 0;

            const totalMitcCount = metrics?.mitc.total ?? 0;
            const pendingMitcCount = metrics?.mitc.pending ?? 0;
            const acceptedMitcCount = metrics?.mitc.accepted ?? 0;

            const totalInquiriesCount = metrics?.inquiries.total ?? 0;
            const newInquiriesCount = metrics?.inquiries.new ?? 0;
            const resolvedInquiriesCount = metrics?.inquiries.resolved ?? 0;

            const totalServicesCount = metrics?.services.total ?? (serviceResult?.meta.total ?? 0);
            const activeServicesCount = metrics?.services.active ?? 0;
            const totalCategoriesCount = metrics?.categories.total ?? (categoryResult?.meta.total ?? 0);
            const totalPricingsCount = metrics?.pricings.total ?? 0;
            const totalBlogsCount = metrics?.blogs.total ?? 0;

            const kycBase = totalKycCount > 0 ? totalKycCount : 1;
            const kycVerifiedPct = Math.round((verifiedKycCount / kycBase) * 100);
            const kycPendingPct = Math.round((pendingKycCount / kycBase) * 100);
            const kycRejectedPct = Math.round((rejectedKycCount / kycBase) * 100);

            const recentKycList = dashboardData?.recent_kyc ?? kycResult?.data.slice(0, 5) ?? [];
            const recentMitcList = dashboardData?.recent_mitc ?? [];
            const recentInquiriesList = dashboardData?.recent_inquiries ?? [];

            const canUsers = canAccessModule(admin, 'users');
            const canKyc = canAccessModule(admin, 'kyc');
            const canMitc = canAccessModule(admin, 'mitc');
            const canInquiries = canAccessModule(admin, 'inquiries');
            const canServices = canAccessModule(admin, 'services');
            // Task 4: Super Admin Send Message option temporarily hidden. Preserved for normal admin.
            const canMessages = !isSuperAdmin && canAccessModule(admin, 'send_messages');
            const hasAny = hasAnyPermission(admin);

            if (!hasAny) {
              return (
                <div className="upzet-dashboard-view">
                  <PermissionDeniedCard
                    title="No Permissions Assigned"
                    message="Your administrator account currently does not have any active module permissions assigned. Please contact the Super Administrator or the Support Team to activate access to your required modules."
                    admin={admin}
                  />
                </div>
              );
            }

            return (
              <div className="upzet-dashboard-view">

                {/* BROADCAST TELEMETRY METRIC CARDS (Filtered by send_messages permission) */}
                {canMessages && (
                  <div className="upzet-metrics-row" style={{ marginTop: '16px' }}>
                    <div
                      className="upzet-metric-card theme-purple"
                      onClick={() => {
                        setCurrentTab('send-messages');
                        syncUrl('send-messages');
                      }}
                      title="Click to view broadcasts"
                    >
                      <div className="metric-card-top">
                        <div className="metric-card-icon">
                          <MailPlus size={22} />
                        </div>
                        <span className="metric-card-arrow" aria-hidden="true">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                      <div className="metric-card-body">
                        <span className="metric-card-label">Total Sent</span>
                        <strong className="metric-card-value">{(dashboardData?.total_sent ?? 0).toLocaleString()}</strong>
                        <div className="metric-card-subtext">All-time broadcasts</div>
                      </div>
                      <div className="metric-card-tab" aria-hidden="true" />
                    </div>

                    <div
                      className="upzet-metric-card theme-emerald"
                      onClick={() => {
                        setCurrentTab('send-messages');
                        syncUrl('send-messages');
                      }}
                      title="Click to view broadcasts"
                    >
                      <div className="metric-card-top">
                        <div className="metric-card-icon">
                          <Clock size={22} />
                        </div>
                        <span className="metric-card-arrow" aria-hidden="true">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                      <div className="metric-card-body">
                        <span className="metric-card-label">Sent Today</span>
                        <strong className="metric-card-value">{(dashboardData?.sent_today ?? 0).toLocaleString()}</strong>
                        <div className="metric-card-subtext">Broadcasted today</div>
                      </div>
                      <div className="metric-card-tab" aria-hidden="true" />
                    </div>

                    <div
                      className="upzet-metric-card theme-light-yellow"
                      onClick={() => {
                        setCurrentTab('send-messages');
                        syncUrl('send-messages');
                      }}
                      title="Click to view recipients"
                    >
                      <div className="metric-card-top">
                        <div className="metric-card-icon">
                          <Users size={22} />
                        </div>
                        <span className="metric-card-arrow" aria-hidden="true">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                      <div className="metric-card-body">
                        <span className="metric-card-label">Clients Reached</span>
                        <strong className="metric-card-value">{(dashboardData?.recipients_reached ?? 0).toLocaleString()}</strong>
                        <div className="metric-card-subtext">Unique active clients</div>
                      </div>
                      <div className="metric-card-tab" aria-hidden="true" />
                    </div>

                    <div
                      className="upzet-metric-card theme-light-red"
                      onClick={() => {
                        setCurrentTab('send-messages');
                        syncUrl('send-messages');
                      }}
                      title="Click to view unread messages"
                    >
                      <div className="metric-card-top">
                        <div className="metric-card-icon">
                          <EyeOff size={22} />
                        </div>
                        <span className="metric-card-arrow" aria-hidden="true">
                          <ArrowUpRight size={16} />
                        </span>
                      </div>
                      <div className="metric-card-body">
                        <span className="metric-card-label">Unread by Clients</span>
                        <strong className="metric-card-value">{(dashboardData?.unread ?? 0).toLocaleString()}</strong>
                        <div className="metric-card-subtext highlight-red">Pending acknowledgment</div>
                      </div>
                      <div className="metric-card-tab" aria-hidden="true" />
                    </div>
                  </div>
                )}

                {/* TWO-COLUMN ANALYTICS & CATALOG OVERVIEW */}
                {(canKyc || canServices) && (
                  <div style={{ display: 'grid', gridTemplateColumns: canKyc && canServices ? 'repeat(auto-fit, minmax(360px, 1fr))' : '1fr', gap: '20px', marginBottom: '24px', marginTop: '16px' }}>
                    {/* Left Card: Dynamic KYC Compliance Distribution */}
                    {canKyc && (
                      <div className="upzet-card">
                        <div className="card-header-flex">
                          <div>
                            <h3>SEBI Regulatory KYC Compliance</h3>
                            <p className="card-subtitle">Real-time status of client KYC verification applications</p>
                          </div>
                          <button
                            type="button"
                            className="upzet-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            onClick={() => {
                              setCurrentTab('kyc');
                              syncUrl('kyc-profiles');
                            }}
                          >
                            Manage KYC →
                          </button>
                        </div>

                        <div className="order-stats-list" style={{ marginTop: '16px' }}>
                          <div className="order-stat-item">
                            <div className="stat-label-row">
                              <span className="stat-bullet green"><CheckCircle2 size={15} /> Verified &amp; Active</span>
                              <strong>{verifiedKycCount} ({kycVerifiedPct}%)</strong>
                            </div>
                            <div className="progress-bar-bg">
                              <div className="progress-bar-fill green" style={{ width: `${kycVerifiedPct}%` }} />
                            </div>
                          </div>

                          <div className="order-stat-item">
                            <div className="stat-label-row">
                              <span className="stat-bullet orange"><Clock size={15} /> Under Compliance Review</span>
                              <strong>{pendingKycCount} ({kycPendingPct}%)</strong>
                            </div>
                            <div className="progress-bar-bg">
                              <div className="progress-bar-fill orange" style={{ width: `${kycPendingPct}%` }} />
                            </div>
                          </div>

                          <div className="order-stat-item">
                            <div className="stat-label-row">
                              <span className="stat-bullet red"><XCircle size={15} /> Action Required / Rejected</span>
                              <strong>{rejectedKycCount} ({kycRejectedPct}%)</strong>
                            </div>
                            <div className="progress-bar-bg">
                              <div className="progress-bar-fill red" style={{ width: `${kycRejectedPct}%` }} />
                            </div>
                          </div>
                        </div>

                        <div className="order-stats-summary-footer" style={{ marginTop: '20px' }}>
                          <div>
                            <small>Total Applications</small>
                            <strong>{totalKycCount}</strong>
                          </div>
                          <div>
                            <small>Verified</small>
                            <strong className="text-emerald-500">{verifiedKycCount}</strong>
                          </div>
                          <div>
                            <small>Pending Audit</small>
                            <strong className="text-amber-500">{pendingKycCount}</strong>
                          </div>
                          <div>
                            <small>Action Req</small>
                            <strong className="text-rose-500">{rejectedKycCount}</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Right Card: Advisory Services & Website Catalog */}
                    {canServices && (
                      <div className="upzet-card">
                        <div className="card-header-flex">
                          <div>
                            <h3>Research Advisory &amp; Services</h3>
                            <p className="card-subtitle">Active offerings, pricing tiers and publications</p>
                          </div>
                          <button
                            type="button"
                            className="upzet-btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '12px' }}
                            onClick={() => {
                              setCurrentTab('services');
                              syncUrl('services');
                            }}
                          >
                            Manage Services →
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', marginTop: '16px' }}>
                          <div
                            style={{
                              background: 'var(--bg-app)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '10px',
                              padding: '16px',
                              cursor: 'pointer',
                            }}
                            onClick={() => {
                              setCurrentTab('services');
                              syncUrl('services');
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#eff6ff', color: '#2563eb', display: 'grid', placeItems: 'center' }}>
                                <Briefcase size={16} />
                              </div>
                              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Advisory Services</span>
                            </div>
                            <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {activeServicesCount} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>/ {totalServicesCount} Active</span>
                            </div>
                          </div>

                          {!isSuperAdmin && (
                            <div
                              style={{
                                background: 'var(--bg-app)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px',
                                padding: '16px',
                                cursor: 'pointer',
                              }}
                              onClick={() => {
                                setCurrentTab('service-categories');
                                syncUrl('service-categories');
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#f0fdf4', color: '#16a34a', display: 'grid', placeItems: 'center' }}>
                                  <FolderTree size={16} />
                                </div>
                                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Service Categories</span>
                              </div>
                              <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {totalCategoriesCount} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>Categories</span>
                              </div>
                            </div>
                          )}

                          <div
                            style={{
                              background: 'var(--bg-app)',
                              border: '1px solid var(--border-color)',
                              borderRadius: '10px',
                              padding: '16px',
                              cursor: 'pointer',
                            }}
                            onClick={() => {
                              setCurrentTab('service-pricings');
                              syncUrl('service-pricings');
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                              <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fef3c7', color: '#d97706', display: 'grid', placeItems: 'center' }}>
                                <CreditCard size={16} />
                              </div>
                              <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Pricing Tiers</span>
                            </div>
                            <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>
                              {totalPricingsCount} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>Plans</span>
                            </div>
                          </div>

                          {!isSuperAdmin && (
                            <div
                              style={{
                                background: 'var(--bg-app)',
                                border: '1px solid var(--border-color)',
                                borderRadius: '10px',
                                padding: '16px',
                                cursor: 'pointer',
                              }}
                              onClick={() => {
                                setCurrentTab('blog');
                                syncUrl('blog');
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: '#fae8ff', color: '#a855f7', display: 'grid', placeItems: 'center' }}>
                                  <BookOpen size={16} />
                                </div>
                                <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>Research Articles</span>
                              </div>
                              <div style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)' }}>
                                {totalBlogsCount} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted)' }}>Published</span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: '10px', marginTop: '16px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="upzet-btn-primary"
                            style={{ padding: '8px 16px', fontSize: '12.5px' }}
                            onClick={() => {
                              setCurrentTab('services');
                              setServiceSubView('create');
                              syncUrl('services');
                            }}
                          >
                            <Plus size={14} /> Add Service
                          </button>
                          <button
                            type="button"
                            className="upzet-btn-secondary"
                            style={{ padding: '8px 16px', fontSize: '12.5px' }}
                            onClick={() => {
                              setCurrentTab('service-pricings');
                              syncUrl('service-pricings');
                            }}
                          >
                            <CreditCard size={14} /> Configure Pricing
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* BROADCAST & CLIENT ACTIVITY CHARTS (Filtered by send_messages permission) */}
                {canMessages && (
                  <div className="admin-dual-charts-grid" style={{ marginBottom: '24px' }}>
                    <DualAnalyticsChart
                      title="Today's Hourly Analytics"
                      subtitle="24h real-time distribution"
                      data={todayHourlyData}
                      xKey="time"
                      isHourly
                    />
                    <DualAnalyticsChart
                      title="This Year's Monthly Analytics"
                      subtitle="12-month broadcast & client trends"
                      data={thisYearMonthlyData}
                      xKey="label"
                      isHourly={false}
                    />
                  </div>
                )}

                {/* DYNAMIC RECENT DATA TABLES (Filtered by permissions) */}
                {(canKyc || canMitc || canInquiries) && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(480px, 1fr))', gap: '20px' }}>
                    {/* Table 1: Recent KYC Verification Applications */}
                    {canKyc && (
                      <div className="upzet-card">
                        <div className="card-header-flex">
                          <div>
                            <h3>Recent KYC Submissions</h3>
                            <p className="card-subtitle">Latest compliance verification requests</p>
                          </div>
                          <button
                            type="button"
                            className="upzet-link-btn"
                            style={{ fontSize: '12.5px' }}
                            onClick={() => {
                              setCurrentTab('kyc');
                              syncUrl('kyc-profiles');
                            }}
                          >
                            View All ({totalKycCount}) →
                          </button>
                        </div>

                        <div className="upzet-table-scroll" style={{ marginTop: '12px' }}>
                          <table className="upzet-table">
                            <thead>
                              <tr>
                                <th>Client</th>
                                <th>PAN Number</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentKycList.length === 0 ? (
                                <tr>
                                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
                                    No KYC applications submitted yet.
                                  </td>
                                </tr>
                              ) : (
                                recentKycList.map(item => {
                                  const displayName = item.full_name || item.user?.name || 'Client';
                                  const displayEmail = item.email || item.user?.email || 'N/A';
                                  const isVerified = item.verification_status === 'verified';
                                  const isRejected = item.verification_status === 'rejected';
                                  return (
                                    <tr key={item.uuid || item.id}>
                                      <td>
                                        <div>
                                          <strong style={{ display: 'block', fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.3 }}>{displayName}</strong>
                                          <small style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>{displayEmail}</small>
                                        </div>
                                      </td>
                                      <td>
                                        <code style={{ fontSize: '12px', fontWeight: 600 }}>{item.pan_number || 'Pending'}</code>
                                      </td>
                                      <td>{formatDate(item.created_at)}</td>
                                      <td>
                                        <span className={`upzet-badge ${isVerified ? 'active' : isRejected ? 'inactive' : 'pending'}`} style={{ whiteSpace: 'nowrap' }}>
                                          <span className={`status-dot ${isVerified ? 'active' : isRejected ? 'inactive' : 'pending'}`} />
                                          <span>{isVerified ? 'Verified' : isRejected ? 'Rejected' : 'In Review'}</span>
                                        </span>
                                      </td>
                                      <td>
                                        <button
                                          type="button"
                                          className="action-btn edit"
                                          style={{ fontSize: '12px', padding: '4px 10px' }}
                                          onClick={() => {
                                            setViewingKyc(item);
                                          }}
                                        >
                                          Review
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Table 2: Recent MITC Declarations & Compliance Submissions (Hidden for Super Admin) */}
                    {!isSuperAdmin && canMitc && (
                      <div className="upzet-card">
                        <div className="card-header-flex">
                          <div>
                            <h3>Recent MITC Submissions</h3>
                            <p className="card-subtitle">Latest terms &amp; conditions declarations</p>
                          </div>
                          <button
                            type="button"
                            className="upzet-link-btn"
                            style={{ fontSize: '12.5px' }}
                            onClick={() => {
                              setCurrentTab('mitc');
                              setMitcSubView('list');
                              syncUrl('mitc-profiles');
                            }}
                          >
                            View All ({totalMitcCount}) →
                          </button>
                        </div>

                        <div className="upzet-table-scroll" style={{ marginTop: '12px' }}>
                          <table className="upzet-table">
                            <thead>
                              <tr>
                                <th>Applicant</th>
                                <th>PAN Number</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentMitcList.length === 0 ? (
                                <tr>
                                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
                                    No MITC agreements submitted yet.
                                  </td>
                                </tr>
                              ) : (
                                recentMitcList.map(item => {
                                  const displayName = item.full_name || item.user?.name || 'Applicant';
                                  const displayContact = item.email || item.mobile || item.user?.email || item.user?.phone || 'N/A';
                                  const isVerified = item.verification_status === 'verified';
                                  const isRejected = item.verification_status === 'rejected';
                                  return (
                                    <tr key={item.uuid || item.id}>
                                      <td>
                                        <div>
                                          <strong style={{ display: 'block', fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.3 }}>{displayName}</strong>
                                          <small style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>{displayContact}</small>
                                        </div>
                                      </td>
                                      <td>
                                        <code style={{ fontSize: '12px', fontWeight: 600 }}>{item.pan_number || 'Pending'}</code>
                                      </td>
                                      <td>{item.created_at ? formatDate(item.created_at) : '—'}</td>
                                      <td>
                                        <span className={`upzet-badge ${isVerified ? 'active' : isRejected ? 'inactive' : 'pending'}`} style={{ whiteSpace: 'nowrap' }}>
                                          <span className={`status-dot ${isVerified ? 'active' : isRejected ? 'inactive' : 'pending'}`} />
                                          <span>{isVerified ? 'Verified' : isRejected ? 'Rejected' : 'In Review'}</span>
                                        </span>
                                      </td>
                                      <td>
                                        <button
                                          type="button"
                                          className="action-btn edit"
                                          style={{ fontSize: '12px', padding: '4px 10px' }}
                                          onClick={() => {
                                            setCurrentTab('mitc');
                                            setViewingMitc(item);
                                            setMitcSubView('show');
                                            const targetId = item.secure_id || encodeSecureId(item.id);
                                            syncUrl(`mitc-profiles/show/${targetId}`);
                                          }}
                                        >
                                          Review
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {/* Table 3: Recent Contact Inquiries (Hidden for Super Admin) */}
                    {!isSuperAdmin && canInquiries && (
                      <div className="upzet-card">
                        <div className="card-header-flex">
                          <div>
                            <h3>Recent Client Inquiries</h3>
                            <p className="card-subtitle">Fresh leads &amp; desk communications</p>
                          </div>
                          <button
                            type="button"
                            className="upzet-link-btn"
                            style={{ fontSize: '12.5px' }}
                            onClick={() => {
                              setCurrentTab('inquiries');
                              syncUrl('inquiries');
                            }}
                          >
                            View All ({totalInquiriesCount}) →
                          </button>
                        </div>

                        <div className="upzet-table-scroll" style={{ marginTop: '12px' }}>
                          <table className="upzet-table">
                            <thead>
                              <tr>
                                <th>Sender</th>
                                <th>Subject</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {recentInquiriesList.length === 0 ? (
                                <tr>
                                  <td colSpan={5} style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
                                    No client inquiries received yet.
                                  </td>
                                </tr>
                              ) : (
                                recentInquiriesList.map(item => (
                                  <tr key={item.uuid || item.id}>
                                    <td>
                                      <div>
                                        <strong style={{ display: 'block', fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.3 }}>{item.name}</strong>
                                        <small style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px', marginTop: '2px' }}>{item.email || item.phone || 'N/A'}</small>
                                      </div>
                                    </td>
                                    <td style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                      {item.subject || 'Inquiry'}
                                    </td>
                                    <td>{formatDate(item.created_at)}</td>
                                    <td>
                                      <span className={`upzet-badge ${item.status === 'resolved' ? 'active' : item.status === 'new' ? 'pending' : 'secondary'}`}>
                                        <span className={`status-dot ${item.status === 'resolved' ? 'active' : item.status === 'new' ? 'pending' : 'secondary'}`} />
                                        <span className="capitalize">{item.status}</span>
                                      </span>
                                    </td>
                                    <td>
                                      <button
                                        type="button"
                                        className="action-btn edit"
                                        style={{ fontSize: '12px', padding: '4px 10px' }}
                                        onClick={() => {
                                          setViewingInquiry(item);
                                        }}
                                      >
                                        View
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* PERMISSION CHECK FOR NON-DASHBOARD TABS */}
          {currentTab !== 'dashboard' && !canAccessTab(admin, currentTab) ? (
            <PermissionDeniedCard
              moduleName={getTabDisplayName(currentTab)}
              admin={admin}
            />
          ) : (
            <>
              {/* TAB 2: USER MANAGEMENT CRUD */}
              {currentTab === 'users' && (
            userSubView === 'create' ? (
              <UserForm
                user={null}
                onBack={() => {
                  setUserSubView('list');
                  syncUrl('users');
                }}
                onSaved={() => {
                  setUserSubView('list');
                  setReload(v => v + 1);
                  syncUrl('users');
                }}
              />
            ) : userSubView === 'edit' && editingUser ? (
              <UserForm
                user={editingUser}
                onBack={() => {
                  setUserSubView('list');
                  setEditingUser(null);
                  syncUrl('users');
                }}
                onSaved={() => {
                  setUserSubView('list');
                  setEditingUser(null);
                  setReload(v => v + 1);
                  syncUrl('users');
                }}
              />
            ) : userSubView === 'show' && viewingUser ? (
              <UserShowView
                user={viewingUser}
                canEditUser={hasPermission(admin, 'users', 'edit')}
                canEditKyc={hasPermission(admin, 'kyc', 'edit')}
                onBack={() => {
                  setUserSubView('list');
                  setViewingUser(null);
                  syncUrl('users');
                }}
                onEdit={u => {
                  setEditingUser(u);
                  setUserSubView('edit');
                  syncUrl(`user/edit/${encodeSecureId(u.id)}`);
                }}
                onRefresh={async () => {
                  setReload(v => v + 1);
                  if (viewingUser) {
                    try {
                      const res = await api<{ data: User }>(`/users/${viewingUser.id}`);
                      setViewingUser(res.data);
                    } catch {
                      // ignore
                    }
                  }
                }}
              />
            ) : (
              <div className="upzet-users-view">
                {/* User Stats Clickable Filter Cards (Total, Active, Inactive) */}
                <SuperAdminMetricGrid columns={3}>
                  <SuperAdminMetricCard
                    label="Total Clients"
                    value={stats?.total ?? '—'}
                    detail="All registered clients"
                    icon={Users}
                    theme="theme-indigo"
                    active={status === ''}
                    onClick={() => {
                      setStatus('');
                      setPage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Active Clients"
                    value={stats?.active ?? '—'}
                    detail="Active accounts"
                    icon={UserCheck}
                    theme="theme-emerald"
                    active={status === 'active'}
                    onClick={() => {
                      setStatus('active');
                      setPage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Inactive Clients"
                    value={stats?.inactive ?? '—'}
                    detail="Paused / inactive"
                    icon={UserX}
                    theme="theme-light-yellow"
                    active={status === 'inactive'}
                    onClick={() => {
                      setStatus('inactive');
                      setPage(1);
                    }}
                  />
                </SuperAdminMetricGrid>

                {/* Grid.js Style Directory Card */}
                <div className="upzet-card gridjs-table-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>User (Client) Directory</h3>
                    </div>
                    <div className="flex-gap-buttons">
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={() => setReload(v => v + 1)}
                        disabled={loading}
                        title="Refresh table"
                      >
                        <RefreshCw size={15} className={loading ? 'rotating' : ''} />
                        <span>Refresh</span>
                      </button>
                      {hasPermission(admin, 'users', 'create') && (
                        <button
                          type="button"
                          className="upzet-btn-primary"
                          onClick={() => {
                            setEditingUser(null);
                            setUserSubView('create');
                            syncUrl('user/create');
                          }}
                        >
                          <Plus size={16} />
                          <span>Add New User</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Filters Toolbar */}
                  <div className="upzet-table-toolbar">
                    <div className="search-input-box">
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search name, email, or phone…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                      />
                    </div>

                    <div className="flex-toolbar-right">
                      <select
                        className="upzet-select"
                        value={status}
                        onChange={e => {
                          setStatus(e.target.value);
                          setPage(1);
                        }}
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="blocked">Blocked</option>
                      </select>

                      <div className="per-page-selector">
                        <span className="per-page-label">Show:</span>
                        <select
                          className="upzet-select-sm"
                          value={perPage}
                          onChange={e => {
                            setPerPage(Number(e.target.value));
                            setPage(1);
                          }}
                        >
                          <option value="5">5</option>
                          <option value="10">10</option>
                          <option value="25">25</option>
                          <option value="50">50</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Grid.js Style Table Container */}
                  <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
                    <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '28%' }}>
                            <button
                              type="button"
                              className="gridjs-th-sort"
                              onClick={() => handleSort('name')}
                            >
                              <span>Name</span>
                              {renderSortIcon('name')}
                            </button>
                          </th>
                          <th style={{ width: '28%' }}>
                            <button
                              type="button"
                              className="gridjs-th-sort"
                              onClick={() => handleSort('email')}
                            >
                              <span>Email</span>
                              {renderSortIcon('email')}
                            </button>
                          </th>
                          <th style={{ width: '20%' }}>
                            <button
                              type="button"
                              className="gridjs-th-sort"
                              onClick={() => handleSort('phone')}
                            >
                              <span>Phone</span>
                              {renderSortIcon('phone')}
                            </button>
                          </th>
                          <th style={{ width: '14%' }}>
                            <button
                              type="button"
                              className="gridjs-th-sort"
                              onClick={() => handleSort('status')}
                            >
                              <span>Status</span>
                              {renderSortIcon('status')}
                            </button>
                          </th>
                          <th className="text-right" style={{ width: '10%' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {loading ? (
                          <ShimmerTable rowCount={Math.min(perPage, 5)} />
                        ) : loadError ? (
                          <tr>
                            <td colSpan={5}>
                              <div className="upzet-empty-cell">
                                <p className="text-danger">{loadError}</p>
                                <button className="upzet-btn-secondary" onClick={() => setReload(v => v + 1)}>
                                  Try Again
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : !result?.data.length ? (
                          <tr>
                            <td colSpan={5}>
                              <div className="upzet-empty-cell">
                                <Users size={32} className="text-muted" />
                                <p>No users found matching your search.</p>
                                <button
                                  className="upzet-btn-secondary"
                                  onClick={() => {
                                    setSearch('');
                                    setStatus('');
                                    setPage(1);
                                  }}
                                >
                                  Clear filters
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          result.data.map(user => (
                            <tr key={user.uuid} className="gridjs-table-row">
                              <td>
                                <div
                                  className="user-table-cell"
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => {
                                    setViewingUser(user);
                                    setUserSubView('show');
                                    syncUrl(`user/show/${encodeSecureId(user.id)}`);
                                  }}
                                >
                                  <Avatar user={user} />
                                  <div>
                                    <strong className="user-name-title">{user.name}</strong>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                                        {user.sos && (
                                        <span
                                          style={{
                                            fontSize: '11px',
                                            padding: '1px 6px',
                                            background: 'rgba(99, 102, 241, 0.1)',
                                            color: '#6366f1',
                                            borderRadius: '4px',
                                            fontWeight: 600,
                                            fontFamily: 'monospace',
                                            cursor: 'pointer',
                                          }}
                                          title="Click to copy SOS key"
                                          onClick={e => {
                                            e.stopPropagation();
                                            navigator.clipboard.writeText(user.sos || '');
                                            void toast(`Copied SOS Key: ${user.sos}`);
                                          }}
                                        >
                                          {user.sos}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="cell-email">{user.email}</span>
                              </td>
                              <td>{user.phone || '—'}</td>
                              <td>
                                <span className={`upzet-badge ${user.status}`}>
                                  <span className={`status-dot ${user.status}`} />
                                  <span className="capitalize">{user.status ? user.status.charAt(0).toUpperCase() + user.status.slice(1) : ''}</span>
                                </span>
                              </td>
                              <td>
                                <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                  <button
                                    type="button"
                                    className="action-icon-btn"
                                    title="User Actions"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setActiveUserMenu(activeUserMenu === user.uuid ? null : user.uuid);
                                    }}
                                  >
                                    <MoreVertical size={16} />
                                  </button>

                                  {activeUserMenu === user.uuid && (
                                    <div
                                      className="upzet-dropdown"
                                      style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: '100%',
                                        zIndex: 100,
                                        minWidth: '160px',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                        borderRadius: '8px',
                                        padding: '6px',
                                        background: 'var(--bg-card)',
                                        border: '1px solid var(--border-color)',
                                      }}
                                      onClick={e => e.stopPropagation()}
                                    >
                                      {admin?.role === 'super_admin' && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          style={{
                                            color: '#0284c7',
                                            fontWeight: 600,
                                            background: 'rgba(2, 132, 199, 0.09)',
                                            border: '1px solid rgba(2, 132, 199, 0.2)',
                                            borderRadius: '6px',
                                            marginBottom: '4px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            width: '100%',
                                            textAlign: 'left',
                                            padding: '7px 10px',
                                            transition: 'all 0.15s ease',
                                          }}
                                          onClick={() => handleLoginAsUser(user)}
                                          title={`Login as ${user.name}`}
                                        >
                                          <LogIn size={14} style={{ color: '#0284c7' }} />
                                          <span>Login as</span>
                                        </button>
                                      )}
                                      {hasPermission(admin, 'users', 'show') && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          onClick={() => {
                                            setActiveUserMenu(null);
                                            setViewingUser(user);
                                            setUserSubView('show');
                                            syncUrl(`user/show/${encodeSecureId(user.id)}`);
                                          }}
                                        >
                                          <Eye size={14} />
                                          <span>View Details</span>
                                        </button>
                                      )}
                                      {hasPermission(admin, 'users', 'edit') && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          onClick={() => {
                                            setActiveUserMenu(null);
                                            setEditingUser(user);
                                            setUserSubView('edit');
                                            syncUrl(`user/edit/${encodeSecureId(user.id)}`);
                                          }}
                                        >
                                          <Pencil size={14} />
                                          <span>Edit User</span>
                                        </button>
                                      )}
                                      {user.has_kyc && hasPermission(admin, 'kyc', 'show') && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          onClick={() => {
                                            setActiveUserMenu(null);
                                            setViewingUser(user);
                                            setUserSubView('show');
                                          }}
                                        >
                                          <ShieldCheck size={14} className="text-teal-600" />
                                          <span>View KYC</span>
                                        </button>
                                      )}
                                      {!user.has_kyc && hasPermission(admin, 'kyc', 'create') && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          onClick={() => {
                                            setActiveUserMenu(null);
                                            setCurrentTab('kyc');
                                            setEditingKyc(null);
                                            setKycSubView('create');
                                            syncUrl('kyc-profiles/create');
                                          }}
                                        >
                                          <Plus size={14} className="text-emerald-500" />
                                          <span>Add KYC</span>
                                        </button>
                                      )}
                                      {hasPermission(admin, 'users', 'delete') && (
                                        <>
                                          <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                          <button
                                            type="button"
                                            className="dropdown-menu-item text-danger"
                                            disabled={deleting === user.uuid}
                                            onClick={() => {
                                              setActiveUserMenu(null);
                                              removeUser(user);
                                            }}
                                          >
                                            <TrashIcon size={14} />
                                            <span>Delete</span>
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Grid.js Style Pagination Footer matching Reference Image */}
                  <div className="gridjs-footer-pagination">
                    <div className="gridjs-results-summary">
                      Showing <strong>{result?.meta.from ?? 0}</strong> to <strong>{result?.meta.to ?? 0}</strong> of <strong>{result?.meta.total ?? 0}</strong> results
                    </div>

                    <div className="gridjs-pagination-controls">
                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={page <= 1 || loading}
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>

                      {(() => {
                        const lastPage = result?.meta.last_page || 1;
                        const pages: number[] = [];
                        const maxButtons = 5;
                        let start = Math.max(1, page - 2);
                        let end = Math.min(lastPage, start + maxButtons - 1);
                        if (end - start < maxButtons - 1) {
                          start = Math.max(1, end - maxButtons + 1);
                        }
                        for (let i = start; i <= end; i++) {
                          pages.push(i);
                        }
                        return pages.map(num => (
                          <button
                            key={num}
                            type="button"
                            className={`gridjs-page-num ${num === page ? 'active' : ''}`}
                            disabled={loading}
                            onClick={() => setPage(num)}
                          >
                            {num}
                          </button>
                        ));
                      })()}

                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={!result || page >= (result?.meta.last_page || 1) || loading}
                        onClick={() => setPage(p => Math.min(result?.meta.last_page || 1, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {/* TAB: ASSIGNED SERVICES MANAGEMENT */}
          {currentTab === 'assign-services' && (
            !canAccessTab(admin, 'assign-services') ? (
              <PermissionDeniedCard
                moduleName={getTabDisplayName('assign-services')}
                admin={admin}
              />
            ) : (
              <AssignedServicesManager admin={admin} />
            )
          )}

          {/* TAB 3: KYC PROFILES MANAGEMENT CRUD */}
          {currentTab === 'kyc' && (
            kycSubView === 'create' ? (
              <KycProfileForm
                profile={null}
                onBack={() => {
                  setKycSubView('list');
                  syncUrl('kyc-profiles');
                }}
                onSaved={() => {
                  setKycSubView('list');
                  syncUrl('kyc-profiles');
                  setKycReload(v => v + 1);
                }}
              />
            ) : kycSubView === 'edit' && editingKyc ? (
              <KycProfileForm
                profile={editingKyc}
                onBack={() => {
                  setKycSubView('list');
                  setEditingKyc(null);
                  syncUrl('kyc-profiles');
                }}
                onSaved={() => {
                  setKycSubView('list');
                  setEditingKyc(null);
                  syncUrl('kyc-profiles');
                  setKycReload(v => v + 1);
                }}
              />
            ) : kycSubView === 'show' && viewingKyc ? (
              <KycProfileShowView
                profile={viewingKyc}
                canEdit={hasPermission(admin, 'kyc', 'edit')}
                canDelete={hasPermission(admin, 'kyc', 'delete')}
                onBack={() => {
                  setKycSubView('list');
                  setViewingKyc(null);
                  syncUrl('kyc-profiles');
                }}
                onEdit={p => {
                  setViewingKyc(null);
                  setEditingKyc(p);
                  setKycSubView('edit');
                  syncUrl(`kyc-profiles/edit/${encodeSecureId(p.id)}`);
                }}
                onDelete={p => {
                  setViewingKyc(null);
                  setKycSubView('list');
                  syncUrl('kyc-profiles');
                  void removeKyc(p);
                }}
              />
            ) : (
              <div className="upzet-users-view">
                {/* KYC Stats Metrics Row */}
                <SuperAdminMetricGrid>
                  <SuperAdminMetricCard
                    label="Total KYC Profiles"
                    value={kycResult?.stats?.total ?? '—'}
                    detail="Registered client records"
                    icon={FileCheck2}
                    theme="theme-indigo"
                    active={kycStatus === ''}
                    onClick={() => {
                      setKycStatus('');
                      setKycPage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Pending Review"
                    value={kycResult?.stats?.pending ?? '—'}
                    detail="Awaiting admin verification"
                    icon={Clock}
                    theme="theme-light-yellow"
                    active={kycStatus === 'pending'}
                    onClick={() => {
                      setKycStatus('pending');
                      setKycPage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Verified Profiles"
                    value={kycResult?.stats?.verified ?? '—'}
                    detail="Approved documents"
                    icon={CheckCircle2}
                    theme="theme-emerald"
                    active={kycStatus === 'verified'}
                    onClick={() => {
                      setKycStatus('verified');
                      setKycPage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Rejected Profiles"
                    value={kycResult?.stats?.rejected ?? '—'}
                    detail="Action required by client"
                    icon={XCircle}
                    theme="theme-light-red"
                    active={kycStatus === 'rejected'}
                    onClick={() => {
                      setKycStatus('rejected');
                      setKycPage(1);
                    }}
                  />
                </SuperAdminMetricGrid>

                {/* Grid.js Style Directory Card */}
                <div className="upzet-card gridjs-table-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>KYC Profile Directory</h3>
                    </div>
                    <div className="flex-gap-buttons">
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={() => setKycReload(v => v + 1)}
                        disabled={kycLoading}
                        title="Refresh table"
                      >
                        <RefreshCw size={15} className={kycLoading ? 'rotating' : ''} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>

                  {/* Filters Toolbar */}
                  <div className="upzet-table-toolbar">
                    <div className="search-input-box">
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search client name, email, PAN, Aadhaar, city…"
                        value={kycSearch}
                        onChange={e => setKycSearch(e.target.value)}
                      />
                    </div>

                    <div className="flex-toolbar-right">
                      <select
                        className="upzet-select"
                        value={kycStatus}
                        onChange={e => {
                          setKycStatus(e.target.value);
                          setKycPage(1);
                        }}
                      >
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="verified">Verified</option>
                        <option value="rejected">Rejected</option>
                      </select>

                      <div className="per-page-selector">
                        <span className="per-page-label">Show:</span>
                        <select
                          className="upzet-select-sm"
                          value={kycPerPage}
                          onChange={e => {
                            setKycPerPage(Number(e.target.value));
                            setKycPage(1);
                          }}
                        >
                          <option value="5">5</option>
                          <option value="10">10</option>
                          <option value="25">25</option>
                          <option value="50">50</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Grid.js Style Table Container */}
                  <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={kycLoading}>
                    <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '60px' }}>S.No</th>
                          <th style={{ width: '28%' }}>Client / User</th>
                          <th style={{ width: '20%' }}>
                            <button
                              type="button"
                              className="gridjs-th-sort"
                              onClick={() => handleKycSort('pan_number')}
                            >
                              <span>PAN Number</span>
                              {renderKycSortIcon('pan_number')}
                            </button>
                          </th>
                          <th style={{ width: '22%' }}>Aadhaar Number</th>
                          <th style={{ width: '15%' }}>
                            <button
                              type="button"
                              className="gridjs-th-sort"
                              onClick={() => handleKycSort('verification_status')}
                            >
                              <span>Status</span>
                              {renderKycSortIcon('verification_status')}
                            </button>
                          </th>
                          <th className="text-right" style={{ width: '100px' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {kycLoading ? (
                          <ShimmerTable rowCount={Math.min(kycPerPage, 5)} />
                        ) : kycLoadError ? (
                          <tr>
                            <td colSpan={6}>
                              <div className="upzet-empty-cell">
                                <p className="text-danger">{kycLoadError}</p>
                                <button className="upzet-btn-secondary" onClick={() => setKycReload(v => v + 1)}>
                                  Try Again
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : !kycResult?.data.length ? (
                          <tr>
                            <td colSpan={6}>
                              <div className="upzet-empty-cell">
                                <FileCheck2 size={32} className="text-muted" />
                                <p>No KYC profiles found matching your search.</p>
                                <button
                                  className="upzet-btn-secondary"
                                  onClick={() => {
                                    setKycSearch('');
                                    setKycStatus('');
                                    setKycPage(1);
                                  }}
                                >
                                  Clear filters
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          kycResult.data.map((item, idx) => (
                            <tr key={item.uuid} className="gridjs-table-row">
                              <td>{(kycPage - 1) * kycPerPage + idx + 1}</td>
                              <td>
                                <div
                                  className="user-table-cell"
                                  style={{ cursor: 'pointer' }}
                                  title="Click to view full client profile"
                                  onClick={async () => {
                                    try {
                                      const res = await api<{ data: User }>(`/users/${encodeSecureId(item.user_id)}`);
                                      setViewingUser(res.data);
                                      setCurrentTab('users');
                                      setUserSubView('show');
                                      syncUrl(`user/show/${encodeSecureId(item.user_id)}`);
                                    } catch (e) {
                                      void toast(errorMessage(e), 'error');
                                    }
                                  }}
                                >
                                  <span className="avatar-xs">
                                    {initials(item.user?.name || 'Client')}
                                  </span>
                                  <div>
                                    <strong className="user-name-title" style={{ color: 'var(--accent-blue)' }}>
                                      {item.user?.name || `Client #${encodeSecureId(item.user_id)}`}
                                    </strong>
                                    <small className="user-id-sub">{item.user?.email || '—'}</small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <code className="detail-code font-semibold">{item.pan_number || '—'}</code>
                              </td>
                              <td>
                                <span className="cell-email font-mono font-semibold" style={{ letterSpacing: '0.04em' }}>
                                  {item.aadhaar_number || item.aadhaar_last_four || '—'}
                                </span>
                              </td>
                              <td>
                                <span className={`upzet-badge ${item.verification_status}`}>
                                  <span className={`status-dot ${item.verification_status}`} />
                                  <span className="capitalize">{item.verification_status ? item.verification_status.charAt(0).toUpperCase() + item.verification_status.slice(1) : ''}</span>
                                </span>
                              </td>
                              <td>
                                <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                  <button
                                    type="button"
                                    className="action-icon-btn"
                                    title="KYC Actions"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setActiveKycMenu(activeKycMenu === item.uuid ? null : item.uuid);
                                    }}
                                  >
                                    <MoreVertical size={16} />
                                  </button>

                                  {activeKycMenu === item.uuid && (
                                    <div
                                      className="upzet-dropdown"
                                      style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: '100%',
                                        zIndex: 100,
                                        minWidth: '160px',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                        borderRadius: '8px',
                                        padding: '6px',
                                        background: 'var(--bg-card)',
                                        border: '1px solid var(--border-color)',
                                      }}
                                      onClick={e => e.stopPropagation()}
                                    >
                                      {hasPermission(admin, 'kyc', 'show') && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          onClick={() => {
                                            setActiveKycMenu(null);
                                            setViewingKyc(item);
                                            setKycSubView('show');
                                            syncUrl(`kyc-profiles/show/${encodeSecureId(item.id)}`);
                                          }}
                                        >
                                          <Eye size={14} />
                                          <span>View Details</span>
                                        </button>
                                      )}

                                      {hasPermission(admin, 'kyc', 'edit') && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          onClick={() => {
                                            setActiveKycMenu(null);
                                            setEditingKyc(item);
                                            setKycSubView('edit');
                                            syncUrl(`kyc-profiles/edit/${encodeSecureId(item.id)}`);
                                          }}
                                        >
                                          <Pencil size={14} />
                                          <span>Edit Profile</span>
                                        </button>
                                      )}

                                      {hasPermission(admin, 'kyc', 'edit') && item.verification_status !== 'verified' && (
                                        <button
                                          type="button"
                                          className="dropdown-menu-item"
                                          style={{ color: '#10b981' }}
                                          disabled={kycActionBusy}
                                          onClick={async () => {
                                            setActiveKycMenu(null);
                                            setKycActionBusy(true);
                                            try {
                                              await api(`/kyc-profiles/${item.id}/accept`, {
                                                method: 'POST',
                                                body: JSON.stringify({ admin_remarks: 'Verified by administrator' }),
                                              });
                                              void toast('KYC verification approved!');
                                              setKycReload(v => v + 1);
                                            } catch (e) {
                                              void toast(errorMessage(e), 'error');
                                            } finally {
                                              setKycActionBusy(false);
                                            }
                                          }}
                                        >
                                          <Check size={14} style={{ color: '#10b981' }} />
                                          <span>Verify KYC</span>
                                        </button>
                                      )}

                                      {hasPermission(admin, 'kyc', 'delete') && (
                                        <>
                                          <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                          <button
                                            type="button"
                                            className="dropdown-menu-item text-danger"
                                            onClick={() => {
                                              setActiveKycMenu(null);
                                              void removeKyc(item);
                                            }}
                                          >
                                            <TrashIcon size={14} />
                                            <span>Delete Profile</span>
                                          </button>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Segmented SaaS Pagination Footer */}
                  <TablePagination
                    currentPage={kycPage}
                    lastPage={kycResult?.meta.last_page || 1}
                    loading={kycLoading}
                    onPageChange={setKycPage}
                  />
                </div>
              </div>
            )
          )}

          {/* TAB: MITC PROFILES MANAGEMENT CRUD */}
          {currentTab === 'mitc' && (
            mitcSubView === 'create' ? (
              <MitcForm
                profile={null}
                onBack={() => {
                  setMitcSubView('list');
                  syncUrl('mitc-profiles');
                }}
                onSaved={() => {
                  setMitcSubView('list');
                  syncUrl('mitc-profiles');
                  setMitcReload(v => v + 1);
                }}
              />
            ) : mitcSubView === 'edit' && editingMitc ? (
              <MitcForm
                key={editingMitc.id}
                profile={editingMitc}
                onBack={() => {
                  setMitcSubView('list');
                  setEditingMitc(null);
                  syncUrl('mitc-profiles');
                }}
                onSaved={() => {
                  setMitcSubView('list');
                  setEditingMitc(null);
                  syncUrl('mitc-profiles');
                  setMitcReload(v => v + 1);
                }}
              />
            ) : mitcSubView === 'show' && viewingMitc ? (
              <MitcShowView
                profile={viewingMitc}
                onBack={() => {
                  setMitcSubView('list');
                  setViewingMitc(null);
                  syncUrl('mitc-profiles');
                }}
                onEdit={p => {
                  setViewingMitc(null);
                  setEditingMitc(p);
                  setMitcSubView('edit');
                  syncUrl(`mitc-profiles/edit/${encodeSecureId(p.id)}`);
                }}
                onRefresh={() => {
                  setMitcReload(v => v + 1);
                }}
              />
            ) : (
              <MitcManager
                reload={mitcReload}
                canCreate={hasPermission(admin, 'mitc', 'create')}
                canEdit={hasPermission(admin, 'mitc', 'edit')}
                canShow={hasPermission(admin, 'mitc', 'show')}
                onCreateClick={() => {
                  setEditingMitc(null);
                  setViewingMitc(null);
                  setMitcSubView('create');
                  syncUrl('mitc-profiles/create');
                }}
                onEditClick={p => {
                  setViewingMitc(null);
                  setEditingMitc(p);
                  setMitcSubView('edit');
                  syncUrl(`mitc-profiles/edit/${encodeSecureId(p.id)}`);
                }}
                onViewClick={p => {
                  setEditingMitc(null);
                  setViewingMitc(p);
                  setMitcSubView('show');
                  syncUrl(`mitc-profiles/show/${encodeSecureId(p.id)}`);
                }}
              />
            )
          )}

          {/* TAB: ORDER MANAGEMENT - INVOICES */}
          {currentTab === 'invoices' && (
            <InvoiceManager apiPrefix="/api/admin" />
          )}

          {/* TAB: REPORT & INSIGHTS - SERVICE REPORTS */}
          {currentTab === 'service-reports' && (
            !canAccessTab(admin, 'service-reports') ? (
              <PermissionDeniedCard
                moduleName={getTabDisplayName('service-reports')}
                message="You do not have permission to view Service Reports & Purchase Analytics. Please contact your Super Administrator."
                admin={admin}
              />
            ) : (
              <ServiceReportsView apiPrefix="/api/admin" />
            )
          )}

          {/* TAB: MESSAGES (Sent Messages View from Admin/Researcher Panel) */}
          {currentTab === 'message-reports' && (
            <AdminMessagesView />
          )}

          {/* TAB 4: SERVICES MANAGEMENT CRUD */}
          {currentTab === 'services' && (
            serviceSubView === 'create' ? (
              <ServiceForm
                service={null}
                onBack={() => {
                  setServiceSubView('list');
                  syncUrl('services');
                }}
                onSaved={() => {
                  setServiceSubView('list');
                  syncUrl('services');
                  setServiceReload(v => v + 1);
                }}
              />
            ) : serviceSubView === 'edit' && editingService ? (
              <ServiceForm
                service={editingService}
                onBack={() => {
                  setServiceSubView('list');
                  setEditingService(null);
                  syncUrl('services');
                }}
                onSaved={() => {
                  setServiceSubView('list');
                  setEditingService(null);
                  syncUrl('services');
                  setServiceReload(v => v + 1);
                }}
              />
            ) : serviceSubView === 'show' && viewingService ? (
              <ServiceShowView
                service={viewingService}
                onBack={() => {
                  setServiceSubView('list');
                  setViewingService(null);
                  syncUrl('services');
                }}
                onEdit={s => {
                  setViewingService(null);
                  setEditingService(s);
                  setServiceSubView('edit');
                  syncUrl(`service/edit/${encodeSecureId(s.id)}`);
                }}
                onDelete={s => {
                  setViewingService(null);
                  setServiceSubView('list');
                  syncUrl('services');
                  void removeService(s);
                }}
              />
            ) : (
              <div className="upzet-users-view">
                {/* Services Stats Metrics Row */}
                <SuperAdminMetricGrid>
                  <SuperAdminMetricCard
                    label="Total Services"
                    value={serviceResult?.stats?.total ?? '—'}
                    detail="Active financial products"
                    icon={Briefcase}
                    theme="theme-indigo"
                    active={serviceStatus === '' && serviceCategoryId === ''}
                    onClick={() => {
                      setServiceStatus('');
                      setServiceCategoryId('');
                      setServicePage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Active Services"
                    value={serviceResult?.stats?.active ?? '—'}
                    detail="Live & client-accessible"
                    icon={CheckCircle2}
                    theme="theme-emerald"
                    active={serviceStatus === 'active'}
                    onClick={() => {
                      setServiceStatus('active');
                      setServicePage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Inactive Services"
                    value={serviceResult?.stats?.inactive ?? '—'}
                    detail="Hidden or archived"
                    icon={XCircle}
                    theme="theme-light-red"
                    active={serviceStatus === 'inactive'}
                    onClick={() => {
                      setServiceStatus('inactive');
                      setServicePage(1);
                    }}
                  />
                  <SuperAdminMetricCard
                    label="Service Categories"
                    value={allCategories.length || (categoryResult?.meta.total ?? '—')}
                    detail="Classifications active"
                    icon={FolderTree}
                    theme="theme-light-yellow"
                    onClick={
                      !isSuperAdmin
                        ? () => {
                            setCurrentTab('service-categories');
                            syncUrl('service-categories');
                          }
                        : () => {
                            setCurrentTab('service-pricings');
                            syncUrl('service-pricings');
                          }
                    }
                  />
                </SuperAdminMetricGrid>

                    {/* Grid.js Style Directory Card */}
                    <div className="upzet-card gridjs-table-card">
                      <div className="card-header-flex">
                        <div>
                          <h3>Services Directory</h3>
                        </div>
                        <div className="flex-gap-buttons">
                          <button
                            type="button"
                            className="upzet-btn-secondary"
                            onClick={() => setServiceReload(v => v + 1)}
                            disabled={serviceLoading}
                            title="Refresh table"
                          >
                            <RefreshCw size={15} className={serviceLoading ? 'rotating' : ''} />
                            <span>Refresh</span>
                          </button>
                          {hasPermission(admin, 'services', 'create') && (
                            <button
                              type="button"
                              className="upzet-btn-primary"
                              onClick={() => {
                                setEditingService(null);
                                setServiceSubView('create');
                                syncUrl('service/create');
                              }}
                            >
                              <Plus size={16} />
                              <span>Add New Service</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Filters Toolbar */}
                      <div className="upzet-table-toolbar">
                        <div className="search-input-box">
                          <Search size={16} />
                          <input
                            type="text"
                            placeholder="Search service name, slug, description…"
                            value={serviceSearch}
                            onChange={e => setServiceSearch(e.target.value)}
                          />
                        </div>

                        <div className="flex-toolbar-right">
                          <select
                            className="upzet-select"
                            value={serviceCategoryId}
                            onChange={e => {
                              setServiceCategoryId(e.target.value);
                              setServicePage(1);
                            }}
                          >
                            <option value="">All Categories</option>
                            {allCategories.map(cat => (
                              <option key={cat.id} value={cat.id}>
                                {cat.name}
                              </option>
                            ))}
                          </select>

                          <select
                            className="upzet-select"
                            value={serviceStatus}
                            onChange={e => {
                              setServiceStatus(e.target.value);
                              setServicePage(1);
                            }}
                          >
                            <option value="">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>

                          <div className="per-page-selector">
                            <span className="per-page-label">Show:</span>
                            <select
                              className="upzet-select-sm"
                              value={servicePerPage}
                              onChange={e => {
                                setServicePerPage(Number(e.target.value));
                                setServicePage(1);
                              }}
                            >
                              <option value={10}>10</option>
                              <option value={25}>25</option>
                              <option value={50}>50</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Services Table */}
                      <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={serviceLoading}>
                        <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                          <thead>
                            <tr>
                              <th style={{ width: '26%' }}>
                                <button
                                  type="button"
                                  className="gridjs-th-sort"
                                  onClick={() => handleServiceSort('name')}
                                >
                                  <span>Service</span>
                                  {renderServiceSortIcon('name')}
                                </button>
                              </th>
                              <th style={{ width: '16%' }}>Category</th>
                              <th style={{ width: '14%' }}>
                                <button
                                  type="button"
                                  className="gridjs-th-sort"
                                  onClick={() => handleServiceSort('price')}
                                >
                                  <span>Price</span>
                                  {renderServiceSortIcon('price')}
                                </button>
                              </th>
                              <th style={{ width: '14%' }}>Duration</th>
                              <th style={{ width: '12%' }}>Status</th>
                              <th style={{ width: '8%' }}>
                                <button
                                  type="button"
                                  className="gridjs-th-sort"
                                  onClick={() => handleServiceSort('sort_order')}
                                >
                                  <span>Sort Order</span>
                                  {renderServiceSortIcon('sort_order')}
                                </button>
                              </th>
                              <th className="text-right" style={{ width: '10%' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {serviceLoading ? (
                              <ShimmerTable rowCount={Math.min(servicePerPage, 5)} />
                            ) : serviceLoadError ? (
                              <tr>
                                <td colSpan={7}>
                                  <div className="upzet-empty-cell">
                                    <p className="text-danger">{serviceLoadError}</p>
                                    <button className="upzet-btn-secondary" onClick={() => setServiceReload(v => v + 1)}>
                                      Try Again
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ) : !serviceResult?.data.length ? (
                              <tr>
                                <td colSpan={7}>
                                  <div className="upzet-empty-cell">
                                    <Briefcase size={32} className="text-muted" />
                                    <p>No services found matching your criteria.</p>
                                    <button
                                      className="upzet-btn-secondary"
                                      onClick={() => {
                                        setServiceSearch('');
                                        setServiceStatus('');
                                        setServiceCategoryId('');
                                        setServicePage(1);
                                      }}
                                    >
                                      Clear filters
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ) : (
                              serviceResult.data.map(item => (
                                <tr key={item.uuid} className="gridjs-table-row">
                                  <td>
                                    <div className="user-table-cell">
                                      {item.image ? (
                                        <img
                                          src={item.image}
                                          alt={item.name}
                                          style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)' }}
                                        />
                                      ) : (
                                        <span className="avatar-xs" style={{ background: '#f0fdf4', color: '#059669', fontSize: 13, fontWeight: 700 }}>
                                          {item.icon ? item.icon.slice(0, 3) : item.name.charAt(0).toUpperCase()}
                                        </span>
                                      )}
                                      <div>
                                        <strong className="user-name-title">{item.name}</strong>
                                        <small className="user-id-sub font-mono">/{item.slug}</small>
                                      </div>
                                    </div>
                                  </td>
                                  <td>
                                    {item.category ? (
                                      <span className="detail-code font-semibold">{item.category.name}</span>
                                    ) : (
                                      <span className="text-muted">—</span>
                                    )}
                                  </td>
                                  <td>
                                    <strong className="text-main">₹{Number(item.price).toLocaleString('en-IN')}</strong>
                                  </td>
                                  <td>
                                    <span>{item.duration || '—'}</span>
                                  </td>
                                  <td>
                                    <span className={`upzet-badge ${item.status}`}>
                                      <span className={`status-dot ${item.status}`} />
                                      <span className="capitalize">{item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : ''}</span>
                                    </span>
                                  </td>
                                  <td>
                                    <span className="detail-code">#{item.sort_order}</span>
                                  </td>
                                  <td>
                                    <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                      <button
                                        type="button"
                                        className="action-icon-btn"
                                        title="Service Actions"
                                        onClick={e => {
                                          e.stopPropagation();
                                          setActiveServiceMenu(activeServiceMenu === item.uuid ? null : item.uuid);
                                        }}
                                      >
                                        <MoreVertical size={16} />
                                      </button>

                                      {activeServiceMenu === item.uuid && (
                                        <div
                                          className="upzet-dropdown"
                                          style={{
                                            position: 'absolute',
                                            right: 0,
                                            top: '100%',
                                            zIndex: 100,
                                            minWidth: '160px',
                                            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                            borderRadius: '8px',
                                            padding: '6px',
                                            background: 'var(--bg-card)',
                                            border: '1px solid var(--border-color)',
                                          }}
                                          onClick={e => e.stopPropagation()}
                                        >
                                          {hasPermission(admin, 'services', 'show') && (
                                            <button
                                              type="button"
                                              className="dropdown-menu-item"
                                              onClick={() => {
                                                setActiveServiceMenu(null);
                                                setViewingService(item);
                                                setServiceSubView('show');
                                                syncUrl(`service/show/${encodeSecureId(item.id)}`);
                                              }}
                                            >
                                              <Eye size={14} />
                                              <span>View Details</span>
                                            </button>
                                          )}
                                          {hasPermission(admin, 'services', 'edit') && (
                                            <button
                                              type="button"
                                              className="dropdown-menu-item"
                                              onClick={() => {
                                                setActiveServiceMenu(null);
                                                setEditingService(item);
                                                setServiceSubView('edit');
                                                syncUrl(`service/edit/${encodeSecureId(item.id)}`);
                                              }}
                                            >
                                              <Pencil size={14} />
                                              <span>Edit Service</span>
                                            </button>
                                          )}
                                          {hasPermission(admin, 'services', 'delete') && (
                                            <>
                                              <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                              <button
                                                type="button"
                                                className="dropdown-menu-item text-danger"
                                                disabled={deletingService === item.uuid}
                                                onClick={() => {
                                                  setActiveServiceMenu(null);
                                                  removeService(item);
                                                }}
                                              >
                                                <TrashIcon size={14} />
                                                <span>Delete</span>
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Services Pagination Footer */}
                      <TablePagination
                        currentPage={servicePage}
                        lastPage={serviceResult?.meta.last_page || 1}
                        loading={serviceLoading}
                        onPageChange={setServicePage}
                      />
                    </div>
                  </div>
                )
              )}

          {/* TAB 5: SERVICE CATEGORIES MANAGEMENT CRUD */}
          {currentTab === 'service-categories' && (
            categorySubView === 'create' ? (
              <ServiceCategoryForm
                category={null}
                onBack={() => {
                  setCategorySubView('list');
                  syncUrl('service-categories');
                }}
                onSaved={() => {
                  setCategorySubView('list');
                  syncUrl('service-categories');
                  setCategoryReload(v => v + 1);
                  setServiceReload(v => v + 1);
                }}
              />
            ) : categorySubView === 'edit' && editingCategory ? (
              <ServiceCategoryForm
                category={editingCategory}
                onBack={() => {
                  setCategorySubView('list');
                  setEditingCategory(null);
                  syncUrl('service-categories');
                }}
                onSaved={() => {
                  setCategorySubView('list');
                  setEditingCategory(null);
                  syncUrl('service-categories');
                  setCategoryReload(v => v + 1);
                  setServiceReload(v => v + 1);
                }}
              />
            ) : categorySubView === 'show' && viewingCategory ? (
              <ServiceCategoryShowView
                category={viewingCategory}
                onBack={() => {
                  setCategorySubView('list');
                  setViewingCategory(null);
                  syncUrl('service-categories');
                }}
                onEdit={c => {
                  setViewingCategory(null);
                  setEditingCategory(c);
                  setCategorySubView('edit');
                  syncUrl(`service-category/edit/${encodeSecureId(c.id)}`);
                }}
                onDelete={c => {
                  setViewingCategory(null);
                  setCategorySubView('list');
                  syncUrl('service-categories');
                  void removeCategory(c);
                }}
              />
            ) : (
                  <div className="upzet-users-view">
                    {/* Categories Stats Metrics Row */}
                    <SuperAdminMetricGrid>
                      <SuperAdminMetricCard
                        label="Total Categories"
                        value={categoryResult?.meta.total ?? allCategories.length}
                        detail="Active product classifications"
                        icon={FolderTree}
                        theme="theme-indigo"
                        active={categoryStatus === ''}
                        onClick={() => {
                          setCategoryStatus('');
                          setCategoryPage(1);
                        }}
                      />
                      <SuperAdminMetricCard
                        label="Active Categories"
                        value={
                          allCategories.length
                            ? allCategories.filter(c => c.status === 'active').length
                            : (categoryResult?.data ? categoryResult.data.filter(c => c.status === 'active').length : '—')
                        }
                        detail="Visible in catalog"
                        icon={CheckCircle2}
                        theme="theme-emerald"
                        active={categoryStatus === 'active'}
                        onClick={() => {
                          setCategoryStatus('active');
                          setCategoryPage(1);
                        }}
                      />
                      <SuperAdminMetricCard
                        label="Inactive Categories"
                        value={
                          allCategories.length
                            ? allCategories.filter(c => c.status === 'inactive').length
                            : (categoryResult?.data ? categoryResult.data.filter(c => c.status === 'inactive').length : '—')
                        }
                        detail="Draft or hidden"
                        icon={XCircle}
                        theme="theme-light-red"
                        active={categoryStatus === 'inactive'}
                        onClick={() => {
                          setCategoryStatus('inactive');
                          setCategoryPage(1);
                        }}
                      />
                      <SuperAdminMetricCard
                        label="Total Services"
                        value={serviceResult?.stats?.total ?? '—'}
                        detail="Linked across all categories"
                        icon={Briefcase}
                        theme="theme-light-yellow"
                        onClick={() => {
                          setCurrentTab('services');
                          syncUrl('services');
                        }}
                      />
                    </SuperAdminMetricGrid>

                    {/* Grid.js Style Category Directory Card */}
                    <div className="upzet-card gridjs-table-card">
                      <div className="card-header-flex">
                        <div>
                          <h3>Service Categories</h3>
                        </div>
                        <div className="flex-gap-buttons">
                          <button
                            type="button"
                            className="upzet-btn-secondary"
                            onClick={() => setCategoryReload(v => v + 1)}
                            disabled={categoryLoading}
                            title="Refresh table"
                          >
                            <RefreshCw size={15} className={categoryLoading ? 'rotating' : ''} />
                            <span>Refresh</span>
                          </button>
                          {hasPermission(admin, 'service_categories', 'create') && (
                            <button
                              type="button"
                              className="upzet-btn-primary"
                              onClick={() => {
                                setEditingCategory(null);
                                setCategorySubView('create');
                                syncUrl('service-category/create');
                              }}
                            >
                              <Plus size={16} />
                              <span>Add New Category</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Filters Toolbar */}
                      <div className="upzet-table-toolbar">
                        <div className="search-input-box">
                          <Search size={16} />
                          <input
                            type="text"
                            placeholder="Search category name, slug, description…"
                            value={categorySearch}
                            onChange={e => setCategorySearch(e.target.value)}
                          />
                        </div>

                        <div className="flex-toolbar-right">
                          <select
                            className="upzet-select"
                            value={categoryStatus}
                            onChange={e => {
                              setCategoryStatus(e.target.value);
                              setCategoryPage(1);
                            }}
                          >
                            <option value="">All Statuses</option>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                          </select>

                          <div className="per-page-selector">
                            <span className="per-page-label">Show:</span>
                            <select
                              className="upzet-select-sm"
                              value={categoryPerPage}
                              onChange={e => {
                                setCategoryPerPage(Number(e.target.value));
                                setCategoryPage(1);
                              }}
                            >
                              <option value={10}>10</option>
                              <option value={25}>25</option>
                              <option value={50}>50</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Categories Table */}
                      <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={categoryLoading}>
                        <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                          <thead>
                            <tr>
                              <th style={{ width: '26%' }}>
                                <button
                                  type="button"
                                  className="gridjs-th-sort"
                                  onClick={() => handleCategorySort('name')}
                                >
                                  <span>Category</span>
                                  {renderCategorySortIcon('name')}
                                </button>
                              </th>
                              <th style={{ width: '24%' }}>Description</th>
                              <th style={{ width: '10%' }}>Services</th>
                              <th style={{ width: '12%' }}>Status</th>
                              <th style={{ width: '8%' }}>
                                <button
                                  type="button"
                                  className="gridjs-th-sort"
                                  onClick={() => handleCategorySort('sort_order')}
                                >
                                  <span>Sort Order</span>
                                  {renderCategorySortIcon('sort_order')}
                                </button>
                              </th>
                              <th style={{ width: '10%' }}>
                                <button
                                  type="button"
                                  className="gridjs-th-sort"
                                  onClick={() => handleCategorySort('created_at')}
                                >
                                  <span>Created Date</span>
                                  {renderCategorySortIcon('created_at')}
                                </button>
                              </th>
                              <th className="text-right" style={{ width: '10%' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {categoryLoading ? (
                              <ShimmerTable rowCount={Math.min(categoryPerPage, 5)} />
                            ) : categoryLoadError ? (
                              <tr>
                                <td colSpan={7}>
                                  <div className="upzet-empty-cell">
                                    <p className="text-danger">{categoryLoadError}</p>
                                    <button className="upzet-btn-secondary" onClick={() => setCategoryReload(v => v + 1)}>
                                      Try Again
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ) : !categoryResult?.data.length ? (
                              <tr>
                                <td colSpan={7}>
                                  <div className="upzet-empty-cell">
                                    <FolderTree size={32} className="text-muted" />
                                    <p>No categories found matching your criteria.</p>
                                    <button
                                      className="upzet-btn-secondary"
                                      onClick={() => {
                                        setCategorySearch('');
                                        setCategoryStatus('');
                                        setCategoryPage(1);
                                      }}
                                    >
                                      Clear filters
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ) : (
                              categoryResult.data.map(item => (
                                <tr key={item.uuid} className="gridjs-table-row">
                                  <td>
                                    <div className="user-table-cell">
                                      {item.image ? (
                                        <img
                                          src={item.image}
                                          alt={item.name}
                                          style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)' }}
                                        />
                                      ) : (
                                        <span className="avatar-xs" style={{ background: '#eff6ff', color: '#2563eb', fontSize: 13, fontWeight: 700 }}>
                                          <FolderTree size={16} />
                                        </span>
                                      )}
                                      <div>
                                        <strong className="user-name-title">{item.name}</strong>
                                        <small className="user-id-sub font-mono">/{item.slug}</small>
                                      </div>
                                    </div>
                                  </td>
                                  <td>
                                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                                      {item.description ? (item.description.length > 55 ? `${item.description.slice(0, 55)}…` : item.description) : '—'}
                                    </span>
                                  </td>
                                  <td>
                                    <span className="detail-code font-semibold">{item.services_count ?? 0} services</span>
                                  </td>
                                  <td>
                                    <span className={`upzet-badge ${item.status}`}>
                                      <span className={`status-dot ${item.status}`} />
                                      <span className="capitalize">{item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : ''}</span>
                                    </span>
                                  </td>
                                  <td>
                                    <span className="detail-code">#{item.sort_order}</span>
                                  </td>
                                  <td>
                                    <span>{formatDate(item.created_at)}</span>
                                  </td>
                                  <td>
                                    <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                      <button
                                        type="button"
                                        className="action-icon-btn"
                                        title="Category Actions"
                                        onClick={e => {
                                          e.stopPropagation();
                                          setActiveCategoryMenu(activeCategoryMenu === item.uuid ? null : item.uuid);
                                        }}
                                      >
                                        <MoreVertical size={16} />
                                      </button>

                                      {activeCategoryMenu === item.uuid && (
                                        <div
                                          className="upzet-dropdown"
                                          style={{
                                            position: 'absolute',
                                            right: 0,
                                            top: '100%',
                                            zIndex: 100,
                                            minWidth: '160px',
                                            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                            borderRadius: '8px',
                                            padding: '6px',
                                            background: 'var(--bg-card)',
                                            border: '1px solid var(--border-color)',
                                          }}
                                          onClick={e => e.stopPropagation()}
                                        >
                                          {hasPermission(admin, 'service_categories', 'show') && (
                                            <button
                                              type="button"
                                              className="dropdown-menu-item"
                                              onClick={() => {
                                                setActiveCategoryMenu(null);
                                                setViewingCategory(item);
                                                setCategorySubView('show');
                                                syncUrl(`service-category/show/${encodeSecureId(item.id)}`);
                                              }}
                                            >
                                              <Eye size={14} />
                                              <span>View Details</span>
                                            </button>
                                          )}
                                          {hasPermission(admin, 'service_categories', 'edit') && (
                                            <button
                                              type="button"
                                              className="dropdown-menu-item"
                                              onClick={() => {
                                                setActiveCategoryMenu(null);
                                                setEditingCategory(item);
                                                setCategorySubView('edit');
                                                syncUrl(`service-category/edit/${encodeSecureId(item.id)}`);
                                              }}
                                            >
                                              <Pencil size={14} />
                                              <span>Edit Category</span>
                                            </button>
                                          )}
                                          {hasPermission(admin, 'service_categories', 'delete') && (
                                            <>
                                              <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                              <button
                                                type="button"
                                                className="dropdown-menu-item text-danger"
                                                disabled={deletingCategory === item.uuid}
                                                onClick={() => {
                                                  setActiveCategoryMenu(null);
                                                  removeCategory(item);
                                                }}
                                              >
                                                <TrashIcon size={14} />
                                                <span>Delete</span>
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Category Pagination Footer */}
                      <div className="gridjs-footer-pagination">
                        <div className="gridjs-results-summary">
                          Showing <strong>{categoryResult?.meta.from ?? 0}</strong> to <strong>{categoryResult?.meta.to ?? 0}</strong> of <strong>{categoryResult?.meta.total ?? 0}</strong> results
                        </div>

                        <div className="gridjs-pagination-controls">
                          <button
                            type="button"
                            className="gridjs-nav-btn"
                            disabled={categoryPage <= 1 || categoryLoading}
                            onClick={() => setCategoryPage(p => Math.max(1, p - 1))}
                          >
                            Previous
                          </button>

                          {(() => {
                            const lastPage = categoryResult?.meta.last_page || 1;
                            const pages: number[] = [];
                            const maxButtons = 5;
                            let start = Math.max(1, categoryPage - 2);
                            let end = Math.min(lastPage, start + maxButtons - 1);
                            if (end - start < maxButtons - 1) {
                              start = Math.max(1, end - maxButtons + 1);
                            }
                            for (let i = start; i <= end; i++) {
                              pages.push(i);
                            }
                            return pages.map(num => (
                              <button
                                key={num}
                                type="button"
                                className={`gridjs-page-num ${num === categoryPage ? 'active' : ''}`}
                                disabled={categoryLoading}
                                onClick={() => setCategoryPage(num)}
                              >
                                {num}
                              </button>
                            ));
                          })()}

                          <button
                            type="button"
                            className="gridjs-nav-btn"
                            disabled={!categoryResult || categoryPage >= (categoryResult?.meta.last_page || 1) || categoryLoading}
                            onClick={() => setCategoryPage(p => Math.min(categoryResult?.meta.last_page || 1, p + 1))}
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              )}

          {/* TAB 6: LOCATIONS MANAGEMENT CRUD */}
          {currentTab === 'locations' && (
            locationSubView === 'create' ? (
              <LocationForm
                location={null}
                onBack={() => {
                  setLocationSubView('list');
                  syncUrl('locations');
                }}
                onSaved={() => {
                  setLocationSubView('list');
                  syncUrl('locations');
                  setLocationReload(v => v + 1);
                }}
              />
            ) : locationSubView === 'edit' && editingLocation ? (
              <LocationForm
                location={editingLocation}
                onBack={() => {
                  setLocationSubView('list');
                  setEditingLocation(null);
                  syncUrl('locations');
                }}
                onSaved={() => {
                  setLocationSubView('list');
                  setEditingLocation(null);
                  syncUrl('locations');
                  setLocationReload(v => v + 1);
                }}
              />
            ) : locationSubView === 'show' && viewingLocation ? (
              <LocationShowView
                location={viewingLocation}
                onBack={() => {
                  setLocationSubView('list');
                  setViewingLocation(null);
                  syncUrl('locations');
                }}
                onEdit={l => {
                  setViewingLocation(null);
                  setEditingLocation(l);
                  setLocationSubView('edit');
                  syncUrl(`locations/edit/${encodeSecureId(l.id)}`);
                }}
                onDelete={l => {
                  setViewingLocation(null);
                  setLocationSubView('list');
                  syncUrl('locations');
                  void removeLocation(l);
                }}
              />
            ) : (
              <div className="upzet-users-view">
                {/* Location Metrics Row */}
                <div className="upzet-metrics-row">
                  <div
                    className={`upzet-metric-card filter-card-clickable ${locationStatus === '' ? 'active-blue' : ''}`}
                    onClick={() => {
                      setLocationStatus('');
                      setLocationPage(1);
                    }}
                  >
                    <div className="metric-icon-circle blue">
                      <MapPin size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Total Locations</span>
                      <strong className="metric-value">{locationResult?.stats?.total?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Registered office branches</small>
                    </div>
                  </div>

                  <div
                    className={`upzet-metric-card filter-card-clickable ${locationStatus === 'active' ? 'active-green' : ''}`}
                    onClick={() => {
                      setLocationStatus('active');
                      setLocationPage(1);
                    }}
                  >
                    <div className="metric-icon-circle green">
                      <CheckCircle2 size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Active Locations</span>
                      <strong className="metric-value">{locationResult?.stats?.active?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Currently operational</small>
                    </div>
                  </div>

                  <div
                    className={`upzet-metric-card filter-card-clickable ${locationStatus === 'inactive' ? 'active-orange' : ''}`}
                    onClick={() => {
                      setLocationStatus('inactive');
                      setLocationPage(1);
                    }}
                  >
                    <div className="metric-icon-circle orange">
                      <Clock size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Inactive Locations</span>
                      <strong className="metric-value">{locationResult?.stats?.inactive?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Temporarily paused</small>
                    </div>
                  </div>
                </div>

                {/* Grid.js Style Directory Card */}
                <div className="upzet-card gridjs-table-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>Locations Directory</h3>
                    </div>
                    <div className="flex-gap-buttons">
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={() => setLocationReload(v => v + 1)}
                        disabled={locationLoading}
                        title="Refresh table"
                      >
                        <RefreshCw size={15} className={locationLoading ? 'rotating' : ''} />
                        <span>Refresh</span>
                      </button>
                      <button
                        type="button"
                        className="upzet-btn-primary"
                        onClick={() => {
                          setEditingLocation(null);
                          setLocationSubView('create');
                          syncUrl('locations/create');
                        }}
                      >
                        <Plus size={16} />
                        <span>Add New Location</span>
                      </button>
                    </div>
                  </div>

                  {/* Filters Toolbar */}
                  <div className="upzet-table-toolbar">
                    <div className="search-input-box">
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search name, city, address, phone…"
                        value={locationSearch}
                        onChange={e => setLocationSearch(e.target.value)}
                      />
                    </div>

                    <div className="flex-toolbar-right">
                      <select
                        className="upzet-select"
                        value={locationStatus}
                        onChange={e => {
                          setLocationStatus(e.target.value);
                          setLocationPage(1);
                        }}
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>

                      <div className="per-page-selector">
                        <span className="per-page-label">Show:</span>
                        <select
                          className="upzet-select-sm"
                          value={locationPerPage}
                          onChange={e => {
                            setLocationPerPage(Number(e.target.value));
                            setLocationPage(1);
                          }}
                        >
                          <option value="5">5</option>
                          <option value="10">10</option>
                          <option value="25">25</option>
                          <option value="50">50</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Locations Table */}
                  <div className="gridjs-wrapper">
                    <table className="gridjs-table upzet-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '28%' }} onClick={() => handleLocationSort('name')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Location Name</span>
                              {renderLocationSortIcon('name')}
                            </div>
                          </th>
                          <th style={{ width: '20%' }} onClick={() => handleLocationSort('city')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>City & State</span>
                              {renderLocationSortIcon('city')}
                            </div>
                          </th>
                          <th style={{ width: '18%' }}>
                            <div className="gridjs-th-content">
                              <span>Country & Pincode</span>
                            </div>
                          </th>
                          <th style={{ width: '20%' }}>
                            <div className="gridjs-th-content">
                              <span>Contact Info</span>
                            </div>
                          </th>
                          <th style={{ width: '14%' }} onClick={() => handleLocationSort('status')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Status</span>
                              {renderLocationSortIcon('status')}
                            </div>
                          </th>
                          <th style={{ width: '85px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {locationLoading ? (
                          <ShimmerTable rowCount={5} />
                        ) : locationLoadError ? (
                          <tr>
                            <td colSpan={6}>
                              <div className="upzet-empty-cell error">
                                <XCircle size={32} className="text-danger" />
                                <p>{locationLoadError}</p>
                                <button className="upzet-btn-secondary" onClick={() => setLocationReload(v => v + 1)}>
                                  Try again
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : !locationResult?.data.length ? (
                          <tr>
                            <td colSpan={6}>
                              <div className="upzet-empty-cell">
                                <MapPin size={32} className="text-muted" />
                                <p>No locations found matching your criteria.</p>
                                <button
                                  className="upzet-btn-secondary"
                                  onClick={() => {
                                    setLocationSearch('');
                                    setLocationStatus('');
                                    setLocationPage(1);
                                  }}
                                >
                                  Clear filters
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          locationResult.data.map(item => (
                            <tr key={item.uuid} className="gridjs-table-row">
                              <td>
                                <div className="user-table-cell" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span className="avatar-xs" style={{ background: '#ecfdf5', color: '#059669', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                                    <MapPin size={16} />
                                  </span>
                                  <strong className="user-name-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {item.name}
                                  </strong>
                                </div>
                              </td>
                              <td>
                                <span style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                                  {[item.city, item.state].filter(Boolean).join(', ') || '—'}
                                </span>
                              </td>
                              <td>
                                <span style={{ fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}>
                                  {[item.country, item.pincode].filter(Boolean).join(' - ') || '—'}
                                </span>
                              </td>
                              <td>
                                <span
                                  style={{ fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'block' }}
                                  title={[item.phone, item.email].filter(Boolean).join(' • ')}
                                >
                                  {[item.phone, item.email].filter(Boolean).join(' • ') || '—'}
                                </span>
                              </td>
                              <td>
                                <span className={`status-pill ${item.status}`}>
                                  <span className={`status-dot ${item.status}`} />
                                  <span className="capitalize">{item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : ''}</span>
                                </span>
                              </td>
                              <td>
                                <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                  <button
                                    type="button"
                                    className="action-icon-btn"
                                    title="Location Actions"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setActiveLocationMenu(activeLocationMenu === item.uuid ? null : item.uuid);
                                    }}
                                  >
                                    <MoreVertical size={16} />
                                  </button>

                                  {activeLocationMenu === item.uuid && (
                                    <div
                                      className="upzet-dropdown"
                                      style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: '100%',
                                        zIndex: 100,
                                        minWidth: '160px',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                        borderRadius: '8px',
                                        padding: '6px',
                                        background: 'var(--bg-card)',
                                        border: '1px solid var(--border-color)',
                                      }}
                                      onClick={e => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        className="dropdown-menu-item"
                                        onClick={() => {
                                          setActiveLocationMenu(null);
                                          setViewingLocation(item);
                                          setLocationSubView('show');
                                          syncUrl(`locations/${encodeSecureId(item.id)}`);
                                        }}
                                      >
                                        <Eye size={14} />
                                        <span>View Details</span>
                                      </button>
                                      <button
                                        type="button"
                                        className="dropdown-menu-item"
                                        onClick={() => {
                                          setActiveLocationMenu(null);
                                          setEditingLocation(item);
                                          setLocationSubView('edit');
                                          syncUrl(`locations/edit/${encodeSecureId(item.id)}`);
                                        }}
                                      >
                                        <Pencil size={14} />
                                        <span>Edit Location</span>
                                      </button>
                                      <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                      <button
                                        type="button"
                                        className="dropdown-menu-item text-danger"
                                        disabled={deletingLocation === item.uuid}
                                        onClick={() => {
                                          setActiveLocationMenu(null);
                                          void removeLocation(item);
                                        }}
                                      >
                                        <TrashIcon size={14} />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Location Pagination Footer */}
                  <div className="gridjs-footer-pagination">
                    <div className="gridjs-results-summary">
                      Showing <strong>{locationResult?.meta.from ?? 0}</strong> to <strong>{locationResult?.meta.to ?? 0}</strong> of <strong>{locationResult?.meta.total ?? 0}</strong> results
                    </div>

                    <div className="gridjs-pagination-controls">
                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={locationPage <= 1 || locationLoading}
                        onClick={() => setLocationPage(p => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>

                      {(() => {
                        const lastPage = locationResult?.meta.last_page || 1;
                        const pages: number[] = [];
                        const maxButtons = 5;
                        let start = Math.max(1, locationPage - 2);
                        let end = Math.min(lastPage, start + maxButtons - 1);
                        if (end - start < maxButtons - 1) {
                          start = Math.max(1, end - maxButtons + 1);
                        }
                        for (let i = start; i <= end; i++) {
                          pages.push(i);
                        }
                        return pages.map(num => (
                          <button
                            key={num}
                            type="button"
                            className={`gridjs-page-num ${num === locationPage ? 'active' : ''}`}
                            disabled={locationLoading}
                            onClick={() => setLocationPage(num)}
                          >
                            {num}
                          </button>
                        ));
                      })()}

                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={!locationResult || locationPage >= (locationResult?.meta.last_page || 1) || locationLoading}
                        onClick={() => setLocationPage(p => Math.min(locationResult?.meta.last_page || 1, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {/* TAB 7: PROJECTS MANAGEMENT CRUD */}
          {currentTab === 'projects' && (
            projectSubView === 'create' ? (
              <ProjectForm
                project={null}
                onBack={() => {
                  setProjectSubView('list');
                  syncUrl('projects');
                }}
                onSaved={() => {
                  setProjectSubView('list');
                  syncUrl('projects');
                  setProjectReload(v => v + 1);
                }}
              />
            ) : projectSubView === 'edit' && editingProject ? (
              <ProjectForm
                project={editingProject}
                onBack={() => {
                  setProjectSubView('list');
                  setEditingProject(null);
                  syncUrl('projects');
                }}
                onSaved={() => {
                  setProjectSubView('list');
                  setEditingProject(null);
                  syncUrl('projects');
                  setProjectReload(v => v + 1);
                }}
              />
            ) : projectSubView === 'show' && viewingProject ? (
              <ProjectShowView
                project={viewingProject}
                onBack={() => {
                  setProjectSubView('list');
                  setViewingProject(null);
                  syncUrl('projects');
                }}
                onEdit={p => {
                  setViewingProject(null);
                  setEditingProject(p);
                  setProjectSubView('edit');
                  syncUrl(`projects/edit/${encodeSecureId(p.id)}`);
                }}
                onDelete={p => {
                  setViewingProject(null);
                  setProjectSubView('list');
                  syncUrl('projects');
                  void removeProject(p);
                }}
              />
            ) : (
              <div className="upzet-users-view">
                {/* Project Metrics Row */}
                <div className="upzet-metrics-row">
                  <div
                    className={`upzet-metric-card filter-card-clickable ${projectStatus === '' ? 'active-blue' : ''}`}
                    onClick={() => {
                      setProjectStatus('');
                      setProjectPage(1);
                    }}
                  >
                    <div className="metric-icon-circle blue">
                      <FolderKanban size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Total Projects</span>
                      <strong className="metric-value">{projectResult?.stats?.total?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Portfolio deliverables</small>
                    </div>
                  </div>

                  <div
                    className={`upzet-metric-card filter-card-clickable ${projectStatus === 'active' ? 'active-green' : ''}`}
                    onClick={() => {
                      setProjectStatus('active');
                      setProjectPage(1);
                    }}
                  >
                    <div className="metric-icon-circle green">
                      <CheckCircle2 size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Active Projects</span>
                      <strong className="metric-value">{projectResult?.stats?.active?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Live & showcased</small>
                    </div>
                  </div>

                  <div
                    className={`upzet-metric-card filter-card-clickable ${projectStatus === 'inactive' ? 'active-orange' : ''}`}
                    onClick={() => {
                      setProjectStatus('inactive');
                      setProjectPage(1);
                    }}
                  >
                    <div className="metric-icon-circle orange">
                      <Clock size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Inactive Projects</span>
                      <strong className="metric-value">{projectResult?.stats?.inactive?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Archived / Draft</small>
                    </div>
                  </div>
                </div>

                {/* Grid.js Style Directory Card */}
                <div className="upzet-card gridjs-table-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>Projects Directory</h3>
                    </div>
                    <div className="flex-gap-buttons">
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={() => setProjectReload(v => v + 1)}
                        disabled={projectLoading}
                        title="Refresh table"
                      >
                        <RefreshCw size={15} className={projectLoading ? 'rotating' : ''} />
                        <span>Refresh</span>
                      </button>
                      <button
                        type="button"
                        className="upzet-btn-primary"
                        onClick={() => {
                          setEditingProject(null);
                          setProjectSubView('create');
                          syncUrl('projects/create');
                        }}
                      >
                        <Plus size={16} />
                        <span>Add New Project</span>
                      </button>
                    </div>
                  </div>

                  {/* Filters Toolbar */}
                  <div className="upzet-table-toolbar">
                    <div className="search-input-box">
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search title, slug, client, category…"
                        value={projectSearch}
                        onChange={e => setProjectSearch(e.target.value)}
                      />
                    </div>

                    <div className="flex-toolbar-right">
                      <select
                        className="upzet-select"
                        value={projectStatus}
                        onChange={e => {
                          setProjectStatus(e.target.value);
                          setProjectPage(1);
                        }}
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>

                      <div className="per-page-selector">
                        <span className="per-page-label">Show:</span>
                        <select
                          className="upzet-select-sm"
                          value={projectPerPage}
                          onChange={e => {
                            setProjectPerPage(Number(e.target.value));
                            setProjectPage(1);
                          }}
                        >
                          <option value="5">5</option>
                          <option value="10">10</option>
                          <option value="25">25</option>
                          <option value="50">50</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Projects Table */}
                  <div className="gridjs-wrapper">
                    <table className="gridjs-table upzet-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '50px' }} onClick={() => handleProjectSort('id')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>#</span>
                              {renderProjectSortIcon('id')}
                            </div>
                          </th>
                          <th style={{ width: '22%' }} onClick={() => handleProjectSort('title')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Project Title & Slug</span>
                              {renderProjectSortIcon('title')}
                            </div>
                          </th>
                          <th style={{ width: '16%' }} onClick={() => handleProjectSort('client_name')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Client & Category</span>
                              {renderProjectSortIcon('client_name')}
                            </div>
                          </th>
                          <th style={{ width: '80px' }}>
                            <div className="gridjs-th-content">
                              <span>Thumbnail</span>
                            </div>
                          </th>
                          <th style={{ width: '12%' }} onClick={() => handleProjectSort('completion_date')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Completion</span>
                              {renderProjectSortIcon('completion_date')}
                            </div>
                          </th>
                          <th style={{ width: '11%' }} onClick={() => handleProjectSort('status')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Status</span>
                              {renderProjectSortIcon('status')}
                            </div>
                          </th>
                          <th style={{ width: '7%' }} onClick={() => handleProjectSort('sort_order')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Order</span>
                              {renderProjectSortIcon('sort_order')}
                            </div>
                          </th>
                          <th style={{ width: '11%' }} onClick={() => handleProjectSort('created_at')} className="cursor-pointer">
                            <div className="gridjs-th-content">
                              <span>Created</span>
                              {renderProjectSortIcon('created_at')}
                            </div>
                          </th>
                          <th style={{ width: '90px', textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>

                      <tbody>
                        {projectLoading ? (
                          <ShimmerTable rowCount={5} />
                        ) : projectLoadError ? (
                          <tr>
                            <td colSpan={9}>
                              <div className="upzet-empty-cell error">
                                <XCircle size={32} className="text-danger" />
                                <p>{projectLoadError}</p>
                                <button className="upzet-btn-secondary" onClick={() => setProjectReload(v => v + 1)}>
                                  Try again
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : !projectResult?.data.length ? (
                          <tr>
                            <td colSpan={9}>
                              <div className="upzet-empty-cell">
                                <FolderKanban size={32} className="text-muted" />
                                <p>No projects found matching your criteria.</p>
                                <button
                                  className="upzet-btn-secondary"
                                  onClick={() => {
                                    setProjectSearch('');
                                    setProjectStatus('');
                                    setProjectCategory('');
                                    setProjectPage(1);
                                  }}
                                >
                                  Clear filters
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          projectResult.data.map(item => (
                            <tr key={item.uuid} className="gridjs-table-row">
                              <td>
                                <code className="detail-code">#{encodeSecureId(item.id)}</code>
                              </td>
                              <td>
                                <div className="user-table-cell">
                                  {item.thumbnail ? (
                                    <img
                                      src={item.thumbnail}
                                      alt={item.title}
                                      style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)' }}
                                    />
                                  ) : (
                                    <span className="avatar-xs" style={{ background: '#eff6ff', color: '#2563eb', fontSize: 13, fontWeight: 700 }}>
                                      <FolderKanban size={16} />
                                    </span>
                                  )}
                                  <div>
                                    <strong className="user-name-title">{item.title}</strong>
                                    <small className="user-id-sub font-mono">/{item.slug}</small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div>
                                  <div style={{ fontSize: 13, fontWeight: 500 }}>{item.client_name || '—'}</div>
                                  <small style={{ color: 'var(--text-muted)', fontSize: 11 }}>{item.category || 'General'}</small>
                                </div>
                              </td>
                              <td>
                                {item.thumbnail ? (
                                  <span className="badge-pill-soft green">Image</span>
                                ) : (
                                  <span className="badge-pill-soft gray">None</span>
                                )}
                              </td>
                              <td>
                                <span style={{ fontSize: 13 }}>{item.completion_date || '—'}</span>
                              </td>
                              <td>
                                <span className={`status-pill ${item.status}`}>
                                  <span className={`status-dot ${item.status}`} />
                                  <span className="capitalize">{item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : ''}</span>
                                </span>
                              </td>
                              <td>
                                <span className="font-mono text-xs">#{item.sort_order}</span>
                              </td>
                              <td>
                                <span className="font-mono text-xs">{formatDate(item.created_at)}</span>
                              </td>
                              <td>
                                <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                  <button
                                    type="button"
                                    className="action-icon-btn"
                                    title="Project Actions"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setActiveProjectMenu(activeProjectMenu === item.uuid ? null : item.uuid);
                                    }}
                                  >
                                    <MoreVertical size={16} />
                                  </button>

                                  {activeProjectMenu === item.uuid && (
                                    <div
                                      className="upzet-dropdown"
                                      style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: '100%',
                                        zIndex: 100,
                                        minWidth: '160px',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                        borderRadius: '8px',
                                        padding: '6px',
                                        background: 'var(--bg-card)',
                                        border: '1px solid var(--border-color)',
                                      }}
                                      onClick={e => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        className="dropdown-menu-item"
                                        onClick={() => {
                                          setActiveProjectMenu(null);
                                          setViewingProject(item);
                                          setProjectSubView('show');
                                          syncUrl(`projects/${encodeSecureId(item.id)}`);
                                        }}
                                      >
                                        <Eye size={14} />
                                        <span>View Details</span>
                                      </button>
                                      <button
                                        type="button"
                                        className="dropdown-menu-item"
                                        onClick={() => {
                                          setActiveProjectMenu(null);
                                          setEditingProject(item);
                                          setProjectSubView('edit');
                                          syncUrl(`projects/edit/${encodeSecureId(item.id)}`);
                                        }}
                                      >
                                        <Pencil size={14} />
                                        <span>Edit Project</span>
                                      </button>
                                      <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                      <button
                                        type="button"
                                        className="dropdown-menu-item text-danger"
                                        disabled={deletingProject === item.uuid}
                                        onClick={() => {
                                          setActiveProjectMenu(null);
                                          void removeProject(item);
                                        }}
                                      >
                                        <TrashIcon size={14} />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Project Pagination Footer */}
                  <div className="gridjs-footer-pagination">
                    <div className="gridjs-results-summary">
                      Showing <strong>{projectResult?.meta.from ?? 0}</strong> to <strong>{projectResult?.meta.to ?? 0}</strong> of <strong>{projectResult?.meta.total ?? 0}</strong> results
                    </div>

                    <div className="gridjs-pagination-controls">
                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={projectPage <= 1 || projectLoading}
                        onClick={() => setProjectPage(p => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>

                      {(() => {
                        const lastPage = projectResult?.meta.last_page || 1;
                        const pages: number[] = [];
                        const maxButtons = 5;
                        let start = Math.max(1, projectPage - 2);
                        let end = Math.min(lastPage, start + maxButtons - 1);
                        if (end - start < maxButtons - 1) {
                          start = Math.max(1, end - maxButtons + 1);
                        }
                        for (let i = start; i <= end; i++) {
                          pages.push(i);
                        }
                        return pages.map(num => (
                          <button
                            key={num}
                            type="button"
                            className={`gridjs-page-num ${num === projectPage ? 'active' : ''}`}
                            disabled={projectLoading}
                            onClick={() => setProjectPage(num)}
                          >
                            {num}
                          </button>
                        ));
                      })()}

                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={!projectResult || projectPage >= (projectResult?.meta.last_page || 1) || projectLoading}
                        onClick={() => setProjectPage(p => Math.min(projectResult?.meta.last_page || 1, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {/* TAB 8: ABOUT SECTIONS MANAGEMENT CRUD */}
          {currentTab === 'about-sections' && (
            aboutSectionSubView === 'create' ? (
              <AboutSectionForm
                aboutSection={null}
                onBack={() => {
                  setAboutSectionSubView('list');
                  syncUrl('about-sections');
                }}
                onSaved={() => {
                  setAboutSectionSubView('list');
                  syncUrl('about-sections');
                  setAboutSectionReload(v => v + 1);
                }}
              />
            ) : aboutSectionSubView === 'edit' && editingAboutSection ? (
              <AboutSectionForm
                aboutSection={editingAboutSection}
                onBack={() => {
                  setAboutSectionSubView('list');
                  setEditingAboutSection(null);
                  syncUrl('about-sections');
                }}
                onSaved={() => {
                  setAboutSectionSubView('list');
                  setEditingAboutSection(null);
                  syncUrl('about-sections');
                  setAboutSectionReload(v => v + 1);
                }}
              />
            ) : aboutSectionSubView === 'show' && viewingAboutSection ? (
              <AboutSectionShowView
                aboutSection={viewingAboutSection}
                onBack={() => {
                  setAboutSectionSubView('list');
                  setViewingAboutSection(null);
                  syncUrl('about-sections');
                }}
                onEdit={s => {
                  setViewingAboutSection(null);
                  setEditingAboutSection(s);
                  setAboutSectionSubView('edit');
                  syncUrl(`about-sections/edit/${encodeSecureId(s.id)}`);
                }}
                onDelete={s => {
                  setViewingAboutSection(null);
                  setAboutSectionSubView('list');
                  syncUrl('about-sections');
                  void removeAboutSection(s);
                }}
              />
            ) : (
              <div className="upzet-users-view">
                {/* About Section Metrics Row */}
                <div className="upzet-metrics-row">
                  <div
                    className={`upzet-metric-card filter-card-clickable ${aboutSectionStatus === '' ? 'active-blue' : ''}`}
                    onClick={() => {
                      setAboutSectionStatus('');
                      setAboutSectionPage(1);
                    }}
                  >
                    <div className="metric-icon-circle blue">
                      <BookOpen size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Total Sections</span>
                      <strong className="metric-value">{aboutSectionResult?.stats?.total?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">About page content</small>
                    </div>
                  </div>

                  <div
                    className={`upzet-metric-card filter-card-clickable ${aboutSectionStatus === 'active' ? 'active-green' : ''}`}
                    onClick={() => {
                      setAboutSectionStatus('active');
                      setAboutSectionPage(1);
                    }}
                  >
                    <div className="metric-icon-circle green">
                      <CheckCircle2 size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Active Sections</span>
                      <strong className="metric-value">{aboutSectionResult?.stats?.active?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Published & live</small>
                    </div>
                  </div>

                  <div
                    className={`upzet-metric-card filter-card-clickable ${aboutSectionStatus === 'inactive' ? 'active-orange' : ''}`}
                    onClick={() => {
                      setAboutSectionStatus('inactive');
                      setAboutSectionPage(1);
                    }}
                  >
                    <div className="metric-icon-circle orange">
                      <Clock size={22} />
                    </div>
                    <div className="metric-info">
                      <span className="metric-label">Draft / Inactive</span>
                      <strong className="metric-value">{aboutSectionResult?.stats?.inactive?.toLocaleString() ?? '—'}</strong>
                      <small className="text-muted">Unpublished sections</small>
                    </div>
                  </div>
                </div>

                {/* About Sections Table Card */}
                <div className="upzet-card table-card-container">
                  <div className="table-controls-header">
                    <div className="table-controls-left">
                      {/* Search */}
                      <div className="search-input-wrap">
                        <Search size={16} className="search-lead-icon" />
                        <input
                          type="text"
                          placeholder="Search title, content, slug, type..."
                          value={aboutSectionSearch}
                          onChange={e => {
                            setAboutSectionSearch(e.target.value);
                            setAboutSectionPage(1);
                            setAboutSectionQuery(e.target.value);
                          }}
                          className="upzet-search-box"
                        />
                        {aboutSectionSearch && (
                          <button
                            type="button"
                            className="clear-search-btn"
                            onClick={() => {
                              setAboutSectionSearch('');
                              setAboutSectionQuery('');
                              setAboutSectionPage(1);
                            }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>

                      {/* Filter by Status */}
                      <select
                        value={aboutSectionStatus}
                        onChange={e => {
                          setAboutSectionStatus(e.target.value);
                          setAboutSectionPage(1);
                        }}
                        className="upzet-select-filter"
                      >
                        <option value="">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>

                      {/* Filter by Section Type */}
                      <input
                        type="text"
                        placeholder="Filter by type..."
                        value={aboutSectionType}
                        onChange={e => {
                          setAboutSectionType(e.target.value);
                          setAboutSectionPage(1);
                        }}
                        className="upzet-search-box"
                        style={{ maxWidth: 160 }}
                      />

                      {/* Refresh Button */}
                      <button
                        type="button"
                        className="filter-refresh-btn"
                        title="Reload about sections"
                        onClick={() => setAboutSectionReload(v => v + 1)}
                      >
                        <RefreshCw size={15} className={aboutSectionLoading ? 'animate-spin' : ''} />
                      </button>
                    </div>

                    <div className="table-controls-right">
                      <button
                        type="button"
                        className="upzet-btn-primary action-create-btn"
                        onClick={() => {
                          setEditingAboutSection(null);
                          setAboutSectionSubView('create');
                          syncUrl('about-sections/create');
                        }}
                      >
                        <Plus size={16} />
                        <span>Add Section</span>
                      </button>
                    </div>
                  </div>

                  {/* Table Container */}
                  <div className="upzet-table-scroll gridjs-table-wrapper">
                    <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
                      <thead>
                        <tr>
                          <th style={{ width: '50px' }} onClick={() => handleAboutSectionSort('id')} className="cursor-pointer">
                            <div className="flex items-center gap-1">
                              <span>ID</span>
                              {renderAboutSectionSortIcon('id')}
                            </div>
                          </th>
                          <th style={{ width: '30%' }} onClick={() => handleAboutSectionSort('title')} className="cursor-pointer">
                            <div className="flex items-center gap-1">
                              <span>Section</span>
                              {renderAboutSectionSortIcon('title')}
                            </div>
                          </th>
                          <th style={{ width: '20%' }} onClick={() => handleAboutSectionSort('section_type')} className="cursor-pointer">
                            <div className="flex items-center gap-1">
                              <span>Category / Type</span>
                              {renderAboutSectionSortIcon('section_type')}
                            </div>
                          </th>
                          <th onClick={() => handleAboutSectionSort('sort_order')} className="cursor-pointer" style={{ width: '10%' }}>
                            <div className="flex items-center gap-1">
                              <span>Order</span>
                              {renderAboutSectionSortIcon('sort_order')}
                            </div>
                          </th>
                          <th onClick={() => handleAboutSectionSort('status')} className="cursor-pointer" style={{ width: '12%' }}>
                            <div className="flex items-center gap-1">
                              <span>Status</span>
                              {renderAboutSectionSortIcon('status')}
                            </div>
                          </th>
                          <th onClick={() => handleAboutSectionSort('created_at')} className="cursor-pointer" style={{ width: '14%' }}>
                            <div className="flex items-center gap-1">
                              <span>Created</span>
                              {renderAboutSectionSortIcon('created_at')}
                            </div>
                          </th>
                          <th style={{ width: '14%', textAlign: 'center' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aboutSectionLoading ? (
                          <ShimmerTable rowCount={5} />
                        ) : aboutSectionLoadError ? (
                          <tr>
                            <td colSpan={7} className="table-empty-cell text-red-500">
                              <p>{aboutSectionLoadError}</p>
                              <button
                                type="button"
                                className="upzet-btn-primary mt-2"
                                onClick={() => setAboutSectionReload(v => v + 1)}
                              >
                                Retry
                              </button>
                            </td>
                          </tr>
                        ) : !aboutSectionResult?.data?.length ? (
                          <tr>
                            <td colSpan={7} className="table-empty-cell">
                              <div className="empty-state-wrap">
                                <BookOpen size={40} className="empty-icon text-muted" />
                                <h4>No About Sections Found</h4>
                                <p className="text-muted">
                                  {aboutSectionSearch || aboutSectionStatus || aboutSectionType
                                    ? 'No sections matched your filters.'
                                    : 'Get started by creating the first about section.'}
                                </p>
                                <button
                                  type="button"
                                  className="upzet-btn-primary mt-2"
                                  onClick={() => {
                                    setAboutSectionSearch('');
                                    setAboutSectionQuery('');
                                    setAboutSectionStatus('');
                                    setAboutSectionType('');
                                    setAboutSectionPage(1);
                                  }}
                                >
                                  Clear filters
                                </button>
                              </div>
                            </td>
                          </tr>
                        ) : (
                          aboutSectionResult.data.map(item => (
                            <tr key={item.uuid} className="gridjs-table-row">
                              <td>
                                <code className="detail-code">#{encodeSecureId(item.id)}</code>
                              </td>
                              <td>
                                <div className="user-table-cell">
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.title}
                                      style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border-color)', flexShrink: 0 }}
                                    />
                                  ) : (
                                    <span className="avatar-xs" style={{ background: '#ecfdf5', color: '#059669', fontSize: 13, fontWeight: 700, flexShrink: 0 }}>
                                      <BookOpen size={16} />
                                    </span>
                                  )}
                                  <div>
                                    <strong className="user-name-title">{item.title}</strong>
                                    <small className="user-id-sub font-mono">/{item.slug}</small>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <span className="badge-pill-soft blue">{item.section_type || 'general'}</span>
                              </td>
                              <td>
                                <span className="detail-code font-semibold">{item.sort_order ?? 0}</span>
                              </td>
                              <td>
                                <span className={`status-pill ${item.status}`}>
                                  <span className={`status-dot ${item.status}`} />
                                  <span className="capitalize">{item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : ''}</span>
                                </span>
                              </td>
                              <td>
                                <span className="font-mono text-xs">{formatDate(item.created_at)}</span>
                              </td>
                              <td>
                                <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                                  <button
                                    type="button"
                                    className="action-icon-btn"
                                    title="Section Actions"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setActiveAboutSectionMenu(activeAboutSectionMenu === item.uuid ? null : item.uuid);
                                    }}
                                  >
                                    <MoreVertical size={16} />
                                  </button>

                                  {activeAboutSectionMenu === item.uuid && (
                                    <div
                                      className="upzet-dropdown"
                                      style={{
                                        position: 'absolute',
                                        right: 0,
                                        top: '100%',
                                        zIndex: 100,
                                        minWidth: '160px',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                        borderRadius: '8px',
                                        padding: '6px',
                                        background: 'var(--bg-card)',
                                        border: '1px solid var(--border-color)',
                                      }}
                                      onClick={e => e.stopPropagation()}
                                    >
                                      <button
                                        type="button"
                                        className="dropdown-menu-item"
                                        onClick={() => {
                                          setActiveAboutSectionMenu(null);
                                          setViewingAboutSection(item);
                                          setAboutSectionSubView('show');
                                          syncUrl(`about-sections/${encodeSecureId(item.id)}`);
                                        }}
                                      >
                                        <Eye size={14} />
                                        <span>View Details</span>
                                      </button>
                                      <button
                                        type="button"
                                        className="dropdown-menu-item"
                                        onClick={() => {
                                          setActiveAboutSectionMenu(null);
                                          setEditingAboutSection(item);
                                          setAboutSectionSubView('edit');
                                          syncUrl(`about-sections/edit/${encodeSecureId(item.id)}`);
                                        }}
                                      >
                                        <Pencil size={14} />
                                        <span>Edit Section</span>
                                      </button>
                                      <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />
                                      <button
                                        type="button"
                                        className="dropdown-menu-item text-danger"
                                        disabled={deletingAboutSection === item.uuid}
                                        onClick={() => {
                                          setActiveAboutSectionMenu(null);
                                          void removeAboutSection(item);
                                        }}
                                      >
                                        <TrashIcon size={14} />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* About Section Pagination Footer */}
                  <div className="gridjs-footer-pagination">
                    <div className="gridjs-results-summary">
                      Showing <strong>{aboutSectionResult?.meta.from ?? 0}</strong> to <strong>{aboutSectionResult?.meta.to ?? 0}</strong> of <strong>{aboutSectionResult?.meta.total ?? 0}</strong> results
                    </div>

                    <div className="gridjs-pagination-controls">
                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={aboutSectionPage <= 1 || aboutSectionLoading}
                        onClick={() => setAboutSectionPage(p => Math.max(1, p - 1))}
                      >
                        Previous
                      </button>

                      {(() => {
                        const lastPage = aboutSectionResult?.meta.last_page || 1;
                        const pages: number[] = [];
                        const maxButtons = 5;
                        let start = Math.max(1, aboutSectionPage - 2);
                        let end = Math.min(lastPage, start + maxButtons - 1);
                        if (end - start < maxButtons - 1) {
                          start = Math.max(1, end - maxButtons + 1);
                        }
                        for (let i = start; i <= end; i++) {
                          pages.push(i);
                        }
                        return pages.map(num => (
                          <button
                            key={num}
                            type="button"
                            className={`gridjs-page-num ${num === aboutSectionPage ? 'active' : ''}`}
                            disabled={aboutSectionLoading}
                            onClick={() => setAboutSectionPage(num)}
                          >
                            {num}
                          </button>
                        ));
                      })()}

                      <button
                        type="button"
                        className="gridjs-nav-btn"
                        disabled={!aboutSectionResult || aboutSectionPage >= (aboutSectionResult?.meta.last_page || 1) || aboutSectionLoading}
                        onClick={() => setAboutSectionPage(p => Math.min(aboutSectionResult?.meta.last_page || 1, p + 1))}
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          )}

          {/* TAB: SERVICE PRICING MANAGEMENT */}
          {currentTab === 'service-pricings' && (
            <ServicePricingManager
              syncUrl={syncUrl}
              canCreate={hasPermission(admin, 'service_pricing', 'create')}
              canEdit={hasPermission(admin, 'service_pricing', 'edit')}
              canDelete={hasPermission(admin, 'service_pricing', 'delete')}
            />
          )}

          {/* TAB: WEBSITE CONTENT MANAGEMENT */}
          {currentTab === 'website-content' && (
            contentSubView === 'create' ? (
              <ContentForm
                content={null}
                initialContentTypeId={selectedContentTypeFilter}
                onBack={() => {
                  setContentSubView('list');
                  syncUrl('website-content');
                }}
                onSaved={() => {
                  setContentSubView('list');
                  setContentReload(v => v + 1);
                  syncUrl('website-content');
                }}
              />
            ) : contentSubView === 'edit' && editingContent ? (
              <ContentForm
                content={editingContent}
                initialContentTypeId={editingContent.content_type_id}
                onBack={() => {
                  setContentSubView('list');
                  setEditingContent(null);
                  syncUrl('website-content');
                }}
                onSaved={() => {
                  setContentSubView('list');
                  setEditingContent(null);
                  setContentReload(v => v + 1);
                  syncUrl('website-content');
                }}
              />
            ) : contentSubView === 'show' && viewingContent ? (
              <ContentShowView
                content={viewingContent}
                onBack={() => {
                  setContentSubView('list');
                  setViewingContent(null);
                  syncUrl('website-content');
                }}
                onEdit={item => {
                  setViewingContent(null);
                  setEditingContent(item);
                  setContentSubView('edit');
                  syncUrl(`website-content/edit/${encodeSecureId(item.id)}`);
                }}
                onDelete={async item => {
                  const ok = await confirmDelete(
                    'Delete Content Item?',
                    `Are you sure you want to permanently delete "${item.label}"?`
                  );
                  if (!ok) return;
                  try {
                    await api(`/contents/${encodeSecureId(item.id)}`, { method: 'DELETE' });
                    void toast('Content item deleted successfully.');
                    setContentSubView('list');
                    setViewingContent(null);
                    setContentReload(v => v + 1);
                    syncUrl('website-content');
                  } catch (err) {
                    void toast(errorMessage(err), 'error');
                  }
                }}
              />
            ) : (
              <WebsiteContentManager
                reload={contentReload}
                initialTypeId={selectedContentTypeFilter}
                canCreate={hasPermission(admin, 'website_content', 'create')}
                canEdit={hasPermission(admin, 'website_content', 'edit')}
                canDelete={hasPermission(admin, 'website_content', 'delete')}
                canShow={hasPermission(admin, 'website_content', 'show')}
                onCreateClick={(typeId) => {
                  if (typeId) setSelectedContentTypeFilter(typeId);
                  setContentSubView('create');
                  syncUrl('website-content/create');
                }}
                onEditClick={(item) => {
                  setEditingContent(item);
                  setContentSubView('edit');
                  syncUrl(`website-content/edit/${encodeSecureId(item.id)}`);
                }}
                onViewClick={(item) => {
                  setViewingContent(item);
                  setContentSubView('show');
                  syncUrl(`website-content/show/${encodeSecureId(item.id)}`);
                }}
              />
            )
          )}

          {/* TAB: CONTENT TYPES MANAGEMENT */}
          {currentTab === 'content-types' && (
            contentTypeSubView === 'create' ? (
              <ContentTypeForm
                contentType={null}
                onBack={() => {
                  setContentTypeSubView('list');
                  syncUrl('content-types');
                }}
                onSaved={() => {
                  setContentTypeSubView('list');
                  setContentTypeReload(v => v + 1);
                  syncUrl('content-types');
                }}
              />
            ) : contentTypeSubView === 'edit' && editingContentType ? (
              <ContentTypeForm
                contentType={editingContentType}
                onBack={() => {
                  setContentTypeSubView('list');
                  setEditingContentType(null);
                  syncUrl('content-types');
                }}
                onSaved={() => {
                  setContentTypeSubView('list');
                  setEditingContentType(null);
                  setContentTypeReload(v => v + 1);
                  syncUrl('content-types');
                }}
              />
            ) : (
              <ContentTypeManager
                reload={contentTypeReload}
                canCreate={hasPermission(admin, 'content_types', 'create')}
                canEdit={hasPermission(admin, 'content_types', 'edit')}
                canDelete={hasPermission(admin, 'content_types', 'delete')}
                onCreateClick={() => {
                  setContentTypeSubView('create');
                  syncUrl('content-types/create');
                }}
                onEditClick={(ct) => {
                  setEditingContentType(ct);
                  setContentTypeSubView('edit');
                  syncUrl(`content-types/edit/${encodeSecureId(ct.id)}`);
                }}
                onManageContents={(ct) => {
                  setSelectedContentTypeFilter(ct.id);
                  setContentSubView('list');
                  setEditingContent(null);
                  setCurrentTab('website-content');
                  syncUrl('website-content');
                }}
              />
            )
          )}

          {/* TAB: GLOBAL SETTINGS MANAGEMENT */}
          {currentTab === 'settings' && <SettingsManager />}

          {/* SUPER ADMIN: ADMIN ACCOUNT MANAGEMENT */}
          {currentTab === 'admins' && isSuperAdmin && <AdminAccountManager />}

          {/* TAB: WEBSITE CONTACT INQUIRIES MANAGEMENT */}
          {currentTab === 'inquiries' && (
            inquirySubView === 'show' && viewingInquiry ? (
              <ContactInquiryShowView
                inquiry={viewingInquiry}
                onBack={() => {
                  setInquirySubView('list');
                  setViewingInquiry(null);
                  syncUrl('inquiries');
                }}
                onUpdated={(updated) => {
                  setViewingInquiry(updated);
                  setInquiryReload(v => v + 1);
                }}
                onDeleted={() => {
                  setInquirySubView('list');
                  setViewingInquiry(null);
                  setInquiryReload(v => v + 1);
                  syncUrl('inquiries');
                }}
              />
            ) : (
              <ContactInquiryManager
                reload={inquiryReload}
                canShow={hasPermission(admin, 'inquiries', 'show')}
                canDelete={hasPermission(admin, 'inquiries', 'delete')}
                onViewClick={(inquiry) => {
                  setViewingInquiry(inquiry);
                  setInquirySubView('show');
                  syncUrl(`inquiries/show/${encodeSecureId(inquiry.id)}`);
                }}
              />
            )
          )}

          {/* TAB: BLOG MANAGEMENT CRUD */}
          {currentTab === 'blog' && (
            blogSubView === 'create' ? (
              <BlogForm
                blog={null}
                onBack={() => {
                  setBlogSubView('list');
                  syncUrl('blog');
                }}
                onSaved={() => {
                  setBlogSubView('list');
                  setBlogReload(v => v + 1);
                  syncUrl('blog');
                }}
              />
            ) : blogSubView === 'edit' && editingBlog ? (
              <BlogForm
                blog={editingBlog}
                onBack={() => {
                  setBlogSubView('list');
                  setEditingBlog(null);
                  syncUrl('blog');
                }}
                onSaved={() => {
                  setBlogSubView('list');
                  setEditingBlog(null);
                  setBlogReload(v => v + 1);
                  syncUrl('blog');
                }}
              />
            ) : blogSubView === 'show' && viewingBlog ? (
              <BlogShowView
                blog={viewingBlog}
                onBack={() => {
                  setBlogSubView('list');
                  setViewingBlog(null);
                  syncUrl('blog');
                }}
                onEdit={(b) => {
                  setEditingBlog(b);
                  setBlogSubView('edit');
                  syncUrl(`blog/edit/${encodeSecureId(b.id)}`);
                }}
                onDelete={() => {
                  setBlogSubView('list');
                  setViewingBlog(null);
                  setBlogReload(v => v + 1);
                  syncUrl('blog');
                }}
              />
            ) : (
              <BlogManager
                reload={blogReload}
                canCreate={hasPermission(admin, 'blog', 'create')}
                canEdit={hasPermission(admin, 'blog', 'edit')}
                canDelete={hasPermission(admin, 'blog', 'delete')}
                canShow={hasPermission(admin, 'blog', 'show')}
                onCreateClick={() => {
                  setEditingBlog(null);
                  setBlogSubView('create');
                  syncUrl('blog/create');
                }}
                onEditClick={(b) => {
                  setEditingBlog(b);
                  setBlogSubView('edit');
                  syncUrl(`blog/edit/${encodeSecureId(b.id)}`);
                }}
                onViewClick={(b) => {
                  setViewingBlog(b);
                  setBlogSubView('show');
                  syncUrl(`blog/show/${encodeSecureId(b.id)}`);
                }}
              />
            )
          )}

          {/* TAB: LEGAL PAGES MANAGEMENT CRUD */}
          {currentTab === 'legal' && (
            legalSubView === 'create' ? (
              <LegalPageForm
                legalPage={null}
                onBack={() => {
                  setLegalSubView('list');
                  syncUrl('legal');
                }}
                onSaved={() => {
                  setLegalSubView('list');
                  setLegalReload(v => v + 1);
                  syncUrl('legal');
                }}
              />
            ) : legalSubView === 'edit' && editingLegalPage ? (
              <LegalPageForm
                legalPage={editingLegalPage}
                onBack={() => {
                  setLegalSubView('list');
                  setEditingLegalPage(null);
                  syncUrl('legal');
                }}
                onSaved={() => {
                  setLegalSubView('list');
                  setEditingLegalPage(null);
                  setLegalReload(v => v + 1);
                  syncUrl('legal');
                }}
              />
            ) : legalSubView === 'show' && viewingLegalPage ? (
              <LegalPageShowView
                legalPage={viewingLegalPage}
                onBack={() => {
                  setLegalSubView('list');
                  setViewingLegalPage(null);
                  syncUrl('legal');
                }}
                onEdit={(p) => {
                  setEditingLegalPage(p);
                  setLegalSubView('edit');
                  syncUrl(`legal/edit/${encodeSecureId(p.id)}`);
                }}
                onDelete={() => {
                  setLegalSubView('list');
                  setViewingLegalPage(null);
                  setLegalReload(v => v + 1);
                  syncUrl('legal');
                }}
              />
            ) : (
              <LegalPageManager
                reload={legalReload}
                canCreate={hasPermission(admin, 'legal', 'create')}
                canEdit={hasPermission(admin, 'legal', 'edit')}
                canDelete={hasPermission(admin, 'legal', 'delete')}
                canShow={hasPermission(admin, 'legal', 'show')}
                onCreateClick={() => {
                  setEditingLegalPage(null);
                  setLegalSubView('create');
                  syncUrl('legal/create');
                }}
                onEditClick={(p) => {
                  setEditingLegalPage(p);
                  setLegalSubView('edit');
                  syncUrl(`legal/edit/${encodeSecureId(p.id)}`);
                }}
                onViewClick={(p) => {
                  setViewingLegalPage(p);
                  setLegalSubView('show');
                  syncUrl(`legal/show/${encodeSecureId(p.id)}`);
                }}
              />
            )
          )}

          {/* TAB: FAQS */}
          {currentTab === 'faqs' && isSuperAdmin && (
            faqSubView === 'create' ? (
              <FaqForm
                faq={null}
                onSaved={() => {
                  setFaqSubView('list');
                  setFaqReload((r) => r + 1);
                  syncUrl('faqs');
                }}
                onBack={() => {
                  setFaqSubView('list');
                  syncUrl('faqs');
                }}
              />
            ) : faqSubView === 'edit' && editingFaq ? (
              <FaqForm
                faq={editingFaq}
                onSaved={() => {
                  setFaqSubView('list');
                  setEditingFaq(null);
                  setFaqReload((r) => r + 1);
                  syncUrl('faqs');
                }}
                onBack={() => {
                  setFaqSubView('list');
                  setEditingFaq(null);
                  syncUrl('faqs');
                }}
              />
            ) : faqSubView === 'show' && viewingFaq ? (
              <FaqShowView
                faq={viewingFaq}
                onBack={() => {
                  setFaqSubView('list');
                  setViewingFaq(null);
                  syncUrl('faqs');
                }}
                onEdit={(f) => {
                  setEditingFaq(f);
                  setFaqSubView('edit');
                  syncUrl(`faqs/edit/${encodeSecureId(f.id)}`);
                }}
                onDelete={() => {
                  setFaqSubView('list');
                  setViewingFaq(null);
                  setFaqReload((r) => r + 1);
                  syncUrl('faqs');
                }}
              />
            ) : (
              <FaqManager
                reload={faqReload}
                onCreateClick={() => {
                  setEditingFaq(null);
                  setFaqSubView('create');
                  syncUrl('faqs/create');
                }}
                onEditClick={(f) => {
                  setEditingFaq(f);
                  setFaqSubView('edit');
                  syncUrl(`faqs/edit/${encodeSecureId(f.id)}`);
                }}
                onViewClick={(f) => {
                  setViewingFaq(f);
                  setFaqSubView('show');
                  syncUrl(`faqs/show/${encodeSecureId(f.id)}`);
                }}
              />
            )
          )}

          {/* TAB: SEND MESSAGES / BROADCAST - Hidden for Super Admin as per Task 4 */}
          {currentTab === 'send-messages' && !isSuperAdmin && (
            <MessageCenter canSend={hasPermission(admin, 'send_messages', 'create')} />
          )}

          {/* TAB: API DOCUMENTATION */}
          {currentTab === 'api-documentation' && (
            <ApiDocumentationView
              apiDocs={apiDocs}
              loading={loadingDocs}
              admin={admin}
            />
          )}
            </>
          )}
        </main>
          );
        })()}
      </div>

    </div>
  );
}
