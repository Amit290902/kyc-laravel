'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  FileCheck2,
  CreditCard,
  Hash,
  Calendar,
  User as UserIcon,
  MapPin,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  Eye,
  Lock,
  AlertTriangle,
  Phone,
  Mail,
  UploadCloud,
  FileText,
  ArrowUpRight,
} from 'lucide-react';
import { clientApi, clientErrorMessage, getClientToken } from '@/lib/clientApi';
import type { ClientUser, KycProfile, ApiResult } from '@/lib/types';
import { toast } from '@/lib/alerts';
import { formatDate, formatDob } from '@/lib/format';
import ClientPendingReviewCard from './ClientPendingReviewCard';

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar',
  'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi NCR',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand',
  'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra',
  'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
  'Uttarakhand', 'West Bengal'
];

function formatDateForInput(val?: string | null): string {
  if (!val) return '';
  const clean = String(val).trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(clean)) {
    return clean.slice(0, 10);
  }
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
  if (dmyMatch) {
    const day = dmyMatch[1].padStart(2, '0');
    const month = dmyMatch[2].padStart(2, '0');
    const year = dmyMatch[3];
    return `${year}-${month}-${day}`;
  }
  const d = new Date(clean);
  if (!isNaN(d.getTime())) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return '';
}

interface ClientKycTabProps {
  user: ClientUser;
  kycProfile: KycProfile | null;
  onViewDoc: (title: string, url: string) => void;
  onKycUpdated: (profile: KycProfile) => void;
  onRefreshMe?: () => Promise<void>;
  onNavigateProfile?: () => void;
}

