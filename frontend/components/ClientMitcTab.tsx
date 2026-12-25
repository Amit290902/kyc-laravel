'use client';

import { useState, useEffect, useRef, useCallback, type FormEvent } from 'react';
import {
  Scale,
  CheckCircle2,
  Clock,
  XCircle,
  AlertTriangle,
  FileText,
  User as UserIcon,
  CreditCard,
  Calendar,
  MapPin,
  Mail,
  Phone,
  UploadCloud,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Eye,
  RefreshCw,
  Sparkles,
  Check,
  Download,
  ShieldCheck,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  ExternalLink,
  Copy,
} from 'lucide-react';
import { clientApi, clientErrorMessage, getClientToken } from '@/lib/clientApi';
import { toast } from '@/lib/alerts';
import { formatDate, formatDob, initials } from '@/lib/format';
import type { ClientUser, KycProfile, MitcProfile } from '@/lib/types';

const formatDateTime = (val?: string | null) => {
  if (!val) return 'â€”';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(val));
  } catch {
    return val;
  }
};

interface ClientMitcTabProps {
  user: ClientUser | null;
  kycProfile: KycProfile | null;
  onViewDoc?: (title: string, url: string) => void;
  onNavigateKyc?: () => void;
}

export default function ClientMitcTab({
  user,
  kycProfile,
  onViewDoc,
  onNavigateKyc,
}: ClientMitcTabProps) {
  const [mitcProfile, setMitcProfile] = useState<MitcProfile | null>(user?.mitc || null);
  const [mitcLoading, setMitcLoading] = useState(!user?.mitc);
  const [mitcTemplate, setMitcTemplate] = useState<string>('');
  const [step, setStep] = useState<1 | 2>(1);
  const [isEditingRejected, setIsEditingRejected] = useState(false);
  const [agreementAccordionOpen, setAgreementAccordionOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Show page tab and preview modal state
  const [activeTab, setActiveTab] = useState<'profile' | 'documents' | 'consent'>('profile');
  const [previewModalDoc, setPreviewModalDoc] = useState<{ title: string; url: string; type?: string } | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  // Close preview modal on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && previewModalDoc) {
        setPreviewModalDoc(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewModalDoc]);

  const getSecureUrl = (path: string) => {
    const token = getClientToken();
    if (!token) return path;
    const sep = path.includes('?') ? '&' : '?';
    return `${path}${sep}token=${encodeURIComponent(token)}`;
  };

  // Form Fields (Slot 1 is Mobile Number, Slot 4 is Full Name)
  const [mobile, setMobile] = useState('');
  const [fatherName, setFatherName] = useState('');
  const [dob, setDob] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [pan, setPan] = useState('');
  const [address, setAddress] = useState('');

  // Signature
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  // Step 2 Consent
  const [agreementPreviewAccepted, setAgreementPreviewAccepted] = useState(true);
  const [privacyPolicyAccepted, setPrivacyPolicyAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Mobile Lookup & Prefill Feature
  const [detectedUser, setDetectedUser] = useState<{
    name?: string;
    full_name?: string;
    father_name?: string;
    fatherName?: string;
    dob?: string;
    date_of_birth?: string;
    email?: string;
    mobile?: string;
    phone?: string;
    pan?: string;
    pan_number?: string;
    address?: string;
    residential_address?: string;
  } | null>(null);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const lookupTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initial load tracking to prevent 5-6s flicker/reload
  const initialLoadedRef = useRef(false);

  // Fetch MITC profile & template
  const fetchMitc = useCallback(async (quiet = false) => {
    if (!quiet && !initialLoadedRef.current && !user?.mitc) setMitcLoading(true);
    try {
      const rawRes = await clientApi<{
        success?: boolean;
        data?: {
          profile: MitcProfile | null;
          has_mitc: boolean;
          template?: string;
          user?: { name: string; email: string; phone: string };
          kyc?: KycProfile | null;
        };
        profile?: MitcProfile | null;
        has_mitc?: boolean;
        template?: string;
        user?: { name: string; email: string; phone: string };
        kyc?: KycProfile | null;
      }>('/mitc');

      const data = (rawRes && typeof rawRes === 'object' && 'data' in rawRes && rawRes.data)
        ? rawRes.data
        : rawRes;

      if (data) {
        const profile = data.profile ?? null;
        setMitcProfile(profile);
        if (data.template) setMitcTemplate(data.template);

        if (profile) {
          setMobile(profile.mobile || '');
          setFatherName(profile.father_name || '');
          setDob(profile.date_of_birth ? profile.date_of_birth.slice(0, 10) : '');
          setFullName(profile.full_name || '');
          setEmail(profile.email || '');
          setPan(profile.pan_number || '');
          setAddress(profile.address || '');
        } else if (!initialLoadedRef.current) {
          // Initialize defaults only on first mount so user typing is not wiped out
          const defaultMobile = user?.phone || '';
          setMobile(defaultMobile);
          setFullName(user?.name || '');
          setEmail(user?.email || '');
          if (kycProfile) {
            setFatherName(kycProfile.father_name || '');
            setDob(kycProfile.date_of_birth ? kycProfile.date_of_birth.slice(0, 10) : '');
            setPan(kycProfile.pan_number || '');
            setAddress(kycProfile.address || '');
          }
          if (defaultMobile.replace(/\D/g, '').length >= 10) {
            void performMobileLookup(defaultMobile.replace(/\D/g, ''));
          }
        }
      }
    } catch {
      // Ignore
    } finally {
      initialLoadedRef.current = true;
      setMitcLoading(false);
    }
  }, [user?.id, user?.mitc, kycProfile?.id]);

  useEffect(() => {
    void fetchMitc();
  }, [fetchMitc]);

  // Clean up blob preview URL
  useEffect(() => {
    return () => {
      if (signaturePreviewUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(signaturePreviewUrl);
      }
    };
  }, [signaturePreviewUrl]);

  // Perform mobile number detection
  const performMobileLookup = async (digits: string) => {
    setLookupBusy(true);
    try {
      const res = await clientApi<{
        success: boolean;
        found: boolean;
        user?: {
          name?: string;
          full_name?: string;
          father_name?: string;
          fatherName?: string;
          dob?: string;
          date_of_birth?: string;
          email?: string;
          mobile?: string;
          phone?: string;
          pan?: string;
          pan_number?: string;
          address?: string;
          residential_address?: string;
        };
      }>(`/mitc/lookup-mobile?mobile=${encodeURIComponent(digits)}`);

      if (res?.found && res.user) {
        setDetectedUser(res.user);
      } else {
        setDetectedUser(null);
      }
    } catch {
      setDetectedUser(null);
    } finally {
      setLookupBusy(false);
    }
  };

  const handleMobileInputChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 10);
    setMobile(clean);
    setPrefilled(false);

    if (lookupTimeoutRef.current) clearTimeout(lookupTimeoutRef.current);

    if (clean.length < 10) {
      setDetectedUser(null);
      setLookupBusy(false);
      return;
    }

    setLookupBusy(true);
    lookupTimeoutRef.current = setTimeout(() => {
      void performMobileLookup(clean);
    }, 350);
  };

  const handlePrefillClick = () => {
    if (!detectedUser) return;

    if (detectedUser.name || detectedUser.full_name) {
      setFullName(detectedUser.name || detectedUser.full_name || '');
    }
    if (detectedUser.father_name || detectedUser.fatherName) {
      setFatherName(detectedUser.father_name || detectedUser.fatherName || '');
    }
    if (detectedUser.dob || detectedUser.date_of_birth) {
      const d = detectedUser.dob || detectedUser.date_of_birth || '';
      setDob(d.slice(0, 10));
    }
    if (detectedUser.email) {
      setEmail(detectedUser.email);
    }
    if (detectedUser.pan || detectedUser.pan_number) {
      setPan((detectedUser.pan || detectedUser.pan_number || '').toUpperCase());
    }
    if (detectedUser.address || detectedUser.residential_address) {
      setAddress(detectedUser.address || detectedUser.residential_address || '');
    }

    setPrefilled(true);
    void toast('Client details prefilled from database! Please upload signature.', 'success');
  };

  const handleSignatureSelect = (file: File | null) => {
    if (file && file.size > 10 * 1024 * 1024) {
      void toast('Signature file must be less than 10 MB.', 'error');
      return;
    }
    if (signaturePreviewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(signaturePreviewUrl);
    }
    setSignatureFile(file);
    setSignaturePreviewUrl(file ? URL.createObjectURL(file) : null);
    if (!file && signatureInputRef.current) {
      signatureInputRef.current.value = '';
    }
  };

  // Generate dynamic agreement preview text
  const generateDynamicAgreementText = () => {
    const template =
      mitcTemplate ||
      `MOST IMPORTANT TERMS AND CONDITIONS (MITC) AGREEMENT\n\n` +
      `This Most Important Terms and Conditions (MITC) Agreement is entered into between Worth Market Research and the Client:\n\n` +
      `â€¢ Full Legal Name       : {user_name}\n` +
      `â€¢ Father's Name         : {fathers_name}\n` +
      `â€¢ Date of Birth         : {dob}\n` +
      `â€¢ PAN Card Number       : {pan_number}\n` +
      `â€¢ Registered Mobile     : {mobile}\n` +
      `â€¢ Registered Email      : {email}\n` +
      `â€¢ Residential Address   : {address}\n\n` +
      `1. SEBI Regulatory Compliance: Research recommendations are strictly non-discretionary. Worth Market Research does NOT offer guaranteed returns or fund management.\n` +
      `2. Risk Disclosure: Equities and derivatives involve substantial market risk.\n` +
      `3. Client Signature: [Digitally Signed by {user_name}]\n\n` +
      `Executed on: ${new Date().toLocaleDateString('en-IN')}`;

    const replacements: Record<string, string> = {
      '{user_name}': fullName || user?.name || 'Client',
      '{fathers_name}': fatherName || 'â€”',
      '{dob}': dob ? formatDob(dob) : 'â€”',
      '{mobile}': mobile || user?.phone || 'â€”',
      '{email}': email || user?.email || 'â€”',
      '{pan_number}': pan ? pan.toUpperCase() : 'â€”',
      '{address}': address || 'â€”',
      '{agreement_date}': new Date().toLocaleDateString('en-IN'),
      '{signature}': `[Digitally Signed via Specimen Signature Attached by ${fullName || user?.name || 'Client'}]`,
    };

    const aliases: Record<string, string> = {
      username: '{user_name}',
      name: '{user_name}',
      client_name: '{user_name}',
      father_name: '{fathers_name}',
      fathername: '{fathers_name}',
      fathersname: '{fathers_name}',
      date_of_birth: '{dob}',
      phone: '{mobile}',
      mobile_number: '{mobile}',
      pan: '{pan_number}',
      pancard: '{pan_number}',
      date: '{agreement_date}',
      client_signature: '{signature}',
    };

    let result = template;
    for (const [alias, targetKey] of Object.entries(aliases)) {
      const regex = new RegExp('\\{\\s*' + alias + '\\s*\\}', 'gi');
      result = result.replace(regex, replacements[targetKey] || '');
    }
    for (const [key, val] of Object.entries(replacements)) {
      const bare = key.replace(/[{}]/g, '');
      const regex = new RegExp('\\{\\s*' + bare + '\\s*\\}', 'gi');
      result = result.replace(regex, val || '');
    }
    return result;
  };

  const validateStep1 = () => {
    if (!mobile || mobile.length !== 10) {
      void toast('Please enter a valid 10-digit mobile number.', 'error');
      return false;
    }
    if (!fatherName.trim()) {
      void toast("Please enter father's name.", 'error');
      return false;
    }
    if (!dob) {
      void toast('Please select date of birth.', 'error');
      return false;
    }
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    if (age < 18) {
      void toast('Signatory must be at least 18 years old to submit MITC agreement.', 'error');
      return false;
    }
    if (!fullName.trim()) {
      void toast('Please enter full name as per PAN card.', 'error');
      return false;
    }
    if (!email.trim() || !email.includes('@')) {
      void toast('Please enter a valid email address.', 'error');
      return false;
    }
    if (!pan.trim() || pan.length !== 10) {
      void toast('Please enter a valid 10-character PAN number.', 'error');
      return false;
    }
    if (!address.trim()) {
      void toast('Please enter residential address.', 'error');
      return false;
    }
    if (!signatureFile && !mitcProfile?.signature_image) {
      void toast('Please upload specimen signature image.', 'error');
      return false;
    }
    return true;
  };

  const handleGoToStep2 = () => {
    if (!validateStep1()) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validateStep1()) {
      setStep(1);
      return;
    }
    if (!agreementPreviewAccepted || !privacyPolicyAccepted) {
      void toast('Please confirm all statutory consent checkboxes.', 'error');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const fd = new FormData();
      fd.append('mobile', mobile);
      fd.append('fatherName', fatherName);
      fd.append('dob', dob);
      fd.append('fullName', fullName);
      fd.append('email', email);
      fd.append('pan', pan.toUpperCase());
      fd.append('address', address);
      if (signatureFile) {
        fd.append('signature', signatureFile);
      }
      fd.append('agreement_text', generateDynamicAgreementText());
      fd.append('agreement_preview', '1');
      fd.append('privacy_policy', '1');

      const res = await clientApi<{ success: boolean; message?: string }>('/mitc', {
        method: 'POST',
        body: fd,
      });

      void toast(res?.message || 'MITC Agreement submitted successfully!', 'success');
      setIsEditingRejected(false);
      setStep(1);
      setSubmitError(null);
      void fetchMitc();
    } catch (err) {
      const errorMsg = clientErrorMessage(err);
      setSubmitError(errorMsg);
      void toast(errorMsg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadAgreement = () => {
    void toast('Downloading MITC Agreement PDF...', 'success');
    const downloadUrl = getSecureUrl('/api/client/mitc/document/agreement-pdf?download=1');
    window.location.href = downloadUrl;
  };

  if (mitcLoading) {
    return (
      <div className="upzet-users-view" style={{ minHeight: '340px', display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={28} className="rotating" style={{ margin: '0 auto 12px', color: '#c8a050' }} />
          <p style={{ fontSize: '14px', margin: 0 }}>Loading MITC compliance recordsâ€¦</p>
        </div>
      </div>
    );
  }

  const hasExisting = !!mitcProfile;
  const rawStatus = (mitcProfile?.verification_status || (mitcProfile as any)?.status || '').toLowerCase();
  const isVerified = rawStatus === 'verified' || rawStatus === 'approved';
  const isPending = rawStatus === 'pending' || rawStatus === 'under_review' || rawStatus === 'under review';
  const isRejected = rawStatus === 'rejected';

  // If MITC is under review, show the exact pending review card layout matching KYC
  if (hasExisting && !isEditingRejected && isPending) {
    const refId = 'WM-MITC-' + String(mitcProfile.id).padStart(6, '0');

    return (
      <div className="upzet-users-view">
        <div
          className="upzet-card"
          style={{
            maxWidth: '820px',
            margin: '30px auto',
            padding: '48px 36px',
            textAlign: 'center',
            border: '1px solid #fde68a',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'rgba(245, 158, 11, 0.12)',
              color: '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 22px',
            }}
          >
            <Clock size={38} />
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
            Your MITC Agreement Verification is Under Review
          </h2>

          <p
            style={{
              fontSize: '14px',
              color: 'var(--text-muted)',
              lineHeight: 1.65,
              maxWidth: '580px',
              margin: '0 auto 18px',
            }}
          >
            Your statutory Most Important Terms &amp; Conditions (MITC) agreement and specimen signature have been securely received and are currently undergoing verification by our compliance desk. Once approved by the administrator, your verified agreement will be active.
          </p>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(245, 158, 11, 0.08)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              padding: '6px 16px',
              borderRadius: '20px',
              fontSize: '13px',
              color: '#d97706',
              fontWeight: 600,
            }}
          >
            <span>Reference ID:</span>
            <span style={{ fontFamily: 'monospace' }}>{refId}</span>
          </div>
        </div>
      </div>
    );
  }

  // If already submitted and verified: Render the full ditto MITC Show Page matching admin panel
  if (hasExisting && !isEditingRejected && isVerified) {
    const refId = 'WM-MITC-' + String(mitcProfile.id).padStart(6, '0');
    const directAgreementUrl = mitcProfile.download_url || mitcProfile.file_url || (mitcProfile.agreement_document ? (mitcProfile.agreement_document.startsWith('http') ? mitcProfile.agreement_document : `/storage/${mitcProfile.agreement_document}`) : null);
    const agreementPdfUrl = directAgreementUrl || getSecureUrl('/api/client/mitc/document/agreement-pdf');
    const agreementPreviewUrl = getSecureUrl('/api/client/mitc/document/agreement-pdf?preview=1');
    const agreementDownloadUrl = getSecureUrl('/api/client/mitc/document/agreement-pdf?download=1');
    const signatureUrl = getSecureUrl('/api/client/mitc/document/signature');
    const signatureDownloadUrl = getSecureUrl('/api/client/mitc/document/signature?download=1');

    return (
      <div className="user-show-page-wrapper">
        {/* Top Header Bar */}
        <div
          className="show-page-header"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '24px',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '10px',
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#10b981',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
                {mitcProfile.full_name || user?.name || 'MITC Compliance'}{' '}
                <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>
                  #{refId}
                </span>
              </h2>
              <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
                Most Important Terms and Conditions (MITC) Profile &amp; Compliance Details
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span className="status-pill verified" style={{ textTransform: 'capitalize' }}>
              <span className="status-dot verified" />
              MITC Verified
            </span>

            {/* View Agreement Button */}
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                window.open(agreementPreviewUrl, '_blank');
              }}
              style={{
                fontSize: '13px',
                padding: '8px 18px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                boxShadow: '0 4px 14px rgba(2, 132, 199, 0.35)',
                color: '#ffffff',
                fontWeight: 600,
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
              }}
              title="View MITC agreement document"
            >
              <FileText size={15} />
              <span>View Agreement</span>
            </button>

            {/* Download Agreement Button */}
            <a
              href={agreementDownloadUrl}
              download={`MITC_Agreement_${(mitcProfile.full_name || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`}
              onClick={() => {
                void toast('Downloading MITC Agreement PDF...', 'success');
              }}
              className="upzet-btn-secondary"
              style={{
                fontSize: '13px',
                padding: '8px 18px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
                color: '#ffffff',
                fontWeight: 600,
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
              }}
              title="Download statutory MITC Agreement PDF"
            >
              <Download size={15} />
              <span>Download Agreement</span>
            </a>
          </div>
        </div>

        {/* Main Responsive Grid: Left Profile Card, Right Tabbed Details */}
        <div className="user-show-grid">
          {/* Left Side: Summary Card */}
          <div className="upzet-card" style={{ padding: '24px', textAlign: 'center' }}>
            <div
              style={{
                width: '88px',
                height: '88px',
                borderRadius: '50%',
                margin: '0 auto 16px',
                border: '3px solid #10b981',
                overflow: 'hidden',
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(16, 185, 129, 0.08)',
                fontSize: '28px',
                fontWeight: 700,
                color: '#10b981',
              }}
            >
              {initials(mitcProfile.full_name || user?.name || 'M')}
            </div>

            <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main, #0f172a)' }}>
              {mitcProfile.full_name || 'â€”'}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: '0 0 16px' }}>
              {mitcProfile.email || 'No email registered'}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', fontSize: '13px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted, #64748b)' }}>Mobile Phone</span>
                <strong style={{ color: 'var(--text-main, #0f172a)' }}>{mitcProfile.mobile || 'â€”'}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted, #64748b)' }}>PAN Number</span>
                <strong style={{ fontFamily: 'monospace', color: 'var(--text-main, #0f172a)' }}>
                  {mitcProfile.pan_number || 'â€”'}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-muted, #64748b)' }}>Reference ID</span>
                <strong style={{ fontFamily: 'monospace', color: '#c8a050' }}>{refId}</strong>
              </div>
            </div>

            {/* Status Box */}
            <div
              style={{
                marginTop: '24px',
                padding: '16px',
                borderRadius: '8px',
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
                <CheckCircle2 size={18} style={{ color: '#10b981' }} />
                <span style={{ color: '#15803d' }}>MITC Verified &amp; Accepted</span>
              </div>

              {mitcProfile.verified_at && (
                <small style={{ display: 'block', color: '#15803d' }}>
                  Approved: {formatDateTime(mitcProfile.verified_at)}
                </small>
              )}

              {mitcProfile.admin_remarks && (
                <div style={{ marginTop: '6px', fontSize: '12px', color: '#475569' }}>
                  <strong>Remarks:</strong> {mitcProfile.admin_remarks}
                </div>
              )}
            </div>
          </div>

          {/* Right Side: Tabbed Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Navigation Pills */}
            <div
              style={{
                display: 'flex',
                gap: '10px',
                borderBottom: '2px solid var(--border-color, #e2e8f0)',
                paddingBottom: '12px',
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 18px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: activeTab === 'profile' ? 700 : 500,
                  backgroundColor: activeTab === 'profile' ? '#0284c7' : 'var(--bg-card, #f8fafc)',
                  color: activeTab === 'profile' ? '#ffffff' : 'var(--text-muted, #475569)',
                  border: activeTab === 'profile' ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                  boxShadow: activeTab === 'profile' ? '0 3px 8px rgba(2, 132, 199, 0.28)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <UserIcon size={16} />
                <span>Applicant &amp; Identity</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 18px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: activeTab === 'documents' ? 700 : 500,
                  backgroundColor: activeTab === 'documents' ? '#0284c7' : 'var(--bg-card, #f8fafc)',
                  color: activeTab === 'documents' ? '#ffffff' : 'var(--text-muted, #475569)',
                  border: activeTab === 'documents' ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                  boxShadow: activeTab === 'documents' ? '0 3px 8px rgba(2, 132, 199, 0.28)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <FileText size={16} />
                <span>Signature Document</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('consent')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '9px 18px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: activeTab === 'consent' ? 700 : 500,
                  backgroundColor: activeTab === 'consent' ? '#0284c7' : 'var(--bg-card, #f8fafc)',
                  color: activeTab === 'consent' ? '#ffffff' : 'var(--text-muted, #475569)',
                  border: activeTab === 'consent' ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                  boxShadow: activeTab === 'consent' ? '0 3px 8px rgba(2, 132, 199, 0.28)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <ShieldCheck size={16} />
                <span>Consent &amp; Audit Trail</span>
              </button>
            </div>

            {/* Tab 1: Applicant & Identity */}
            {activeTab === 'profile' && (
              <div className="upzet-card" style={{ padding: '24px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={18} style={{ color: '#0d9488' }} />
                  <span>Identity &amp; Account Information</span>
                </h4>

                <div className="user-detail-2col-grid">
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Full Legal Name</small>
                    <p style={{ fontWeight: 600, fontSize: '15px' }}>{mitcProfile.full_name || 'Not provided'}</p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>PAN Card Number</small>
                    <p style={{ fontWeight: 600, fontSize: '15px', fontFamily: 'monospace' }}>
                      {mitcProfile.pan_number || 'Not provided'}
                    </p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Father&apos;s Name</small>
                    <p style={{ fontWeight: 600 }}>{mitcProfile.father_name || 'Not provided'}</p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Date of Birth</small>
                    <p style={{ fontWeight: 600 }}>{mitcProfile.date_of_birth ? formatDate(mitcProfile.date_of_birth) : 'Not provided'}</p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Mobile Phone</small>
                    <p style={{ fontWeight: 600 }}>{mitcProfile.mobile || 'â€”'}</p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Email Address</small>
                    <p style={{ fontWeight: 600 }}>{mitcProfile.email || 'â€”'}</p>
                  </div>
                  <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Residential Address</small>
                    <p style={{ fontWeight: 600 }}>{mitcProfile.address || 'Not provided'}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Signature Document */}
            {activeTab === 'documents' && (
              <div className="upzet-card" style={{ padding: '24px' }}>
                <div className="kyc-docs-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr)', maxWidth: '580px' }}>
                  {/* Signature Card */}
                  <div
                    style={{
                      border: '1px solid var(--border-color, #e2e8f0)',
                      borderRadius: '10px',
                      padding: '14px',
                      background: 'var(--card-bg, #ffffff)',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <div>
                        <h5 style={{ fontWeight: 600, fontSize: '13.5px', margin: 0, color: 'var(--text-main, #0f172a)' }}>
                          Client Signature Specimen
                        </h5>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted, #64748b)' }}>Authorized Signature Proof</span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          type="button"
                          title="View Signature in Modal"
                          onClick={() => {
                            setPreviewModalDoc({ title: 'Client Signature Specimen', url: signatureUrl, type: 'signature' });
                            setZoomScale(1);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            background: 'var(--bg-app, #f8fafc)',
                            color: 'var(--primary-teal, #0d9488)',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Maximize2 size={13} />
                          <span>View Document</span>
                        </button>

                        <button
                          type="button"
                          title="Download Client Signature Specimen"
                          onClick={() => {
                            window.open(signatureDownloadUrl, '_blank');
                            toast('Downloading Signature...', 'success');
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 10px',
                            borderRadius: '6px',
                            border: '1px solid rgba(16, 185, 129, 0.4)',
                            background: 'rgba(16, 185, 129, 0.08)',
                            color: '#059669',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          <Download size={13} />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>

                    {/* Preview Box */}
                    <div
                      onClick={() => {
                        setPreviewModalDoc({ title: 'Client Signature Specimen', url: signatureUrl, type: 'signature' });
                        setZoomScale(1);
                      }}
                      style={{
                        height: '180px',
                        borderRadius: '8px',
                        background: '#f8fafc',
                        border: '1px dashed var(--border-color, #cbd5e1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        overflow: 'hidden',
                        position: 'relative',
                      }}
                    >
                      <img
                        src={signatureUrl}
                        alt="Client Specimen Signature"
                        style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Consent & Audit Trail */}
            {activeTab === 'consent' && (
              <div className="upzet-card" style={{ padding: '24px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={18} style={{ color: '#0d9488' }} />
                  <span>Statutory Consent &amp; Audit Trail</span>
                </h4>

                <div className="user-detail-2col-grid">
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Agreement Preview Accepted</small>
                    <p style={{ fontWeight: 600, color: mitcProfile.agreement_preview_accepted ? '#15803d' : '#b45309' }}>
                      {mitcProfile.agreement_preview_accepted ? 'âœ“ Confirmed & Accepted Online' : 'Pending / Not Recorded'}
                    </p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Privacy Policy Accepted</small>
                    <p style={{ fontWeight: 600, color: mitcProfile.privacy_policy_accepted ? '#15803d' : '#b45309' }}>
                      {mitcProfile.privacy_policy_accepted ? 'âœ“ Confirmed & Accepted Online' : 'Pending / Not Recorded'}
                    </p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Submission Timestamp</small>
                    <p style={{ fontWeight: 600 }}>{formatDateTime(mitcProfile.declaration_accepted_at || mitcProfile.created_at)}</p>
                  </div>
                  <div className="detail-item">
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Submitter IP Address</small>
                    <p style={{ fontWeight: 600, fontFamily: 'monospace' }}>{mitcProfile.ip_address || 'â€”'}</p>
                  </div>
                  <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                    <small style={{ color: 'var(--text-muted, #64748b)' }}>Device / User Agent</small>
                    <p style={{ fontWeight: 500, fontSize: '12px', color: 'var(--text-muted, #64748b)', wordBreak: 'break-all' }}>
                      {mitcProfile.user_agent || 'Web Client'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Fullscreen Lightbox Modal */}
        {previewModalDoc && (
          <div
            onClick={() => setPreviewModalDoc(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99999,
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px',
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="kyc-modal-dialog"
              style={{
                backgroundColor: 'var(--bg-card, #ffffff)',
                borderRadius: '12px',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
                width: '100%',
                maxWidth: '840px',
                maxHeight: '88vh',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                border: '1px solid var(--border-color, #e2e8f0)',
              }}
            >
              {/* Modal Header */}
              <div
                className="kyc-modal-header"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 20px',
                  borderBottom: '1px solid var(--border-color, #e2e8f0)',
                  background: 'var(--bg-card-hover, #f8fafc)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: '#0284c7',
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <FileText size={18} />
                  </div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                      {previewModalDoc.title}
                    </h3>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)' }}>
                      Applicant: {mitcProfile.full_name} (#{refId})
                    </span>
                  </div>
                </div>

                {/* Controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {/* Luxury Download Button */}
                  <button
                    type="button"
                    title="Download Document / PDF"
                    onClick={() => {
                      if (previewModalDoc.title.includes('Agreement') || previewModalDoc.type === 'agreement-pdf') {
                        void handleDownloadAgreement();
                      } else {
                        const downloadUrl = previewModalDoc.url.includes('?') ? `${previewModalDoc.url}&download=1` : `${previewModalDoc.url}?download=1`;
                        const anchor = document.createElement('a');
                        anchor.href = downloadUrl;
                        anchor.setAttribute('download', `${previewModalDoc.title.replace(/\s+/g, '_')}`);
                        anchor.setAttribute('target', '_blank');
                        document.body.appendChild(anchor);
                        anchor.click();
                        document.body.removeChild(anchor);
                        void toast(`Downloading ${previewModalDoc.title}...`, 'success');
                      }
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '6px 14px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      boxShadow: '0 3px 10px rgba(16, 185, 129, 0.35)',
                      color: '#ffffff',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: 'none',
                      letterSpacing: '0.3px',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Download size={14} />
                    <span>Download Document</span>
                  </button>

                  <button
                    type="button"
                    title="Zoom Out"
                    className="kyc-modal-btn"
                    onClick={() => setZoomScale((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '30px',
                      height: '30px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      background: 'var(--bg-card, #ffffff)',
                      color: 'var(--text-main, #334155)',
                      cursor: 'pointer',
                    }}
                  >
                    <ZoomOut size={15} />
                  </button>
                  <span style={{ fontSize: '11.5px', fontWeight: 600, minWidth: '40px', textAlign: 'center', color: 'var(--text-muted, #475569)' }}>
                    {Math.round(zoomScale * 100)}%
                  </span>
                  <button
                    type="button"
                    title="Zoom In"
                    className="kyc-modal-btn"
                    onClick={() => setZoomScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))))}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '30px',
                      height: '30px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      background: 'var(--bg-card, #ffffff)',
                      color: 'var(--text-main, #334155)',
                      cursor: 'pointer',
                    }}
                  >
                    <ZoomIn size={15} />
                  </button>
                  <button
                    type="button"
                    title="Reset Zoom"
                    className="kyc-modal-btn"
                    onClick={() => setZoomScale(1)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '30px',
                      height: '30px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      background: 'var(--bg-card, #ffffff)',
                      color: 'var(--text-main, #334155)',
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={14} />
                  </button>

                  <div style={{ width: '1px', height: '18px', background: 'var(--border-color, #cbd5e1)', margin: '0 4px' }} />

                  <button
                    type="button"
                    title="Close Modal (Esc)"
                    className="kyc-modal-btn"
                    onClick={() => setPreviewModalDoc(null)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '32px',
                      height: '32px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color, #cbd5e1)',
                      background: 'var(--bg-card, #ffffff)',
                      color: 'var(--text-muted, #475569)',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div
                style={{
                  padding: '20px',
                  background: '#0f172a',
                  overflow: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: '360px',
                  maxHeight: 'calc(88vh - 75px)',
                }}
              >
                {previewModalDoc.url.toLowerCase().split('?')[0].endsWith('.pdf') || previewModalDoc.url.includes('agreement-pdf') || previewModalDoc.type === 'agreement-pdf' ? (
                  <iframe
                    src={previewModalDoc.url}
                    title={previewModalDoc.title}
                    style={{
                      width: '100%',
                      height: '580px',
                      border: 'none',
                      borderRadius: '8px',
                      background: '#ffffff',
                    }}
                  />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                    <img
                      src={previewModalDoc.url}
                      alt={previewModalDoc.title}
                      style={{
                        maxWidth: '100%',
                        maxHeight: 'calc(88vh - 120px)',
                        objectFit: 'contain',
                        borderRadius: '6px',
                        transform: `scale(${zoomScale})`,
                        transformOrigin: 'center center',
                        transition: 'transform 0.15s ease',
                        boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // If already submitted and requires revision (rejected status)
  if (hasExisting && !isEditingRejected && isRejected) {
    const refId = 'WM-MITC-' + String(mitcProfile.id).padStart(6, '0');

    return (
      <div className="upzet-users-view">
        {/* Status Hero Card */}
        <div
          className="upzet-card"
          style={{
            marginBottom: '24px',
            padding: '28px 32px',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            background: 'rgba(239, 68, 68, 0.04)',
            borderRadius: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '14px',
                  display: 'grid',
                  placeItems: 'center',
                  background: 'rgba(239, 68, 68, 0.15)',
                  color: '#ef4444',
                }}
              >
                <XCircle size={28} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: '19px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                    MITC Application Requires Revision
                  </h2>
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '12px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      background: '#ef4444',
                      color: '#ffffff',
                    }}
                  >
                    {mitcProfile.verification_status}
                  </span>
                </div>
                <p style={{ margin: '6px 0 0', fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
                  {`Your application was not approved: ${mitcProfile.rejection_reason || 'Please review your details and re-upload clear signature.'}`}
                </p>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Reference ID</span>
              <strong style={{ fontSize: '14px', fontFamily: 'monospace', color: '#c8a050' }}>{refId}</strong>
            </div>
          </div>

          <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                setIsEditingRejected(true);
                setStep(1);
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <span>Revise &amp; Resubmit MITC Agreement</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==================== MITC SUBMISSION FORM (2 STEPS) ====================
  return (
    <div className="upzet-users-view">
      {/* Header Info */}
      <div style={{ marginBottom: '24px' }}>
        <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--text-muted, #64748b)' }}>
          Please complete and digitally sign your statutory Most Important Terms &amp; Conditions (MITC) agreement.
        </p>
      </div>

      {/* Step Indicator (Matching Website format) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '14px', marginBottom: '28px' }}>
        <div
          className="mitc-step-pill"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 18px',
            borderRadius: '24px',
            background: step === 1 ? 'rgba(200, 160, 80, 0.15)' : 'rgba(16, 185, 129, 0.12)',
            border: step === 1 ? '1px solid var(--gold, #c8a050)' : '1px solid #10b981',
            color: step === 1 ? 'var(--gold, #c8a050)' : '#10b981',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: step === 1 ? 'var(--gold, #c8a050)' : '#10b981',
              color: step === 1 ? '#000' : '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            {step > 1 ? 'âœ“' : '1'}
          </span>
          <span>1. Applicant Details</span>
        </div>

        <div style={{ width: '36px', height: '2px', background: 'rgba(255, 255, 255, 0.12)' }} />

        <div
          className="mitc-step-pill"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 18px',
            borderRadius: '24px',
            background: step === 2 ? 'rgba(200, 160, 80, 0.15)' : 'rgba(255, 255, 255, 0.04)',
            border: step === 2 ? '1px solid var(--gold, #c8a050)' : '1px solid rgba(255, 255, 255, 0.12)',
            color: step === 2 ? 'var(--gold, #c8a050)' : 'var(--text-muted)',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          <span
            style={{
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              background: step === 2 ? 'var(--gold, #c8a050)' : 'rgba(255, 255, 255, 0.15)',
              color: step === 2 ? '#000' : '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            2
          </span>
          <span>2. Agreement &amp; Consent</span>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* ==================== STEP 1: FORM DETAILS ==================== */}
        {step === 1 && (
          <div>
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">01</div>
                <div>
                  <h2>Applicant Particulars &amp; Statutory Details</h2>
                  <p>All details must match the PAN Card linked with your Demat and Bank account records.</p>
                </div>
              </div>

              <div className="form-fields-grid" style={{ marginTop: '22px' }}>
                {/* 1. Mobile Number (Slot 1 with Auto-Lookup & Soft Animated Prefill) */}
                <div className="form-field-group">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <label htmlFor="client-mitc-mobile" style={{ margin: 0 }}>
                      Mobile Number <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                    </label>

                    {/* Soft animated detected user badge & prefill button */}
                    {detectedUser && (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          animation: 'fadeInSlide 0.3s ease-out forwards',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '11px',
                            color: '#10b981',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: 'rgba(16, 185, 129, 0.12)',
                            border: '1px solid rgba(16, 185, 129, 0.3)',
                            padding: '2px 8px',
                            borderRadius: '12px',
                          }}
                        >
                          <span>ðŸ‘¤</span>
                          <span>{detectedUser.name || detectedUser.full_name || 'Client'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={handlePrefillClick}
                          style={{
                            background: prefilled ? '#10b981' : 'linear-gradient(135deg, #c8a050, #e0b865)',
                            color: prefilled ? '#fff' : '#000',
                            fontWeight: 700,
                            fontSize: '10.5px',
                            padding: '2px 10px',
                            borderRadius: '12px',
                            border: 'none',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            boxShadow: '0 2px 6px rgba(200, 160, 80, 0.3)',
                          }}
                        >
                          {prefilled ? <Check size={12} /> : <Sparkles size={12} />}
                          <span>{prefilled ? 'Prefilled' : 'Prefill'}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="input-icon-wrap" style={{ position: 'relative' }}>
                    <Phone size={16} className="input-lead-icon" />
                    <input
                      id="client-mitc-mobile"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      placeholder="Enter 10-digit mobile number"
                      value={mobile}
                      onChange={e => handleMobileInputChange(e.target.value)}
                      required
                    />
                    {lookupBusy && (
                      <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)' }}>
                        <RefreshCw size={14} className="rotating" style={{ color: '#c8a050' }} />
                      </span>
                    )}
                  </div>
                  <small className="text-muted" style={{ fontSize: '11px', marginTop: '4px', display: 'block' }}>
                    Enter 10-digit registered number to auto-detect and prefill records.
                  </small>
                </div>

                {/* 2. Father's Name */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-father">
                    Father's Name <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <UserIcon size={16} className="input-lead-icon" />
                    <input
                      id="client-mitc-father"
                      type="text"
                      placeholder="Enter father's full name"
                      value={fatherName}
                      onChange={e => setFatherName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* 3. Date of Birth */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-dob">
                    Date of Birth <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Calendar size={16} className="input-lead-icon" />
                    <input
                      id="client-mitc-dob"
                      type="date"
                      value={dob}
                      onChange={e => setDob(e.target.value)}
                      max={new Date(Date.now() - 18 * 365.25 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}
                      required
                    />
                  </div>
                  <small className="text-muted" style={{ fontSize: '11px', marginTop: '4px', display: 'block' }}>
                    Must be at least 18 years old.
                  </small>
                </div>

                {/* 4. Full Name (Swapped with Mobile Number slot) */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-fullname">
                    Full Name <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <UserIcon size={16} className="input-lead-icon" />
                    <input
                      id="client-mitc-fullname"
                      type="text"
                      placeholder="Enter name as per PAN card"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* 5. Email Address */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-email">
                    Email Address <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Mail size={16} className="input-lead-icon" />
                    <input
                      id="client-mitc-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* 6. PAN Card Number */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-pan">
                    PAN Card Number <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <CreditCard size={16} className="input-lead-icon" />
                    <input
                      id="client-mitc-pan"
                      type="text"
                      maxLength={10}
                      placeholder="ABCDE1234F"
                      value={pan}
                      onChange={e => setPan(e.target.value.toUpperCase())}
                      required
                      style={{ textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}
                    />
                  </div>
                </div>

                {/* 7. Residential Address (col 6) */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-address">
                    Residential Address <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="input-icon-wrap" style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <MapPin
                      size={16}
                      className="input-lead-icon"
                      style={{
                        position: 'absolute',
                        left: '12px',
                        top: '12px',
                        color: '#94a3b8',
                        pointerEvents: 'none',
                        zIndex: 2,
                      }}
                    />
                    <textarea
                      id="client-mitc-address"
                      rows={3}
                      placeholder="Enter complete residential address matching records"
                      value={address}
                      onChange={e => setAddress(e.target.value)}
                      required
                      style={{
                        width: '100%',
                        height: '100%',
                        minHeight: '94px',
                        resize: 'vertical',
                        paddingLeft: '38px',
                        paddingTop: '10px',
                        paddingRight: '14px',
                        paddingBottom: '10px',
                        boxSizing: 'border-box',
                      }}
                    />
                  </div>
                </div>

                {/* 8. Client Specimen Signature (col 6, in the same row) */}
                <div className="form-field-group">
                  <label htmlFor="client-mitc-sig-file">
                    Client Specimen Signature <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <div className="mitc-upload-card" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '94px', margin: 0, padding: '10px 14px' }}>
                    <input
                      type="file"
                      ref={signatureInputRef}
                      id="client-mitc-sig-file"
                      accept="image/jpeg,image/png,image/jpg"
                      style={{ display: 'none' }}
                      onChange={e => handleSignatureSelect(e.target.files?.[0] || null)}
                    />

                    {signatureFile ? (
                      <div className="mitc-file-attached" style={{ padding: '6px 10px' }}>
                        <div className="mitc-file-badge">âœ“ Attached</div>
                        <div className="mitc-file-thumb">
                          {signaturePreviewUrl ? (
                            <img
                              src={signaturePreviewUrl}
                              alt="Signature Preview"
                              className="mitc-thumb-img"
                              style={{ maxHeight: '42px', objectFit: 'contain', background: '#fff', padding: '2px', borderRadius: '4px' }}
                            />
                          ) : (
                            <FileText size={24} className="text-amber-500" />
                          )}
                        </div>
                        <div className="mitc-file-info" style={{ minWidth: 0, flex: 1 }}>
                          <span className="mitc-file-label" style={{ fontSize: '11px' }}>Signature</span>
                          <span className="mitc-file-name" title={signatureFile.name} style={{ fontSize: '11.5px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{signatureFile.name}</span>
                          <span className="mitc-file-size" style={{ fontSize: '10px' }}>{(signatureFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="mitc-file-actions" style={{ gap: '4px' }}>
                          <button type="button" className="mitc-btn-change" onClick={() => signatureInputRef.current?.click()} style={{ padding: '3px 8px', fontSize: '11px' }}>Change</button>
                          <button type="button" className="mitc-btn-remove" onClick={() => handleSignatureSelect(null)} style={{ padding: '3px 8px', fontSize: '11px' }}>Remove</button>
                        </div>
                      </div>
                    ) : mitcProfile?.signature_image ? (
                      <div className="mitc-file-attached" style={{ padding: '6px 10px' }}>
                        <div className="mitc-file-badge">âœ“ On File</div>
                        <div className="mitc-file-thumb">
                          <FileText size={24} className="text-emerald-500" />
                        </div>
                        <div className="mitc-file-info" style={{ minWidth: 0, flex: 1 }}>
                          <span className="mitc-file-label" style={{ fontSize: '11px' }}>Specimen Signature</span>
                          <span className="mitc-file-size" style={{ color: '#10b981', fontSize: '11px' }}>Saved on Record</span>
                        </div>
                        <div className="mitc-file-actions" style={{ gap: '4px' }}>
                          <button
                            type="button"
                            className="mitc-btn-change"
                            onClick={() => onViewDoc?.('Client Signature', getSecureUrl('/api/client/mitc/document/signature'))}
                            style={{ padding: '3px 8px', fontSize: '11px' }}
                          >
                            View
                          </button>
                          <button type="button" className="mitc-btn-change" onClick={() => signatureInputRef.current?.click()} style={{ padding: '3px 8px', fontSize: '11px' }}>Replace</button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="client-mitc-sig-file" className="mitc-upload-label" style={{ cursor: 'pointer', padding: '10px 12px', margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                        <div className="mitc-upload-icon" style={{ marginBottom: '4px' }}>
                          <UploadCloud size={22} />
                        </div>
                        <span className="mitc-upload-title" style={{ fontSize: '12.5px', fontWeight: 600 }}>
                          Upload Signature <span className="text-danger" style={{ color: '#ef4444' }}>*</span>
                        </span>
                        <span className="mitc-upload-hint" style={{ fontSize: '11px', marginTop: '2px', color: 'var(--text-muted)' }}>JPG, PNG on white paper (Max 10MB)</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* Continue to Step 2 Button */}
              <div style={{ marginTop: '28px', display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="upzet-btn-primary"
                  onClick={handleGoToStep2}
                  style={{ padding: '12px 28px', fontSize: '13.5px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <span>Continue to Agreement</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== STEP 2: REVIEW & CONSENT ==================== */}
        {step === 2 && (
          <div>
            {/* Applicant Summary Card */}
            <div className="upzet-card" style={{ marginBottom: '22px', padding: '22px 26px', borderRadius: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                <h4 style={{ margin: 0, fontSize: '15px', color: '#c8a050', fontWeight: 600 }}>
                  Applicant Summary
                </h4>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '12px', textDecoration: 'underline', cursor: 'pointer' }}
                >
                  Edit details
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', fontSize: '13px' }}>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px' }}>Client Name</span>
                  <strong style={{ color: 'var(--text-main)' }}>{fullName}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px' }}>PAN Card</span>
                  <strong style={{ fontFamily: 'monospace', color: 'var(--text-main)' }}>{pan}</strong>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px' }}>Mobile &amp; Email</span>
                  <span style={{ color: 'var(--text-main)' }}>{mobile} â€¢ {email}</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-muted)', fontSize: '11px' }}>Signature Attached</span>
                  <span style={{ color: '#10b981', fontWeight: 600 }}>âœ“ Attached</span>
                </div>
              </div>
            </div>

            {/* Agreement Preview Card with Toggle */}
            <div
              className="upzet-card"
              style={{
                marginBottom: '22px',
                padding: '24px',
                borderRadius: '16px',
                background: 'rgba(200, 160, 80, 0.04)',
                border: '1px solid rgba(200, 160, 80, 0.25)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Scale size={20} style={{ color: '#c8a050' }} />
                  <div>
                    <h4 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: 'var(--text-main)' }}>
                      Most Important Terms and Conditions (MITC) Agreement
                    </h4>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted)' }}>
                      SEBI Regulatory Research Advisory Terms
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  className="upzet-btn-secondary"
                  onClick={() => setAgreementAccordionOpen(o => !o)}
                  style={{ fontSize: '12.5px', padding: '6px 14px' }}
                >
                  {agreementAccordionOpen ? 'Hide Agreement â†‘' : 'View Agreement â†“'}
                </button>
              </div>

              <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', margin: '0 0 10px' }}>
                This customized MITC agreement outlines your trading advisory terms, SEBI compliance disclosures, and rights. Click <strong>View Agreement</strong> to inspect all statutory clauses with your particulars.
              </p>

              {agreementAccordionOpen && (
                <div
                  style={{
                    marginTop: '14px',
                    padding: '20px',
                    borderRadius: '8px',
                    background: 'rgba(0,0,0,0.5)',
                    border: '1px solid rgba(200, 160, 80, 0.3)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontSize: '13px',
                    lineHeight: '1.7',
                    maxHeight: '380px',
                    overflowY: 'auto',
                    fontFamily: 'monospace',
                    color: 'var(--text-main)',
                  }}
                >
                  {generateDynamicAgreementText()}
                </div>
              )}
            </div>

            {/* Regulatory Consent Checkboxes */}
            <div className="upzet-card" style={{ marginBottom: '26px', padding: '22px 26px', borderRadius: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={agreementPreviewAccepted}
                    onChange={e => setAgreementPreviewAccepted(e.target.checked)}
                    required
                    style={{ marginTop: '3px', accentColor: '#c8a050', width: '18px', height: '18px' }}
                  />
                  <span style={{ fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.5 }}>
                    <strong>I Agree:</strong> I have reviewed, understood, and accept all the terms, conditions, risk disclosures, and regulatory clauses specified in this MITC Agreement.
                  </span>
                </label>

                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={privacyPolicyAccepted}
                    onChange={e => setPrivacyPolicyAccepted(e.target.checked)}
                    required
                    style={{ marginTop: '3px', accentColor: '#c8a050', width: '18px', height: '18px' }}
                  />
                  <span style={{ fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.5 }}>
                    <strong>Privacy Policy:</strong> I have read and agree to the Privacy Policy and authorize processing of my compliance records.
                  </span>
                </label>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={() => setStep(1)}
                style={{ padding: '12px 24px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <ArrowLeft size={16} />
                <span>Back to Edit</span>
              </button>

              <button
                type="submit"
                className="upzet-btn-primary"
                disabled={submitting || !agreementPreviewAccepted || !privacyPolicyAccepted}
                style={{ padding: '12px 32px', minWidth: '220px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                {submitting ? (
                  <>
                    <span className="upzet-spinner-sm" />
                    <span>Submitting Agreementâ€¦</span>
                  </>
                ) : (
                  <>
                    <span>Submit MITC Agreement</span>
                    <ArrowUpRight size={16} />
                  </>
                )}
              </button>
            </div>

            {submitError && (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 18px',
                  borderRadius: '8px',
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid #ef4444',
                  color: '#ef4444',
                  fontSize: '13.5px',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  justifyContent: 'flex-end',
                }}
              >
                <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                <span>{submitError}</span>
              </div>
            )}
          </div>
        )}
      </form>

      <style jsx>{`
        @keyframes fadeInSlide {
          from {
            opacity: 0;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
