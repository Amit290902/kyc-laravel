'use client';

import { useState, useEffect, useRef, type ChangeEvent } from 'react';
import {
  Settings,
  RefreshCw,
  Globe,
  Mail,
  ShieldCheck,
  Share2,
  UploadCloud,
  Trash2,
  Image as ImageIcon,
  CheckCircle2,
  Sparkles,
  Info,
  ExternalLink,
  FileCheck2,
  FileText,
  Copy,
  Check,
  RotateCcw,
  CreditCard,
  QrCode,
  Building2,
  Landmark,
  SlidersHorizontal,
  Clock,
  AlertTriangle,
  Calendar,
  Play,
  Send,
  Bell,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { Setting } from '@/lib/types';

interface BrandingImageState {
  file: File | null;
  previewUrl: string | null;
  removed: boolean;
  base64?: string | null;
}

const DEFAULT_MITC_AGREEMENT = `MOST IMPORTANT TERMS AND CONDITIONS (MITC) AGREEMENT

This Most Important Terms and Conditions (MITC) Agreement is entered into on {agreement_date} between Worth Market Research (SEBI Registered Research Analyst, Registration No: INH000012345) and the Client whose statutory particulars are set forth below:

=========================================================
1. CLIENT STATUTORY PARTICULARS:
=========================================================
• Full Legal Name       : {user_name}
• Father's Name         : {fathers_name}
• Date of Birth         : {dob}
• PAN Card Number       : {pan_number}
• Registered Mobile     : {mobile}
• Registered Email      : {email}
• Residential Address   : {address}

=========================================================
2. STATUTORY NATURE OF RESEARCH ADVISORY SERVICES:
=========================================================
Worth Market Research provides independent research recommendations in equity cash and derivative segments in strict compliance with the SEBI (Research Analysts) Regulations, 2014. Worth Market Research does NOT offer any portfolio management services (PMS), trade execution, fund management, or guaranteed returns schemes.

=========================================================
3. NON-DISCRETIONARY EXECUTION POLICY:
=========================================================
All investment decisions and trade executions are strictly at the sole discretion and independent judgement of the client. Worth Market Research and its team do not manage client trading accounts, passwords, demat credentials, or funds under any circumstances.

=========================================================
4. RISK DISCLOSURE & MARKET VOLATILITY:
=========================================================
Securities investments and derivative trading are subject to market risks, including substantial risk of capital loss. Past performance of any recommendation is not indicative of future returns. The client acknowledges having read all relevant disclosure documents carefully.

=========================================================
5. GRIEVANCE REDRESSAL MECHANISM:
=========================================================
In case of any query, dispute, or complaint, the client may write directly to our compliance desk at compliance@kyc-portal.local or lodge grievances on the SEBI SCORES portal at scores.gov.in.

=========================================================
6. CLIENT STATUTORY DECLARATION & CONSENT:
=========================================================
The client confirms having read, understood, and agreed to all clauses, statutory terms, and risk disclosures contained in this MITC Agreement.

Client Specimen Signature:
{signature}

Executed on: {agreement_date}`;

const MITC_DYNAMIC_VARIABLES = [
  { tag: '{user_name}', label: 'User / Client Name', desc: 'Full legal name as declared on PAN' },
  { tag: '{fathers_name}', label: "Father's Name", desc: "Applicant's father's legal name" },
  { tag: '{dob}', label: 'Date of Birth', desc: 'Date of birth (DD-MM-YYYY)' },
  { tag: '{pan_number}', label: 'PAN Number', desc: '10-character uppercase PAN card' },
  { tag: '{mobile}', label: 'Mobile Number', desc: '10-digit registered mobile number' },
  { tag: '{email}', label: 'Email Address', desc: 'Registered client email address' },
  { tag: '{address}', label: 'Residential Address', desc: 'Declared residential street address' },
  { tag: '{signature}', label: 'Client Signature', desc: 'Uploaded specimen signature image' },
  { tag: '{agreement_date}', label: 'Agreement Date', desc: 'Date of submission (e.g. 09 Oct 2026)' },
];

const DEFAULT_DISCLAIMER_CONTENT = `"Investment in securities market are subject to market risks. Read all the related documents carefully before investing."
Registration granted by SEBI, membership of BASL and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors.
KINDLY NOTE Worth Market Research DO NOT PROVIDE ANY PROFIT SHARING SERVICES, GUARANTEED SERVICE AND SERVICES WHICH ARE NOT MENTIONED IN OUR WEBSITE, IF ANY PERSON TRY TO SELL SUCH TYPE OF PRODUCT KINDLY CALL ON +91 1234567890

स्टॉक और कमोडिटी मार्केट में निवेश / ट्रेडिंग बाजार के जोखिम के अधीन हैं कृपया ध्यान दें ! Worth Market Research ऐसी कोई सर्विस उपलब्ध नहीं कराती हैं जो हमारी वेबसाइट पर उपलब्ध नहीं हैं जैसे -, गारंटी प्रॉफिट सर्विस, प्रॉफिट और लॉस शेयरिंग सर्विस, पोर्टफोलियो मैनेजमेंट सर्विस अथवा डीमैट ट्रेडिंग सर्विस, यदि कोई व्यक्ति ऐसी कोई सर्विस आपको उपलब्ध कराने का वादा करता हैं हैं तो आप हमें हमारे आधिकारिक नंबर पर कॉल करें अथवा आप हमें support@kyc-portal.local ईमेल आईडी पर मेल करके इस बारे में जानकारी दे सकते है

Note* If you subscribed any services with us, it means you took it from your wish, we are not force you to do the same and also you read all term and condition & disclaimers of Worth Market Research and agree as well. नोट *यदि आपने हमारे साथ किसी भी सेवा की सदस्यता ली है, तो इसका मतलब है कि आपने इसे अपनी इच्छा से लिया है, हम आपको ऐसा करने के लिए बाध्य नहीं कर रहे हैं और साथ ही आप Worth Market Research के सभी टर्म एंड कंडीशन और अस्वीकरणों को पढ़ते हैं और साथ ही सहमत हैं।

Note - Our registered communication details are available on our official website and Email Id is support@kyc-portal.local please do not entertain any unauthorized number or email id even if they try to represent as Worth Market Research.`;

const DEFAULT_WELCOME_MAIL_SUBJECT = 'Welcome to {company_name} - Your Client Account Details';

const DEFAULT_WELCOME_MAIL_CONTENT = `WELCOME MAIL

Greetings for the day!!!!

Dear Client {client_name},

{owner_name} Proprietor of {company_name} is a SEBI (Securities and Exchange Boards of India) registered Research Analyst having registration number: {sebi_reg_number} offering research services.

You are receiving this mail as you have subscribed to our research services.

I request you to kindly go through this Welcome mail and visit our website {website_url} and if you have any query feel free to reach out us at {contact_email}.

Important Notes:
• I do not offer any refund on our services.
• You need to do the KYC before proceeding ahead with the service.
• I do not provide profit guaranteed or committed returns. In case any person is trying to sell you such services do inform us at {contact_phone}. Also, we do not sell any profit-sharing services.
• I do not engage in Managing of fund, Portfolio management or Investment Advisory services.
• Investment in securities market is subject to risk, trade carefully with proper Stop Loss; you may loss more than your actual Investment.
• Please pay our service charges only in the bank account mentioned on our website. If anyone ask for payment in personal bank account, kindly inform us at {contact_phone}.

Disclaimer
• Investments in securities market are subject to market risks. Read all the related documents carefully before investing.
• Registration granted by SEBI, Enlistment as RA with Exchange, and certification from NISM do not guarantees the performance of the intermediary or provide any assurance of returns to investors.
• I do not recommend any stock broker to the clients.
• I do not operate any trading or Demat account of any client.
• I do not offer any distribution or execution services.
• I do not share any information of our client with any third-party vendors and companies nor do we store details of customer debit and credit cards in our database.
• All the research recommendations are based on proper technical and fundamental analysis.
• Any profits or losses resulting from our recommendations are solely the responsibility of the client. {owner_name} Proprietor of {company_name} shall not be liable for any trade losses incurred based on the research provided, and clients have no right to claim compensation for any losses under any circumstances.

Our scope of work is restricted to offering the trading/research recommendations.

Investment in securities is subject to market risk, though sufficient research, attempts are made for predicting markets, but there is no surety of return or accuracy of any kind is guaranteed. Clients are recommended to consider all the research recommendation as just an opinion and make investment decision on their own. In case of any query feel free to contact us. {contact_phone}.

Regards,
{owner_name} Proprietor of {company_name}
Sebi Registered Research Analyst
Reg. No. {sebi_reg_number}`;

const WELCOME_MAIL_DYNAMIC_VARIABLES = [
  { tag: '{owner_name}', label: 'Owner Name' },
  { tag: '{company_name}', label: 'Company Name' },
  { tag: '{client_name}', label: 'Client Name' },
  { tag: '{website_url}', label: 'Website URL' },
  { tag: '{contact_phone}', label: 'Contact Phone' },
  { tag: '{contact_email}', label: 'Contact Email' },
  { tag: '{sebi_reg_number}', label: 'SEBI Reg. No.' },
];

export default function SettingsManager() {
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'general' | 'contact' | 'regulatory' | 'social' | 'mitc_agreement' | 'payment_config' | 'disclaimer_content' | 'welcome_mail' | 'logic' | 'gst_number' | 'invoice'>('welcome_mail');
  const [copiedTag, setCopiedTag] = useState<string | null>(null);

  // Service Expiry Alert Trigger States
  const [triggeringAlerts, setTriggeringAlerts] = useState(false);
  const [forceTrigger, setForceTrigger] = useState(true);
  const [triggerResult, setTriggerResult] = useState<any>(null);
  const [copiedCronUrl, setCopiedCronUrl] = useState(false);

  const agreementTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Individual file upload states for branding & payment QR
  const [siteLogoState, setSiteLogoState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [adminLogoState, setAdminLogoState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [regularAdminLogoState, setRegularAdminLogoState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [siteFaviconState, setSiteFaviconState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [adminFaviconState, setAdminFaviconState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [regularAdminFaviconState, setRegularAdminFaviconState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [siteLoaderState, setSiteLoaderState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [paymentQrState, setPaymentQrState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });
  const [invoiceSignatureState, setInvoiceSignatureState] = useState<BrandingImageState>({ file: null, previewUrl: null, removed: false });

  const siteLogoInputRef = useRef<HTMLInputElement>(null);
  const adminLogoInputRef = useRef<HTMLInputElement>(null);
  const regularAdminLogoInputRef = useRef<HTMLInputElement>(null);
  const siteFaviconInputRef = useRef<HTMLInputElement>(null);
  const adminFaviconInputRef = useRef<HTMLInputElement>(null);
  const regularAdminFaviconInputRef = useRef<HTMLInputElement>(null);
  const siteLoaderInputRef = useRef<HTMLInputElement>(null);
  const paymentQrInputRef = useRef<HTMLInputElement>(null);
  const invoiceSignatureInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);
    try {
      const res = await api<{
        data: {
          settings?: Setting[];
          map?: Record<string, string>;
        } | Setting[];
      }>('/settings');

      let map: Record<string, string> = {};
      if (Array.isArray(res.data)) {
        res.data.forEach(s => {
          map[s.key] = s.value ?? '';
        });
      } else if (res.data && typeof res.data === 'object') {
        if (res.data.map) {
          map = { ...res.data.map };
        } else if (Array.isArray(res.data.settings)) {
          res.data.settings.forEach(s => {
            map[s.key] = s.value ?? '';
          });
        }
      }

      setSettings(map);

      // Reset file states on fresh load and point to live branding-asset route with timestamp cachebusting
      const now = Date.now();
      setSiteLogoState({ file: null, previewUrl: `/branding-asset/site_logo?v=${now}`, removed: false });
      setAdminLogoState({ file: null, previewUrl: `/branding-asset/admin_logo?v=${now}`, removed: false });
      setRegularAdminLogoState({ file: null, previewUrl: `/branding-asset/regular_admin_logo?v=${now}`, removed: false });
      setSiteFaviconState({ file: null, previewUrl: `/branding-asset/site_favicon?v=${now}`, removed: false });
      setAdminFaviconState({ file: null, previewUrl: `/branding-asset/admin_favicon?v=${now}`, removed: false });
      setRegularAdminFaviconState({ file: null, previewUrl: `/branding-asset/regular_admin_favicon?v=${now}`, removed: false });
      setSiteLoaderState({ file: null, previewUrl: `/branding-asset/site_loader?v=${now}`, removed: false });
      setPaymentQrState({ file: null, previewUrl: `/branding-asset/payment_qr?v=${now}`, removed: false });
      setInvoiceSignatureState({
        file: null,
        previewUrl: map.invoice_signature ? `${map.invoice_signature}?v=${now}` : null,
        removed: false,
      });
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(key: string, value: string) {
    setSettings(prev => ({ ...prev, [key]: value }));
  }

  function handleFileSelect(
    e: ChangeEvent<HTMLInputElement>,
    setter: React.Dispatch<React.SetStateAction<BrandingImageState>>,
    isPaymentQr = false
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (isPaymentQr) {
      const allowedExts = ['png', 'jpg', 'jpeg'];
      const fileExt = file.name.split('.').pop()?.toLowerCase() || '';
      const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg'];
      const isMimeValid = !file.type || allowedTypes.includes(file.type);
      const isExtValid = allowedExts.includes(fileExt);

      if (!isExtValid || !isMimeValid) {
        if (e.target) e.target.value = '';
        void toast('Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.', 'error');
        return;
      }
    }

    if (file.size > 5 * 1024 * 1024) {
      if (e.target) e.target.value = '';
      void toast('Image file size must be less than 5 MB.', 'error');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setter({
      file,
      previewUrl: objectUrl,
      removed: false,
      base64: null,
    });

    // Generate base64 backup so uploads succeed even if server multipart/$_FILES fails
    try {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const b64 = ev.target?.result as string;
        if (b64) {
          setter(prev => ({ ...prev, base64: b64 }));
        }
      };
      reader.readAsDataURL(file);
    } catch {
      // Non-fatal
    }
  }

  function handleRemoveImage(
    setter: React.Dispatch<React.SetStateAction<BrandingImageState>>,
    inputRef: React.RefObject<HTMLInputElement | null>
  ) {
    if (inputRef.current) inputRef.current.value = '';
    setter({
      file: null,
      previewUrl: null,
      removed: true,
      base64: null,
    });
  }

  function copyVariableTag(tag: string) {
    void navigator.clipboard.writeText(tag);
    setCopiedTag(tag);
    void toast(`Copied ${tag} to clipboard!`);
    setTimeout(() => setCopiedTag(null), 2000);
  }

  function insertVariableTag(tag: string) {
    const textarea = agreementTextareaRef.current;
    if (!textarea) {
      copyVariableTag(tag);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentVal = settings.mitc_agreement_template ?? DEFAULT_MITC_AGREEMENT;
    const newVal = currentVal.substring(0, start) + tag + currentVal.substring(end);
    handleChange('mitc_agreement_template', newVal);
    void toast(`Inserted ${tag} at cursor!`);
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + tag.length, start + tag.length);
    }, 50);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const formData = new FormData();

      // 1. Text settings (exclude branding keys so text payloads never conflict with image uploads)
      const brandingKeySet = new Set(['site_logo', 'admin_logo', 'regular_admin_logo', 'sub_admin_logo', 'site_favicon', 'admin_favicon', 'regular_admin_favicon', 'sub_admin_favicon', 'site_loader', 'payment_qr', 'favicon', 'logo']);
      Object.entries(settings).forEach(([k, v]) => {
        if (!brandingKeySet.has(k)) {
          formData.append(`settings[${k}]`, v ?? '');
        }
      });

      // 2. Branding image files & base64 backups
      if (siteLogoState.file) {
        formData.append('site_logo', siteLogoState.file);
        if (siteLogoState.base64) formData.append('site_logo_base64', siteLogoState.base64);
      }
      if (adminLogoState.file) {
        formData.append('admin_logo', adminLogoState.file);
        if (adminLogoState.base64) formData.append('admin_logo_base64', adminLogoState.base64);
      }
      if (regularAdminLogoState.file) {
        formData.append('regular_admin_logo', regularAdminLogoState.file);
        if (regularAdminLogoState.base64) formData.append('regular_admin_logo_base64', regularAdminLogoState.base64);
      }
      if (siteFaviconState.file) {
        formData.append('site_favicon', siteFaviconState.file);
        if (siteFaviconState.base64) formData.append('site_favicon_base64', siteFaviconState.base64);
      }
      if (adminFaviconState.file) {
        formData.append('admin_favicon', adminFaviconState.file);
        if (adminFaviconState.base64) formData.append('admin_favicon_base64', adminFaviconState.base64);
      }
      if (regularAdminFaviconState.file) {
        formData.append('regular_admin_favicon', regularAdminFaviconState.file);
        if (regularAdminFaviconState.base64) formData.append('regular_admin_favicon_base64', regularAdminFaviconState.base64);
      }
      if (siteLoaderState.file) {
        formData.append('site_loader', siteLoaderState.file);
        if (siteLoaderState.base64) formData.append('site_loader_base64', siteLoaderState.base64);
      }
      if (paymentQrState.file) {
        formData.append('payment_qr', paymentQrState.file);
        if (paymentQrState.base64) formData.append('payment_qr_base64', paymentQrState.base64);
      }
      if (invoiceSignatureState.file) {
        formData.append('invoice_signature', invoiceSignatureState.file);
        if (invoiceSignatureState.base64) formData.append('invoice_signature_base64', invoiceSignatureState.base64);
      }

      // 3. Branding image removals
      if (siteLogoState.removed) formData.append('remove_site_logo', '1');
      if (adminLogoState.removed) formData.append('remove_admin_logo', '1');
      if (regularAdminLogoState.removed) formData.append('remove_regular_admin_logo', '1');
      if (siteFaviconState.removed) formData.append('remove_site_favicon', '1');
      if (adminFaviconState.removed) formData.append('remove_admin_favicon', '1');
      if (regularAdminFaviconState.removed) formData.append('remove_regular_admin_favicon', '1');
      if (siteLoaderState.removed) formData.append('remove_site_loader', '1');
      if (paymentQrState.removed) formData.append('remove_payment_qr', '1');
      if (invoiceSignatureState.removed) formData.append('remove_invoice_signature', '1');

      const res = await api<{
        success: boolean;
        data?: { map?: Record<string, string> };
        message?: string;
      }>('/settings', {
        method: 'POST',
        body: formData,
      });

      void toast(res.message || 'Settings and branding assets saved successfully!');

      // Notify parent / window about branding change for real-time reflection
      if (res.data?.map) {
        window.dispatchEvent(new CustomEvent('branding-updated', { detail: res.data.map }));
      }

      await loadSettings();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleTriggerExpiryAlerts() {
    setTriggeringAlerts(true);
    setTriggerResult(null);
    try {
      const res = await api<{
        success: boolean;
        message: string;
        data: any;
      }>('/settings/trigger-expiry-alerts', {
        method: 'POST',
        body: JSON.stringify({ force: forceTrigger }),
      });
      setTriggerResult(res.data);
      void toast(res.message || 'Service expiry alerts engine executed successfully.');
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setTriggeringAlerts(false);
    }
  }

  function copyCronEndpoint() {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const cronUrl = `${origin}/api/cron/services-expiry-alerts`;
    if (navigator?.clipboard) {
      void navigator.clipboard.writeText(cronUrl);
      setCopiedCronUrl(true);
      void toast('Cron URL copied to clipboard.');
      setTimeout(() => setCopiedCronUrl(false), 2500);
    }
  }

  return (
    <div className="upzet-users-view">
      {/* 1. TOP HEADER CARD */}
      <div className="upzet-card gridjs-table-card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-header-flex">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Settings size={22} className="text-teal-600" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Global Settings & Branding</h2>
            </div>
            <p className="card-subtitle" style={{ marginTop: '4px' }}>
              Manage website and admin panel logos, favicons, preloader icons, brand metadata, and company information.
            </p>
          </div>

          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void loadSettings()}
              disabled={loading || saving}
              title="Reload settings"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Reload</span>
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => void handleSave()}
              disabled={loading || saving}
            >
              <span>{saving ? 'Saving Changes…' : 'Save All Settings'}</span>
            </button>
          </div>
        </div>

        {/* 2. SUB-TABS NAVIGATION */}
        <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border-color)', padding: '0 28px 12px 28px', marginTop: '16px', overflowX: 'auto' }}>
          {[
            { id: 'welcome_mail', label: 'Welcome Mail', icon: Mail },
            { id: 'mitc_agreement', label: 'MITC Agreement', icon: FileCheck2 },
            { id: 'general', label: 'General & Branding', icon: Globe },
            { id: 'contact', label: 'Company Info', icon: Mail },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: isActive ? 'var(--sidebar-active)' : 'transparent',
                  color: isActive ? '#ffffff' : 'var(--text-muted)',
                  border: '1px solid',
                  borderColor: isActive ? 'var(--sidebar-active)' : 'var(--border-color)',
                  transition: 'all 0.15s ease',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. SETTINGS CONTENT CARD */}
      {loading ? (
        <div className="upzet-card" style={{ padding: '48px', textAlign: 'center' }}>
          <RefreshCw size={26} className="rotating" style={{ margin: '0 auto 12px', color: 'var(--accent-blue)' }} />
          <p className="text-muted">Loading settings and branding assets…</p>
        </div>
      ) : (
        <div className="upzet-card" style={{ padding: '28px' }}>
          {/* TAB 1: GENERAL & BRANDING */}
          {activeTab === 'general' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* SECTION A: Brand Metadata */}
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Globe size={18} className="text-teal-600" />
                  <span>Brand Identity</span>
                </h3>
                <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: '16px' }}>
                  Core brand name and slogans shown in title bars, headers, and meta tags.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Site Brand Name
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="Worth Market Research"
                      value={settings['site_name'] ?? ''}
                      onChange={e => handleChange('site_name', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Brand Tagline
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="SEBI-Registered Market Intelligence"
                      value={settings['company_tagline'] || settings['site_tagline'] || ''}
                      onChange={e => {
                        handleChange('company_tagline', e.target.value);
                        handleChange('site_tagline', e.target.value);
                      }}
                    />
                  </div>

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Copyright Notice
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="© 2026 Worth Market Research. All rights reserved. SEBI Registered Research Analyst."
                      value={settings['copyright_text'] ?? ''}
                      onChange={e => handleChange('copyright_text', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

              {/* SECTION B: LOGOS UPLOAD (Website Logo & Admin Panel Logo) */}
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ImageIcon size={18} className="text-teal-600" />
                  <span>Logos & Brand Graphics</span>
                </h3>
                <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: '16px' }}>
                  Upload high-resolution logos for the public website and admin portal. Supports PNG, WebP, SVG, and JPG (Max 5 MB).
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
                  {/* 1. Website Main Logo */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Website Main Logo</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Used in website top navigation header, footer, and mobile navbar.
                      </small>
                    </div>

                    {/* Preview box */}
                    <div
                      style={{
                        height: '90px',
                        borderRadius: '8px',
                        border: '1px dashed var(--border-color)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={siteLogoState.previewUrl || '/kycportal-logo-transparent.webp'}
                        alt="Website Logo Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/kycportal-logo-transparent.webp';
                          }
                        }}
                        style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {siteLogoState.file ? `Selected: ${siteLogoState.file.name}` : siteLogoState.previewUrl ? '' : 'Default brand logo'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={siteLogoInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setSiteLogoState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => siteLogoInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {siteLogoState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(siteLogoState.file || siteLogoState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setSiteLogoState, siteLogoInputRef)}
                            title="Reset to default logo"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 2. Admin Panel Logo */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Admin Panel Logo</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Rendered on the dark admin sidebar, top header, and login screen.
                      </small>
                    </div>

                    {/* Dark Preview box for white logo */}
                    <div
                      style={{
                        height: '90px',
                        borderRadius: '8px',
                        border: '1px dashed #334155',
                        background: '#141f2d',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px',
                        overflow: 'hidden',
                      }}
                    >
                      <img
                        src={adminLogoState.previewUrl || '/admin-logo-white.png'}
                        alt="Admin Logo Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/admin-logo-white.png';
                          }
                        }}
                        style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {adminLogoState.file ? `Selected: ${adminLogoState.file.name}` : adminLogoState.previewUrl ? '' : 'Default admin logo'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={adminLogoInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setAdminLogoState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => adminLogoInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {adminLogoState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(adminLogoState.file || adminLogoState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setAdminLogoState, adminLogoInputRef)}
                            title="Reset to default admin logo"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 3. Regular / Sub-Admin Panel Logo */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Regular Admin Panel Logo</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Rendered on the regular admin sidebar badge (XqRkPmVzNt) and login screen.
                      </small>
                    </div>

                    {/* Circular badge preview container matching the panel's actual design */}
                    <div
                      style={{
                        height: '90px',
                        borderRadius: '8px',
                        border: '1px dashed #334155',
                        background: '#1A2D3D',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '50%',
                          background: '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                          padding: '6px',
                        }}
                      >
                        <img
                          src={regularAdminLogoState.previewUrl || '/admin-logo-white.png'}
                          alt="Regular Admin Logo Preview"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.dataset.fallback) {
                              target.dataset.fallback = '1';
                              target.src = '/admin-logo-white.png';
                            }
                          }}
                          style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {regularAdminLogoState.file ? `Selected: ${regularAdminLogoState.file.name}` : regularAdminLogoState.previewUrl ? '' : 'Default logo'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={regularAdminLogoInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setRegularAdminLogoState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => regularAdminLogoInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {regularAdminLogoState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(regularAdminLogoState.file || regularAdminLogoState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setRegularAdminLogoState, regularAdminLogoInputRef)}
                            title="Reset to default logo"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '4px 0' }} />

              {/* SECTION C: FAVICONS & LOADER */}
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Sparkles size={18} className="text-teal-600" />
                  <span>Favicons & Preloader Icons</span>
                </h3>
                <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: '16px' }}>
                  Browser tab icons and animated page loading indicator marks.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
                  {/* 1. Website Favicon */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Website Favicon</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Browser tab icon for public visitors (.ico, .png, .svg).
                      </small>
                    </div>

                    <div
                      style={{
                        height: '70px',
                        borderRadius: '8px',
                        border: '1px dashed var(--border-color)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={siteFaviconState.previewUrl || '/favicon.ico'}
                        alt="Website Favicon Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/favicon.ico';
                          }
                        }}
                        style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {siteFaviconState.file ? 'Selected' : siteFaviconState.previewUrl ? '' : 'Default'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={siteFaviconInputRef}
                          type="file"
                          accept=".ico,.png,.svg,.webp,.jpg,.jpeg,image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml,image/webp,image/jpeg"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setSiteFaviconState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => siteFaviconInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {siteFaviconState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(siteFaviconState.file || siteFaviconState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setSiteFaviconState, siteFaviconInputRef)}
                            title="Reset favicon"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 2. Admin Panel Favicon */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Admin Panel Favicon</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Browser tab icon for the admin dashboard portal.
                      </small>
                    </div>

                    <div
                      style={{
                        height: '70px',
                        borderRadius: '8px',
                        border: '1px dashed var(--border-color)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={adminFaviconState.previewUrl || '/favicon.ico'}
                        alt="Admin Favicon Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/favicon.ico';
                          }
                        }}
                        style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {adminFaviconState.file ? 'Selected' : adminFaviconState.previewUrl ? '' : 'Default'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={adminFaviconInputRef}
                          type="file"
                          accept=".ico,.png,.svg,.webp,.jpg,.jpeg,image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml,image/webp,image/jpeg"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setAdminFaviconState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => adminFaviconInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {adminFaviconState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(adminFaviconState.file || adminFaviconState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setAdminFaviconState, adminFaviconInputRef)}
                            title="Reset favicon"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 3. Regular Admin Panel Favicon */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Regular Admin Favicon</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Browser tab icon for the regular admin panel (/XqRkPmVzNt).
                      </small>
                    </div>

                    <div
                      style={{
                        height: '70px',
                        borderRadius: '8px',
                        border: '1px dashed var(--border-color)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={regularAdminFaviconState.previewUrl || '/favicon.ico'}
                        alt="Regular Admin Favicon Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/favicon.ico';
                          }
                        }}
                        style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {regularAdminFaviconState.file ? 'Selected' : regularAdminFaviconState.previewUrl ? '' : 'Default'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={regularAdminFaviconInputRef}
                          type="file"
                          accept=".ico,.png,.svg,.webp,.jpg,.jpeg,image/x-icon,image/vnd.microsoft.icon,image/png,image/svg+xml,image/webp,image/jpeg"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setRegularAdminFaviconState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => regularAdminFaviconInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {regularAdminFaviconState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(regularAdminFaviconState.file || regularAdminFaviconState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setRegularAdminFaviconState, regularAdminFaviconInputRef)}
                            title="Reset favicon"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* 4. Loader Image */}
                  <div
                    style={{
                      border: '1px solid var(--border-color)',
                      borderRadius: '10px',
                      padding: '18px',
                      background: 'var(--bg-app)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: '13.5px', display: 'block' }}>Preloader & Loader Icon</strong>
                      <small className="text-muted" style={{ fontSize: '11.5px' }}>
                        Animated brand mark shown in page preloader and loader orbits.
                      </small>
                    </div>

                    <div
                      style={{
                        height: '70px',
                        borderRadius: '8px',
                        border: '1px dashed var(--border-color)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={siteLoaderState.previewUrl || '/loader-logo-mark.png'}
                        alt="Loader Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/loader-logo-mark.png';
                          }
                        }}
                        style={{ width: '48px', height: '48px', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {siteLoaderState.file ? 'Selected' : siteLoaderState.previewUrl ? '' : 'Default mark'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={siteLoaderInputRef}
                          type="file"
                          accept="image/png,image/webp,image/svg+xml,image/gif"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setSiteLoaderState)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => siteLoaderInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {siteLoaderState.previewUrl ? 'Replace' : 'Upload'}
                        </button>
                        {(siteLoaderState.file || siteLoaderState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setSiteLoaderState, siteLoaderInputRef)}
                            title="Reset loader mark"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CONTACT & OFFICE */}
          {activeTab === 'contact' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Primary Contact Email
                  </label>
                  <input
                    type="email"
                    className="upzet-input"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="support@kyc-portal.local"
                    value={settings['company_email'] || settings['contact_email'] || ''}
                    onChange={e => {
                      handleChange('company_email', e.target.value);
                      handleChange('contact_email', e.target.value);
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Primary Contact Phone / WhatsApp
                  </label>
                  <input
                    type="text"
                    className="upzet-input"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="+91 1234567890"
                    value={settings['company_phone'] || settings['contact_phone'] || ''}
                    onChange={e => {
                      handleChange('company_phone', e.target.value);
                      handleChange('contact_phone', e.target.value);
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  Registered Office Address
                </label>
                <textarea
                  rows={3}
                  className="upzet-input"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                  placeholder="Enter full registered office address"
                  value={settings['company_address'] || settings['office_address'] || ''}
                  onChange={e => {
                    handleChange('company_address', e.target.value);
                    handleChange('office_address', e.target.value);
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    SEBI Registration Number
                  </label>
                  <input
                    type="text"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="INH000012345"
                    value={settings['sebi_reg_number'] || settings['sebi_registration_no'] || ''}
                    onChange={e => {
                      handleChange('sebi_reg_number', e.target.value);
                      handleChange('sebi_registration_no', e.target.value);
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    BSE Enlistment Number
                  </label>
                  <input
                    type="text"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="0000"
                    value={settings['bse_enlistment_number'] || settings['bse_enlistment_no'] || ''}
                    onChange={e => {
                      handleChange('bse_enlistment_number', e.target.value);
                      handleChange('bse_enlistment_no', e.target.value);
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: REGULATORY & SEBI */}
          {activeTab === 'regulatory' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    SEBI Registration Number
                  </label>
                  <input
                    type="text"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="ABCD1234"
                    value={settings['sebi_reg_number'] || settings['sebi_registration_no'] || ''}
                    onChange={e => {
                      handleChange('sebi_reg_number', e.target.value);
                      handleChange('sebi_registration_no', e.target.value);
                    }}
                  />
                  <small className="text-muted" style={{ display: 'block', marginTop: '4px' }}>
                    SEBI Research Analyst / Investment Advisor registration number shown in disclosures.
                  </small>
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    BSE Enlistment Number
                  </label>
                  <input
                    type="text"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="0000"
                    value={settings['bse_enlistment_number'] ?? ''}
                    onChange={e => handleChange('bse_enlistment_number', e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Compliance Officer Name
                  </label>
                  <input
                    type="text"
                    className="upzet-input"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="Compliance Officer"
                    value={settings['compliance_officer_name'] ?? ''}
                    onChange={e => handleChange('compliance_officer_name', e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Compliance Officer Email
                  </label>
                  <input
                    type="email"
                    className="upzet-input"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="compliance@kyc-portal.local"
                    value={settings['compliance_officer_email'] ?? ''}
                    onChange={e => handleChange('compliance_officer_email', e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SOCIAL CHANNELS */}
          {activeTab === 'social' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Telegram Channel URL
                  </label>
                  <input
                    type="url"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="https://t.me/kycportal_official"
                    value={settings['telegram_url'] ?? ''}
                    onChange={e => handleChange('telegram_url', e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Twitter (X) URL
                  </label>
                  <input
                    type="url"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="https://twitter.com/kycportal"
                    value={settings['twitter_url'] ?? ''}
                    onChange={e => handleChange('twitter_url', e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    LinkedIn URL
                  </label>
                  <input
                    type="url"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="https://linkedin.com/company/kycportal"
                    value={settings['linkedin_url'] ?? ''}
                    onChange={e => handleChange('linkedin_url', e.target.value)}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                    Instagram URL
                  </label>
                  <input
                    type="url"
                    className="upzet-input font-mono"
                    style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                    placeholder="https://instagram.com/kycportal"
                    value={settings['instagram_url'] ?? ''}
                    onChange={e => handleChange('instagram_url', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                  YouTube Channel URL
                </label>
                <input
                  type="url"
                  className="upzet-input font-mono"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                  placeholder="https://youtube.com/@kycportal"
                  value={settings['youtube_url'] ?? ''}
                  onChange={e => handleChange('youtube_url', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* TAB 5: MITC AGREEMENT */}
          {activeTab === 'mitc_agreement' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {/* SECTION HEADER */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '10px',
                      background: 'rgba(16, 185, 129, 0.15)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#10b981',
                    }}
                  >
                    <FileCheck2 size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-main, #f8fafc)' }}>
                      Universal MITC Agreement Template
                    </h3>
                    <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--text-muted, #94a3b8)' }}>
                      Manage the master statutory agreement presented to all clients on the website with dynamic personalization.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleChange('mitc_agreement_template', DEFAULT_MITC_AGREEMENT);
                    void toast('Reset to default statutory MITC Agreement template.');
                  }}
                  style={{
                    background: 'rgba(56, 189, 248, 0.1)',
                    border: '1px solid rgba(56, 189, 248, 0.25)',
                    color: '#38bdf8',
                    padding: '6px 14px',
                    borderRadius: '6px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Reset to Default Template</span>
                </button>
              </div>

              {/* HOW TO USE NOTICE BANNER */}
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.05)',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  borderRadius: '12px',
                  padding: '20px 24px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '6px',
                        background: 'rgba(16, 185, 129, 0.18)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#10b981',
                      }}
                    >
                      <Sparkles size={16} />
                    </div>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: 'var(--text-main, #f8fafc)' }}>
                        How to Use Dynamic Variables in MITC Agreement
                      </h4>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #94a3b8)' }}>
                        Notice &amp; Usage Instructions for Admin
                      </span>
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#10b981',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}
                  >
                    Dynamic Variables Notice
                  </span>
                </div>

                <p style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-main, #e2e8f0)', margin: '0 0 16px' }}>
                  Admin can draft and edit the global MITC agreement below. Insert variables in curly braces like{' '}
                  <code style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
                    {'{user_name}'}
                  </code>
                  ,{' '}
                  <code style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
                    {'{fathers_name}'}
                  </code>
                  ,{' '}
                  <code style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
                    {'{address}'}
                  </code>
                  , and{' '}
                  <code style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '2px 6px', borderRadius: '4px', fontSize: '12px' }}>
                    {'{signature}'}
                  </code>
                  . When a client fills the MITC form on the website and clicks <strong>&quot;Continue to Agreement&quot;</strong>, these variables will be automatically replaced with their submitted data and digital signature. Click <strong>Copy</strong> or <strong>Insert</strong> on any variable below to use it.
                </p>

                {/* DYNAMIC VARIABLES ARRAY GRID */}
                <div style={{ marginBottom: '6px' }}>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted, #94a3b8)' }}>
                    Array List of Dynamic Variables:
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                    gap: '10px',
                    marginTop: '8px',
                  }}
                >
                  {MITC_DYNAMIC_VARIABLES.map(v => {
                    const isCopied = copiedTag === v.tag;
                    return (
                      <div
                        key={v.tag}
                        style={{
                          background: 'var(--bg-card, #0f172a)',
                          border: '1px solid var(--border-color, #334155)',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                          minWidth: 0,
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '6px',
                            minWidth: 0,
                          }}
                        >
                          <code
                            style={{
                              background: 'rgba(16, 185, 129, 0.15)',
                              color: '#10b981',
                              border: '1px solid rgba(16, 185, 129, 0.3)',
                              padding: '2px 6px',
                              borderRadius: '5px',
                              fontSize: '12px',
                              fontWeight: 700,
                              fontFamily: 'monospace',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              minWidth: 0,
                            }}
                          >
                            {v.tag}
                          </code>
                          <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                            <button
                              type="button"
                              onClick={() => copyVariableTag(v.tag)}
                              title={`Copy ${v.tag}`}
                              style={{
                                background: isCopied ? '#10b981' : 'transparent',
                                color: isCopied ? '#ffffff' : 'var(--text-muted, #94a3b8)',
                                border: '1px solid',
                                borderColor: isCopied ? '#10b981' : 'var(--border-color, #334155)',
                                borderRadius: '4px',
                                padding: '3px 7px',
                                fontSize: '11px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '3px',
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                                transition: 'all 0.15s ease',
                              }}
                            >
                              {isCopied ? <Check size={11} /> : <Copy size={11} />}
                              <span>{isCopied ? 'Copied' : 'Copy'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => insertVariableTag(v.tag)}
                              title={`Insert ${v.tag} at cursor in textarea`}
                              style={{
                                background: 'rgba(56, 189, 248, 0.1)',
                                color: '#38bdf8',
                                border: '1px solid rgba(56, 189, 248, 0.3)',
                                borderRadius: '4px',
                                padding: '3px 7px',
                                fontSize: '11px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                flexShrink: 0,
                                transition: 'all 0.15s ease',
                              }}
                            >
                              Insert
                            </button>
                          </div>
                        </div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted, #94a3b8)' }}>
                          <strong style={{ color: 'var(--text-main, #f8fafc)' }}>{v.label}</strong>
                          <span style={{ display: 'block', fontSize: '11px', marginTop: '1px' }}>{v.desc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* INPUT TEXTAREA BOX WITH CONSISTENT USER CRUD STYLING & LIGHT GREEN GLOW */}
              <div className="form-field-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <label htmlFor="mitc_agreement_template" style={{ fontSize: '13px', fontWeight: 700 }}>
                    Global MITC Agreement Clauses &amp; Terms <span className="text-danger">*</span>
                  </label>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted, #94a3b8)' }}>
                    Total Length: {(settings['mitc_agreement_template'] ?? DEFAULT_MITC_AGREEMENT).length} characters
                  </span>
                </div>

                <textarea
                  id="mitc_agreement_template"
                  ref={agreementTextareaRef}
                  rows={20}
                  className="upzet-textarea"
                  style={{
                    width: '100%',
                    minHeight: '460px',
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                    fontSize: '13px',
                    lineHeight: 1.7,
                    padding: '16px 18px',
                    borderRadius: '10px',
                    border: '1.5px solid var(--border-color)',
                    background: 'var(--bg-card, #0f172a)',
                    color: 'var(--text-main, #f8fafc)',
                    outline: 'none',
                    boxShadow: 'none',
                    transition: 'border-color 0.2s, box-shadow 0.2s',
                  }}
                  onFocus={e => {
                    e.currentTarget.style.borderColor = '#10b981';
                    e.currentTarget.style.boxShadow = '0 0 0 4px rgba(16, 185, 129, 0.18)';
                  }}
                  onBlur={e => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                    e.currentTarget.style.boxShadow = 'none';
                  }}
                  placeholder="Enter global MITC agreement text here with {user_name}, {fathers_name}, {address}, {signature}, etc..."
                  value={settings['mitc_agreement_template'] ?? DEFAULT_MITC_AGREEMENT}
                  onChange={e => handleChange('mitc_agreement_template', e.target.value)}
                />
                <small style={{ color: 'var(--text-muted, #64748b)', fontSize: '12px', marginTop: '4px' }}>
                  This agreement template is globally served to all website clients. Click <strong>&quot;Save All Settings&quot;</strong> to apply changes.
                </small>
              </div>
            </div>
          )}

          {/* TAB 6: PAYMENT CONFIG (DYNAMIC BANK DETAILS & QR CODE) */}
          {activeTab === 'payment_config' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
              {/* SECTION A: Title and Description */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <CreditCard size={18} className="text-emerald-500" />
                    <span>Payment Configuration &amp; Banking Details</span>
                  </h3>
                  <p className="text-muted" style={{ fontSize: '12.5px', margin: 0 }}>
                    Configure the official Bank Account and UPI QR Code displayed on the website&apos;s <code>/payments</code> portal.
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <a
                    href="/payments"
                    target="_blank"
                    rel="noreferrer"
                    className="upzet-btn-secondary"
                    style={{ fontSize: '12px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }}
                  >
                    <ExternalLink size={13} />
                    <span>View Public /payments Page</span>
                  </a>
                </div>
              </div>

              {/* 2-COLUMN GRID: BANK DETAILS (LEFT) & UPI / QR (RIGHT) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
                {/* 1. BANK ACCOUNT PARTICULARS CARD */}
                <div
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '20px',
                    background: 'var(--bg-app)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                    <strong style={{ fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Building2 size={16} className="text-teal-500" />
                      <span>Bank Transfer Particulars</span>
                    </strong>
                    <small className="text-muted" style={{ fontSize: '11.5px', display: 'block', marginTop: '3px' }}>
                      Rendered in the &quot;Bank Transfer&quot; card on the public website.
                    </small>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Bank Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="e.g. M Small Finance Bank / HDFC Bank"
                      value={settings.payment_bank_name ?? ''}
                      onChange={e => handleChange('payment_bank_name', e.target.value)}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Account Holder Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="e.g. Worth Market Research Services"
                      value={settings.payment_account_name ?? ''}
                      onChange={e => handleChange('payment_account_name', e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Account Number <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="upzet-input"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                        placeholder="e.g. 1234567890"
                        value={settings.payment_account_number ?? ''}
                        onChange={e => handleChange('payment_account_number', e.target.value)}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        IFSC Code <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="upzet-input"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                        placeholder="e.g. SBI000000 / HDFC0001234"
                        value={settings.payment_ifsc ?? ''}
                        onChange={e => handleChange('payment_ifsc', e.target.value.toUpperCase())}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '14px' }}>
                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Account Type
                      </label>
                      <input
                        type="text"
                        className="upzet-input"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                        placeholder="e.g. Current Account / Savings"
                        value={settings.payment_account_type ?? ''}
                        onChange={e => handleChange('payment_account_type', e.target.value)}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Swift / BIC Code
                      </label>
                      <input
                        type="text"
                        className="upzet-input"
                        style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                        placeholder="e.g. ABCDIIII"
                        value={settings.payment_swift_code ?? ''}
                        onChange={e => handleChange('payment_swift_code', e.target.value.toUpperCase())}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Branch Name / Location
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="e.g. Main Branch, Mumbai / Seoni"
                      value={settings.payment_branch ?? ''}
                      onChange={e => handleChange('payment_branch', e.target.value)}
                    />
                  </div>
                </div>

                {/* 2. UPI & QR CODE CONFIGURATION CARD */}
                <div
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '20px',
                    background: 'var(--bg-app)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                  }}
                >
                  <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                    <strong style={{ fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <QrCode size={16} className="text-emerald-500" />
                      <span>UPI &amp; QR Code Settings</span>
                    </strong>
                    <small className="text-muted" style={{ fontSize: '11.5px', display: 'block', marginTop: '3px' }}>
                      Official UPI ID and QR code image for instant mobile wallet payments.
                    </small>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Approved UPI ID / VPA <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="e.g. money@marketservice"
                      value={settings.payment_upi_id ?? ''}
                      onChange={e => handleChange('payment_upi_id', e.target.value.trim().toLowerCase())}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Payee Display Name
                    </label>
                    <input
                      type="text"
                      className="upzet-input"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)' }}
                      placeholder="e.g. Worth Market Research Services"
                      value={settings.payment_upi_name ?? ''}
                      onChange={e => handleChange('payment_upi_name', e.target.value)}
                    />
                  </div>

                  {/* QR Code Upload Dropzone & Live Image Box */}
                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Official Payment QR Code Image
                    </label>
                    
                    <div
                      style={{
                        height: '160px',
                        borderRadius: '8px',
                        border: '1px dashed var(--border-color)',
                        background: '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '12px',
                        overflow: 'hidden',
                        marginBottom: '10px',
                      }}
                    >
                      <img
                        src={paymentQrState.previewUrl || '/payment-qr.png'}
                        alt="Payment QR Code Preview"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/payment-qr.png';
                          }
                        }}
                        style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }}
                      />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {paymentQrState.file ? `Selected: ${paymentQrState.file.name}` : paymentQrState.previewUrl ? 'Active custom QR code' : 'Default QR code'}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <input
                          ref={paymentQrInputRef}
                          type="file"
                          accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                          style={{ display: 'none' }}
                          onChange={e => handleFileSelect(e, setPaymentQrState, true)}
                        />
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => paymentQrInputRef.current?.click()}
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <UploadCloud size={13} style={{ marginRight: '4px' }} />
                          {paymentQrState.previewUrl ? 'Replace QR' : 'Upload QR'}
                        </button>
                        {(paymentQrState.file || paymentQrState.previewUrl) && (
                          <button
                            type="button"
                            className="action-icon-btn danger"
                            onClick={() => handleRemoveImage(setPaymentQrState, paymentQrInputRef)}
                            title="Reset to default QR code"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Payment Instructions / Hero Description
                    </label>
                    <textarea
                      rows={3}
                      className="upzet-textarea"
                      style={{ width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-app)', fontSize: '12.5px', lineHeight: 1.5 }}
                      placeholder="Choose your preferred payment method to activate your Worth Market Research services instantly via encrypted gateway."
                      value={settings.payment_note ?? ''}
                      onChange={e => handleChange('payment_note', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* SECTION C: LIVE WEBSITE PREVIEW */}
              <div
                style={{
                  border: '1px solid var(--border-color)',
                  borderRadius: '10px',
                  padding: '22px',
                  background: 'var(--bg-app)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <strong style={{ fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Sparkles size={15} className="text-amber-500" />
                      <span>Live Client Portal / Public Website Preview</span>
                    </strong>
                    <small className="text-muted" style={{ fontSize: '11.5px', display: 'block', marginTop: '2px' }}>
                      Real-time interactive preview of how these details will look to clients on <code>/payments</code>.
                    </small>
                  </div>
                  <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '4px', background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', fontWeight: 600 }}>
                    Live Auto-Sync
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '20px',
                    padding: '20px',
                    borderRadius: '8px',
                    background: '#0a101d',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  {/* Bank Transfer Card Preview */}
                  <div
                    style={{
                      background: '#131e32',
                      border: '1px solid #1e293b',
                      borderRadius: '12px',
                      padding: '20px',
                      color: '#f8fafc',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', color: '#38bdf8', fontWeight: 700, fontSize: '15px' }}>
                      <Landmark size={18} style={{ color: '#38bdf8' }} />
                      <span>Bank Transfer</span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                        <span style={{ color: '#94a3b8' }}>Name:</span>
                        <strong style={{ color: '#f8fafc' }}>{settings.payment_account_name || 'Worth Market Research Services'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                        <span style={{ color: '#94a3b8' }}>Account number:</span>
                        <strong style={{ color: '#f8fafc', fontFamily: 'monospace' }}>{settings.payment_account_number || '1234567890'}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                        <span style={{ color: '#94a3b8' }}>IFSC:</span>
                        <strong style={{ color: '#f8fafc', fontFamily: 'monospace' }}>{settings.payment_ifsc || 'SBI000000'}</strong>
                      </div>
                      {settings.payment_swift_code && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                          <span style={{ color: '#94a3b8' }}>Swift Code:</span>
                          <strong style={{ color: '#f8fafc', fontFamily: 'monospace' }}>{settings.payment_swift_code}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                        <span style={{ color: '#94a3b8' }}>Bank name:</span>
                        <strong style={{ color: '#f8fafc' }}>{settings.payment_bank_name || 'M Small Finance Bank'}</strong>
                      </div>
                      {settings.payment_account_type && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '6px' }}>
                          <span style={{ color: '#94a3b8' }}>Account Type:</span>
                          <strong style={{ color: '#f8fafc' }}>{settings.payment_account_type}</strong>
                        </div>
                      )}
                      {settings.payment_branch && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '2px' }}>
                          <span style={{ color: '#94a3b8' }}>Branch:</span>
                          <strong style={{ color: '#f8fafc' }}>{settings.payment_branch}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* UPI QR Card Preview */}
                  <div
                    style={{
                      background: '#131e32',
                      border: '1px solid #1e293b',
                      borderRadius: '12px',
                      padding: '20px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      color: '#f8fafc',
                    }}
                  >
                    <div
                      style={{
                        width: '180px',
                        height: '180px',
                        borderRadius: '10px',
                        background: '#ffffff',
                        padding: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '14px',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.3)',
                      }}
                    >
                      <img
                        src={paymentQrState.previewUrl || '/payment-qr.png'}
                        alt="UPI QR Code"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            target.src = '/payment-qr.png';
                          }
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                    <p style={{ margin: 0, fontSize: '15px' }}>
                      <strong style={{ color: '#94a3b8' }}>UPI:</strong>{' '}
                      <span style={{ color: '#38bdf8', fontWeight: 700, fontFamily: 'monospace' }}>
                        {settings.payment_upi_id || 'money@marketservice'}
                      </span>
                    </p>
                    {settings.payment_upi_name && (
                      <p style={{ margin: '6px 0 0 0', fontSize: '12.5px', color: '#94a3b8' }}>
                        Payee: <strong>{settings.payment_upi_name}</strong>
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: DISCLAIMER CONTENT */}
          {activeTab === 'disclaimer_content' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <AlertTriangle size={18} className="text-teal-600" />
                    <span>Site Entry Disclaimer Content</span>
                  </h3>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-muted, #94a3b8)', margin: 0 }}>
                    Configure the dynamic disclaimer popup shown to visitors when the public website opens.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleChange('site_disclaimer_content', DEFAULT_DISCLAIMER_CONTENT);
                    void toast('Reset to default disclaimer content.');
                  }}
                  style={{
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    color: 'var(--primary-teal)',
                    padding: '7px 14px',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={14} />
                  <span>Reset to Default</span>
                </button>
              </div>

              <div className="form-field-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <label htmlFor="site_disclaimer_content" style={{ fontSize: '13px', fontWeight: 700 }}>
                    Disclaimer Modal Content
                  </label>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted, #94a3b8)' }}>
                    Total Length: {(settings['site_disclaimer_content'] ?? DEFAULT_DISCLAIMER_CONTENT).length} characters
                  </span>
                </div>

                <textarea
                  id="site_disclaimer_content"
                  rows={16}
                  className="upzet-textarea disclaimer-editor-textarea"
                  style={{
                    width: '100%',
                    minHeight: '300px',
                    lineHeight: 1.65,
                    resize: 'vertical',
                  }}
                  placeholder="Enter disclaimer content displayed on website entry..."
                  value={settings['site_disclaimer_content'] ?? DEFAULT_DISCLAIMER_CONTENT}
                  onChange={e => handleChange('site_disclaimer_content', e.target.value)}
                />
                <small style={{ color: 'var(--text-muted, #64748b)', fontSize: '12px', marginTop: '2px' }}>
                  This content is rendered dynamically in the public website entry disclaimer modal. Click <strong>&quot;Save Changes&quot;</strong> below to publish updates.
                </small>
              </div>
            </div>
          )}

          {/* TAB: WELCOME MAIL */}
          {activeTab === 'welcome_mail' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Mail size={18} className="text-teal-600" />
                    <span>KYC Welcome Mail Content</span>
                  </h3>
                  <p style={{ fontSize: '12.5px', color: 'var(--text-muted, #94a3b8)', margin: 0 }}>
                    Configure the dynamic Welcome Mail subject and body sent to clients by the KYC Mail Cron.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleChange('welcome_mail_subject', DEFAULT_WELCOME_MAIL_SUBJECT);
                    handleChange('welcome_mail_content', DEFAULT_WELCOME_MAIL_CONTENT);
                    void toast('Reset to default Welcome Mail template.');
                  }}
                  style={{
                    background: 'rgba(16, 185, 129, 0.1)',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                    color: 'var(--primary-teal)',
                    padding: '7px 14px',
                    borderRadius: '8px',
                    fontSize: '12.5px',
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={14} />
                  <span>Reset to Default</span>
                </button>
              </div>

              <div className="form-field-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label htmlFor="owner_name" style={{ fontSize: '13px', fontWeight: 700 }}>
                  Owner / Proprietor Name (replaces {'{owner_name}'})
                </label>
                <input
                  id="owner_name"
                  type="text"
                  className="upzet-input"
                  value={settings['owner_name'] ?? ''}
                  onChange={e => handleChange('owner_name', e.target.value)}
                  placeholder="Enter Owner / Proprietor Name..."
                />
              </div>

              <div className="form-field-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label htmlFor="welcome_mail_subject" style={{ fontSize: '13px', fontWeight: 700 }}>
                  Email Subject
                </label>
                <input
                  id="welcome_mail_subject"
                  type="text"
                  className="upzet-input"
                  value={settings['welcome_mail_subject'] ?? DEFAULT_WELCOME_MAIL_SUBJECT}
                  onChange={e => handleChange('welcome_mail_subject', e.target.value)}
                  placeholder="Enter Welcome Mail subject..."
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-muted, #64748b)' }}>
                  Dynamic Placeholders (click to insert at end or copy):
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {WELCOME_MAIL_DYNAMIC_VARIABLES.map(v => (
                    <button
                      key={v.tag}
                      type="button"
                      onClick={() => {
                        const current = settings['welcome_mail_content'] ?? DEFAULT_WELCOME_MAIL_CONTENT;
                        handleChange('welcome_mail_content', `${current}${current.endsWith(' ') || current.endsWith('\n') ? '' : ' '}${v.tag}`);
                        void navigator.clipboard?.writeText(v.tag);
                        setCopiedTag(v.tag);
                        setTimeout(() => setCopiedTag(null), 1500);
                      }}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 600,
                        border: '1px solid var(--border-color)',
                        background: copiedTag === v.tag ? 'rgba(16, 185, 129, 0.12)' : 'var(--bg-subtle, rgba(148, 163, 184, 0.08))',
                        color: copiedTag === v.tag ? 'var(--primary-teal)' : 'inherit',
                        cursor: 'pointer',
                      }}
                    >
                      {v.label}: <code>{v.tag}</code>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field-group" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                  <label htmlFor="welcome_mail_content" style={{ fontSize: '13px', fontWeight: 700 }}>
                    Welcome Mail Body Content
                  </label>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted, #94a3b8)' }}>
                    Total Length: {(settings['welcome_mail_content'] ?? DEFAULT_WELCOME_MAIL_CONTENT).length} characters
                  </span>
                </div>

                <textarea
                  id="welcome_mail_content"
                  rows={22}
                  className="upzet-textarea"
                  style={{
                    width: '100%',
                    minHeight: '420px',
                    lineHeight: 1.65,
                    resize: 'vertical',
                    fontFamily: 'inherit',
                  }}
                  placeholder="Enter Welcome Mail content..."
                  value={settings['welcome_mail_content'] ?? DEFAULT_WELCOME_MAIL_CONTENT}
                  onChange={e => handleChange('welcome_mail_content', e.target.value)}
                />
                <small style={{ color: 'var(--text-muted, #64748b)', fontSize: '12px', marginTop: '2px' }}>
                  This content is rendered dynamically in the client Welcome Mail sent by the KYC Mail Cron. Click <strong>&quot;Save All Settings&quot;</strong> above to publish updates.
                </small>
              </div>
            </div>
          )}

          {/* TAB 7: LOGIC & AUTOMATION RULES */}
          {activeTab === 'logic' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Clock size={18} className="text-teal-600" />
                  <span>Service Expiry Alerts</span>
                </h3>
                <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: '18px' }}>
                  Automated notifications (Email, Push &amp; In-app) sent to clients before and after their service expires.
                </p>

                <div
                  style={{
                    maxWidth: '650px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '20px',
                    background: 'var(--bg-app)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
                    <label
                      htmlFor="services_expired_alert_days"
                      style={{ display: 'block', fontWeight: 600, fontSize: '13px', color: 'var(--text-main)' }}
                    >
                      Alert Trigger Days
                    </label>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>Quick Presets:</span>
                      <button
                        type="button"
                        onClick={() => handleChange('services_expired_alert_days', '-3, -2, 0, 2, 3')}
                        style={{
                          fontSize: '11.5px',
                          padding: '3px 9px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                          color: 'var(--text-main)',
                          cursor: 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        Default (-3, -2, 0, 2, 3)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleChange('services_expired_alert_days', '-1, 0, 1')}
                        style={{
                          fontSize: '11.5px',
                          padding: '3px 9px',
                          borderRadius: '6px',
                          border: '1px solid var(--border-color)',
                          background: 'var(--bg-card)',
                          color: 'var(--text-main)',
                          cursor: 'pointer',
                          fontWeight: 500,
                        }}
                      >
                        Minimal (-1, 0, 1)
                      </button>
                    </div>
                  </div>

                  <input
                    id="services_expired_alert_days"
                    type="text"
                    className="upzet-input"
                    value={settings.services_expired_alert_days ?? '-3, -2, 0, 2, 3'}
                    onChange={e => handleChange('services_expired_alert_days', e.target.value)}
                    placeholder="-3, -2, 0, 2, 3"
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-card)',
                    }}
                  />

                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '8px 0 0 0', lineHeight: 1.5 }}>
                    Comma-separated days: <strong>negative</strong> (-3, -2) = days before expiry, <strong>0</strong> = on expiry day, <strong>positive</strong> (2, 3) = days after expiry.
                  </p>

                  {/* Clean preview chips */}
                  {(() => {
                    const raw = (settings.services_expired_alert_days ?? '').trim();
                    if (!raw) return null;
                    const parts = raw.split(',').map(s => s.trim()).filter(Boolean);
                    const invalidParts = parts.filter(p => !/^-?\d+$/.test(p));

                    if (invalidParts.length > 0) {
                      return (
                        <div style={{ marginTop: '12px', color: '#ef4444', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <AlertTriangle size={14} />
                          <span>Invalid numbers: {invalidParts.join(', ')}. Please use comma-separated integers.</span>
                        </div>
                      );
                    }

                    const numericOffsets = Array.from(new Set(parts.map(p => parseInt(p, 10)))).sort((a, b) => a - b);

                    return (
                      <div
                        style={{
                          marginTop: '14px',
                          paddingTop: '12px',
                          borderTop: '1px dashed var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--text-muted)' }}>
                          Active Schedule:
                        </span>
                        {numericOffsets.map(offset => {
                          const isBefore = offset < 0;
                          const isSameDay = offset === 0;
                          const label = isBefore
                            ? `${Math.abs(offset)}d before`
                            : isSameDay
                            ? 'On expiry'
                            : `${offset}d after`;

                          const badgeStyle = isBefore
                            ? { bg: 'rgba(245, 158, 11, 0.1)', border: 'rgba(245, 158, 11, 0.25)', text: '#d97706' }
                            : isSameDay
                            ? { bg: 'rgba(16, 185, 129, 0.1)', border: 'rgba(16, 185, 129, 0.25)', text: '#10b981' }
                            : { bg: 'rgba(239, 68, 68, 0.1)', border: 'rgba(239, 68, 68, 0.25)', text: '#dc2626' };

                          return (
                            <span
                              key={offset}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '2px 8px',
                                borderRadius: '6px',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                background: badgeStyle.bg,
                                border: `1px solid ${badgeStyle.border}`,
                                color: badgeStyle.text,
                              }}
                            >
                              <span>{offset > 0 ? `+${offset}` : offset}</span>
                              <span style={{ fontWeight: 500, opacity: 0.85 }}>({label})</span>
                            </span>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* CRON API & MANUAL TEST TRIGGER CARD */}
                <div
                  style={{
                    maxWidth: '650px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '20px',
                    background: 'var(--bg-app)',
                    marginTop: '18px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Play size={15} style={{ color: '#0ea5e9' }} />
                        <span>Test &amp; Dispatch Alerts Engine</span>
                      </h4>
                      <p style={{ margin: '3px 0 0 0', fontSize: '12px', color: 'var(--text-muted)' }}>
                        Trigger the service expiry engine immediately to dispatch Email reminders, FCM push alerts, and On-site notifications.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleTriggerExpiryAlerts()}
                      disabled={triggeringAlerts}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '7px 14px',
                        borderRadius: '6px',
                        background: '#0ea5e9',
                        color: '#ffffff',
                        border: 'none',
                        fontWeight: 600,
                        fontSize: '12.5px',
                        cursor: triggeringAlerts ? 'not-allowed' : 'pointer',
                        opacity: triggeringAlerts ? 0.7 : 1,
                      }}
                    >
                      {triggeringAlerts ? (
                        <>
                          <RefreshCw size={14} className="animate-spin" />
                          <span>Processing Run…</span>
                        </>
                      ) : (
                        <>
                          <Send size={14} />
                          <span>Run Alerts Now</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
                    <input
                      type="checkbox"
                      id="force_expiry_trigger"
                      checked={forceTrigger}
                      onChange={e => setForceTrigger(e.target.checked)}
                      style={{ cursor: 'pointer' }}
                    />
                    <label htmlFor="force_expiry_trigger" style={{ fontSize: '12px', color: 'var(--text-main)', cursor: 'pointer' }}>
                      Force mode (re-send even if already processed today — recommended for testing)
                    </label>
                  </div>

                  {/* Cron Webhook & Schedule Endpoint */}
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: '8px',
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-color)',
                      fontSize: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>Scheduled Cron API Endpoint:</span>
                      <button
                        type="button"
                        onClick={copyCronEndpoint}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: copiedCronUrl ? '#10b981' : '#0ea5e9',
                          cursor: 'pointer',
                          fontSize: '11.5px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {copiedCronUrl ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedCronUrl ? 'Copied!' : 'Copy Cron URL'}</span>
                      </button>
                    </div>
                    <code style={{ fontSize: '11px', color: '#64748b', wordBreak: 'break-all', display: 'block' }}>
                      {typeof window !== 'undefined' ? `${window.location.origin}/api/cron/services-expiry-alerts` : '/api/cron/services-expiry-alerts'}
                    </code>
                    <p style={{ margin: '6px 0 0 0', fontSize: '11px', color: 'var(--text-muted)' }}>
                      Runs daily at 00:05 AM midnight automatically via Laravel Scheduler or cPanel cron webhook.
                    </p>
                  </div>

                  {/* Live Trigger Execution Output */}
                  {triggerResult && (
                    <div
                      style={{
                        marginTop: '16px',
                        padding: '14px',
                        borderRadius: '8px',
                        background: triggerResult.errors?.length > 0 ? '#fffbeb' : '#f0fdf4',
                        border: triggerResult.errors?.length > 0 ? '1px solid #fde68a' : '1px solid #bbf7d0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: triggerResult.errors?.length > 0 ? '#b45309' : '#15803d' }}>
                          ✓ Execution Completed for {triggerResult.date}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          Offsets: [{triggerResult.offsets?.join(', ')}]
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px', marginBottom: '12px' }}>
                        <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Matched Services</div>
                          <strong style={{ fontSize: '15px', color: '#0ea5e9' }}>{triggerResult.total_matching_services ?? 0}</strong>
                        </div>
                        <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Clients Notified</div>
                          <strong style={{ fontSize: '15px', color: '#10b981' }}>{triggerResult.total_clients_notified ?? 0}</strong>
                        </div>
                        <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Emails Sent</div>
                          <strong style={{ fontSize: '15px', color: '#6366f1' }}>{triggerResult.channels_delivered?.email ?? 0}</strong>
                        </div>
                        <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>FCM Push</div>
                          <strong style={{ fontSize: '15px', color: '#f59e0b' }}>{triggerResult.channels_delivered?.fcm ?? 0}</strong>
                        </div>
                        <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '6px', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>On-site Alerts</div>
                          <strong style={{ fontSize: '15px', color: '#14b8a6' }}>{triggerResult.channels_delivered?.onsite ?? 0}</strong>
                        </div>
                      </div>

                      {triggerResult.clients && triggerResult.clients.length > 0 && (
                        <div style={{ marginTop: '10px' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#334155', textTransform: 'uppercase' }}>
                            Notified Recipients:
                          </span>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                            {triggerResult.clients.map((c: any, idx: number) => (
                              <div
                                key={idx}
                                style={{
                                  fontSize: '12px',
                                  padding: '4px 8px',
                                  borderRadius: '4px',
                                  background: '#ffffff',
                                  border: '1px solid var(--border-color)',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  flexWrap: 'wrap',
                                  gap: '6px',
                                }}
                              >
                                <span>
                                  <strong>{c.user_name || 'Client'}</strong> ({c.email}): {c.services?.join(', ')}
                                </span>
                                <span style={{ fontSize: '11px', color: '#10b981', fontWeight: 600 }}>
                                  Delivered: {c.channels?.join(', ') || 'none'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {triggerResult.errors && triggerResult.errors.length > 0 && (
                        <div style={{ marginTop: '10px', padding: '8px 10px', background: '#fee2e2', borderRadius: '6px', border: '1px solid #fecaca' }}>
                          <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#991b1b', display: 'block', marginBottom: '4px' }}>
                            Diagnostics / Warnings:
                          </span>
                          {triggerResult.errors.map((err: string, i: number) => (
                            <div key={i} style={{ fontSize: '11px', color: '#b91c1c' }}>
                              &bull; {err}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: GST NUMBER */}
          {activeTab === 'gst_number' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={18} className="text-teal-600" />
                  <span>Company GST Number (GSTIN)</span>
                </h3>
                <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: '18px' }}>
                  Manage your official GSTIN stored in Settings. It is used dynamically on all invoices and across the platform.
                </p>

                <div
                  style={{
                    maxWidth: '650px',
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '20px',
                    background: 'var(--bg-app)',
                  }}
                >
                  <label
                    htmlFor="company_gstin"
                    style={{ display: 'block', fontWeight: 600, fontSize: '13px', color: 'var(--text-main)', marginBottom: '8px' }}
                  >
                    GST Number (GSTIN)
                  </label>
                  <input
                    id="company_gstin"
                    type="text"
                    className="upzet-input"
                    value={settings.company_gstin ?? ''}
                    onChange={e => handleChange('company_gstin', e.target.value.toUpperCase())}
                    placeholder="Enter GST Number (leave blank if not applicable)"
                    maxLength={20}
                    style={{ fontFamily: 'monospace', letterSpacing: '0.5px' }}
                  />
                  <small className="text-muted" style={{ display: 'block', marginTop: '8px', fontSize: '12px' }}>
                    Leave blank if you do not want any GST number displayed by default.
                  </small>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: INVOICE SETTINGS */}
          {activeTab === 'invoice' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileCheck2 size={18} className="text-teal-600" />
                  <span>Invoice Company Details, Terms &amp; Signature</span>
                </h3>
                <p className="text-muted" style={{ fontSize: '12.5px', marginBottom: '18px' }}>
                  All company details, compliance notice, terms &amp; conditions, and authorized signature configured here will appear dynamically on all generated tax invoices (Web, Admin, Client Portal, Mobile App &amp; PDF).
                </p>

                <div
                  style={{
                    border: '1px solid var(--border-color)',
                    borderRadius: '10px',
                    padding: '20px',
                    background: 'var(--bg-app)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px',
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
                    <div>
                      <label htmlFor="invoice_company_name" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Company / Issuer Name
                      </label>
                      <input
                        id="invoice_company_name"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_company_name ?? ''}
                        onChange={e => handleChange('invoice_company_name', e.target.value)}
                        placeholder={settings.site_name || settings.company_name || 'Worth Market Research'}
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_sebi_reg_no" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        SEBI Registration Number
                      </label>
                      <input
                        id="invoice_sebi_reg_no"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_sebi_reg_no ?? ''}
                        onChange={e => handleChange('invoice_sebi_reg_no', e.target.value)}
                        placeholder={settings.sebi_reg_number || 'INH000012345'}
                      />
                    </div>

                    <div>
                      <label htmlFor="company_pan" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Company PAN Number
                      </label>
                      <input
                        id="company_pan"
                        type="text"
                        className="upzet-input"
                        value={settings.company_pan ?? ''}
                        onChange={e => handleChange('company_pan', e.target.value.toUpperCase())}
                        placeholder="e.g. AABCM1234F (leave blank if none)"
                        maxLength={15}
                        style={{ fontFamily: 'monospace' }}
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_category" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Business / Service Category
                      </label>
                      <input
                        id="invoice_category"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_category ?? ''}
                        onChange={e => handleChange('invoice_category', e.target.value)}
                        placeholder="Financial Market Research & Advisory Services"
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_sac_code" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        SAC Code
                      </label>
                      <input
                        id="invoice_sac_code"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_sac_code ?? ''}
                        onChange={e => handleChange('invoice_sac_code', e.target.value)}
                        placeholder="998311"
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_sac_description" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        SAC Description
                      </label>
                      <input
                        id="invoice_sac_description"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_sac_description ?? ''}
                        onChange={e => handleChange('invoice_sac_description', e.target.value)}
                        placeholder="Market Research & Advisory"
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_email" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Invoice Support Email
                      </label>
                      <input
                        id="invoice_email"
                        type="email"
                        className="upzet-input"
                        value={settings.invoice_email ?? ''}
                        onChange={e => handleChange('invoice_email', e.target.value)}
                        placeholder={settings.contact_email || 'support@kyc-portal.local'}
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_phone" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Invoice Support Phone
                      </label>
                      <input
                        id="invoice_phone"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_phone ?? ''}
                        onChange={e => handleChange('invoice_phone', e.target.value)}
                        placeholder={settings.contact_phone || '+91 98765 43210'}
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_state" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Supplier State (Place of Supply)
                      </label>
                      <input
                        id="invoice_state"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_state ?? ''}
                        onChange={e => handleChange('invoice_state', e.target.value)}
                        placeholder="Madhya Pradesh"
                      />
                    </div>

                    <div>
                      <label htmlFor="invoice_state_code" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Supplier State Code
                      </label>
                      <input
                        id="invoice_state_code"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_state_code ?? ''}
                        onChange={e => handleChange('invoice_state_code', e.target.value)}
                        placeholder="23"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="invoice_address" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Company Registered Address (shown on Invoice Header)
                    </label>
                    <input
                      id="invoice_address"
                      type="text"
                      className="upzet-input"
                      value={settings.invoice_address ?? ''}
                      onChange={e => handleChange('invoice_address', e.target.value)}
                      placeholder={settings.company_address || 'Enter full registered address for invoice'}
                    />
                  </div>

                  <div>
                    <label htmlFor="invoice_compliance_notice" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Official Compliance Notice
                    </label>
                    <textarea
                      id="invoice_compliance_notice"
                      rows={3}
                      className="upzet-textarea"
                      value={settings.invoice_compliance_notice ?? ''}
                      onChange={e => handleChange('invoice_compliance_notice', e.target.value)}
                      placeholder="Investment in securities market are subject to market risks. Read all the related documents carefully before investing..."
                    />
                  </div>

                  <div>
                    <label htmlFor="invoice_terms" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                      Terms &amp; Conditions (Footer)
                    </label>
                    <textarea
                      id="invoice_terms"
                      rows={4}
                      className="upzet-textarea"
                      value={settings.invoice_terms ?? ''}
                      onChange={e => handleChange('invoice_terms', e.target.value)}
                      placeholder={`1. Advisory fee once paid is non-refundable...\n2. Service commences from the designated activation start date...\n3. This is a computer-generated tax invoice.`}
                    />
                  </div>

                  {/* Authorized Signature Upload + Label */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', alignItems: 'start', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
                    <div>
                      <label style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Authorized Signature Image (PNG / JPG)
                      </label>
                      <div style={{ border: '1px dashed var(--border-color)', borderRadius: '8px', padding: '14px', background: 'var(--bg-card)', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'center' }}>
                        {invoiceSignatureState.previewUrl && !invoiceSignatureState.removed ? (
                          <img
                            src={invoiceSignatureState.previewUrl}
                            alt="Authorized Signature Preview"
                            style={{ maxHeight: '64px', maxWidth: '200px', objectFit: 'contain' }}
                          />
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No signature uploaded</span>
                        )}
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <input
                            ref={invoiceSignatureInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/jpg"
                            style={{ display: 'none' }}
                            onChange={e => handleFileSelect(e, setInvoiceSignatureState)}
                          />
                          <button
                            type="button"
                            className="upzet-btn-secondary"
                            style={{ fontSize: '12px', padding: '6px 12px' }}
                            onClick={() => invoiceSignatureInputRef.current?.click()}
                          >
                            <UploadCloud size={14} style={{ marginRight: '5px' }} />
                            <span>{invoiceSignatureState.previewUrl && !invoiceSignatureState.removed ? 'Replace Signature' : 'Upload Signature'}</span>
                          </button>
                          {(invoiceSignatureState.file || (invoiceSignatureState.previewUrl && !invoiceSignatureState.removed)) && (
                            <button
                              type="button"
                              className="action-icon-btn danger"
                              onClick={() => handleRemoveImage(setInvoiceSignatureState, invoiceSignatureInputRef)}
                              title="Remove signature"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="invoice_signatory_label" style={{ display: 'block', fontWeight: 600, fontSize: '13px', marginBottom: '6px' }}>
                        Signatory Label
                      </label>
                      <input
                        id="invoice_signatory_label"
                        type="text"
                        className="upzet-input"
                        value={settings.invoice_signatory_label ?? ''}
                        onChange={e => handleChange('invoice_signatory_label', e.target.value)}
                        placeholder="Authorized Signatory"
                      />
                      <small className="text-muted" style={{ display: 'block', marginTop: '6px', fontSize: '11.5px' }}>
                        Displayed below the signature line at the bottom right of the invoice.
                      </small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. BOTTOM SAVE BAR */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '18px' }}>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => void handleSave()}
              disabled={loading || saving}
            >
              <span>{saving ? 'Saving Settings…' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