export default function ClientKycTab({
  user,
  kycProfile,
  onViewDoc,
  onKycUpdated,
  onRefreshMe,
  onNavigateProfile,
}: ClientKycTabProps) {
  const kycStatusLower = String(kycProfile?.verification_status || user.kyc_status || '').toLowerCase();
  const isKycApproved = kycStatusLower === 'verified' || kycStatusLower === 'approved';
  const isKycPending = kycStatusLower === 'pending' || kycStatusLower === 'under_review' || kycStatusLower === 'under review';
  const isKycRejected = kycStatusLower === 'rejected';

  // Section 01: Personal Information
  const [kycFullName, setKycFullName] = useState('');
  const [kycFatherName, setKycFatherName] = useState('');
  const [kycMotherName, setKycMotherName] = useState('');
  const [kycDob, setKycDob] = useState('');
  const [kycGender, setKycGender] = useState('Male');
  const [kycMaritalStatus, setKycMaritalStatus] = useState('Single');

  // Section 02: Contact & Identification
  const [kycMobile, setKycMobile] = useState('');
  const [kycEmail, setKycEmail] = useState('');
  const [kycPan, setKycPan] = useState('');
  const [kycAadhaar, setKycAadhaar] = useState('');

  // Section 03: Residential Address
  const [kycAddress1, setKycAddress1] = useState('');
  const [kycAddress2, setKycAddress2] = useState('');
  const [kycCity, setKycCity] = useState('');
  const [kycState, setKycState] = useState('Maharashtra');
  const [kycPincode, setKycPincode] = useState('');

  // Section 04: Financial & Risk Profiling
  const [kycOccupation, setKycOccupation] = useState('Salaried');
  const [kycIncomeRange, setKycIncomeRange] = useState('₹5 Lakhs - ₹10 Lakhs');
  const [kycExperience, setKycExperience] = useState('1 - 3 Years');
  const [kycIsPep, setKycIsPep] = useState('0');

  // Section 05: Document Proofs
  const [panFile, setPanFile] = useState<File | null>(null);
  const [panBackFile, setPanBackFile] = useState<File | null>(null);
  const [aadhaarFrontFile, setAadhaarFrontFile] = useState<File | null>(null);
  const [aadhaarBackFile, setAadhaarBackFile] = useState<File | null>(null);

  // Section 06: Regulatory Undertaking Checkboxes
  const [kycDeclaration1, setKycDeclaration1] = useState(true);
  const [kycDeclaration2, setKycDeclaration2] = useState(true);
  const [kycDeclaration3, setKycDeclaration3] = useState(true);
  const [kycDeclaration4, setKycDeclaration4] = useState(true);
  const [showMitcMore, setShowMitcMore] = useState(false);
  const [showMitcAgreement, setShowMitcAgreement] = useState(false);
  const [mitcAgreementWarning, setMitcAgreementWarning] = useState(false);
  const [mitcTemplateText, setMitcTemplateText] = useState<string>('');
  const [signatureFile, setSignatureFile] = useState<File | null>(null);

  useEffect(() => {
    let active = true;
    clientApi<ApiResult<{ template?: string }>>('/mitc/template')
      .then(res => {
        if (active && res.data?.template) {
          setMitcTemplateText(res.data.template);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const liveMitcAgreementText = useMemo(() => {
    if (!mitcTemplateText) return '';
    const userName = kycFullName.trim() || '[Pending]';
    const fatherName = kycFatherName.trim() || '[Pending]';
    const dob = kycDob.trim() || '[Pending]';
    const mobile = kycMobile.trim() || '[Pending]';
    const email = kycEmail.trim() || '[Pending]';
    const pan = (kycPan.trim() || '[Pending]').toUpperCase();
    const address = [kycAddress1, kycAddress2, kycCity, kycState, kycPincode]
      .map(v => v.trim())
      .filter(Boolean)
      .join(', ') || '[Pending]';
    const today = new Date();
    const todayStr = `${String(today.getDate()).padStart(2, '0')}/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()}`;

    const replacements: Record<string, string> = {
      '{user_name}': userName,
      '{fathers_name}': fatherName,
      '{dob}': dob,
      '{mobile}': mobile,
      '{email}': email,
      '{pan_number}': pan,
      '{address}': address,
      '{agreement_date}': todayStr,
      '{signature}': `[Digitally Signed via Specimen Signature Attached by ${userName}]`,
    };

    const aliases: Record<string, string> = {
      username: '{user_name}',
      usrname: '{user_name}',
      name: '{user_name}',
      client_name: '{user_name}',
      father_name: '{fathers_name}',
      fathername: '{fathers_name}',
      fathersname: '{fathers_name}',
      date_of_birth: '{dob}',
      birth_date: '{dob}',
      phone: '{mobile}',
      mobile_number: '{mobile}',
      pan: '{pan_number}',
      pancard: '{pan_number}',
      date: '{agreement_date}',
      today_date: '{agreement_date}',
      client_signature: '{signature}',
      user_signature: '{signature}',
    };

    let result = mitcTemplateText;
    for (const [alias, targetKey] of Object.entries(aliases)) {
      result = result.replace(new RegExp(`\\{\\s*${alias}\\s*\\}`, 'gi'), replacements[targetKey] ?? '');
    }
    for (const [key, val] of Object.entries(replacements)) {
      result = result.split(key).join(val);
    }
    return result;
  }, [mitcTemplateText, kycFullName, kycFatherName, kycDob, kycMobile, kycEmail, kycPan, kycAddress1, kycAddress2, kycCity, kycState, kycPincode]);

  const panInputRef = useRef<HTMLInputElement>(null);
  const panBackInputRef = useRef<HTMLInputElement>(null);
  const aadhaarFrontInputRef = useRef<HTMLInputElement>(null);
  const aadhaarBackInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);

  const [panPreviewUrl, setPanPreviewUrl] = useState<string | null>(null);
  const [panBackPreviewUrl, setPanBackPreviewUrl] = useState<string | null>(null);
  const [aadhaarFrontPreviewUrl, setAadhaarFrontPreviewUrl] = useState<string | null>(null);
  const [aadhaarBackPreviewUrl, setAadhaarBackPreviewUrl] = useState<string | null>(null);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);

  const [submittingKyc, setSubmittingKyc] = useState(false);
  const [kycSubmitError, setKycSubmitError] = useState<string | null>(null);

  // Cleanup blob preview URLs
  useEffect(() => {
    return () => {
      if (panPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(panPreviewUrl);
      if (panBackPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(panBackPreviewUrl);
      if (aadhaarFrontPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(aadhaarFrontPreviewUrl);
      if (aadhaarBackPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(aadhaarBackPreviewUrl);
      if (signaturePreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(signaturePreviewUrl);
    };
  }, [panPreviewUrl, panBackPreviewUrl, aadhaarFrontPreviewUrl, aadhaarBackPreviewUrl, signaturePreviewUrl]);

  // Populate form fields
  useEffect(() => {
    if (kycProfile) {
      setKycFullName(kycProfile.full_name || user?.name || '');
      setKycFatherName(kycProfile.father_name || '');
      setKycMotherName(kycProfile.mother_name || '');
      setKycDob(formatDateForInput(kycProfile.date_of_birth));
      setKycGender(kycProfile.gender || 'Male');
      setKycMaritalStatus(kycProfile.marital_status || 'Single');
      setKycMobile(kycProfile.phone || (kycProfile as any).mobile || user?.phone || '');
      setKycEmail(kycProfile.email || user?.email || '');
      setKycPan(kycProfile.pan_number || '');
      setKycAadhaar(kycProfile.aadhaar_number || kycProfile.aadhaar_last_four || '');
      setKycAddress1(kycProfile.address || '');
      setKycAddress2(kycProfile.address_line2 || '');
      setKycCity(kycProfile.city || '');
      setKycState(kycProfile.state || 'Maharashtra');
      setKycPincode(kycProfile.pincode || '');
      setKycOccupation(kycProfile.occupation || 'Salaried');
      setKycIncomeRange(kycProfile.income_range || '₹5 Lakhs - ₹10 Lakhs');
      setKycExperience(kycProfile.experience || '1 - 3 Years');
      setKycIsPep(typeof kycProfile.is_pep !== 'undefined' ? (kycProfile.is_pep ? '1' : '0') : '0');
    } else if (user) {
      if (user.name) setKycFullName(prev => prev || (user.name ?? ''));
      if (user.phone) setKycMobile(prev => prev || (user.phone ?? ''));
      if (user.email) setKycEmail(prev => prev || (user.email ?? ''));
    }
  }, [kycProfile, user]);

  // Handle file uploads
  function handleKycFileChange(type: 'pan' | 'panBack' | 'aadhaarFront' | 'aadhaarBack' | 'signature', file: File | null) {
    if (file && file.size > 5 * 1024 * 1024) {
      void toast('Document file must be less than 5 MB.', 'error');
      return;
    }
    if (type === 'pan') {
      if (panPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(panPreviewUrl);
      setPanFile(file);
      setPanPreviewUrl(file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      if (!file && panInputRef.current) panInputRef.current.value = '';
    } else if (type === 'panBack') {
      if (panBackPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(panBackPreviewUrl);
      setPanBackFile(file);
      setPanBackPreviewUrl(file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      if (!file && panBackInputRef.current) panBackInputRef.current.value = '';
    } else if (type === 'aadhaarFront') {
      if (aadhaarFrontPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(aadhaarFrontPreviewUrl);
      setAadhaarFrontFile(file);
      setAadhaarFrontPreviewUrl(file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      if (!file && aadhaarFrontInputRef.current) aadhaarFrontInputRef.current.value = '';
    } else if (type === 'aadhaarBack') {
      if (aadhaarBackPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(aadhaarBackPreviewUrl);
      setAadhaarBackFile(file);
      setAadhaarBackPreviewUrl(file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      if (!file && aadhaarBackInputRef.current) aadhaarBackInputRef.current.value = '';
    } else if (type === 'signature') {
      if (signaturePreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(signaturePreviewUrl);
      setSignatureFile(file);
      setSignaturePreviewUrl(file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null);
      if (!file && signatureInputRef.current) signatureInputRef.current.value = '';
    }
  }

  // Resolve secure document URL
  const resolveDocUrl = useCallback((
    docType: 'pan' | 'pan-back' | 'aadhaar-front' | 'aadhaar-back' | 'signature',
    directUrl?: string | null
  ): string => {
    const raw = directUrl || (kycProfile ? (kycProfile as any)[`${docType.replace('-', '_')}_url`] || (kycProfile as any)[`${docType.replace('-', '_')}_image_url`] : null);
    const token = getClientToken();
    const tokenParam = token ? `?token=${encodeURIComponent(token)}` : '';

    if (raw && typeof raw === 'string' && raw.trim()) {
      if (raw.includes('token=') || raw.startsWith('blob:') || raw.startsWith('data:')) {
        return raw;
      }
      const sep = raw.includes('?') ? '&' : '?';
      return token ? `${raw}${sep}token=${encodeURIComponent(token)}` : raw;
    }

    return `/api/client/kyc/document/${docType}${tokenParam}`;
  }, [kycProfile]);

  const hasPanFrontOnRecord = !!(
    kycProfile?.pan_document_url ||
    (kycProfile as any)?.pan_document ||
    (kycProfile as any)?.has_pan_document
  );
  const hasPanBackOnRecord = !!(
    kycProfile?.pan_back_url ||
    (kycProfile as any)?.pan_back_image ||
    (kycProfile as any)?.pan_back_image_url ||
    (kycProfile as any)?.has_pan_back
  );
  const hasAadhaarFrontOnRecord = !!(
    kycProfile?.aadhaar_front_url ||
    (kycProfile as any)?.aadhaar_front_image ||
    (kycProfile as any)?.aadhaar_front_image_url ||
    (kycProfile as any)?.has_aadhaar_front
  );
  const hasAadhaarBackOnRecord = !!(
    kycProfile?.aadhaar_back_url ||
    (kycProfile as any)?.aadhaar_back_image ||
    (kycProfile as any)?.aadhaar_back_image_url ||
    (kycProfile as any)?.has_aadhaar_back
  );
  const hasSignatureOnRecord = !!(
    (kycProfile as any)?.signature_url ||
    (kycProfile as any)?.signature_image ||
    (kycProfile as any)?.signature_image_url ||
    (kycProfile as any)?.has_signature
  );

  const panFrontDocUrl = resolveDocUrl('pan', kycProfile?.pan_document_url);
  const panBackDocUrl = resolveDocUrl('pan-back', kycProfile?.pan_back_url || (kycProfile as any)?.pan_back_image_url);
  const aadhaarFrontDocUrl = resolveDocUrl('aadhaar-front', kycProfile?.aadhaar_front_url || (kycProfile as any)?.aadhaar_front_image_url);
  const aadhaarBackDocUrl = resolveDocUrl('aadhaar-back', kycProfile?.aadhaar_back_url || (kycProfile as any)?.aadhaar_back_image_url);
  const signatureDocUrl = resolveDocUrl('signature', (kycProfile as any)?.signature_url || (kycProfile as any)?.signature_image_url);

  // Handle KYC Submit
  async function handleKycSubmit(e: React.FormEvent) {
    e.preventDefault();

    const nameRegex = /^[A-Za-z\s]+$/;
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
    const aadhaarRegex = /^\d{12}$/;

    if (!kycFullName.trim() || !nameRegex.test(kycFullName.trim())) {
      void toast('Full Legal Name must contain only letters and spaces (no special characters or numbers).', 'error');
      return;
    }
    if (kycFatherName.trim() && !nameRegex.test(kycFatherName.trim())) {
      void toast("Father's / Spouse's Name must contain only letters and spaces (no special characters or numbers).", 'error');
      return;
    }
    if (kycMotherName.trim() && !nameRegex.test(kycMotherName.trim())) {
      void toast("Mother's Name must contain only letters and spaces (no special characters or numbers).", 'error');
      return;
    }
    if (!panRegex.test(kycPan.trim().toUpperCase())) {
      void toast('Please enter a valid 10-character PAN number (e.g. ABCDE1234F).', 'error');
      return;
    }
    if (!aadhaarRegex.test(kycAadhaar.replace(/\D/g, ''))) {
      void toast('Please enter a valid 12-digit Aadhaar card number.', 'error');
      return;
    }
    if (!/^\d{10}$/.test(kycMobile.replace(/\D/g, ''))) {
      void toast('Please enter a valid 10-digit mobile number.', 'error');
      return;
    }

    if (!kycDeclaration1 || !kycDeclaration2 || !kycDeclaration3 || !kycDeclaration4) {
      void toast('Please accept all regulatory declarations including the MITC Agreement.', 'error');
      return;
    }

    if (!signatureFile && !hasSignatureOnRecord) {
      void toast('Please upload your Specimen Signature for the MITC Agreement.', 'error');
      return;
    }

    if (!panFile && !hasPanFrontOnRecord) {
      void toast('Please upload your PAN Card Front copy.', 'error');
      return;
    }
    if (!panBackFile && !hasPanBackOnRecord) {
      void toast('Please upload your PAN Card Back copy.', 'error');
      return;
    }
    if (!aadhaarFrontFile && !hasAadhaarFrontOnRecord) {
      void toast('Please upload your Aadhaar Front copy.', 'error');
      return;
    }
    if (!aadhaarBackFile && !hasAadhaarBackOnRecord) {
      void toast('Please upload your Aadhaar Back copy.', 'error');
      return;
    }

    if (kycDob) {
      const birth = new Date(kycDob);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      if (age < 18) {
        void toast('You must be at least 18 years old to complete KYC verification.', 'error');
        return;
      }
    }

    setSubmittingKyc(true);
    setKycSubmitError(null);
    try {
      const formData = new FormData();
      formData.append('fullName', kycFullName);
      formData.append('full_name', kycFullName);
      formData.append('fatherSpouseName', kycFatherName);
      formData.append('father_name', kycFatherName);
      formData.append('motherName', kycMotherName);
      formData.append('mother_name', kycMotherName);
      formData.append('dob', kycDob);
      formData.append('date_of_birth', kycDob);
      formData.append('gender', kycGender);
      formData.append('maritalStatus', kycMaritalStatus);
      formData.append('marital_status', kycMaritalStatus);
      formData.append('mobile', kycMobile);
      formData.append('phone', kycMobile);
      formData.append('email', kycEmail);
      formData.append('pan', kycPan);
      formData.append('pan_number', kycPan);
      formData.append('aadhaar', kycAadhaar);
      formData.append('aadhaar_number', kycAadhaar);
      formData.append('address1', kycAddress1);
      formData.append('address', kycAddress1);
      formData.append('address2', kycAddress2);
      formData.append('address_line2', kycAddress2);
      formData.append('city', kycCity);
      formData.append('state', kycState);
      formData.append('pincode', kycPincode);
      formData.append('country', 'India');
      formData.append('occupation', kycOccupation);
      formData.append('incomeRange', kycIncomeRange);
      formData.append('income_range', kycIncomeRange);
      formData.append('experience', kycExperience);
      formData.append('is_pep', kycIsPep);

      if (panFile) {
        formData.append('panDoc', panFile);
        formData.append('pan_document', panFile);
      }
      if (panBackFile) {
        formData.append('panBack', panBackFile);
        formData.append('pan_back_image', panBackFile);
        formData.append('pan_back_document', panBackFile);
      }
      if (aadhaarFrontFile) {
        formData.append('aadhaarFront', aadhaarFrontFile);
        formData.append('aadhaar_front_document', aadhaarFrontFile);
        formData.append('aadhaar_front_image', aadhaarFrontFile);
      }
      if (aadhaarBackFile) {
        formData.append('aadhaarBack', aadhaarBackFile);
        formData.append('aadhaar_back_document', aadhaarBackFile);
        formData.append('aadhaar_back_image', aadhaarBackFile);
      }
      if (kycDeclaration4) {
        formData.append('declaration4', '1');
        formData.append('mitc_accepted', '1');
      }
      if (signatureFile) {
        formData.append('signature', signatureFile);
        formData.append('signature_image', signatureFile);
      }

      const res = await clientApi<ApiResult<{ profile?: KycProfile; kyc?: KycProfile; digio?: { workflow_url?: string } }>>('/submit-kyc', {
        method: 'POST',
        body: formData,
      });

      const updated = res.data?.profile || res.data?.kyc || null;
      if (updated) {
        onKycUpdated(updated);
      }
      if (res.data?.digio?.workflow_url) {
        window.open(res.data.digio.workflow_url, '_blank', 'noopener,noreferrer');
      }
      setSignatureFile(null);
      setPanFile(null);
      setPanBackFile(null);
      setAadhaarFrontFile(null);
      setAadhaarBackFile(null);
      setPanPreviewUrl(null);
      setPanBackPreviewUrl(null);
      setAadhaarFrontPreviewUrl(null);
      setAadhaarBackPreviewUrl(null);
      void toast(res.message || 'KYC application submitted successfully for review!');
      setKycSubmitError(null);
      if (onRefreshMe) {
        void onRefreshMe();
      }
    } catch (err) {
      const msg = clientErrorMessage(err);
      setKycSubmitError(msg);
      void toast(msg, 'error');
    } finally {
      setSubmittingKyc(false);
    }
  }

  // If KYC verification is currently pending review, show the locked status card
  if (isKycPending) {
    return <ClientPendingReviewCard user={user} onViewProfile={onNavigateProfile} />;
  }

  return (
    <div className="upzet-users-view">
      {isKycRejected && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '12px',
            padding: '20px 24px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '16px',
            boxShadow: '0 2px 6px rgba(239, 68, 68, 0.08)',
            marginBottom: '24px',
          }}
        >
          <XCircle size={28} style={{ flexShrink: 0, marginTop: '2px', color: '#dc2626' }} />
          <div style={{ width: '100%' }}>
            <h3 style={{ fontSize: '16px', color: '#991b1b', fontWeight: 700, margin: '0 0 6px' }}>
              KYC Verification Action Required — Application Rejected
            </h3>
            <div
              style={{
                background: '#ffffff',
                border: '1px solid #fca5a5',
                borderRadius: '8px',
                padding: '12px 16px',
                margin: '8px 0 10px',
              }}
            >
              <div
                style={{
                  fontSize: '11px',
                  color: '#7f1d1d',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  fontWeight: 700,
                  marginBottom: '4px',
                }}
              >
                Compliance Officer Rejection Reason / Remarks:
              </div>
              <p style={{ fontSize: '14px', color: '#991b1b', margin: 0, fontWeight: 600, lineHeight: 1.5 }}>
                {kycProfile?.rejection_reason ||
                  kycProfile?.admin_remarks ||
                  'Your document submission was rejected due to blurry images or mismatch in personal details.'}
              </p>
            </div>
            <p style={{ fontSize: '13px', color: '#b91c1c', margin: 0, lineHeight: 1.55 }}>
              Please review your details in the form below, upload fresh and clear copies of your documents, and
              resubmit your KYC verification application.
            </p>
          </div>
        </div>
      )}

      {/* Submitted KYC View (Rendered when approved or verified) */}
      {kycProfile && !isKycRejected ? (
        <div className="upzet-card" style={{ maxWidth: '960px', margin: '0 auto', width: '100%', padding: '28px' }}>
          {/* Top Badges */}
          <div className="dialog-top-bar" style={{ marginBottom: '18px' }}>
            <div className="dialog-badge-group">
              <span className="dialog-eyebrow">CLIENT IDENTITY RECORD</span>
              <span
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  backgroundColor: isKycApproved ? '#ecfdf5' : isKycPending ? '#fffbeb' : '#fef2f2',
                  color: isKycApproved ? '#059669' : isKycPending ? '#b45309' : '#dc2626',
                  border: `1px solid ${isKycApproved ? '#a7f3d0' : isKycPending ? '#fde68a' : '#fecaca'}`,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: isKycApproved ? '#10b981' : isKycPending ? '#f59e0b' : '#ef4444',
                  }}
                />
                <span>{isKycApproved ? 'VERIFIED' : (kycProfile.verification_status?.toUpperCase() || 'UNDER REVIEW')}</span>
              </span>
            </div>
          </div>

          {/* Profile Header */}
          <div className="user-show-profile" style={{ marginBottom: '24px' }}>
            <div className="show-avatar-large">
              <span className="show-avatar-initials">
                <FileCheck2 size={28} />
              </span>
            </div>
            <h2 className="show-user-name" style={{ fontSize: '20px' }}>
              {user.name}
            </h2>
            <span className="show-user-role">{user.email}</span>
          </div>

          {/* Detail Items Grid */}
          <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
            {/* PAN Number */}
            <div className="detail-row">
              <div className="detail-label">
                <CreditCard size={15} />
                <span>PAN Number</span>
              </div>
              <div className="detail-value-wrap" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong className="detail-value font-mono">
                  {kycProfile.pan_number || 'Not provided'}
                </strong>
              </div>
            </div>

            {/* Aadhaar Number */}
            <div className="detail-row">
              <div className="detail-label">
                <Hash size={15} />
                <span>Aadhaar Number</span>
              </div>
              <div className="detail-value-wrap">
                <strong className="detail-value font-mono">
                  {kycProfile.aadhaar_number || kycProfile.aadhaar_last_four || 'Not provided'}
                </strong>
              </div>
            </div>

            {/* Date of Birth */}
            <div className="detail-row">
              <div className="detail-label">
                <Calendar size={15} />
                <span>Date of Birth</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value">{formatDob(kycProfile.date_of_birth)}</span>
              </div>
            </div>

            {/* Father's Name */}
            <div className="detail-row">
              <div className="detail-label">
                <UserIcon size={15} />
                <span>Father&apos;s Name</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value">{kycProfile.father_name || 'Not provided'}</span>
              </div>
            </div>

            {/* Address */}
            <div className="detail-row">
              <div className="detail-label">
                <MapPin size={15} />
                <span>Address</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value">
                  {kycProfile.address || '—'}
                  {kycProfile.city && `, ${kycProfile.city}`}
                  {kycProfile.state && `, ${kycProfile.state}`}
                  {kycProfile.pincode && ` - ${kycProfile.pincode}`}
                </span>
              </div>
            </div>

            {/* Audit Info */}
            <div className="detail-row">
              <div className="detail-label">
                {isKycApproved ? (
                  <CheckCircle2 size={15} className="text-emerald-500" />
                ) : isKycRejected ? (
                  <XCircle size={15} className="text-red-500" />
                ) : (
                  <Clock size={15} className="text-amber-500" />
                )}
                <span>Submission Status</span>
              </div>
              <div className="detail-value-wrap">
                <span style={{ fontWeight: 600 }}>
                  {isKycApproved
                    ? 'Approved by Compliance Team'
                    : isKycRejected
                    ? 'Rejected'
                    : 'Submitted & Under Administrative Review'}
                </span>
                {kycProfile.verified_at && (
                  <small className="text-muted ml-2">at {formatDate(kycProfile.verified_at)}</small>
                )}
              </div>
            </div>
          </div>

          {/* Document Uploads Preview Cards (Exact 2x2 Grid) */}
          <div style={{ marginTop: '28px', borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main, #0f172a)' }}>
                  Statutory Verification Documents
                </h3>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted, #64748b)', margin: 0 }}>
                  SEBI regulatory record: 2 rows layout (PAN Card Front &amp; Back in Row 1; Aadhaar Card Front &amp; Back in Row 2).
                </p>
              </div>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '20px',
                  background: isKycApproved ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                  color: isKycApproved ? '#059669' : '#d97706',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  border: `1px solid ${isKycApproved ? '#a7f3d0' : '#fde68a'}`,
                }}
              >
                <ShieldCheck size={13} />
                <span>{isKycApproved ? 'SEBI Verified Docs' : 'Documents Under Review'}</span>
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* ROW 1: PAN CARD (FRONT & BACK) */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  <span>PAN CARD (FRONT &amp; BACK)</span>
                </div>
                <div className="kyc-docs-2x2-grid">
                  {/* PAN Front */}
                  {(() => {
                    const url = resolveDocUrl('pan', kycProfile.pan_document_url);
                    const hasDoc = !!(kycProfile.pan_document_url || (kycProfile as any).pan_document);
                    return (
                      <div className="kyc-preview-card" style={{ border: '1px solid var(--border-color)', borderRadius: '12px', background: 'var(--bg-card, #ffffff)', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '13px', display: 'block', color: 'var(--text-main, #0f172a)' }}>PAN Card (Front)</strong>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Tax identity with photo &amp; signature</span>
                          </div>
                          <span style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '10.5px', fontWeight: 700, backgroundColor: hasDoc ? '#ecfdf5' : '#f1f5f9', color: hasDoc ? '#059669' : '#64748b', border: `1px solid ${hasDoc ? '#a7f3d0' : '#e2e8f0'}`, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: hasDoc ? '#10b981' : '#94a3b8' }} />
                            {hasDoc ? 'Uploaded' : 'On Record'}
                          </span>
                        </div>
                        <div style={{ position: 'relative', height: '210px', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }} onClick={() => onViewDoc('PAN Card (Front)', url)} title="Click to view full PAN Card (Front)">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="PAN Card (Front)" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.25s ease' }} onError={e => {
                            const target = e.currentTarget;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.doc-fallback-view')) {
                              const fb = document.createElement('div');
                              fb.className = 'doc-fallback-view';
                              fb.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:20px;text-align:center;color:var(--text-muted);gap:8px;';
                              fb.innerHTML = '<div style="width:40px;height:40px;border-radius:50%;background:rgba(37,99,235,0.08);color:#2563eb;display:flex;align-items:center;justify-content:center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg></div><strong style="font-size:12px;color:var(--text-primary);font-weight:600;">Secure PAN Document</strong><span style="font-size:11px;">Verified record on file</span>';
                              parent.appendChild(fb);
                            }
                          }} />
                          <div className="kyc-hover-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s ease', backdropFilter: 'blur(2px)' }}>
                            <span style={{ background: '#ffffff', color: '#0f172a', padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                              <Eye size={14} />
                              <span>Preview Full Resolution</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* PAN Back */}
                  {(() => {
                    const url = resolveDocUrl('pan-back', kycProfile.pan_back_url || (kycProfile as any).pan_back_image_url);
                    const hasDoc = !!(kycProfile.pan_back_url || (kycProfile as any).pan_back_image || (kycProfile as any).pan_back_image_url);
                    return (
                      <div className="kyc-preview-card" style={{ border: '1px solid var(--border-color)', borderRadius: '12px', background: 'var(--bg-card, #ffffff)', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '13px', display: 'block', color: 'var(--text-main, #0f172a)' }}>PAN Card (Back)</strong>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Tax identity reverse barcode &amp; serial</span>
                          </div>
                          <span style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '10.5px', fontWeight: 700, backgroundColor: hasDoc ? '#ecfdf5' : '#f1f5f9', color: hasDoc ? '#059669' : '#64748b', border: `1px solid ${hasDoc ? '#a7f3d0' : '#e2e8f0'}`, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: hasDoc ? '#10b981' : '#94a3b8' }} />
                            {hasDoc ? 'Uploaded' : 'On Record'}
                          </span>
                        </div>
                        <div style={{ position: 'relative', height: '210px', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }} onClick={() => onViewDoc('PAN Card (Back)', url)} title="Click to view full PAN Card (Back)">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="PAN Card (Back)" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.25s ease' }} onError={e => {
                            const target = e.currentTarget;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.doc-fallback-view')) {
                              const fb = document.createElement('div');
                              fb.className = 'doc-fallback-view';
                              fb.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:20px;text-align:center;color:var(--text-muted);gap:8px;';
                              fb.innerHTML = '<div style="width:40px;height:40px;border-radius:50%;background:rgba(37,99,235,0.08);color:#2563eb;display:flex;align-items:center;justify-content:center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg></div><strong style="font-size:12px;color:var(--text-primary);font-weight:600;">Secure PAN Reverse</strong><span style="font-size:11px;">Verified record on file</span>';
                              parent.appendChild(fb);
                            }
                          }} />
                          <div className="kyc-hover-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s ease', backdropFilter: 'blur(2px)' }}>
                            <span style={{ background: '#ffffff', color: '#0f172a', padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                              <Eye size={14} />
                              <span>Preview Full Resolution</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* ROW 2: AADHAAR CARD (FRONT & BACK) */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                  <span>AADHAAR CARD (FRONT &amp; BACK)</span>
                </div>
                <div className="kyc-docs-2x2-grid">
                  {/* Aadhaar Front */}
                  {(() => {
                    const url = resolveDocUrl('aadhaar-front', kycProfile.aadhaar_front_url || (kycProfile as any).aadhaar_front_image_url);
                    const hasDoc = !!(kycProfile.aadhaar_front_url || (kycProfile as any).aadhaar_front_image || (kycProfile as any).aadhaar_front_image_url);
                    return (
                      <div className="kyc-preview-card" style={{ border: '1px solid var(--border-color)', borderRadius: '12px', background: 'var(--bg-card, #ffffff)', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '13px', display: 'block', color: 'var(--text-main, #0f172a)' }}>Aadhaar Card (Front)</strong>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>UIDAI identity front with photograph</span>
                          </div>
                          <span style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '10.5px', fontWeight: 700, backgroundColor: hasDoc ? '#ecfdf5' : '#f1f5f9', color: hasDoc ? '#059669' : '#64748b', border: `1px solid ${hasDoc ? '#a7f3d0' : '#e2e8f0'}`, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: hasDoc ? '#10b981' : '#94a3b8' }} />
                            {hasDoc ? 'Uploaded' : 'On Record'}
                          </span>
                        </div>
                        <div style={{ position: 'relative', height: '210px', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }} onClick={() => onViewDoc('Aadhaar Card (Front)', url)} title="Click to view full Aadhaar Card (Front)">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="Aadhaar Card (Front)" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.25s ease' }} onError={e => {
                            const target = e.currentTarget;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.doc-fallback-view')) {
                              const fb = document.createElement('div');
                              fb.className = 'doc-fallback-view';
                              fb.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:20px;text-align:center;color:var(--text-muted);gap:8px;';
                              fb.innerHTML = '<div style="width:40px;height:40px;border-radius:50%;background:rgba(16,185,129,0.08);color:#10b981;display:flex;align-items:center;justify-content:center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg></div><strong style="font-size:12px;color:var(--text-primary);font-weight:600;">Secure Aadhaar Front</strong><span style="font-size:11px;">Verified record on file</span>';
                              parent.appendChild(fb);
                            }
                          }} />
                          <div className="kyc-hover-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s ease', backdropFilter: 'blur(2px)' }}>
                            <span style={{ background: '#ffffff', color: '#0f172a', padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                              <Eye size={14} />
                              <span>Preview Full Resolution</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Aadhaar Back */}
                  {(() => {
                    const url = resolveDocUrl('aadhaar-back', kycProfile.aadhaar_back_url || (kycProfile as any).aadhaar_back_image_url);
                    const hasDoc = !!(kycProfile.aadhaar_back_url || (kycProfile as any).aadhaar_back_image || (kycProfile as any).aadhaar_back_image_url);
                    return (
                      <div className="kyc-preview-card" style={{ border: '1px solid var(--border-color)', borderRadius: '12px', background: 'var(--bg-card, #ffffff)', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
                        <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <div>
                            <strong style={{ fontSize: '13px', display: 'block', color: 'var(--text-main, #0f172a)' }}>Aadhaar Card (Back)</strong>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>UIDAI reverse side with residential address</span>
                          </div>
                          <span style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '10.5px', fontWeight: 700, backgroundColor: hasDoc ? '#ecfdf5' : '#f1f5f9', color: hasDoc ? '#059669' : '#64748b', border: `1px solid ${hasDoc ? '#a7f3d0' : '#e2e8f0'}`, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: hasDoc ? '#10b981' : '#94a3b8' }} />
                            {hasDoc ? 'Uploaded' : 'On Record'}
                          </span>
                        </div>
                        <div style={{ position: 'relative', height: '210px', background: 'var(--bg-app)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'pointer' }} onClick={() => onViewDoc('Aadhaar Card (Back)', url)} title="Click to view full Aadhaar Card (Back)">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={url} alt="Aadhaar Card (Back)" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.25s ease' }} onError={e => {
                            const target = e.currentTarget;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.doc-fallback-view')) {
                              const fb = document.createElement('div');
                              fb.className = 'doc-fallback-view';
                              fb.style.cssText = 'display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:20px;text-align:center;color:var(--text-muted);gap:8px;';
                              fb.innerHTML = '<div style="width:40px;height:40px;border-radius:50%;background:rgba(16,185,129,0.08);color:#10b981;display:flex;align-items:center;justify-content:center;"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg></div><strong style="font-size:12px;color:var(--text-primary);font-weight:600;">Secure Aadhaar Reverse</strong><span style="font-size:11px;">Verified record on file</span>';
                              parent.appendChild(fb);
                            }
                          }} />
                          <div className="kyc-hover-overlay" style={{ position: 'absolute', inset: 0, background: 'rgba(15, 23, 42, 0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s ease', backdropFilter: 'blur(2px)' }}>
                            <span style={{ background: '#ffffff', color: '#0f172a', padding: '7px 14px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}>
                              <Eye size={14} />
                              <span>Preview Full Resolution</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* KYC Submission / Resubmission Form */
        <div style={{ maxWidth: '960px', margin: '0 auto', width: '100%' }}>
          {/* Top Header & Badges */}
          <div className="user-form-header-row" style={{ marginBottom: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <h1 className="user-form-title" style={{ margin: 0 }}>
                {isKycRejected ? 'Resubmit KYC Verification' : 'KYC Verification Application'}
              </h1>
              <span className={isKycRejected ? 'nav-badge-red' : 'nav-badge-blue'}>
                {isKycRejected ? 'ACTION REQUIRED' : 'COMPLIANCE ONBOARDING'}
              </span>
            </div>

            <div className="user-form-header-right">
              <span className="badge-pill-soft" style={{ fontSize: '12px', padding: '6px 14px', borderRadius: '20px', background: 'rgba(59, 130, 246, 0.08)', color: '#2563eb', fontWeight: 600 }}>
                SEBI Regulatory Standard
              </span>
            </div>
          </div>

          <form onSubmit={handleKycSubmit} className="user-form-grid" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            {/* SECTION 01: Personal Information */}
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">01</div>
                <div>
                  <h2>Personal Information</h2>
                  <p>Provide your legal personal information exactly as printed on your official records.</p>
                </div>
              </div>

              <div className="form-fields-grid">
                {/* Full Legal Name */}
                <div className="form-field-group">
                  <label htmlFor="client-full-name">
                    Full Legal Name (as per PAN) <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <UserIcon size={16} className="input-lead-icon" />
                    <input
                      id="client-full-name"
                      type="text"
                      placeholder="e.g. Rajesh Kumar Sharma"
                      value={kycFullName}
                      onChange={e => setKycFullName(e.target.value.replace(/[^A-Za-z\s]/g, ''))}
                      required
                    />
                  </div>
                </div>

                {/* Father's / Spouse's Name */}
                <div className="form-field-group">
                  <label htmlFor="client-father-spouse">
                    Father&apos;s / Spouse&apos;s Name <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <UserIcon size={16} className="input-lead-icon" />
                    <input
                      id="client-father-spouse"
                      type="text"
                      placeholder="e.g. Anand Kumar Sharma"
                      value={kycFatherName}
                      onChange={e => setKycFatherName(e.target.value.replace(/[^A-Za-z\s]/g, ''))}
                      required
                    />
                  </div>
                </div>

                {/* Mother's Name */}
                <div className="form-field-group">
                  <label htmlFor="client-mother-name">
                    Mother&apos;s Name <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <UserIcon size={16} className="input-lead-icon" />
                    <input
                      id="client-mother-name"
                      type="text"
                      placeholder="e.g. Sunita Devi"
                      value={kycMotherName}
                      onChange={e => setKycMotherName(e.target.value.replace(/[^A-Za-z\s]/g, ''))}
                      required
                    />
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="form-field-group">
                  <label htmlFor="client-dob">
                    Date of Birth <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Calendar size={16} className="input-lead-icon" />
                    <input
                      id="client-dob"
                      type="date"
                      value={kycDob}
                      onChange={e => setKycDob(e.target.value)}
                      required
                      max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                    />
                  </div>
                  <small className="text-muted" style={{ fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
                    Applicant must be at least 18 years old to complete KYC verification.
                  </small>
                </div>

                {/* Gender */}
                <div className="form-field-group">
                  <label htmlFor="client-gender">
                    Gender <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-gender"
                    value={kycGender}
                    onChange={e => setKycGender(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Marital Status */}
                <div className="form-field-group">
                  <label htmlFor="client-marital-status">
                    Marital Status <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-marital-status"
                    value={kycMaritalStatus}
                    onChange={e => setKycMaritalStatus(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 02: Contact & Regulatory Identification */}
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">02</div>
                <div>
                  <h2>Contact &amp; Regulatory Identification</h2>
                  <p>Your contact details and statutory tax identification numbers for automated cross-verification.</p>
                </div>
              </div>

              <div className="form-fields-grid">
                {/* Mobile Number */}
                <div className="form-field-group">
                  <label htmlFor="client-mobile">
                    Mobile Number (WhatsApp Enabled) <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Phone size={16} className="input-lead-icon" />
                    <input
                      id="client-mobile"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      maxLength={10}
                      placeholder="Enter 10-digit mobile number"
                      value={kycMobile}
                      onChange={e => setKycMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      required
                    />
                  </div>
                  <small className="text-muted" style={{ fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
                    Used to deliver real-time research calls &amp; trading alerts.
                  </small>
                </div>

                {/* Email Address */}
                <div className="form-field-group">
                  <label htmlFor="client-email">
                    Email Address <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Mail size={16} className="input-lead-icon" />
                    <input
                      id="client-email"
                      type="email"
                      placeholder="rajesh.sharma@example.com"
                      value={kycEmail}
                      onChange={e => setKycEmail(e.target.value)}
                      required
                    />
                  </div>
                  <small className="text-muted" style={{ fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
                    Official research reports &amp; invoice receipts will be sent here.
                  </small>
                </div>

                {/* PAN Number */}
                <div className="form-field-group">
                  <label htmlFor="client-pan">
                    Permanent Account Number (PAN) <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <CreditCard size={16} className="input-lead-icon" />
                    <input
                      id="client-pan"
                      type="text"
                      placeholder="ABCDE1234F"
                      value={kycPan}
                      onChange={e => setKycPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10))}
                      maxLength={10}
                      required
                      style={{ textTransform: 'uppercase', letterSpacing: '1.2px', fontWeight: 600 }}
                    />
                  </div>
                  <small className="text-muted" style={{ fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
                    Mandatory 10-character alphanumeric PAN as per Income Tax Dept.
                  </small>
                </div>

                {/* Aadhaar Number */}
                <div className="form-field-group">
                  <label htmlFor="client-aadhaar">
                    Aadhaar Card Number (UIDAI) <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Hash size={16} className="input-lead-icon" />
                    <input
                      id="client-aadhaar"
                      type="text"
                      placeholder="1234 5678 9012"
                      value={kycAadhaar}
                      onChange={e => setKycAadhaar(e.target.value.replace(/\D/g, '').slice(0, 12))}
                      maxLength={12}
                      required
                      style={{ letterSpacing: '1.2px', fontWeight: 600 }}
                    />
                  </div>
                  <small className="text-muted" style={{ fontSize: '11.5px', marginTop: '4px', display: 'block' }}>
                    12-digit UIDAI number. All data is processed via secure SSL.
                  </small>
                </div>
              </div>
            </div>

            {/* SECTION 03: Residential Address */}
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">03</div>
                <div>
                  <h2>Residential Address</h2>
                  <p>Your current permanent residence address matching your Aadhaar card or government ID.</p>
                </div>
              </div>

              <div className="form-fields-grid">
                {/* Address Line 1 */}
                <div className="form-field-group">
                  <label htmlFor="client-address1">
                    Address Line 1 (Flat / House / Building) <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <MapPin size={16} className="input-lead-icon" />
                    <input
                      id="client-address1"
                      type="text"
                      placeholder="e.g. Flat 402, Sunshine Heights"
                      value={kycAddress1}
                      onChange={e => setKycAddress1(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* Address Line 2 */}
                <div className="form-field-group">
                  <label htmlFor="client-address2">
                    Address Line 2 (Street / Road / Landmark)
                  </label>
                  <div className="input-icon-wrap">
                    <MapPin size={16} className="input-lead-icon" />
                    <input
                      id="client-address2"
                      type="text"
                      placeholder="e.g. Near HDFC Bank, Linking Road"
                      value={kycAddress2}
                      onChange={e => setKycAddress2(e.target.value)}
                    />
                  </div>
                </div>

                {/* City */}
                <div className="form-field-group">
                  <label htmlFor="client-city">
                    City / Town <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <MapPin size={16} className="input-lead-icon" />
                    <input
                      id="client-city"
                      type="text"
                      placeholder="e.g. Mumbai"
                      value={kycCity}
                      onChange={e => setKycCity(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {/* State */}
                <div className="form-field-group">
                  <label htmlFor="client-state">
                    State / Union Territory <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-state"
                    value={kycState}
                    onChange={e => setKycState(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                    required
                  >
                    {INDIAN_STATES.map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                {/* PIN Code */}
                <div className="form-field-group">
                  <label htmlFor="client-pincode">
                    PIN Code <span className="text-danger">*</span>
                  </label>
                  <div className="input-icon-wrap">
                    <Hash size={16} className="input-lead-icon" />
                    <input
                      id="client-pincode"
                      type="text"
                      placeholder="000000"
                      value={kycPincode}
                      onChange={e => setKycPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      maxLength={6}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 04: Financial & Risk Profiling */}
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">04</div>
                <div>
                  <h2>Financial &amp; Risk Profiling</h2>
                  <p>Statutory investor profiling as mandated by SEBI for suitability and risk categorization.</p>
                </div>
              </div>

              <div className="form-fields-grid">
                {/* Occupation */}
                <div className="form-field-group">
                  <label htmlFor="client-occupation">
                    Occupation / Employment Type <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-occupation"
                    value={kycOccupation}
                    onChange={e => setKycOccupation(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                  >
                    <option value="Salaried">Salaried (Private / Public / Govt)</option>
                    <option value="Self-Employed / Business">Self-Employed / Business</option>
                    <option value="Professional">Professional (Doctor, CA, Lawyer, Tech, etc.)</option>
                    <option value="Student">Student</option>
                    <option value="Retired">Retired</option>
                    <option value="Homemaker">Homemaker</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Annual Income Range */}
                <div className="form-field-group">
                  <label htmlFor="client-income-range">
                    Annual Income Range (Gross) <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-income-range"
                    value={kycIncomeRange}
                    onChange={e => setKycIncomeRange(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                  >
                    <option value="Below ₹1 Lakh">Below ₹1 Lakh</option>
                    <option value="₹1 Lakh - ₹5 Lakhs">₹1 Lakh - ₹5 Lakhs</option>
                    <option value="₹5 Lakhs - ₹10 Lakhs">₹5 Lakhs - ₹10 Lakhs</option>
                    <option value="₹10 Lakhs - ₹25 Lakhs">₹10 Lakhs - ₹25 Lakhs</option>
                    <option value="Above ₹25 Lakhs">Above ₹25 Lakhs</option>
                  </select>
                </div>

                {/* Experience */}
                <div className="form-field-group">
                  <label htmlFor="client-experience">
                    Trading &amp; Capital Market Experience <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-experience"
                    value={kycExperience}
                    onChange={e => setKycExperience(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                  >
                    <option value="Beginner / Less than 1 Year">Beginner / Less than 1 Year</option>
                    <option value="1 - 3 Years">1 - 3 Years</option>
                    <option value="3 - 5 Years">3 - 5 Years</option>
                    <option value="More than 5 Years">More than 5 Years</option>
                  </select>
                </div>

                {/* PEP */}
                <div className="form-field-group">
                  <label htmlFor="client-pep">
                    Politically Exposed Person (PEP) Status <span className="text-danger">*</span>
                  </label>
                  <select
                    id="client-pep"
                    value={kycIsPep}
                    onChange={e => setKycIsPep(e.target.value)}
                    className="upzet-select"
                    style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-input)', color: 'var(--text-main)', fontSize: '13.5px' }}
                  >
                    <option value="0">No — Not a Politically Exposed Person</option>
                    <option value="1">Yes — I am or related to a PEP</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 05: Document Verification (Upload ID Proofs) */}
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">05</div>
                <div>
                  <h2>Document Verification (Upload ID Proofs)</h2>
                  <p>As mandated under SEBI regulations &amp; PMLA, upload legible, un-cropped photos or PDFs of your Aadhaar Card and PAN Card.</p>
                </div>
              </div>

              {/* Aadhaar Card UIDAI Group */}
              <div className="kyc-doc-group">
                <div className="kyc-doc-title-row">
                  <div className="kyc-doc-title-left">
                    <div className="kyc-doc-icon-badge">
                      <CreditCard size={18} />
                    </div>
                    <div>
                      <h4>1. Aadhaar Card (UIDAI)</h4>
                      <span>Proof of Identity &amp; Permanent Address</span>
                    </div>
                  </div>
                  <span className="kyc-doc-pill">Mandatory</span>
                </div>

                <div className="mitc-upload-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', padding: 0 }}>
                  {/* Aadhaar Front */}
                  <div className="mitc-upload-card">
                    <input
                      type="file"
                      ref={aadhaarFrontInputRef}
                      id="client-aadhaar-front-file"
                      accept="image/*,application/pdf"
                      style={{ display: 'none' }}
                      onChange={e => handleKycFileChange('aadhaarFront', e.target.files?.[0] || null)}
                    />

                    {aadhaarFrontFile ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ New File Attached</div>
                        <div className="mitc-file-thumb">
                          {aadhaarFrontPreviewUrl ? (
                            <img src={aadhaarFrontPreviewUrl} alt="Aadhaar Front Preview" className="mitc-thumb-img" />
                          ) : (
                            <FileText size={32} className="text-amber-500" />
                          )}
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">Aadhaar Card - Front</span>
                          <span className="mitc-file-name" title={aadhaarFrontFile.name}>{aadhaarFrontFile.name}</span>
                          <span className="mitc-file-size">{(aadhaarFrontFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => aadhaarFrontInputRef.current?.click()}>Change</button>
                          <button type="button" className="mitc-btn-remove" onClick={() => handleKycFileChange('aadhaarFront', null)}>Remove</button>
                        </div>
                      </div>
                    ) : hasAadhaarFrontOnRecord ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ Document On File</div>
                        <div className="mitc-file-thumb">
                          <FileText size={32} className="text-emerald-500" />
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">Aadhaar Card - Front</span>
                          <span className="mitc-file-name">Previously Uploaded</span>
                          <span className="mitc-file-size" style={{ color: '#10b981' }}>Saved on Record</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => onViewDoc('Previous Aadhaar Front', aadhaarFrontDocUrl)}>View</button>
                          <button type="button" className="mitc-btn-change" onClick={() => aadhaarFrontInputRef.current?.click()}>Replace</button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="client-aadhaar-front-file" className="mitc-upload-label">
                        <div className="mitc-upload-icon">
                          <UploadCloud size={28} />
                        </div>
                        <span className="mitc-upload-title">Aadhaar Card - Front <span className="text-danger">*</span></span>
                        <span className="mitc-upload-sub">Showing photo, full name, DOB &amp; Aadhaar number</span>
                        <span className="mitc-upload-btn">Choose File</span>
                        <span className="mitc-upload-hint">PDF, JPG, PNG (Max 5MB)</span>
                      </label>
                    )}
                  </div>

                  {/* Aadhaar Back */}
                  <div className="mitc-upload-card">
                    <input
                      type="file"
                      ref={aadhaarBackInputRef}
                      id="client-aadhaar-back-file"
                      accept="image/*,application/pdf"
                      style={{ display: 'none' }}
                      onChange={e => handleKycFileChange('aadhaarBack', e.target.files?.[0] || null)}
                    />

                    {aadhaarBackFile ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ New File Attached</div>
                        <div className="mitc-file-thumb">
                          {aadhaarBackPreviewUrl ? (
                            <img src={aadhaarBackPreviewUrl} alt="Aadhaar Back Preview" className="mitc-thumb-img" />
                          ) : (
                            <FileText size={32} className="text-amber-500" />
                          )}
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">Aadhaar Card - Back</span>
                          <span className="mitc-file-name" title={aadhaarBackFile.name}>{aadhaarBackFile.name}</span>
                          <span className="mitc-file-size">{(aadhaarBackFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => aadhaarBackInputRef.current?.click()}>Change</button>
                          <button type="button" className="mitc-btn-remove" onClick={() => handleKycFileChange('aadhaarBack', null)}>Remove</button>
                        </div>
                      </div>
                    ) : hasAadhaarBackOnRecord ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ Document On File</div>
                        <div className="mitc-file-thumb">
                          <FileText size={32} className="text-emerald-500" />
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">Aadhaar Card - Back</span>
                          <span className="mitc-file-name">Previously Uploaded</span>
                          <span className="mitc-file-size" style={{ color: '#10b981' }}>Saved on Record</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => onViewDoc('Previous Aadhaar Back', aadhaarBackDocUrl)}>View</button>
                          <button type="button" className="mitc-btn-change" onClick={() => aadhaarBackInputRef.current?.click()}>Replace</button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="client-aadhaar-back-file" className="mitc-upload-label">
                        <div className="mitc-upload-icon">
                          <UploadCloud size={28} />
                        </div>
                        <span className="mitc-upload-title">Aadhaar Card - Back <span className="text-danger">*</span></span>
                        <span className="mitc-upload-sub">Showing residential address &amp; QR code</span>
                        <span className="mitc-upload-btn">Choose File</span>
                        <span className="mitc-upload-hint">PDF, JPG, PNG (Max 5MB)</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* PAN Card Group */}
              <div className="kyc-doc-group" style={{ marginBottom: 0 }}>
                <div className="kyc-doc-title-row">
                  <div className="kyc-doc-title-left">
                    <div className="kyc-doc-icon-badge">
                      <CreditCard size={18} />
                    </div>
                    <div>
                      <h4>2. PAN Card (Income Tax Department)</h4>
                      <span>Proof of Permanent Account Number for Capital Markets</span>
                    </div>
                  </div>
                  <span className="kyc-doc-pill">Mandatory</span>
                </div>

                <div className="mitc-upload-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', padding: 0 }}>
                  {/* PAN Front */}
                  <div className="mitc-upload-card">
                    <input
                      type="file"
                      ref={panInputRef}
                      id="client-pan-file"
                      accept="image/*,application/pdf"
                      style={{ display: 'none' }}
                      onChange={e => handleKycFileChange('pan', e.target.files?.[0] || null)}
                    />

                    {panFile ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ New File Attached</div>
                        <div className="mitc-file-thumb">
                          {panPreviewUrl ? (
                            <img src={panPreviewUrl} alt="PAN Front Preview" className="mitc-thumb-img" />
                          ) : (
                            <FileText size={32} className="text-amber-500" />
                          )}
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">PAN Card - Front</span>
                          <span className="mitc-file-name" title={panFile.name}>{panFile.name}</span>
                          <span className="mitc-file-size">{(panFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => panInputRef.current?.click()}>Change</button>
                          <button type="button" className="mitc-btn-remove" onClick={() => handleKycFileChange('pan', null)}>Remove</button>
                        </div>
                      </div>
                    ) : hasPanFrontOnRecord ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ Document On File</div>
                        <div className="mitc-file-thumb">
                          <FileText size={32} className="text-emerald-500" />
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">PAN Card - Front</span>
                          <span className="mitc-file-name">Previously Uploaded</span>
                          <span className="mitc-file-size" style={{ color: '#10b981' }}>Saved on Record</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => onViewDoc('Previous PAN Card (Front)', panFrontDocUrl)}>View</button>
                          <button type="button" className="mitc-btn-change" onClick={() => panInputRef.current?.click()}>Replace</button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="client-pan-file" className="mitc-upload-label">
                        <div className="mitc-upload-icon">
                          <UploadCloud size={28} />
                        </div>
                        <span className="mitc-upload-title">PAN Card - Front <span className="text-danger">*</span></span>
                        <span className="mitc-upload-sub">Showing photo, PAN, full name &amp; signature</span>
                        <span className="mitc-upload-btn">Choose File</span>
                        <span className="mitc-upload-hint">PDF, JPG, PNG (Max 5MB)</span>
                      </label>
                    )}
                  </div>

                  {/* PAN Back */}
                  <div className="mitc-upload-card">
                    <input
                      type="file"
                      ref={panBackInputRef}
                      id="client-pan-back-file"
                      accept="image/*,application/pdf"
                      style={{ display: 'none' }}
                      onChange={e => handleKycFileChange('panBack', e.target.files?.[0] || null)}
                    />

                    {panBackFile ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ New File Attached</div>
                        <div className="mitc-file-thumb">
                          {panBackPreviewUrl ? (
                            <img src={panBackPreviewUrl} alt="PAN Back Preview" className="mitc-thumb-img" />
                          ) : (
                            <FileText size={32} className="text-amber-500" />
                          )}
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">PAN Card - Back</span>
                          <span className="mitc-file-name" title={panBackFile.name}>{panBackFile.name}</span>
                          <span className="mitc-file-size">{(panBackFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => panBackInputRef.current?.click()}>Change</button>
                          <button type="button" className="mitc-btn-remove" onClick={() => handleKycFileChange('panBack', null)}>Remove</button>
                        </div>
                      </div>
                    ) : hasPanBackOnRecord ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ Document On File</div>
                        <div className="mitc-file-thumb">
                          <FileText size={32} className="text-emerald-500" />
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">PAN Card - Back</span>
                          <span className="mitc-file-name">Previously Uploaded</span>
                          <span className="mitc-file-size" style={{ color: '#10b981' }}>Saved on Record</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => onViewDoc('Previous PAN Card (Back)', panBackDocUrl)}>View</button>
                          <button type="button" className="mitc-btn-change" onClick={() => panBackInputRef.current?.click()}>Replace</button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="client-pan-back-file" className="mitc-upload-label">
                        <div className="mitc-upload-icon">
                          <UploadCloud size={28} />
                        </div>
                        <span className="mitc-upload-title">PAN Card - Back <span className="text-danger">*</span></span>
                        <span className="mitc-upload-sub">Showing reverse side / barcode / security watermark</span>
                        <span className="mitc-upload-btn">Choose File</span>
                        <span className="mitc-upload-hint">PDF, JPG, PNG (Max 5MB)</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Signature Group */}
              <div className="kyc-doc-group" style={{ marginTop: '24px', marginBottom: 0 }}>
                <div className="kyc-doc-title-row">
                  <div className="kyc-doc-title-left">
                    <div className="kyc-doc-icon-badge">
                      <FileText size={18} />
                    </div>
                    <div>
                      <h4>3. Signature</h4>
                      <span>Specimen signature on white paper for MITC Agreement</span>
                    </div>
                  </div>
                  <span className="kyc-doc-pill">Mandatory</span>
                </div>

                <div className="mitc-upload-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px', padding: 0 }}>
                  <div className="mitc-upload-card">
                    <input
                      type="file"
                      ref={signatureInputRef}
                      id="client-kyc-signature-file"
                      accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                      style={{ display: 'none' }}
                      onChange={e => handleKycFileChange('signature', e.target.files?.[0] || null)}
                    />

                    {signatureFile ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ File Attached</div>
                        <div className="mitc-file-thumb">
                          {signaturePreviewUrl ? (
                            <img src={signaturePreviewUrl} alt="Signature Preview" className="mitc-thumb-img" />
                          ) : (
                            <FileText size={32} className="text-amber-500" />
                          )}
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">Signature</span>
                          <span className="mitc-file-name" title={signatureFile.name}>{signatureFile.name}</span>
                          <span className="mitc-file-size">{(signatureFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => signatureInputRef.current?.click()}>Change</button>
                          <button type="button" className="mitc-btn-remove" onClick={() => handleKycFileChange('signature', null)}>Remove</button>
                        </div>
                      </div>
                    ) : hasSignatureOnRecord ? (
                      <div className="mitc-file-attached">
                        <div className="mitc-file-badge">✓ Document On File</div>
                        <div className="mitc-file-thumb">
                          <FileText size={32} className="text-emerald-500" />
                        </div>
                        <div className="mitc-file-info">
                          <span className="mitc-file-label">Signature</span>
                          <span className="mitc-file-name">Previously Uploaded</span>
                          <span className="mitc-file-size" style={{ color: '#10b981' }}>Saved on Record</span>
                        </div>
                        <div className="mitc-file-actions">
                          <button type="button" className="mitc-btn-change" onClick={() => onViewDoc('Previous Signature', signatureDocUrl)}>View</button>
                          <button type="button" className="mitc-btn-change" onClick={() => signatureInputRef.current?.click()}>Replace</button>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="client-kyc-signature-file" className="mitc-upload-label">
                        <div className="mitc-upload-icon">
                          <UploadCloud size={28} />
                        </div>
                        <span className="mitc-upload-title">Signature <span className="text-danger">*</span></span>
                        <span className="mitc-upload-sub">Clear signature on white paper for MITC Agreement</span>
                        <span className="mitc-upload-btn">Choose File</span>
                        <span className="mitc-upload-hint">JPG, PNG (Max 5MB)</span>
                      </label>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 06: Regulatory Declaration & Undertaking */}
            <div className="upzet-card form-section-card">
              <div className="form-card-header">
                <div className="kyc-badge-step">06</div>
                <div>
                  <h2>Regulatory Declaration &amp; Undertaking</h2>
                  <p>Please review and acknowledge the statutory declarations required under SEBI regulations.</p>
                </div>
              </div>

              <div className="kyc-declaration-list">
                <label className="kyc-declaration-item">
                  <input
                    type="checkbox"
                    checked={kycDeclaration1}
                    onChange={e => setKycDeclaration1(e.target.checked)}
                    required
                  />
                  <span>
                    I hereby declare that all the information, identity details, residential address, and document files provided above are true, complete, and legally authentic.
                  </span>
                </label>

                <label className="kyc-declaration-item">
                  <input
                    type="checkbox"
                    checked={kycDeclaration2}
                    onChange={e => setKycDeclaration2(e.target.checked)}
                    required
                  />
                  <span>
                    I authorize Worth Market Research to authenticate and cross-verify my Aadhaar and PAN records with UIDAI, NSDL, and authorized KYC Registration Agencies (KRAs) for SEBI compliance.
                  </span>
                </label>

                <label className="kyc-declaration-item">
                  <input
                    type="checkbox"
                    checked={kycDeclaration3}
                    onChange={e => setKycDeclaration3(e.target.checked)}
                    required
                  />
                  <span>
                    I acknowledge that stock market trading and derivatives involve market risk. I have reviewed and agree to the Terms of Service, Risk Disclosures, and Privacy Policy.
                  </span>
                </label>

                <label className="kyc-declaration-item">
                  <input
                    type="checkbox"
                    checked={kycDeclaration4}
                    onChange={e => setKycDeclaration4(e.target.checked)}
                    required
                  />
                  <span style={{ flex: 1 }}>
                    I have read and accept the statutory <strong>MITC (Most Important Terms &amp; Conditions)</strong> agreement, Privacy Policy, and authorize creating my MITC compliance record alongside KYC.
                    <button
                      type="button"
                      onClick={e => {
                        e.preventDefault();
                        setShowMitcMore(v => !v);
                      }}
                      style={{
                        marginLeft: '8px',
                        background: 'none',
                        border: 'none',
                        color: '#eab308',
                        fontWeight: 600,
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        padding: 0,
                        fontSize: '13px',
                      }}
                    >
                      {showMitcMore ? 'View Less ▲' : 'View More ▼'}
                    </button>
                  </span>
                </label>
              </div>

              {showMitcMore && (
                <div style={{ marginTop: '12px', padding: '14px', borderRadius: '10px', background: 'rgba(15, 23, 42, 0.45)', border: '1px solid var(--border-color, rgba(255,255,255,0.1))' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px', color: 'var(--text-muted, #cbd5e1)', lineHeight: 1.5 }}>
                    <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <strong style={{ color: 'var(--text-primary, #f8fafc)' }}>I Agree:</strong> I have reviewed, understood, and accept all the terms, conditions, risk disclosures, and regulatory clauses specified in this MITC Agreement.
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: '8px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <strong style={{ color: 'var(--text-primary, #f8fafc)' }}>Privacy Policy:</strong> I have read and agree to the <a href="/privacy-policy" target="_blank" rel="noreferrer" style={{ color: '#eab308', textDecoration: 'underline' }}>Privacy Policy</a> and authorize processing of my compliance records.
                    </div>
                  </div>

                  <div style={{ marginTop: '12px', padding: '12px 14px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--text-primary, #f8fafc)' }}>Most Important Terms and Conditions (MITC) Agreement</div>
                        <div style={{ fontSize: '11.5px', color: 'var(--text-muted, #94a3b8)', marginTop: '2px' }}>SEBI Regulatory Research Advisory Terms — Click View Agreement to inspect all statutory clauses.</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!showMitcAgreement && !kycFullName.trim()) {
                            setMitcAgreementWarning(true);
                            return;
                          }
                          setMitcAgreementWarning(false);
                          setShowMitcAgreement(v => !v);
                        }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '8px', border: '1px solid rgba(234, 179, 8, 0.5)', color: 'var(--text-primary, #f8fafc)', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', background: 'rgba(234, 179, 8, 0.08)' }}
                      >
                        {showMitcAgreement ? 'Hide Agreement ↑' : 'View Agreement ↓'}
                      </button>
                    </div>

                    {mitcAgreementWarning && !kycFullName.trim() && (
                      <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '8px', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.45)', color: '#fca5a5', fontSize: '12px' }}>
                        Please enter at least your <strong>Full Name</strong> in Section 01 above to preview your live MITC Agreement.
                      </div>
                    )}

                    {showMitcAgreement && kycFullName.trim() && (
                      <div style={{ background: 'rgba(0,0,0,0.6)', borderRadius: '8px', padding: '16px', marginTop: '12px', maxHeight: '360px', overflowY: 'auto', fontSize: '12.5px', lineHeight: 1.7, color: 'rgba(255,255,255,0.9)', border: '1px solid rgba(200, 160, 80, 0.3)', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                        {liveMitcAgreementText || 'Loading agreement details...'}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Verify Your Identity & Submit Bar */}
            <div
              className="upzet-card form-section-card"
              style={{
                marginTop: '6px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '72px',
                  height: '72px',
                  margin: '0 auto 14px',
                  borderRadius: '50%',
                  boxShadow: '0 4px 18px rgba(0, 0, 0, 0.35)',
                }}
              >
                <img
                  src="/branding-asset/site_loader"
                  alt="Worth Market Research"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
                  onError={e => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = '1';
                      img.src = '/loader-logo-mark.png';
                    }
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    bottom: '-2px',
                    right: '-2px',
                    width: '22px',
                    height: '22px',
                    borderRadius: '50%',
                    background: '#22c55e',
                    border: '2px solid #0a192f',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </span>
              </div>

              <h3 style={{ margin: '0 0 6px', fontSize: '18px', fontWeight: 700 }}>Verify Your Identity</h3>
              <p style={{ margin: '0 auto 16px', maxWidth: '500px', fontSize: '13px', color: 'var(--text-muted)' }}>
                Complete your KYC to access premium research and insights as per SEBI regulations.
              </p>

              <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '8px', textAlign: 'left', marginBottom: '20px', fontSize: '13.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <FileCheck2 size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  <span>Aadhaar eSign via Digio</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ShieldCheck size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                  <span>Video Verification</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', justifyContent: 'center', width: '100%' }}>
                <button
                  type="submit"
                  className="upzet-btn-primary"
                  disabled={submittingKyc || !kycDeclaration1 || !kycDeclaration2 || !kycDeclaration3 || !kycDeclaration4 || (!signatureFile && !hasSignatureOnRecord)}
                  style={{ padding: '12px 32px', fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  {submittingKyc ? (
                    <>
                      <span className="upzet-spinner-sm" />
                      <span>Starting KYC Verification…</span>
                    </>
                  ) : (
                    <>
                      <span>Start KYC Verification</span>
                      <ArrowUpRight size={16} />
                    </>
                  )}
                </button>
              </div>

              {kycSubmitError && (
                <div
                  style={{
                    marginTop: '12px',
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
                    width: '100%',
                    justifyContent: 'flex-end',
                  }}
                >
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                  <span>{kycSubmitError}</span>
                </div>
              )}
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
