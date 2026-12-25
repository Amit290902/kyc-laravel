<x-layouts.app
    title="Most Important Terms and Conditions (MITC) | Worth Market Research"
    description="Review and complete your statutory Most Important Terms & Conditions compliance agreement."
>
    <section class="mitc-section">
        <div class="wrap">
            {{-- Thank you box (Shown on submit, matching KYC flow) --}}
            <div id="mitcThankYou" class="kyc-thankyou-view" role="status" style="display: {{ session('success') ? 'block' : 'none' }}; margin: 0 auto; max-width: 820px;">
                <div class="kyc-thankyou-wrap">
                    <div class="kyc-success-badge">âœ“</div>
                    <h1 style="color: #ffffff; font-size: 28px; margin-top: 16px;">MITC Agreement Application Submitted!</h1>
                    <p class="kyc-thankyou-sub">
                        Thank you, <strong id="mitcApplicantName">{{ session('applicantName') ?? 'Valued Client' }}</strong>. Your regulatory MITC compliance agreement and digital signature have been received securely by our compliance desk.
                    </p>

                    <div class="kyc-ref-card">
                        <div class="kyc-ref-header">
                            <div>
                                <span style="font-size: 12px; color: var(--muted); display: block; margin-bottom: 4px;">
                                    APPLICATION REFERENCE ID
                                </span>
                                <div style="display: flex; align-items: center; gap: 10px;">
                                    <span id="mitcRefBadge" class="kyc-ref-id-badge">{{ session('referenceId') ?? ('WM-MITC-' . rand(100000, 999999)) }}</span>
                                </div>
                            </div>
                            <div>
                                <span class="kyc-ref-status">ðŸŸ¡ In Verification Review</span>
                            </div>
                        </div>

                        <div class="kyc-timeline-box" style="margin-top: 24px;">
                            <h4>Verification Process &amp; Next Steps</h4>
                            <div class="kyc-timeline-steps">
                                <div class="kyc-step-item">
                                    <div class="kyc-step-check">âœ“</div>
                                    <div class="kyc-step-text">
                                        <strong>1. Digital Agreement Intake &amp; Encryption</strong>
                                        <span>Your customized MITC terms, declarations, and specimen signature were timestamped and stored in the secure compliance vault.</span>
                                    </div>
                                </div>
                                <div class="kyc-step-item">
                                    <div class="kyc-step-check active">âŸ³</div>
                                    <div class="kyc-step-text">
                                        <strong>2. Compliance Desk &amp; PAN Verification (In Progress)</strong>
                                        <span>Our SEBI-registered compliance team is cross-referencing your documents with official records. Expected turnaround: 2 to 4 business hours.</span>
                                    </div>
                                </div>
                                <div class="kyc-step-item">
                                    <div class="kyc-step-check pending">3</div>
                                    <div class="kyc-step-text">
                                        <strong>3. Client Portal Access &amp; Advisory Activation</strong>
                                        <span>Your client account credentials have been dispatched to your email address. You can log in to your Client Portal to track status in real-time.</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="kyc-actions-row">
                            <a href="{{ route('home') }}" class="gold-btn big">
                                Return to Home Page <x-arrow />
                            </a>
                            <a href="{{ url('/client/login') }}" class="kyc-secondary-btn">
                                Access Client Portal
                            </a>
                        </div>
                    </div>
                </div>
            </div>

            {{-- 2-Step MITC Form --}}
            <form id="mitcForm" class="mitc-form" action="{{ route('mitc.submit') }}" method="POST" enctype="multipart/form-data" style="display: {{ session('success') ? 'none' : 'block' }};">
                @csrf

                {{-- Step Indicator --}}
                <div class="mitc-steps-bar" style="display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 28px;">
                    <div id="step1Indicator" class="mitc-step-pill active" style="display: flex; align-items: center; gap: 8px; padding: 6px 16px; border-radius: 20px; background: rgba(200, 160, 80, 0.15); border: 1px solid var(--gold, #c8a050); color: var(--gold, #c8a050); font-size: 13px; font-weight: 600;">
                        <span style="width: 20px; height: 20px; border-radius: 50%; background: var(--gold, #c8a050); color: #000; display: grid; place-items: center; font-size: 11px; font-weight: 700;">1</span>
                        <span>Applicant Details</span>
                    </div>
                    <div style="width: 30px; height: 2px; background: rgba(255, 255, 255, 0.15);"></div>
                    <div id="step2Indicator" class="mitc-step-pill" style="display: flex; align-items: center; gap: 8px; padding: 6px 16px; border-radius: 20px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.12); color: rgba(255, 255, 255, 0.5); font-size: 13px; font-weight: 600;">
                        <span style="width: 20px; height: 20px; border-radius: 50%; background: rgba(255, 255, 255, 0.15); color: #fff; display: grid; place-items: center; font-size: 11px; font-weight: 700;">2</span>
                        <span>Agreement & Privacy Policy</span>
                    </div>
                </div>

                {{-- ==================== STEP 1: FORM DETAILS ==================== --}}
                <div id="mitcStep1">
                    <div class="mitc-form-heading">
                        <div>
                            <h2>Most Important Terms & Conditions (MITC)</h2>
                        </div>
                        <br />
                        <p>All details must match the PAN Card linked with your Demat and Bank account records.</p>
                    </div>

                    @if ($errors->any())
                        <div style="background: rgba(239, 68, 68, 0.1); border: 1px solid #ef4444; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; color: #fca5a5; font-size: 13px;">
                            <strong>Please correct the following errors:</strong>
                            <ul style="margin: 6px 0 0 16px; padding: 0;">
                                @foreach ($errors->all() as $error)
                                    <li>{{ $error }}</li>
                                @endforeach
                            </ul>
                        </div>
                    @endif

                    <div class="mitc-form-grid">
                        {{-- 1. Mobile Number (First Input with Dynamic DB Lookup & Soft Animated Prefill) --}}
                        <div class="mitc-field-lookup-wrapper" style="display: flex; flex-direction: column;">
                            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; min-height: 24px;">
                                <span class="mitc-label-title" style="margin: 0;">Mobile Number <span class="req" style="color: #ef4444;">*</span></span>
                                {{-- Soft animated detected username badge & prefill button --}}
                                <div id="mobileUserBadge" style="display: none; align-items: center; gap: 8px; opacity: 0; transform: translateY(-4px); transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);">
                                    <span style="font-size: 11.5px; color: #10b981; font-weight: 600; display: inline-flex; align-items: center; gap: 5px; background: rgba(16, 185, 129, 0.12); border: 1px solid rgba(16, 185, 129, 0.3); padding: 2px 10px; border-radius: 12px;">
                                        <span>ðŸ‘¤</span> <span id="detectedUserName">User</span>
                                    </span>
                                    <button type="button" id="btnPrefillMitc" style="background: linear-gradient(135deg, #c8a050, #e0b865); color: #000; font-weight: 700; font-size: 11px; padding: 3px 12px; border-radius: 12px; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; box-shadow: 0 2px 8px rgba(200, 160, 80, 0.35); transition: transform 0.15s ease;" title="Prefill all registered user details">
                                        âš¡ Prefill
                                    </button>
                                </div>
                            </div>
                            <div style="position: relative;">
                                <input id="inputMobile" name="mobile" type="tel" required inputmode="numeric" pattern="[0-9]{10}" maxlength="10" placeholder="Enter 10-digit mobile number" value="{{ old('mobile') }}" />
                                <span id="mobileLookupSpinner" style="display: none; position: absolute; right: 12px; top: 50%; transform: translateY(-50%); pointer-events: none;">
                                    <svg style="animation: spin 0.8s linear infinite; width: 16px; height: 16px; color: #c8a050;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                        <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
                                        <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path>
                                    </svg>
                                </span>
                            </div>
                            <span id="err-inputMobile" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </div>

                        {{-- 2. Father's Name --}}
                        <label>
                            <span class="mitc-label-title">Father's Name <span class="req" style="color: #ef4444;">*</span></span>
                            <input id="inputFather" name="fatherName" type="text" required placeholder="Enter father's full name" value="{{ old('fatherName') }}" />
                            <span id="err-inputFather" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </label>

                        {{-- 3. Date of Birth --}}
                        <label>
                            <span class="mitc-label-title">Date of Birth <span class="req" style="color: #ef4444;">*</span></span>
                            <input
                                id="inputDob"
                                name="dob"
                                type="date"
                                required
                                class="date-picker-input"
                                max="{{ now()->subYears(18)->format('Y-m-d') }}"
                                value="{{ old('dob') }}"
                            />
                            <span class="kyc-input-hint" style="font-size: 11px; color: #94a3b8; display: block; margin-top: 4px;">Signatory must be at least 18 years old.</span>
                            <div id="dob-age-error" style="display: none; color: #ef4444; font-size: 13px; font-weight: 600; margin-top: 6px;">
                                âš  You must be at least 18 years old to submit MITC agreement.
                            </div>
                            <span id="err-inputDob" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </label>

                        {{-- 4. Full Name (Swapped with Mobile Number slot) --}}
                        <label>
                            <span class="mitc-label-title">Full Name <span class="req" style="color: #ef4444;">*</span></span>
                            <input id="inputName" name="name" type="text" required autocomplete="name" placeholder="Enter name as per PAN card" value="{{ old('name') }}" />
                            <span id="err-inputName" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </label>

                        {{-- 5. Email Address --}}
                        <label>
                            <span class="mitc-label-title">Email Address <span class="req" style="color: #ef4444;">*</span></span>
                            <input id="inputEmail" name="email" type="email" required autocomplete="email" placeholder="you@example.com" value="{{ old('email') }}" />
                            <span id="err-inputEmail" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </label>

                        {{-- 6. PAN Card Number --}}
                        <label>
                            <span class="mitc-label-title">PAN Card Number <span class="req" style="color: #ef4444;">*</span></span>
                            <input id="inputPan" name="pan" type="text" required maxlength="10" pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}" placeholder="ABCDE1234F" class="mitc-pan-input" value="{{ old('pan') }}" />
                            <span id="err-inputPan" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </label>

                        {{-- 7. Residential Address --}}
                        <label style="display: flex; flex-direction: column;">
                            <span class="mitc-label-title">Residential Address <span class="req" style="color: #ef4444;">*</span></span>
                            <textarea id="inputAddress" name="address" required placeholder="Enter complete address as per records" style="height: 100%; min-height: 94px; resize: vertical;">{{ old('address') }}</textarea>
                            <span id="err-inputAddress" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                        </label>

                        {{-- 8. Client Specimen Signature (Mandatory) --}}
                        <div class="kyc-doc-group" style="margin: 0; display: flex; flex-direction: column;">
                            <div class="kyc-doc-title-row" style="margin-bottom: 8px;">
                                <div class="kyc-doc-title-left">
                                    <div class="kyc-doc-icon-badge" style="width: 28px; height: 28px;">
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                            <polyline points="14 2 14 8 20 8"></polyline>
                                            <line x1="16" y1="13" x2="8" y2="13"></line>
                                            <line x1="16" y1="17" x2="8" y2="17"></line>
                                        </svg>
                                    </div>
                                    <div>
                                        <h4 style="font-size: 13px;">Client Specimen Signature <span class="req" style="color: #ef4444;">*</span></h4>
                                    </div>
                                </div>
                                <span class="kyc-doc-pill" style="font-size: 9.5px; padding: 2px 6px;">MANDATORY</span>
                            </div>

                            <div style="width: 100%; flex: 1;">
                                <div class="doc-upload-box" style="width: 100%; height: 100%; min-height: 94px; display: flex; align-items: center; justify-content: center;">
                                    <input
                                        type="file"
                                        id="inputSignature"
                                        name="signature"
                                        accept="image/jpeg,image/png,image/jpg"
                                        style="display: none;"
                                    />
                                    <div class="doc-file-selected" style="display: none; padding: 8px;">
                                        <div class="doc-badge-ready">âœ“ File Attached</div>
                                        <div class="doc-icon-preview">
                                            <img src="" alt="Client Signature" width="48" height="48" class="doc-thumb-preview" style="object-fit: cover; display: none;" />
                                            <span class="doc-file-icon">
                                                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;">
                                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                    <polyline points="14 2 14 8 20 8"></polyline>
                                                </svg>
                                            </span>
                                        </div>
                                        <div class="doc-file-details">
                                            <span class="doc-slot-title">Signature</span>
                                            <span class="doc-filename"></span>
                                            <span class="doc-filesize"></span>
                                        </div>
                                        <div class="doc-file-actions">
                                            <label for="inputSignature" class="doc-btn-change">Change</label>
                                            <button type="button" class="doc-btn-remove">Remove</button>
                                        </div>
                                    </div>
                                    <label for="inputSignature" class="doc-upload-label" style="padding: 10px 12px; margin: 0; width: 100%; cursor: pointer;">
                                        <div class="doc-cloud-icon" style="margin-bottom: 2px;">
                                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                                                <polyline points="17 8 12 3 7 8"></polyline>
                                                <line x1="12" y1="3" x2="12" y2="15"></line>
                                            </svg>
                                        </div>
                                        <span class="doc-slot-title" style="font-size: 12.5px;">Upload Signature <span class="req" style="color: #ef4444;">*</span></span>
                                        <span class="doc-hint-format" style="font-size: 10.5px; margin-top: 2px;">JPG, PNG on white paper (Max 5MB)</span>
                                    </label>
                                </div>
                                <span id="err-inputSignature" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; font-weight: 500;"></span>
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; justify-content: flex-end; margin-top: 28px;">
                        <button type="button" id="btnGoToStep2" class="gold-btn mitc-submit" style="margin: 0; min-width: 220px;" onclick="goToStep2()">
                            Continue to Agreement <x-arrow />
                        </button>
                    </div>
                </div>

                {{-- ==================== STEP 2: CONSENT & PREVIEW ==================== --}}
                <div id="mitcStep2" style="display: none;">
                    <div class="mitc-form-heading">
                        <div>
                            <h2>Review &amp; Regulatory Consent</h2>
                        </div>
                        <br />
                        <p>Please review your details and confirm compliance consent before final submission.</p>
                    </div>

                    {{-- Applicant Summary Card --}}
                    <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; padding: 20px 24px; margin-bottom: 24px;">
                        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom: 10px;">
                            <h4 style="margin: 0; font-size: 15px; color: var(--gold, #c8a050); font-weight: 600;">Applicant Summary</h4>
                            <button type="button" onclick="goToStep1()" style="background: none; border: none; color: #94a3b8; font-size: 12px; text-decoration: underline; cursor: pointer;">Edit details</button>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; font-size: 13px;">
                            <div>
                                <span style="display: block; color: rgba(255,255,255,0.5); font-size: 11px;">Client Name</span>
                                <strong id="summaryName">â€”</strong>
                            </div>
                            <div>
                                <span style="display: block; color: rgba(255,255,255,0.5); font-size: 11px;">PAN Card</span>
                                <strong id="summaryPan" style="font-family: monospace;">â€”</strong>
                            </div>
                            <div>
                                <span style="display: block; color: rgba(255,255,255,0.5); font-size: 11px;">Mobile &amp; Email</span>
                                <span id="summaryContact">â€”</span>
                            </div>
                            <div>
                                <span style="display: block; color: rgba(255,255,255,0.5); font-size: 11px;">Signature Attached</span>
                                <span id="summarySignature" style="color: #10b981; font-weight: 500;">Attached</span>
                            </div>
                        </div>
                    </div>

                    {{-- Agreement Preview Box with View Agreement toggle --}}
                    <div style="background: rgba(200, 160, 80, 0.05); border: 1px solid rgba(200, 160, 80, 0.25); border-radius: 12px; padding: 22px; margin-bottom: 24px;">
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 14px;">
                            <div style="display: flex; align-items: center; gap: 10px;">
                                <span style="color: var(--gold, #c8a050); font-size: 20px;">ðŸ“„</span>
                                <div>
                                    <h4 style="margin: 0; font-size: 15px; color: #ffffff; font-weight: 600;">Most Important Terms and Conditions (MITC) Agreement</h4>
                                    <span style="font-size: 11.5px; color: rgba(255,255,255,0.5);">SEBI Regulatory Research Advisory Terms</span>
                                </div>
                            </div>
                            <button type="button" onclick="toggleAgreementAccordion()" id="btnToggleAgreement" style="background: rgba(200, 160, 80, 0.15); border: 1px solid var(--gold, #c8a050); color: var(--gold, #c8a050); border-radius: 6px; padding: 6px 14px; font-size: 12.5px; cursor: pointer; font-weight: 600;">
                                View Agreement &darr;
                            </button>
                        </div>
                        <p style="font-size: 12.5px; color: rgba(255,255,255,0.7); margin: 0 0 10px;">
                            This customized MITC agreement outlines your trading advisory terms, SEBI compliance disclosures, and rights. Click <strong>View Agreement</strong> to inspect all statutory clauses.
                        </p>

                        {{-- Collapsible / Expandable Agreement Content --}}
                        <div id="agreementAccordion" style="display: none; background: rgba(0,0,0,0.6); border-radius: 8px; padding: 20px; margin-top: 14px; max-height: 380px; overflow-y: auto; font-size: 13px; line-height: 1.7; color: rgba(255,255,255,0.9); border: 1px solid rgba(200, 160, 80, 0.3); white-space: pre-wrap; word-break: break-word;">
                            <div id="agreementContentDisplay">@if (!empty($userAgreement)){{ $userAgreement }}@else<span id="dynamicAgreementText">Loading agreement details...</span>@endif</div>
                        </div>

                        {{-- Hidden field to submit agreement text --}}
                        <input type="hidden" name="agreement_text" id="hiddenAgreementText" value="{{ $userAgreement ?? '' }}" />
                    </div>

                    {{-- Top error alert banner for MITC --}}
                    <div id="mitcTopError" style="display: none; background: rgba(239, 68, 68, 0.12); border: 1px solid #ef4444; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; color: #fca5a5; font-size: 13px; font-weight: 500;"></div>

                    {{-- Mandatory Checkboxes (Directly in front / with Agreement) --}}
                    <div style="display: flex; flex-direction: column; gap: 14px; margin-bottom: 28px;">
                        {{-- Checkbox 1: I Agree to MITC Agreement --}}
                        <div>
                            <label class="mitc-consent" style="margin: 0; display: flex; align-items: flex-start; gap: 12px; cursor: pointer; background: rgba(255,255,255,0.03); padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);">
                                <input type="checkbox" id="chkAgreementPreview" name="agreement_preview" required value="1" style="margin-top: 3px; accent-color: var(--gold, #c8a050); width: 18px; height: 18px;" />
                                <span style="font-size: 13.5px; line-height: 1.5; color: #ffffff;">
                                    <strong>I Agree:</strong> I have reviewed, understood, and accept all the terms, conditions, risk disclosures, and regulatory clauses specified in this MITC Agreement.
                                </span>
                            </label>
                            <span id="err-chkAgreementPreview" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; margin-left: 8px; font-weight: 500;"></span>
                        </div>

                        {{-- Checkbox 2: Privacy Policy --}}
                        <div>
                            <label class="mitc-consent" style="margin: 0; display: flex; align-items: flex-start; gap: 12px; cursor: pointer; background: rgba(255,255,255,0.03); padding: 14px 18px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.08);">
                                <input type="checkbox" id="chkPrivacyPolicy" name="privacy_policy" required value="1" style="margin-top: 3px; accent-color: var(--gold, #c8a050); width: 18px; height: 18px;" />
                                <span style="font-size: 13.5px; line-height: 1.5; color: #ffffff;">
                                    <strong>Privacy Policy:</strong> I have read and agree to the <a href="{{ url('/privacy-policy') }}" target="_blank" style="color: var(--gold, #c8a050); text-decoration: underline;">Privacy Policy</a> and authorize processing of my compliance records.
                                </span>
                            </label>
                            <span id="err-chkPrivacyPolicy" class="mitc-inline-error" style="display: none; color: #ef4444; font-size: 12px; margin-top: 4px; margin-left: 8px; font-weight: 500;"></span>
                        </div>
                    </div>

                    {{-- Action Buttons --}}
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 14px;">
                        <button type="button" class="mitc-secondary-btn" onclick="goToStep1()" style="padding: 12px 24px;">
                            &larr; Back to Edit
                        </button>
                        <button type="submit" id="btnSubmitMitc" class="gold-btn mitc-submit" style="margin: 0; min-width: 220px;">
                            <span id="btnSubmitText">Submit MITC Agreement</span>
                            <span id="btnSubmitSpinner" style="display: none; align-items: center; justify-content: center; gap: 8px;">
                                <svg style="animation: spin 0.8s linear infinite; width: 16px; height: 16px;" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                                    <circle cx="12" cy="12" r="10" stroke-opacity="0.25"></circle>
                                    <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round"></path>
                                </svg>
                                <span>Submitting...</span>
                            </span>
                        </button>
                    </div>

                    {{-- Error Notice Displayed Directly Below Submit Button --}}
                    <div id="mitcSubmitError" class="mitc-submit-error-box" style="display: {{ ($errors->has('already_submitted') || $errors->has('email') || $errors->has('mobile')) ? 'block' : 'none' }}; margin-top: 14px; background: rgba(239, 68, 68, 0.12); border: 1px solid #ef4444; border-radius: 8px; padding: 12px 18px; color: #fca5a5; font-size: 13.5px; font-weight: 500; text-align: right;">
                        âš  <span id="mitcSubmitErrorText">{{ $errors->first('already_submitted') ?: $errors->first('email') ?: $errors->first('mobile') }}</span>
                    </div>
                </div>
            </form>
        </div>
    </section>

    <style>
        .req, span.req, .mitc-label-title .req {
            color: #ef4444 !important;
        }
        .prefilled-flash {
            animation: prefillPulse 1.2s ease-out;
        }
        @keyframes prefillPulse {
            0% { background: rgba(200, 160, 80, 0.4); border-color: #c8a050; }
            50% { background: rgba(16, 185, 129, 0.25); border-color: #10b981; }
            100% { background: transparent; }
        }
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
    </style>

    <script>
        const MITC_TEMPLATE_RAW = @json($mitcTemplate ?? \App\Support\MitcHelper::getDefaultTemplate());

        function escapeHtml(text) {
            if (!text) return '';
            return String(text)
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        function generateDynamicAgreementText(template, values) {
            let result = template;
            const replacements = {
                '{user_name}': values.userName,
                '{fathers_name}': values.fatherName,
                '{dob}': values.dob,
                '{mobile}': values.mobile,
                '{email}': values.email,
                '{pan_number}': values.pan,
                '{address}': values.address,
                '{agreement_date}': values.todayStr,
                '{signature}': `[Digitally Signed via Specimen Signature Attached by ${values.userName}]`,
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
        }

        function generateDynamicAgreementHtml(template, values, sigDataUrl) {
            let html = escapeHtml(template);

            const sigHtml = sigDataUrl 
                ? `<div style="margin: 10px 0; display: inline-block; background: rgba(255,255,255,0.05); padding: 8px 12px; border-radius: 8px; border: 1px dashed rgba(200, 160, 80, 0.4);"><img src="${sigDataUrl}" alt="Client Signature" style="max-height: 55px; max-width: 190px; object-fit: contain; background: #ffffff; padding: 4px 8px; border-radius: 6px; border: 1px solid var(--gold, #c8a050); display: block; margin-bottom: 4px;" /><span style="font-size: 11px; color: #10b981; font-weight: 600;">âœ“ Digitally Signed by ${escapeHtml(values.userName)}</span></div>`
                : `<span style="color: #10b981; font-weight: 600;">[Digitally Signed by ${escapeHtml(values.userName)}]</span>`;

            const replacements = {
                '{user_name}': `<strong style="color: #ffffff; text-decoration: underline dotted rgba(200, 160, 80, 0.5);">${escapeHtml(values.userName)}</strong>`,
                '{fathers_name}': `<strong style="color: #ffffff;">${escapeHtml(values.fatherName)}</strong>`,
                '{dob}': `<strong style="color: #ffffff;">${escapeHtml(values.dob)}</strong>`,
                '{mobile}': `<strong style="color: #ffffff;">${escapeHtml(values.mobile)}</strong>`,
                '{email}': `<strong style="color: #ffffff;">${escapeHtml(values.email)}</strong>`,
                '{pan_number}': `<strong style="color: #ffffff; font-family: monospace; letter-spacing: 0.5px;">${escapeHtml(values.pan)}</strong>`,
                '{address}': `<strong style="color: #ffffff;">${escapeHtml(values.address)}</strong>`,
                '{agreement_date}': `<strong style="color: #ffffff;">${escapeHtml(values.todayStr)}</strong>`,
                '{signature}': sigHtml,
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

            for (const [alias, targetKey] of Object.entries(aliases)) {
                const regex = new RegExp('\\{\\s*' + alias + '\\s*\\}', 'gi');
                html = html.replace(regex, replacements[targetKey] || '');
            }

            for (const [key, val] of Object.entries(replacements)) {
                const bare = key.replace(/[{}]/g, '');
                const regex = new RegExp('\\{\\s*' + bare + '\\s*\\}', 'gi');
                html = html.replace(regex, val || '');
            }

            return html;
        }

        // Helper to show inline error message and highlight element
        function setFieldError(fieldId, errorMsg) {
            const errEl = document.getElementById('err-' + fieldId);
            if (errEl) {
                errEl.textContent = errorMsg;
                errEl.style.display = 'block';
            }
            const inputEl = document.getElementById(fieldId);
            if (inputEl) {
                inputEl.style.borderColor = '#ef4444';
            }
        }

        function clearFieldErrors() {
            document.querySelectorAll('.mitc-inline-error').forEach(el => {
                el.style.display = 'none';
                el.textContent = '';
            });
            document.querySelectorAll('#mitcForm input, #mitcForm textarea, #mitcForm .doc-upload-box').forEach(el => {
                if (el.classList.contains('doc-upload-box')) {
                    if (!el.classList.contains('has-file')) el.style.borderColor = '';
                } else {
                    el.style.borderColor = '';
                }
            });
            const topErr = document.getElementById('mitcTopError');
            if (topErr) {
                topErr.style.display = 'none';
                topErr.textContent = '';
            }
        }

        // Live reset error on input/change
        document.addEventListener('DOMContentLoaded', () => {
            const form = document.getElementById('mitcForm');
            if (!form) return;
            form.querySelectorAll('input, textarea').forEach(inp => {
                const clearErr = () => {
                    if (inp.id) {
                        const errEl = document.getElementById('err-' + inp.id);
                        if (errEl) errEl.style.display = 'none';
                        inp.style.borderColor = '';
                    }
                };
                inp.addEventListener('input', clearErr);
                inp.addEventListener('change', clearErr);
            });
        });

        function handleSignatureSelect(input) {
            const fileNameSpan = document.getElementById('sigFileName');
            if (fileNameSpan) {
                if (input.files && input.files[0]) {
                    fileNameSpan.textContent = 'Selected: ' + input.files[0].name;
                    fileNameSpan.style.color = '#10b981';
                } else {
                    fileNameSpan.textContent = 'Upload a clear JPG, PNG or PDF signature file.';
                    fileNameSpan.style.color = '';
                }
            }
            const sigErr = document.getElementById('err-inputSignature');
            if (sigErr) sigErr.style.display = 'none';
            const uploadBox = input.closest('.doc-upload-box');
            if (uploadBox) uploadBox.style.borderColor = '';
        }

        function toggleAgreementAccordion() {
            const el = document.getElementById('agreementAccordion');
            const btn = document.getElementById('btnToggleAgreement');
            if (!el || !btn) return;
            if (el.style.display === 'none' || !el.style.display) {
                el.style.display = 'block';
                btn.innerHTML = 'Hide Agreement &uarr;';
            } else {
                el.style.display = 'none';
                btn.innerHTML = 'View Agreement &darr;';
            }
        }

        function goToStep2() {
            clearFieldErrors();
            let firstInvalidEl = null;

            // Validate Mobile
            const mobileInput = document.getElementById('inputMobile');
            if (mobileInput) {
                const val = mobileInput.value.trim();
                if (!val) {
                    setFieldError('inputMobile', 'Please enter your 10-digit mobile number.');
                    if (!firstInvalidEl) firstInvalidEl = mobileInput;
                } else if (!/^[0-9]{10}$/.test(val)) {
                    setFieldError('inputMobile', 'Please enter a valid 10-digit mobile number.');
                    if (!firstInvalidEl) firstInvalidEl = mobileInput;
                }
            }

            // Validate Father Name
            const fatherInput = document.getElementById('inputFather');
            if (fatherInput && !fatherInput.value.trim()) {
                setFieldError('inputFather', "Please enter father's full name.");
                if (!firstInvalidEl) firstInvalidEl = fatherInput;
            }

            // Validate DOB
            const dobInput = document.getElementById('inputDob');
            if (dobInput) {
                if (!dobInput.value) {
                    setFieldError('inputDob', 'Please select your date of birth.');
                    if (!firstInvalidEl) firstInvalidEl = dobInput;
                } else {
                    const birthDate = new Date(dobInput.value);
                    const today = new Date();
                    let age = today.getFullYear() - birthDate.getFullYear();
                    const m = today.getMonth() - birthDate.getMonth();
                    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
                        age--;
                    }
                    if (age < 18) {
                        setFieldError('inputDob', 'You must be at least 18 years old to submit MITC agreement.');
                        if (!firstInvalidEl) firstInvalidEl = dobInput;
                    }
                }
            }

            // Validate Name
            const nameInput = document.getElementById('inputName');
            if (nameInput && !nameInput.value.trim()) {
                setFieldError('inputName', 'Please enter your full name as per PAN card.');
                if (!firstInvalidEl) firstInvalidEl = nameInput;
            }

            // Validate Email
            const emailInput = document.getElementById('inputEmail');
            if (emailInput) {
                const val = emailInput.value.trim();
                if (!val) {
                    setFieldError('inputEmail', 'Please enter your email address.');
                    if (!firstInvalidEl) firstInvalidEl = emailInput;
                } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
                    setFieldError('inputEmail', 'Please enter a valid email address.');
                    if (!firstInvalidEl) firstInvalidEl = emailInput;
                }
            }

            // Validate PAN
            const panInput = document.getElementById('inputPan');
            if (panInput) {
                const val = panInput.value.trim().toUpperCase();
                if (!val) {
                    setFieldError('inputPan', 'Please enter your 10-character PAN number.');
                    if (!firstInvalidEl) firstInvalidEl = panInput;
                } else if (!/^[A-Za-z]{5}[0-9]{4}[A-Za-z]{1}$/.test(val)) {
                    setFieldError('inputPan', 'Invalid PAN format. Example format: ABCDE1234F.');
                    if (!firstInvalidEl) firstInvalidEl = panInput;
                }
            }

            // Validate Address
            const addrInput = document.getElementById('inputAddress');
            if (addrInput && !addrInput.value.trim()) {
                setFieldError('inputAddress', 'Please enter your complete residential address.');
                if (!firstInvalidEl) firstInvalidEl = addrInput;
            }

            // Validate Signature
            const sigInput = document.getElementById('inputSignature');
            const sigBox = sigInput ? sigInput.closest('.doc-upload-box') : null;
            if (!sigInput || !sigInput.files || !sigInput.files[0]) {
                setFieldError('inputSignature', 'Signature is required. Please upload your specimen signature image.');
                if (sigBox) sigBox.style.borderColor = '#ef4444';
                if (!firstInvalidEl) firstInvalidEl = sigBox || sigInput;
            } else {
                const sigFile = sigInput.files[0];
                const sigExt = sigFile.name.split('.').pop().toLowerCase();
                const allowedSigTypes = ['image/jpeg', 'image/png', 'image/jpg'];
                const allowedSigExts = ['jpg', 'jpeg', 'png'];

                if (!allowedSigTypes.includes(sigFile.type) && !allowedSigExts.includes(sigExt)) {
                    setFieldError('inputSignature', 'Signature must be an image in JPG, JPEG, or PNG format only.');
                    sigInput.value = '';
                    if (sigBox) {
                        sigBox.classList.remove('has-file');
                        const selected = sigBox.querySelector('.doc-file-selected');
                        const label = sigBox.querySelector('.doc-upload-label');
                        if (selected) selected.style.display = 'none';
                        if (label) label.style.display = 'flex';
                        sigBox.style.borderColor = '#ef4444';
                    }
                    if (!firstInvalidEl) firstInvalidEl = sigBox || sigInput;
                }
            }

            if (firstInvalidEl) {
                firstInvalidEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }

            // Fill summary card
            const clientName = (document.getElementById('inputName').value || 'Valued Client').trim();
            const fatherName = (document.getElementById('inputFather').value || 'â€”').trim();
            const rawDob = document.getElementById('inputDob').value || '';
            let formattedDob = rawDob;
            if (rawDob && rawDob.includes('-')) {
                const parts = rawDob.split('-');
                if (parts.length === 3) {
                    formattedDob = `${parts[2]}-${parts[1]}-${parts[0]}`;
                }
            }

            const mobileNum = (document.getElementById('inputMobile').value || '').trim();
            const emailAddr = (document.getElementById('inputEmail').value || '').trim();
            const panNum = (document.getElementById('inputPan').value || 'â€”').trim().toUpperCase();
            const contactInfo = mobileNum + ' | ' + emailAddr;
            const addr = (document.getElementById('inputAddress').value || '').trim();
            const todayStr = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
            const sigFile = sigInput.files[0];

            document.getElementById('summaryName').textContent = clientName;
            document.getElementById('summaryPan').textContent = panNum;
            document.getElementById('summaryContact').textContent = contactInfo;
            document.getElementById('summarySignature').textContent = sigFile ? sigFile.name : 'Attached';

            const updateAgreementContent = (sigUrl) => {
                const rawTemplate = MITC_TEMPLATE_RAW || '';
                const values = {
                    userName: clientName,
                    fatherName: fatherName,
                    dob: formattedDob,
                    mobile: mobileNum,
                    email: emailAddr,
                    pan: panNum,
                    address: addr,
                    todayStr: todayStr,
                };

                const agreementText = generateDynamicAgreementText(rawTemplate, values);
                const agreementHtml = generateDynamicAgreementHtml(rawTemplate, values, sigUrl);

                const displayEl = document.getElementById('agreementContentDisplay');
                if (displayEl) {
                    displayEl.innerHTML = agreementHtml;
                }
                const hiddenAgreement = document.getElementById('hiddenAgreementText');
                if (hiddenAgreement) {
                    hiddenAgreement.value = agreementText;
                }
            };

            if (sigFile) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    updateAgreementContent(e.target.result);
                };
                reader.readAsDataURL(sigFile);
            } else {
                updateAgreementContent('');
            }

            // Transition
            document.getElementById('mitcStep1').style.display = 'none';
            document.getElementById('mitcStep2').style.display = 'block';

            // Update indicators
            document.getElementById('step1Indicator').classList.remove('active');
            document.getElementById('step1Indicator').style.background = 'rgba(16, 185, 129, 0.15)';
            document.getElementById('step1Indicator').style.borderColor = '#10b981';
            document.getElementById('step1Indicator').style.color = '#10b981';
            document.getElementById('step1Indicator').querySelector('span:first-child').style.background = '#10b981';
            document.getElementById('step1Indicator').querySelector('span:first-child').textContent = 'âœ“';

            document.getElementById('step2Indicator').classList.add('active');
            document.getElementById('step2Indicator').style.background = 'rgba(200, 160, 80, 0.15)';
            document.getElementById('step2Indicator').style.borderColor = 'var(--gold, #c8a050)';
            document.getElementById('step2Indicator').style.color = 'var(--gold, #c8a050)';
            document.getElementById('step2Indicator').querySelector('span:first-child').style.background = 'var(--gold, #c8a050)';
            document.getElementById('step2Indicator').querySelector('span:first-child').style.color = '#000';

            window.scrollTo({ top: document.getElementById('mitcForm').offsetTop - 80, behavior: 'smooth' });
        }

        function goToStep1() {
            document.getElementById('mitcStep2').style.display = 'none';
            document.getElementById('mitcStep1').style.display = 'block';

            document.getElementById('step1Indicator').classList.add('active');
            document.getElementById('step1Indicator').style.background = 'rgba(200, 160, 80, 0.15)';
            document.getElementById('step1Indicator').style.borderColor = 'var(--gold, #c8a050)';
            document.getElementById('step1Indicator').style.color = 'var(--gold, #c8a050)';
            document.getElementById('step1Indicator').querySelector('span:first-child').style.background = 'var(--gold, #c8a050)';
            document.getElementById('step1Indicator').querySelector('span:first-child').style.color = '#000';
            document.getElementById('step1Indicator').querySelector('span:first-child').textContent = '1';

            document.getElementById('step2Indicator').classList.remove('active');
            document.getElementById('step2Indicator').style.background = 'rgba(255, 255, 255, 0.05)';
            document.getElementById('step2Indicator').style.borderColor = 'rgba(255, 255, 255, 0.12)';
            document.getElementById('step2Indicator').style.color = 'rgba(255, 255, 255, 0.5)';
            document.getElementById('step2Indicator').querySelector('span:first-child').style.background = 'rgba(255, 255, 255, 0.15)';
            document.getElementById('step2Indicator').querySelector('span:first-child').style.color = '#fff';

            window.scrollTo({ top: document.getElementById('mitcForm').offsetTop - 80, behavior: 'smooth' });
        }

        // Handle AJAX submit with Inline Errors & CSRF resilience
        document.getElementById('mitcForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            clearFieldErrors();

            const btnSubmit = document.getElementById('btnSubmitMitc');
            const btnText = document.getElementById('btnSubmitText');
            const btnSpinner = document.getElementById('btnSubmitSpinner');

            const chkPreview = document.getElementById('chkAgreementPreview');
            const chkPrivacy = document.getElementById('chkPrivacyPolicy');
            let hasError = false;

            if (!chkPreview.checked) {
                setFieldError('chkAgreementPreview', 'Please check and accept the Agreement Preview to continue.');
                hasError = true;
            }
            if (!chkPrivacy.checked) {
                setFieldError('chkPrivacyPolicy', 'Please check and accept the Privacy Policy to continue.');
                hasError = true;
            }

            if (hasError) {
                chkPreview.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }

            btnSubmit.disabled = true;
            btnText.style.display = 'none';
            btnSpinner.style.display = 'inline-flex';

            const formData = new FormData(this);
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
                || this.querySelector('input[name="_token"]')?.value;

            const headers = {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json',
            };
            if (csrfToken) {
                headers['X-CSRF-TOKEN'] = csrfToken;
            }

            try {
                // Submit to /api/website/mitc (API route immune to session/CSRF drops)
                const submitUrl = '{{ url('/api/website/mitc') }}';
                const response = await fetch(submitUrl, {
                    method: 'POST',
                    headers: headers,
                    body: formData,
                });

                let data = null;
                try {
                    data = await response.json();
                } catch (e) {
                    data = null;
                }

                if (response.ok && data && data.success) {
                    document.getElementById('mitcForm').style.display = 'none';
                    const thankYou = document.getElementById('mitcThankYou');
                    thankYou.style.display = 'block';
                    if (data.applicantName) {
                        const nameEl = document.getElementById('mitcApplicantName');
                        if (nameEl) nameEl.textContent = data.applicantName;
                    }
                    if (data.referenceId) {
                        const refEl = document.getElementById('mitcRefBadge');
                        if (refEl) refEl.textContent = data.referenceId;
                    }
                    window.scrollTo({ top: thankYou.offsetTop - 80, behavior: 'smooth' });
                    return;
                }

                // Handle Error responses (422, 419, 500)
                btnSubmit.disabled = false;
                btnText.style.display = 'inline';
                btnSpinner.style.display = 'none';

                if (response.status === 419) {
                    const topErr = document.getElementById('mitcTopError');
                    if (topErr) {
                        topErr.textContent = 'Your security session has expired. Please refresh the page and submit again.';
                        topErr.style.display = 'block';
                        topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                    return;
                }

                if (data && data.errors) {
                    const fieldMap = {
                        'mobile': 'inputMobile',
                        'phone': 'inputMobile',
                        'fatherName': 'inputFather',
                        'father_name': 'inputFather',
                        'dob': 'inputDob',
                        'date_of_birth': 'inputDob',
                        'fullName': 'inputName',
                        'full_name': 'inputName',
                        'name': 'inputName',
                        'email': 'inputEmail',
                        'pan': 'inputPan',
                        'pan_number': 'inputPan',
                        'address': 'inputAddress',
                        'signature': 'inputSignature',
                        'agreement_preview': 'chkAgreementPreview',
                        'privacy_policy': 'chkPrivacyPolicy',
                    };

                    let firstErrKey = null;
                    let generalMsgs = [];
                    let alreadySubmittedMsg = data.errors?.already_submitted?.[0]
                        || (data.errors?.email && typeof data.errors.email[0] === 'string' && data.errors.email[0].includes('already') ? data.errors.email[0] : null)
                        || (data.errors?.mobile && typeof data.errors.mobile[0] === 'string' && data.errors.mobile[0].includes('already') ? data.errors.mobile[0] : null)
                        || (data.message && data.message.includes('already') ? data.message : null);

                    const submitErr = document.getElementById('mitcSubmitError');
                    const submitErrText = document.getElementById('mitcSubmitErrorText');

                    if (alreadySubmittedMsg) {
                        if (submitErr && submitErrText) {
                            submitErrText.textContent = alreadySubmittedMsg;
                            submitErr.style.display = 'block';
                            submitErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }

                    for (const [key, msgs] of Object.entries(data.errors)) {
                        if (alreadySubmittedMsg && (key === 'already_submitted' || key === 'email' || key === 'mobile')) {
                            continue;
                        }
                        const targetId = fieldMap[key];
                        const msgText = Array.isArray(msgs) ? msgs.join(', ') : msgs;
                        if (targetId) {
                            setFieldError(targetId, msgText);
                            if (!firstErrKey) firstErrKey = targetId;
                        } else {
                            generalMsgs.push(msgText);
                        }
                    }

                    if (firstErrKey && !alreadySubmittedMsg) {
                        // If error is in Step 1, switch back to Step 1
                        const step1Input = document.querySelector(`#mitcStep1 #${firstErrKey}`);
                        if (step1Input) {
                            goToStep1();
                        }
                        const targetEl = document.getElementById(firstErrKey) || document.getElementById('err-' + firstErrKey);
                        if (targetEl) targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }

                    if (generalMsgs.length > 0 && !alreadySubmittedMsg) {
                        const topErr = document.getElementById('mitcTopError');
                        if (topErr) {
                            topErr.textContent = generalMsgs.join(' | ');
                            topErr.style.display = 'block';
                        }
                    }
                } else {
                    const topErr = document.getElementById('mitcTopError');
                    if (topErr) {
                        topErr.textContent = (data && data.message) || 'Submission failed. Please check your inputs and try again.';
                        topErr.style.display = 'block';
                        topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            } catch (err) {
                btnSubmit.disabled = false;
                btnText.style.display = 'inline';
                btnSpinner.style.display = 'none';

                const topErr = document.getElementById('mitcTopError');
                if (topErr) {
                    topErr.textContent = 'Connection error. Please check your internet connection and try submitting again.';
                    topErr.style.display = 'block';
                }
            }
        });

        // ==================== Mobile Number Dynamic DB Lookup & Prefill Feature ====================
        (function() {
            let lookupTimer = null;
            let detectedUserData = null;

            const mobileInput = document.getElementById('inputMobile');
            const userBadge = document.getElementById('mobileUserBadge');
            const detectedNameSpan = document.getElementById('detectedUserName');
            const prefillBtn = document.getElementById('btnPrefillMitc');
            const lookupSpinner = document.getElementById('mobileLookupSpinner');

            if (!mobileInput) return;

            function hideUserBadge() {
                detectedUserData = null;
                if (!userBadge) return;
                userBadge.style.opacity = '0';
                userBadge.style.transform = 'translateY(-4px)';
                setTimeout(() => {
                    if (!detectedUserData) userBadge.style.display = 'none';
                }, 300);
            }

            function showUserBadge(name) {
                if (!userBadge || !detectedNameSpan || !prefillBtn) return;
                detectedNameSpan.textContent = name;
                userBadge.style.display = 'inline-flex';
                requestAnimationFrame(() => {
                    userBadge.style.opacity = '1';
                    userBadge.style.transform = 'translateY(0)';
                });
                prefillBtn.innerHTML = 'âš¡ Prefill';
                prefillBtn.style.background = 'linear-gradient(135deg, #c8a050, #e0b865)';
                prefillBtn.style.color = '#000';
            }

            async function performMobileLookup(mobileDigits) {
                try {
                    const res = await fetch(`/api/mitc/lookup-mobile?mobile=${encodeURIComponent(mobileDigits)}`, {
                        headers: { 'Accept': 'application/json' }
                    });
                    const data = await res.json();
                    if (lookupSpinner) lookupSpinner.style.display = 'none';

                    if (res.ok && data.found && data.user) {
                        detectedUserData = data.user;
                        const displayName = data.user.name || data.user.full_name || 'Client';
                        showUserBadge(displayName);
                    } else {
                        hideUserBadge();
                    }
                } catch (err) {
                    if (lookupSpinner) lookupSpinner.style.display = 'none';
                    hideUserBadge();
                }
            }

            mobileInput.addEventListener('input', function() {
                const val = this.value.replace(/\D/g, '').slice(0, 10);
                this.value = val;

                if (lookupTimer) clearTimeout(lookupTimer);

                if (val.length < 10) {
                    if (lookupSpinner) lookupSpinner.style.display = 'none';
                    hideUserBadge();
                    return;
                }

                if (lookupSpinner) lookupSpinner.style.display = 'block';
                lookupTimer = setTimeout(() => {
                    performMobileLookup(val);
                }, 350);
            });

            // Initial check if mobile already filled
            if (mobileInput.value && mobileInput.value.replace(/\D/g, '').length === 10) {
                performMobileLookup(mobileInput.value.replace(/\D/g, ''));
            }

            if (prefillBtn) {
                prefillBtn.addEventListener('click', function(e) {
                    e.preventDefault();
                    if (!detectedUserData) return;

                    const nameInput = document.getElementById('inputName');
                    const fatherInput = document.getElementById('inputFather');
                    const dobInput = document.getElementById('inputDob');
                    const emailInput = document.getElementById('inputEmail');
                    const panInput = document.getElementById('inputPan');
                    const addressInput = document.getElementById('inputAddress');

                    const applyPrefill = (el, val) => {
                        if (el && val) {
                            el.value = val;
                            el.classList.remove('prefilled-flash');
                            void el.offsetWidth;
                            el.classList.add('prefilled-flash');
                        }
                    };

                    applyPrefill(nameInput, detectedUserData.name || detectedUserData.full_name);
                    applyPrefill(fatherInput, detectedUserData.father_name || detectedUserData.fatherName);
                    applyPrefill(dobInput, detectedUserData.dob || detectedUserData.date_of_birth);
                    applyPrefill(emailInput, detectedUserData.email);
                    applyPrefill(panInput, detectedUserData.pan || detectedUserData.pan_number);
                    applyPrefill(addressInput, detectedUserData.address || detectedUserData.residential_address);

                    prefillBtn.innerHTML = 'âœ“ Prefilled';
                    prefillBtn.style.background = '#10b981';
                    prefillBtn.style.color = '#ffffff';
                });
            }
        })();
    </script>
</x-layouts.app>
