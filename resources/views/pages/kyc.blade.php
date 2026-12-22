@php
    $siteSettings = app(\App\Services\SiteDataService::class)->getSettings();
    $indianStates = [
        "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
        "Chandigarh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi NCR",
        "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir", "Jharkhand",
        "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra",
        "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab",
        "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
        "Uttarakhand", "West Bengal"
    ];
@endphp

<x-layouts.app
    title="Complete Client KYC | Moneyara Research"
    description="In compliance with regulatory standards, please verify your details to activate Moneyara Research access immediately."
>
    <section class="section">
        <div class="wrap kyc-page-container">

            {{-- 1. FORM VIEW --}}
            <div class="kyc-form-view">
                {{-- Top VeriKYC Banner --}}
                <div class="kyc-portal-hero">
                    <div class="kyc-portal-tags">
                        <span class="kyc-tag">VERIKYC™ DIGITAL PORTAL</span>
                        <span class="kyc-tag">SEBI REGISTRATION {{ $siteSettings['sebi_registration_no'] ?? 'N/A' }}</span>
                    </div>
                    <h1>SEBI Client KYC Verification</h1>
                    <p>
                        In compliance with SEBI (Research Analysts) Regulations, 2014 &amp; Prevention of Money
                        Laundering Act (PMLA), please fill in your details and upload your identity proofs.
                        All steps are provided on this single page for your convenience.
                    </p>
                    <div class="kyc-notice-strip">
                        <span>⚡</span>
                        <span>
                            <strong>Single-Page Fast Submission:</strong> Complete all 6 sections below and upload your
                            Aadhaar &amp; PAN proofs to activate your research advisory calls immediately.
                        </span>
                    </div>
                </div>

                {{-- The KYC Form --}}
                <form class="kyc-form" method="POST" action="{{ route('kyc.submit') }}" enctype="multipart/form-data">
                    @csrf

                    @if (session('success'))
                        <div class="kyc-notice-strip" style="background: rgba(34, 197, 94, 0.15); border-color: rgba(34, 197, 94, 0.3); margin-bottom: 20px;">
                            <span>✓</span>
                            <span>{{ session('success') }}</span>
                        </div>
                    @endif

                    @if ($errors->any())
                        <div class="kyc-notice-strip" style="background: rgba(239, 68, 68, 0.15); border-color: rgba(239, 68, 68, 0.3); color: #fca5a5; margin-bottom: 20px;">
                            <span>⚠</span>
                            <span>
                                <ul style="margin: 0; padding-left: 18px;">
                                    @foreach ($errors->all() as $error)
                                        <li>{{ $error }}</li>
                                    @endforeach
                                </ul>
                            </span>
                        </div>
                    @endif

                    {{-- Dynamic top error banner for client-side / AJAX responses --}}
                    <div id="kycTopError" style="display: none; background: rgba(239, 68, 68, 0.15); border: 1px solid #ef4444; border-radius: 8px; padding: 12px 18px; margin-bottom: 24px; color: #fca5a5; font-size: 13.5px; font-weight: 500;"></div>

                    {{-- SECTION 01: PERSONAL DETAILS --}}
                    <div class="kyc-section-card">
                        <div class="kyc-section-header">
                            <div class="kyc-badge-step">01</div>
                            <div>
                                <h3>Personal Information</h3>
                                <p>Provide your legal personal information exactly as printed on your official records.</p>
                            </div>
                        </div>

                        <div class="kyc-grid-2">
                            <div class="kyc-field">
                                <label>Full Legal Name (as per PAN)</label>
                                <input type="text" name="fullName" required pattern="[A-Za-z\s]+" title="Only letters and spaces are allowed (no special characters or numbers)." placeholder="e.g. Rajesh Kumar Sharma" />
                            </div>

                            <div class="kyc-field">
                                <label>Father's / Spouse's Name</label>
                                <input type="text" name="fatherSpouseName" required pattern="[A-Za-z\s]+" title="Only letters and spaces are allowed (no special characters or numbers)." placeholder="e.g. Anand Kumar Sharma" />
                            </div>

                            <div class="kyc-field">
                                <label>Mother's Name</label>
                                <input type="text" name="motherName" required pattern="[A-Za-z\s]+" title="Only letters and spaces are allowed (no special characters or numbers)." placeholder="e.g. Sunita Devi" />
                            </div>

                            <div class="kyc-field">
                                <label>Date of Birth <span class="req">*</span></label>
                                <input
                                    type="date"
                                    name="dob"
                                    id="kyc-dob"
                                    value="{{ old('dob', old('date_of_birth')) }}"
                                    required
                                    class="date-picker-input"
                                    max="{{ now()->subYears(18)->format('Y-m-d') }}"
                                />
                                <span class="kyc-input-hint">Applicant must be at least 18 years old to complete KYC verification.</span>
                                <div id="dob-age-error" style="display: none; color: #ef4444; font-size: 13px; font-weight: 600; margin-top: 6px;">
                                    ⚠ You must be at least 18 years old to complete KYC verification.
                                </div>
                            </div>

                            <div class="kyc-field">
                                <label>Gender</label>
                                <select name="gender">
                                    <option value="Male">Male</option>
                                    <option value="Female">Female</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div class="kyc-field">
                                <label>Marital Status</label>
                                <select name="maritalStatus">
                                    <option value="Single">Single</option>
                                    <option value="Married">Married</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {{-- SECTION 02: CONTACT & IDENTIFICATION --}}
                    <div class="kyc-section-card">
                        <div class="kyc-section-header">
                            <div class="kyc-badge-step">02</div>
                            <div>
                                <h3>Contact &amp; Regulatory Identification</h3>
                                <p>Your contact details and statutory tax identification numbers for automated cross-verification.</p>
                            </div>
                        </div>

                        <div class="kyc-grid-2">
                            <div class="kyc-field">
                                <label>Mobile Number (WhatsApp Enabled)</label>
                                <input type="tel" name="mobile" required inputmode="numeric" pattern="[0-9]{10}" maxlength="10" title="Enter a valid 10-digit mobile number." placeholder="Enter 10-digit mobile number" />
                                <span class="kyc-input-hint">Used to deliver real-time research calls &amp; trading alerts.</span>
                            </div>

                            <div class="kyc-field">
                                <label>Email Address</label>
                                <input type="email" name="email" required placeholder="rajesh.sharma@example.com" />
                                <span class="kyc-input-hint">Official research reports &amp; invoice receipts will be sent here.</span>
                            </div>

                            <div class="kyc-field">
                                <label>Permanent Account Number (PAN)</label>
                                <input type="text" name="pan" required pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]" title="Enter a valid 10-character PAN (e.g. ABCDE1234F)." placeholder="ABCDE1234F" style="text-transform: uppercase; letter-spacing: 0.08em;" maxlength="10" />
                                <span class="kyc-input-hint">Mandatory 10-character alphanumeric PAN as per Income Tax Dept.</span>
                            </div>

                            <div class="kyc-field">
                                <label>Aadhaar Card Number (UIDAI)</label>
                                <input type="text" name="aadhaar" required inputmode="numeric" pattern="[0-9]{12}" title="Enter a valid 12-digit Aadhaar number." placeholder="123456789012" style="letter-spacing: 0.08em;" maxlength="12" />
                                <span class="kyc-input-hint">12-digit UIDAI number. All data is processed via secure SSL.</span>
                            </div>
                        </div>
                    </div>

                    {{-- SECTION 03: RESIDENTIAL ADDRESS --}}
                    <div class="kyc-section-card">
                        <div class="kyc-section-header">
                            <div class="kyc-badge-step">03</div>
                            <div>
                                <h3>Residential Address</h3>
                                <p>Your current permanent residence address matching your Aadhaar card or government ID.</p>
                            </div>
                        </div>

                        <div class="kyc-grid-2" style="margin-bottom: 20px;">
                            <div class="kyc-field">
                                <label>Address Line 1 (Flat / House / Building)</label>
                                <input type="text" name="address1" required placeholder="e.g. Flat 402, Sunshine Heights" />
                            </div>

                            <div class="kyc-field">
                                <label>Address Line 2 (Street / Road / Landmark)</label>
                                <input type="text" name="address2" placeholder="e.g. Near HDFC Bank, Linking Road" />
                            </div>
                        </div>

                        <div class="kyc-grid-3">
                            <div class="kyc-field">
                                <label>City / Town</label>
                                <input type="text" name="city" required placeholder="e.g. Mumbai" />
                            </div>

                            <div class="kyc-field">
                                <label>State / Union Territory</label>
                                <select name="state">
                                    @foreach ($indianStates as $st)
                                        <option value="{{ $st }}" {{ $st === 'Maharashtra' ? 'selected' : '' }}>{{ $st }}</option>
                                    @endforeach
                                </select>
                            </div>

                            <div class="kyc-field">
                                <label>PIN Code</label>
                                <input type="text" name="pincode" required maxlength="6" placeholder="000000" />
                                <input type="hidden" name="country" value="India" />
                            </div>
                        </div>
                    </div>

                    {{-- SECTION 04: FINANCIAL & RISK PROFILING --}}
                    <div class="kyc-section-card">
                        <div class="kyc-section-header">
                            <div class="kyc-badge-step">04</div>
                            <div>
                                <h3>Financial &amp; Risk Profiling</h3>
                                <p>Statutory investor profiling as mandated by SEBI for suitability and risk categorization.</p>
                            </div>
                        </div>

                        <div class="kyc-grid-2" style="margin-bottom: 20px;">
                            <div class="kyc-field">
                                <label>Occupation / Employment Type</label>
                                <select name="occupation">
                                    <option value="Salaried" selected>Salaried (Private / Public / Govt)</option>
                                    <option value="Self-Employed / Business">Self-Employed / Business</option>
                                    <option value="Professional">Professional (Doctor, CA, Lawyer, Tech, etc.)</option>
                                    <option value="Student">Student</option>
                                    <option value="Retired">Retired</option>
                                    <option value="Homemaker">Homemaker</option>
                                    <option value="Other">Other</option>
                                </select>
                            </div>

                            <div class="kyc-field">
                                <label>Annual Income Range (Gross)</label>
                                <select name="income_range">
                                    <option value="Below ₹1 Lakh">Below ₹1 Lakh</option>
                                    <option value="₹1 Lakh - ₹5 Lakhs">₹1 Lakh - ₹5 Lakhs</option>
                                    <option value="₹5 Lakhs - ₹10 Lakhs" selected>₹5 Lakhs - ₹10 Lakhs</option>
                                    <option value="₹10 Lakhs - ₹25 Lakhs">₹10 Lakhs - ₹25 Lakhs</option>
                                    <option value="Above ₹25 Lakhs">Above ₹25 Lakhs</option>
                                </select>
                            </div>
                        </div>

                        <div class="kyc-grid-2">
                            <div class="kyc-field">
                                <label>Trading &amp; Capital Market Experience</label>
                                <select name="experience">
                                    <option value="Beginner / Less than 1 Year">Beginner / Less than 1 Year</option>
                                    <option value="1 - 3 Years" selected>1 - 3 Years</option>
                                    <option value="3 - 5 Years">3 - 5 Years</option>
                                    <option value="More than 5 Years">More than 5 Years</option>
                                </select>
                            </div>

                            <div class="kyc-field">
                                <label>Politically Exposed Person (PEP) Status</label>
                                <select name="is_pep">
                                    <option value="0" selected>No — Not a Politically Exposed Person</option>
                                    <option value="1">Yes — I am or related to a PEP</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {{-- SECTION 05: DOCUMENT VERIFICATION --}}
                    <div class="kyc-section-card">
                        <div class="kyc-section-header">
                            <div class="kyc-badge-step">05</div>
                            <div>
                                <h3>Document Verification (Upload ID Proofs)</h3>
                                <p>
                                    As mandated under SEBI regulations &amp; PMLA, upload legible, un-cropped photos or PDFs
                                    of your Aadhaar Card and PAN Card.
                                </p>
                            </div>
                        </div>

                        {{-- Aadhaar Card --}}
                        <div class="kyc-doc-group">
                            <div class="kyc-doc-title-row">
                                <div class="kyc-doc-title-left">
                                    <div class="kyc-doc-icon-badge">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                            <rect x="3" y="4" width="18" height="16" rx="3"></rect>
                                            <circle cx="9" cy="10" r="2"></circle>
                                            <line x1="15" y1="8" x2="17" y2="8"></line>
                                            <line x1="15" y1="12" x2="17" y2="12"></line>
                                            <line x1="7" y1="16" x2="17" y2="16"></line>
                                        </svg>
                                    </div>
                                    <div>
                                        <h4>1. Aadhaar Card (UIDAI)</h4>
                                        <span>Proof of Identity &amp; Permanent Address</span>
                                    </div>
                                </div>
                                <span class="kyc-doc-pill">Mandatory</span>
                            </div>

                            <div class="kyc-doc-grid">
                                {{-- Aadhaar Front --}}
                                <div class="doc-upload-box">
                                    <input type="file" id="aadhaar-front" name="aadhaarFront" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                    <div class="doc-file-selected" style="display: none;">
                                        <div class="doc-badge-ready">✓ File Attached</div>
                                        <div class="doc-icon-preview">
                                            <img src="" alt="Aadhaar Front" width="60" height="60" class="doc-thumb-preview" style="object-fit: cover; display: none;" />
                                            <span class="doc-file-icon">
                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                    <polyline points="14 2 14 8 20 8"></polyline>
                                                    <line x1="16" y1="13" x2="8" y2="13"></line>
                                                    <line x1="16" y1="17" x2="8" y2="17"></line>
                                                </svg>
                                            </span>
                                        </div>
                                        <div class="doc-file-details">
                                            <span class="doc-slot-title">Aadhaar Card — Front Side</span>
                                            <span class="doc-filename"></span>
                                            <span class="doc-filesize"></span>
                                        </div>
                                        <div class="doc-file-actions">
                                            <label for="aadhaar-front" class="doc-btn-change">Change</label>
                                            <button type="button" class="doc-btn-remove">Remove</button>
                                        </div>
                                    </div>
                                    <label for="aadhaar-front" class="doc-upload-label">
                                        <div class="doc-cloud-icon">
                                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                <polyline points="17 8 12 3 7 8"></polyline>
                                                <line x1="12" y1="3" x2="12" y2="15"></line>
                                            </svg>
                                        </div>
                                        <span class="doc-slot-title">Aadhaar Card — Front Side <span style="color: var(--gold, #c8a050);">*</span></span>
                                        <span class="doc-slot-sub">Showing photo, full name, DOB &amp; Aadhaar number</span>
                                        <span class="doc-upload-pill">Choose File</span>
                                        <span class="doc-hint-format">JPG, PNG, PDF (Max 5MB)</span>
                                    </label>
                                    <span class="kyc-doc-err" id="err-aadhaarFront" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                </div>

                                {{-- Aadhaar Back --}}
                                <div class="doc-upload-box">
                                    <input type="file" id="aadhaar-back" name="aadhaarBack" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                    <div class="doc-file-selected" style="display: none;">
                                        <div class="doc-badge-ready">✓ File Attached</div>
                                        <div class="doc-icon-preview">
                                            <img src="" alt="Aadhaar Back" width="60" height="60" class="doc-thumb-preview" style="object-fit: cover; display: none;" />
                                            <span class="doc-file-icon">
                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                    <polyline points="14 2 14 8 20 8"></polyline>
                                                    <line x1="16" y1="13" x2="8" y2="13"></line>
                                                    <line x1="16" y1="17" x2="8" y2="17"></line>
                                                </svg>
                                            </span>
                                        </div>
                                        <div class="doc-file-details">
                                            <span class="doc-slot-title">Aadhaar Card — Back Side <span style="color: var(--gold, #c8a050);">*</span></span>
                                            <span class="doc-filename"></span>
                                            <span class="doc-filesize"></span>
                                        </div>
                                        <div class="doc-file-actions">
                                            <label for="aadhaar-back" class="doc-btn-change">Change</label>
                                            <button type="button" class="doc-btn-remove">Remove</button>
                                        </div>
                                    </div>
                                    <label for="aadhaar-back" class="doc-upload-label">
                                        <div class="doc-cloud-icon">
                                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                <polyline points="17 8 12 3 7 8"></polyline>
                                                <line x1="12" y1="3" x2="12" y2="15"></line>
                                            </svg>
                                        </div>
                                        <span class="doc-slot-title">Aadhaar Card — Back Side <span style="color: var(--gold, #c8a050);">*</span></span>
                                        <span class="doc-slot-sub">Showing residential address &amp; QR code</span>
                                        <span class="doc-upload-pill">Choose File</span>
                                        <span class="doc-hint-format">JPG, PNG, PDF (Max 5MB)</span>
                                    </label>
                                    <span class="kyc-doc-err" id="err-aadhaarBack" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                </div>
                            </div>
                        </div>

                        {{-- PAN Card --}}
                        <div class="kyc-doc-group">
                            <div class="kyc-doc-title-row">
                                <div class="kyc-doc-title-left">
                                    <div class="kyc-doc-icon-badge">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                            <rect x="2" y="5" width="20" height="14" rx="2"></rect>
                                            <line x1="2" y1="10" x2="22" y2="10"></line>
                                        </svg>
                                    </div>
                                    <div>
                                        <h4>2. PAN Card (Income Tax Department)</h4>
                                        <span>Proof of Permanent Account Number for Capital Markets</span>
                                    </div>
                                </div>
                                <span class="kyc-doc-pill">Mandatory</span>
                            </div>

                            <div class="kyc-doc-grid">
                                {{-- PAN Front --}}
                                <div class="doc-upload-box">
                                    <input type="file" id="pan-front" name="panDoc" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                    <div class="doc-file-selected" style="display: none;">
                                        <div class="doc-badge-ready">✓ File Attached</div>
                                        <div class="doc-icon-preview">
                                            <img src="" alt="PAN Front" width="60" height="60" class="doc-thumb-preview" style="object-fit: cover; display: none;" />
                                            <span class="doc-file-icon">
                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                    <polyline points="14 2 14 8 20 8"></polyline>
                                                    <line x1="16" y1="13" x2="8" y2="13"></line>
                                                    <line x1="16" y1="17" x2="8" y2="17"></line>
                                                </svg>
                                            </span>
                                        </div>
                                        <div class="doc-file-details">
                                            <span class="doc-slot-title">PAN Card — Front Side</span>
                                            <span class="doc-filename"></span>
                                            <span class="doc-filesize"></span>
                                        </div>
                                        <div class="doc-file-actions">
                                            <label for="pan-front" class="doc-btn-change">Change</label>
                                            <button type="button" class="doc-btn-remove">Remove</button>
                                        </div>
                                    </div>
                                    <label for="pan-front" class="doc-upload-label">
                                        <div class="doc-cloud-icon">
                                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                <polyline points="17 8 12 3 7 8"></polyline>
                                                <line x1="12" y1="3" x2="12" y2="15"></line>
                                            </svg>
                                        </div>
                                        <span class="doc-slot-title">PAN Card — Front Side <span style="color: var(--gold, #c8a050);">*</span></span>
                                        <span class="doc-slot-sub">Showing photo, PAN, full name &amp; signature</span>
                                        <span class="doc-upload-pill">Choose File</span>
                                        <span class="doc-hint-format">JPG, PNG, PDF (Max 5MB)</span>
                                    </label>
                                    <span class="kyc-doc-err" id="err-panDoc" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                </div>

                                {{-- PAN Back --}}
                                <div class="doc-upload-box">
                                    <input type="file" id="pan-back" name="panBack" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                    <div class="doc-file-selected" style="display: none;">
                                        <div class="doc-badge-ready">✓ File Attached</div>
                                        <div class="doc-icon-preview">
                                            <img src="" alt="PAN Back" width="60" height="60" class="doc-thumb-preview" style="object-fit: cover; display: none;" />
                                            <span class="doc-file-icon">
                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                    <polyline points="14 2 14 8 20 8"></polyline>
                                                    <line x1="16" y1="13" x2="8" y2="13"></line>
                                                    <line x1="16" y1="17" x2="8" y2="17"></line>
                                                </svg>
                                            </span>
                                        </div>
                                        <div class="doc-file-details">
                                            <span class="doc-slot-title">PAN Card — Back Side <span style="color: var(--gold, #c8a050);">*</span></span>
                                            <span class="doc-filename"></span>
                                            <span class="doc-filesize"></span>
                                        </div>
                                        <div class="doc-file-actions">
                                            <label for="pan-back" class="doc-btn-change">Change</label>
                                            <button type="button" class="doc-btn-remove">Remove</button>
                                        </div>
                                    </div>
                                    <label for="pan-back" class="doc-upload-label">
                                        <div class="doc-cloud-icon">
                                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                <polyline points="17 8 12 3 7 8"></polyline>
                                                <line x1="12" y1="3" x2="12" y2="15"></line>
                                            </svg>
                                        </div>
                                        <span class="doc-slot-title">PAN Card — Back Side <span style="color: var(--gold, #c8a050);">*</span></span>
                                        <span class="doc-slot-sub">Showing reverse side / barcode / security watermark</span>
                                        <span class="doc-upload-pill">Choose File</span>
                                        <span class="doc-hint-format">JPG, PNG, PDF (Max 5MB)</span>
                                    </label>
                                    <span class="kyc-doc-err" id="err-panBack" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                </div>
                            </div>
                        </div>

                        {{-- 3. Signature --}}
                        <div class="kyc-doc-group" style="margin-top: 24px; margin-bottom: 0;">
                            <div class="kyc-doc-title-row">
                                <div class="kyc-doc-title-left">
                                    <div class="kyc-doc-icon-badge">
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                                            <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                                            <path d="M2 2l7.586 7.586"></path>
                                            <circle cx="11" cy="11" r="2"></circle>
                                        </svg>
                                    </div>
                                    <div>
                                        <h4>3. Signature</h4>
                                        <span>Specimen signature on white paper for MITC Agreement</span>
                                    </div>
                                </div>
                                <span class="kyc-doc-pill">Mandatory</span>
                            </div>

                            <div class="kyc-doc-grid">
                                <div class="doc-upload-box">
                                    <input type="file" id="kyc-signature" name="signature" accept="image/jpeg,image/png" style="display: none;" />
                                    <div class="doc-file-selected" style="display: none;">
                                        <div class="doc-badge-ready">✓ File Attached</div>
                                        <div class="doc-icon-preview">
                                            <img src="" alt="Signature" width="60" height="60" class="doc-thumb-preview" style="object-fit: cover; display: none;" />
                                            <span class="doc-file-icon">
                                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                    <polyline points="14 2 14 8 20 8"></polyline>
                                                    <line x1="16" y1="13" x2="8" y2="13"></line>
                                                    <line x1="16" y1="17" x2="8" y2="17"></line>
                                                </svg>
                                            </span>
                                        </div>
                                        <div class="doc-file-details">
                                            <span class="doc-slot-title">Signature <span style="color: var(--gold, #c8a050);">*</span></span>
                                            <span class="doc-filename"></span>
                                            <span class="doc-filesize"></span>
                                        </div>
                                        <div class="doc-file-actions">
                                            <label for="kyc-signature" class="doc-btn-change">Change</label>
                                            <button type="button" class="doc-btn-remove">Remove</button>
                                        </div>
                                    </div>
                                    <label for="kyc-signature" class="doc-upload-label">
                                        <div class="doc-cloud-icon">
                                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                <polyline points="17 8 12 3 7 8"></polyline>
                                                <line x1="12" y1="3" x2="12" y2="15"></line>
                                            </svg>
                                        </div>
                                        <span class="doc-slot-title">Signature <span style="color: var(--gold, #c8a050);">*</span></span>
                                        <span class="doc-slot-sub">Clear signature on white paper for MITC Agreement</span>
                                        <span class="doc-upload-pill">Choose File</span>
                                        <span class="doc-hint-format">JPG, PNG (Max 10MB)</span>
                                    </label>
                                    <span class="kyc-doc-err" id="err-signature" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {{-- SECTION 06: REGULATORY DECLARATION & CONSENT --}}
                    <div class="kyc-section-card">
                        <div class="kyc-section-header">
                            <div class="kyc-badge-step">06</div>
                            <div>
                                <h3>Regulatory Declaration &amp; Undertaking</h3>
                                <p>Please review and acknowledge the statutory declarations required under SEBI regulations.</p>
                            </div>
                        </div>

                        <div class="kyc-declaration-list">
                            <label class="kyc-declaration-item">
                                <input type="checkbox" name="declaration1" required checked />
                                <span>
                                    I hereby declare that all the information, identity details, residential address, and
                                    document files provided above are true, complete, and legally authentic.
                                </span>
                            </label>

                            <label class="kyc-declaration-item">
                                <input type="checkbox" name="declaration2" required checked />
                                <span>
                                    I authorize Moneyara Research to authenticate and cross-verify my Aadhaar and PAN
                                    records with UIDAI, NSDL, and authorized KYC Registration Agencies (KRAs) for SEBI compliance.
                                </span>
                            </label>

                            <label class="kyc-declaration-item">
                                <input type="checkbox" name="declaration3" required checked />
                                <span>
                                    I acknowledge that stock market trading and derivatives involve market risk. I have reviewed
                                    and agree to the Terms of Service, Risk Disclosures, and Privacy Policy.
                                </span>
                            </label>

                            <label class="kyc-declaration-item">
                                <input type="checkbox" name="declaration4" value="1" required checked />
                                <span style="flex: 1;">
                                    I have read and accept the statutory <strong>MITC (Most Important Terms &amp; Conditions)</strong> agreement,
                                    Privacy Policy, and authorize creating my MITC compliance record alongside KYC.
                                    <button
                                        type="button"
                                        id="mitcViewMoreBtn"
                                        onclick="var box = document.getElementById('mitcViewMoreBox'); var open = box.style.display === 'none'; box.style.display = open ? 'block' : 'none'; this.textContent = open ? 'View Less ▲' : 'View More ▼';"
                                        style="margin-left: 8px; background: none; border: none; color: #eab308; font-weight: 600; cursor: pointer; text-decoration: underline; padding: 0; font-size: 13px;"
                                    >View More ▼</button>
                                </span>
                            </label>
                        </div>

                        {{-- Collapsible FAQ-style MITC Details (No extra checkboxes) --}}
                        <div id="mitcViewMoreBox" style="display: none; margin-top: 14px; padding: 16px; border-radius: 10px; background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(255,255,255,0.1);">
                            <div style="display: flex; flex-direction: column; gap: 10px; font-size: 13px; color: #cbd5e1; line-height: 1.55;">
                                <div style="padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);">
                                    <strong style="color: #f8fafc;">I Agree:</strong> I have reviewed, understood, and accept all the terms, conditions, risk disclosures, and regulatory clauses specified in this MITC Agreement.
                                </div>
                                <div style="padding: 10px 12px; border-radius: 8px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06);">
                                    <strong style="color: #f8fafc;">Privacy Policy:</strong> I have read and agree to the <a href="{{ url('/privacy-policy') }}" target="_blank" style="color: #eab308; text-decoration: underline;">Privacy Policy</a> and authorize processing of my compliance records.
                                </div>
                            </div>

                            <div style="margin-top: 14px; padding: 14px 16px; border-radius: 10px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.1);">
                                <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;">
                                    <div>
                                        <div style="font-weight: 700; color: #f8fafc; font-size: 14px;">Most Important Terms and Conditions (MITC) Agreement</div>
                                        <div style="font-size: 12px; color: #94a3b8; margin-top: 2px;">SEBI Regulatory Research Advisory Terms — Click View Agreement to inspect all statutory clauses.</div>
                                    </div>
                                    <button
                                        type="button"
                                        id="kycBtnToggleAgreement"
                                        onclick="toggleKycMitcAgreement()"
                                        style="display: inline-flex; align-items: center; gap: 6px; padding: 8px 14px; border-radius: 8px; border: 1px solid rgba(234, 179, 8, 0.5); color: #f8fafc; font-size: 13px; font-weight: 600; cursor: pointer; background: rgba(234, 179, 8, 0.08);"
                                    >View Agreement ↓</button>
                                </div>

                                <div id="kycAgreementWarning" style="display: none; margin-top: 10px; padding: 10px 12px; border-radius: 8px; background: rgba(239, 68, 68, 0.12); border: 1px solid rgba(239, 68, 68, 0.45); color: #fca5a5; font-size: 12.5px;">
                                    Please enter at least your <strong>Full Name</strong> in Section 01 above to preview your live MITC Agreement.
                                </div>

                                <div id="kycAgreementAccordion" style="display: none; background: rgba(0,0,0,0.6); border-radius: 8px; padding: 18px; margin-top: 12px; max-height: 360px; overflow-y: auto; font-size: 13px; line-height: 1.7; color: rgba(255,255,255,0.9); border: 1px solid rgba(200, 160, 80, 0.3); white-space: pre-wrap; word-break: break-word;">
                                    <div id="kycDynamicAgreementText"></div>
                                </div>
                            </div>
                        </div>

                        @php
                            $kycMitcRawTemplate = \App\Models\Setting::get('mitc_agreement_template') ?: \App\Support\MitcHelper::getDefaultTemplate();
                        @endphp
                        <script>
                            (function () {
                                const rawMitcTemplate = @json($kycMitcRawTemplate);

                                function getKycFieldVal(name, fallback = '') {
                                    const el = document.querySelector('.kyc-form [name="' + name + '"]');
                                    return el ? String(el.value || '').trim() : fallback;
                                }

                                function buildLiveKycAgreementText() {
                                    const userName = getKycFieldVal('fullName') || '[Pending]';
                                    const fatherName = getKycFieldVal('fatherSpouseName') || '[Pending]';
                                    const dob = getKycFieldVal('dob') || '[Pending]';
                                    const mobile = getKycFieldVal('mobile') || '[Pending]';
                                    const email = getKycFieldVal('email') || '[Pending]';
                                    const pan = (getKycFieldVal('pan') || '[Pending]').toUpperCase();
                                    const addressParts = [
                                        getKycFieldVal('address1'),
                                        getKycFieldVal('address2'),
                                        getKycFieldVal('city'),
                                        getKycFieldVal('state'),
                                        getKycFieldVal('pincode'),
                                    ].filter(Boolean);
                                    const address = addressParts.length ? addressParts.join(', ') : '[Pending]';
                                    const today = new Date();
                                    const todayStr = String(today.getDate()).padStart(2, '0') + '/' + String(today.getMonth() + 1).padStart(2, '0') + '/' + today.getFullYear();

                                    const replacements = {
                                        '{user_name}': userName,
                                        '{fathers_name}': fatherName,
                                        '{dob}': dob,
                                        '{mobile}': mobile,
                                        '{email}': email,
                                        '{pan_number}': pan,
                                        '{address}': address,
                                        '{agreement_date}': todayStr,
                                        '{signature}': '[Digitally Signed via Specimen Signature Attached by ' + userName + ']',
                                    };

                                    const aliases = {
                                        'username': '{user_name}',
                                        'usrname': '{user_name}',
                                        'name': '{user_name}',
                                        'client_name': '{user_name}',
                                        'father_name': '{fathers_name}',
                                        'fathername': '{fathers_name}',
                                        'fathersname': '{fathers_name}',
                                        'date_of_birth': '{dob}',
                                        'birth_date': '{dob}',
                                        'phone': '{mobile}',
                                        'mobile_number': '{mobile}',
                                        'pan': '{pan_number}',
                                        'pancard': '{pan_number}',
                                        'date': '{agreement_date}',
                                        'today_date': '{agreement_date}',
                                        'client_signature': '{signature}',
                                        'user_signature': '{signature}',
                                    };

                                    let result = rawMitcTemplate || '';
                                    for (const [alias, targetKey] of Object.entries(aliases)) {
                                        result = result.replace(new RegExp('\\{\\s*' + alias + '\\s*\\}', 'gi'), replacements[targetKey] ?? '');
                                    }
                                    for (const [key, val] of Object.entries(replacements)) {
                                        result = result.split(key).join(val);
                                    }
                                    return result;
                                }

                                function refreshKycMitcAgreementIfOpen() {
                                    const accordion = document.getElementById('kycAgreementAccordion');
                                    const display = document.getElementById('kycDynamicAgreementText');
                                    const warn = document.getElementById('kycAgreementWarning');
                                    if (!accordion || !display) return;
                                    const nameVal = getKycFieldVal('fullName');
                                    if (accordion.style.display === 'block') {
                                        if (!nameVal) {
                                            accordion.style.display = 'none';
                                            if (warn) warn.style.display = 'block';
                                        } else {
                                            if (warn) warn.style.display = 'none';
                                            display.textContent = buildLiveKycAgreementText();
                                        }
                                    }
                                }

                                window.toggleKycMitcAgreement = function () {
                                    const accordion = document.getElementById('kycAgreementAccordion');
                                    const display = document.getElementById('kycDynamicAgreementText');
                                    const warn = document.getElementById('kycAgreementWarning');
                                    const btn = document.getElementById('kycBtnToggleAgreement');
                                    if (!accordion || !display || !btn) return;

                                    const isOpen = accordion.style.display === 'block';
                                    if (isOpen) {
                                        accordion.style.display = 'none';
                                        btn.innerHTML = 'View Agreement ↓';
                                        return;
                                    }

                                    const nameVal = getKycFieldVal('fullName');
                                    if (!nameVal) {
                                        if (warn) warn.style.display = 'block';
                                        const nameInput = document.querySelector('.kyc-form [name="fullName"]');
                                        if (nameInput) nameInput.focus();
                                        return;
                                    }

                                    if (warn) warn.style.display = 'none';
                                    display.textContent = buildLiveKycAgreementText();
                                    accordion.style.display = 'block';
                                    btn.innerHTML = 'Hide Agreement ↑';
                                };

                                document.addEventListener('DOMContentLoaded', function () {
                                    ['fullName', 'fatherSpouseName', 'dob', 'mobile', 'email', 'pan', 'address1', 'address2', 'city', 'state', 'pincode'].forEach(function (fieldName) {
                                        const el = document.querySelector('.kyc-form [name="' + fieldName + '"]');
                                        if (el) {
                                            el.addEventListener('input', refreshKycMitcAgreementIfOpen);
                                            el.addEventListener('change', refreshKycMitcAgreementIfOpen);
                                        }
                                    });
                                });
                            })();
                        </script>
                    </div>

                    {{-- SUBMIT / VERIFY IDENTITY SECTION --}}
                    @php
                        $kycBrandVer = \App\Models\Setting::get('branding_version', '1');
                        $kycBrandLogo = url('/branding-asset/site_loader') . '?v=' . $kycBrandVer;
                        $kycFallbackLogo = asset('loader-logo-mark.png');
                    @endphp
                    <div
                        class="kyc-section-card"
                        style="margin-top: 8px; text-align: center;"
                    >
                        <div style="position: relative; width: 72px; height: 72px; margin: 0 auto 14px; border-radius: 50%; box-shadow: 0 4px 18px rgba(0, 0, 0, 0.35);">
                            <img
                                src="{{ $kycBrandLogo }}"
                                alt="Moneyara Research"
                                style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%; display: block;"
                                onerror="if (!this.dataset.fallback) { this.dataset.fallback = '1'; this.src = '{{ $kycFallbackLogo }}'; }"
                            />
                            <span style="position: absolute; bottom: -2px; right: -2px; width: 22px; height: 22px; border-radius: 50%; background: #22c55e; border: 2px solid #0a192f; display: flex; align-items: center; justify-content: center;">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                            </span>
                        </div>

                        <h3 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: #ffffff;">Verify Your Identity</h3>
                        <p style="margin: 0 auto 18px; max-width: 520px; font-size: 13.5px; color: #94a3b8;">
                            Complete your KYC to access premium research and insights as per SEBI regulations.
                        </p>

                        <div style="display: inline-flex; flex-direction: column; gap: 10px; text-align: left; margin-bottom: 22px;">
                            <div style="display: flex; align-items: center; gap: 10px; font-size: 14px; color: #e2e8f0;">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8; flex-shrink: 0;">
                                    <path d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 0 0 8 11a4 4 0 1 1 8 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0 0 15.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 0 0 8 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4"></path>
                                </svg>
                                <span>Aadhaar eSign via Digio</span>
                            </div>
                            <div style="display: flex; align-items: center; gap: 10px; font-size: 14px; color: #e2e8f0;">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8; flex-shrink: 0;">
                                    <polygon points="23 7 16 12 23 17 23 7"></polygon>
                                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect>
                                </svg>
                                <span>Video Verification</span>
                            </div>
                        </div>

                        <div class="kyc-submit-bar" style="display: flex; flex-direction: column; align-items: center;">
                            <button type="submit" class="kyc-submit-btn" style="padding: 12px 64px;">
                                <span>Start KYC Verification &rarr;</span>
                            </button>
                            <div id="kycSubmitError" class="kyc-submit-error-box" style="display: {{ ($errors->has('already_submitted') || $errors->has('email') || $errors->has('mobile') || $errors->has('phone')) ? 'block' : 'none' }}; margin-top: 14px; background: rgba(239, 68, 68, 0.12); border: 1px solid #ef4444; border-radius: 8px; padding: 12px 20px; color: #fca5a5; font-size: 13.5px; font-weight: 500; text-align: center; max-width: 600px; width: 100%;">
                                ⚠ <span id="kycSubmitErrorText">{{ $errors->first('already_submitted') ?: $errors->first('email') ?: $errors->first('mobile') ?: $errors->first('phone') }}</span>
                            </div>
                        </div>
                    </div>
                </form>
            </div>

            {{-- 1B. DIGIO VERIFICATION IN PROGRESS VIEW (SHOWN UNTIL ALL 3 STEPS COMPLETE) --}}
            <div class="kyc-digio-pending-view" style="display: none;">
                <div class="kyc-thankyou-wrap">
                    <div class="kyc-success-badge" style="background: rgba(56, 189, 248, 0.15); border-color: rgba(56, 189, 248, 0.45); color: #38bdf8;">⟳</div>
                    <h1>Complete Your Identity Verification</h1>
                    <p class="kyc-thankyou-sub">
                        Hi <strong id="digio-applicant-name">Valued Client</strong>, please complete all 3 verification steps below to activate your KYC &amp; MITC.
                    </p>

                    <div class="kyc-ref-card">
                        <div class="kyc-ref-header">
                            <div>
                                <span style="font-size: 12px; color: var(--muted); display: block; margin-bottom: 4px;">
                                    APPLICATION REFERENCE ID
                                </span>
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    <span id="digio-pending-ref-id" class="kyc-ref-id-badge">MV-KYC-000000</span>
                                </div>
                            </div>
                            <div>
                                <span id="kyc-overall-status-badge" class="kyc-ref-status">🟡 Verification In Progress</span>
                            </div>
                        </div>

                        <div id="digio-live-progress" style="margin-top: 18px; padding: 16px; border-radius: 10px; background: rgba(15, 23, 42, 0.55); border: 1px solid rgba(56, 189, 248, 0.25); text-align: left;">
                            <div style="font-size: 13px; font-weight: 700; color: #e2e8f0; margin-bottom: 12px;">Digio Verification Progress</div>
                            <div style="display: flex; flex-wrap: wrap; gap: 10px; font-size: 12.5px;">
                                <span id="digio-step-kyc" style="padding: 6px 14px; border-radius: 999px; background: rgba(148,163,184,0.18); color: #cbd5e1;">1. DigiLocker KYC: Pending</span>
                                <span id="digio-step-video" style="padding: 6px 14px; border-radius: 999px; background: rgba(148,163,184,0.18); color: #cbd5e1;">2. Video Verification: Pending</span>
                                <span id="digio-step-esign" style="padding: 6px 14px; border-radius: 999px; background: rgba(148,163,184,0.18); color: #cbd5e1;">3. Aadhaar eSign: Pending</span>
                            </div>

                            {{-- Live Camera Video Verification Box (Step 2) --}}
                            <div id="camera-video-box" style="display: none; margin-top: 18px; padding: 16px; border-radius: 10px; background: rgba(2, 6, 23, 0.75); border: 1px solid rgba(56, 189, 248, 0.35); text-align: center;">
                                <h4 style="margin: 0 0 6px; color: #f8fafc; font-size: 15px;">Step 2: Live Video Verification</h4>
                                <p id="camera-status-text" style="margin: 0 0 12px; color: #94a3b8; font-size: 13px;">
                                    Look into your camera and click "Record 5s Video" to verify your live presence.
                                </p>
                                <video id="camera-preview" autoplay muted playsinline style="width: 100%; max-width: 340px; border-radius: 10px; background: #000; border: 1px solid #334155; display: block; margin: 0 auto 12px;"></video>
                                <div id="camera-countdown" style="display: none; font-size: 14px; font-weight: 700; color: #38bdf8; margin-bottom: 10px;"></div>
                                <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center;">
                                    <button type="button" id="camera-start-btn" class="gold-btn" style="padding: 10px 24px; font-size: 13.5px;">
                                        Record 5s Video &rarr;
                                    </button>
                                    <label id="camera-upload-label" style="display: none; cursor: pointer; padding: 10px 18px; border-radius: 8px; border: 1px solid rgba(148,163,184,0.35); color: #e2e8f0; font-size: 13px; font-weight: 600;">
                                        Upload Selfie Video
                                        <input type="file" id="camera-file-input" accept="video/*" capture="user" style="display: none;" />
                                    </label>
                                </div>
                            </div>

                            <div id="digio-flow-error" style="display: none; margin-top: 12px; padding: 10px 14px; border-radius: 8px; background: rgba(239, 68, 68, 0.14); border: 1px solid rgba(239, 68, 68, 0.5); color: #fca5a5; font-size: 13px;"></div>

                            <div id="digio-resume-wrap" style="display: none; margin-top: 16px;">
                                <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: center;">
                                    <button type="button" id="digio-resume-btn" class="gold-btn" style="padding: 10px 22px; font-size: 13.5px;">
                                        Continue Digio Verification &rarr;
                                    </button>
                                    <a href="{{ route('kyc', ['edit' => 1]) }}" style="font-size: 13px; color: #94a3b8; text-decoration: underline;">
                                        Edit KYC Details
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {{-- 2. THANK YOU VIEW (ONLY SHOWN AFTER ALL VERIFICATION STEPS COMPLETE) --}}
            <div class="kyc-thankyou-view" style="display: none;">
                <div class="kyc-thankyou-wrap">
                    <div class="kyc-success-badge">✓</div>
                    <h1>KYC Verification Application Submitted!</h1>
                    <p class="kyc-thankyou-sub">
                        Thank you, <strong id="kyc-applicant-name">Valued Client</strong>. Your regulatory KYC
                        documents have been received securely by our compliance desk.
                    </p>

                    <div class="kyc-ref-card">
                        <div class="kyc-ref-header">
                            <div>
                                <span style="font-size: 12px; color: var(--muted); display: block; margin-bottom: 4px;">
                                    APPLICATION REFERENCE ID
                                </span>
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    <span class="kyc-ref-id-badge">MV-KYC-{{ rand(100000, 999999) }}</span>
                                </div>
                            </div>
                            <div>
                                <span class="kyc-ref-status" style="color: #4ade80;">🟢 KYC, Video &amp; eSign Verified</span>
                            </div>
                        </div>

                        <div class="kyc-timeline-box" style="margin-top: 24px;">
                            <h4>Verification Process &amp; Next Steps</h4>
                            <div class="kyc-timeline-steps">
                                <div class="kyc-step-item">
                                    <div class="kyc-step-check">✓</div>
                                    <div class="kyc-step-text">
                                        <strong>1. Digital Intake &amp; Automated Validation</strong>
                                        <span>Your submitted identity proofs and address documents were securely encrypted and stored.</span>
                                    </div>
                                </div>
                                <div class="kyc-step-item">
                                    <div class="kyc-step-check active">⟳</div>
                                    <div class="kyc-step-text">
                                        <strong>2. Compliance Officer Review &amp; KRA Verification (In Progress)</strong>
                                        <span>Our SEBI-certified compliance team is cross-referencing your documents with NSDL and UIDAI. Expected turnaround: 2 to 4 business hours.</span>
                                    </div>
                                </div>
                                <div class="kyc-step-item">
                                    <div class="kyc-step-check pending">3</div>
                                    <div class="kyc-step-text">
                                        <strong>3. Research Access &amp; Advisory Activation</strong>
                                        <span>Upon successful approval, you will receive your Client ID and WhatsApp trading alert credentials.</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="kyc-actions-row">
                            <a href="{{ route('home') }}" class="gold-btn big">
                                Return to Home Page <x-arrow />
                            </a>
                            <a href="{{ app(\App\Services\SiteDataService::class)->getPrimaryServiceUrl() }}" class="kyc-secondary-btn">
                                Explore Trading Services
                            </a>
                        </div>
                    </div>
                </div>
            </div>

        </div>
    </section>

    @php
        $digioSdkUrl = config('services.digio.environment') === 'production'
            ? 'https://app.digio.in/sdk/v11/digio.js'
            : 'https://ext.digio.in/sdk/v11/digio.js';
    @endphp
    <script>
        window.__PENDING_DIGIO_KYC__ = @json($pendingDigioState ?? null);
    </script>
    <script src="{{ $digioSdkUrl }}"></script>
</x-layouts.app>
