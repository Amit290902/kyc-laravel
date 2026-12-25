@php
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
    title="Complete Client KYC | {{ config('app.name', 'KYC Portal') }}"
    description="In compliance with regulatory standards, please verify your details to activate {{ config('app.name', 'KYC Portal') }} access immediately."
    :hide-chrome="true"
>
@push('styles')
<style>
    /* =========================================================
       ONBOARDING KYC WIZARD CARD REDESIGN
       ========================================================= */
    body .section.kyc-wizard-section,
    body .section.kyc-wizard-section.skyline-kyc-hero {
        background-color: #070d1f !important;
        background-image: url('{{ asset("images/kyc-wizard-bg.jpg") }}') !important;
        background-position: center center !important;
        background-size: cover !important;
        background-repeat: no-repeat !important;
        background-attachment: fixed !important;
        min-height: 100vh;
        padding: 40px 16px 40px 16px !important;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .kyc-wizard-container {
        width: 100%;
        max-width: 1020px;
        margin: 0 auto;
    }

    /* Top Trust Tags */
    .kyc-top-badge-row {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 12px;
        margin-bottom: 22px;
        flex-wrap: wrap;
    }
    .kyc-badge-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #ffffff;
        color: #4338CA;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.08em;
        padding: 6px 14px;
        border-radius: 9999px;
        border: 1px solid #e0e7ff;
        box-shadow: 0 2px 6px rgba(67, 56, 202, 0.06);
    }

    /* The Main White Card */
    html body #main-content .kyc-wizard-section .kyc-wizard-card {
        background: #ffffff !important;
        background-color: #ffffff !important;
        border-radius: 24px;
        border: 1px solid #e2e8f0 !important;
        box-shadow: 0 20px 45px -12px rgba(15, 23, 42, 0.08), 0 4px 16px rgba(15, 23, 42, 0.03) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        overflow: hidden;
    }

    .kyc-wizard-grid {
        display: flex;
        flex-direction: column;
    }

    /* ------------------------------------
       TOP HORIZONTAL STEPPER & PROGRESS
       ------------------------------------ */
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-wizard-sidebar {
        background: #fcfdfe !important;
        background-color: #fcfdfe !important;
        border-right: none;
        border-bottom: 1px solid #edf2f7;
        padding: 24px 36px 22px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
    }

    .kyc-sidebar-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
    }

    body .kyc-wizard-card .kyc-sidebar-heading,
    .kyc-sidebar-heading {
        font-size: 26px;
        font-weight: 800;
        display: inline-block !important;
        background-image: linear-gradient(105deg, #2563eb 0%, #4f46e5 55%, #0ea5e9 100%) !important;
        background-clip: text !important;
        -webkit-background-clip: text !important;
        color: transparent !important;
        -webkit-text-fill-color: transparent !important;
        text-shadow: none !important;
        margin: 0;
        line-height: 1.2;
        letter-spacing: -0.02em;
    }

    .kyc-top-right-progress {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .kyc-top-step-label {
        font-size: 13px;
        font-weight: 600;
        color: #64748b;
        white-space: nowrap;
    }

    /* Circular Progress Indicator */
    .kyc-progress-ring-wrap {
        position: relative;
        width: 52px;
        height: 52px;
        flex-shrink: 0;
    }

    .kyc-progress-svg {
        transform: rotate(-90deg);
        width: 52px;
        height: 52px;
    }

    .kyc-progress-circle-bg {
        fill: none;
        stroke: #e2e8f0;
        stroke-width: 4;
    }

    .kyc-progress-circle-bar {
        fill: none;
        stroke: #10b981;
        stroke-width: 4;
        stroke-linecap: round;
        stroke-dasharray: 138.2;
        stroke-dashoffset: 103.65; /* 1/4 = 75% remaining = 103.65 */
        transition: stroke-dashoffset 0.4s ease, stroke 0.3s ease;
    }

    .kyc-progress-count {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        font-weight: 700;
        color: #0f172a !important;
        letter-spacing: -0.02em;
    }

    /* Horizontal Timeline Navigation */
    .kyc-stepper-nav {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: 10px;
    }

    .kyc-step-item {
        display: flex;
        flex: 0 0 auto;
        min-width: 0;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        border-radius: 10px;
        border: 1.5px solid transparent;
        cursor: pointer;
        transition: all 0.2s ease;
        user-select: none;
    }

    .kyc-step-item:hover:not(.active) {
        background: #f8fafc;
    }

    /* Active Step Pill (Blue outlined pill matching reference) */
    .kyc-step-item.active {
        background: #eff6ff;
        border-color: #93c5fd;
        box-shadow: 0 2px 8px rgba(37, 99, 235, 0.08);
        cursor: default;
    }

    .kyc-step-node {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        font-size: 12px;
        font-weight: 700;
        transition: all 0.2s ease;
        background: #e2e8f0;
        color: #64748b;
    }

    /* Active Node: Clean blue icon */
    .kyc-step-item.active .kyc-step-node {
        background: transparent;
        color: #2563eb;
    }

    /* Completed Node: Tight circular crop so video fills cleanly without extra spacing */
    .kyc-step-item.completed .kyc-step-node {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: transparent;
        color: #16a34a;
        overflow: hidden;
        padding: 0;
    }

    .kyc-step-label-group {
        flex: 0 1 auto;
        display: flex;
        align-items: center;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-title {
        font-size: 13px;
        font-weight: 500;
        color: #64748b !important;
        white-space: nowrap;
        transition: color 0.2s ease;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-item.active .kyc-step-title {
        font-weight: 700;
        color: #0f172a !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-item.completed .kyc-step-title {
        font-weight: 600;
        color: #334155 !important;
    }

    /* Connecting Horizontal Solid Line */
    .kyc-step-connector {
        flex: 1 1 20px;
        min-width: 16px;
        height: 2px;
        margin: 0;
        background: #cbd5e1;
        border: none;
        transition: background-color 0.3s ease;
    }

    .kyc-step-connector.completed {
        background: #2563eb;
    }

    /* ------------------------------------
       MAIN FORM CONTENT AREA
       ------------------------------------ */
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-wizard-main {
        background: #ffffff !important;
        background-color: #ffffff !important;
        color: #0f172a !important;
        padding: 32px 36px 34px 36px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
    }

    @keyframes kycStepSmoothIn {
        from {
            opacity: 0;
            transform: translateY(12px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }

    .kyc-step-pane.kyc-step-enter {
        animation: kycStepSmoothIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    .kyc-step-pane-header {
        margin-bottom: 24px;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-heading {
        font-size: 22px;
        font-weight: 800;
        color: #0f172a !important;
        margin: 0 0 6px 0;
        letter-spacing: -0.01em;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-description {
        font-size: 13.5px;
        color: #475569 !important;
        margin: 0;
        line-height: 1.6;
    }

    /* Form Fields Grid & Inputs */
    .kyc-form-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 18px 20px;
    }

    .kyc-form-grid-3 {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 18px 16px;
    }

    .kyc-input-field {
        display: flex;
        flex-direction: column;
        gap: 7px;
        width: 100%;
    }

    .kyc-input-field.full-span {
        grid-column: 1 / -1;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-input-field label {
        font-size: 13px;
        font-weight: 600;
        color: #334155 !important;
        display: flex;
        align-items: center;
        gap: 4px;
        margin: 0;
    }

    .kyc-input-field label .req {
        color: #ef4444;
        font-weight: 700;
    }

    /* Universal Full-Width Form Controls with Black Caret, Primary #4F46E5 Border & Soft Glow */
    .kyc-input-field input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]),
    .kyc-input-field select,
    .kyc-input-field textarea,
    .kyc-wizard-card input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]),
    .kyc-wizard-card select,
    .kyc-wizard-card textarea {
        width: 100% !important;
        max-width: 100% !important;
        box-sizing: border-box !important;
        display: block !important;
        background: #ffffff !important;
        border: 1.5px solid #cbd5e1 !important;
        border-radius: 10px !important;
        padding: 12px 14px !important;
        font-size: 14.5px !important;
        color: #0f172a !important;
        caret-color: #000000 !important;
        font-family: inherit !important;
        transition: border-color 0.2s ease, box-shadow 0.2s ease !important;
        outline: none !important;
        color-scheme: light !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card select option,
    .kyc-input-field select option {
        color: #0f172a !important;
        background-color: #ffffff !important;
        -webkit-text-fill-color: #0f172a !important;
    }

    .doc-upload-box input[type="file"],
    .kyc-wizard-card input[type="file"] {
        display: none !important;
    }

    .kyc-input-field input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):focus,
    .kyc-input-field select:focus,
    .kyc-input-field textarea:focus,
    .kyc-input-field input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):active,
    .kyc-input-field select:active,
    .kyc-input-field textarea:active,
    .kyc-wizard-card input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):focus,
    .kyc-wizard-card select:focus,
    .kyc-wizard-card textarea:focus,
    .kyc-wizard-card input:not([type="file"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]):active,
    .kyc-wizard-card select:active,
    .kyc-wizard-card textarea:active {
        border-color: #4F46E5 !important;
        box-shadow: 0 0 0 4px rgba(79, 70, 229, 0.22), 0 2px 6px rgba(79, 70, 229, 0.12) !important;
        caret-color: #000000 !important;
        outline: none !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-input-field input::placeholder,
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-input-field textarea::placeholder {
        color: #94a3b8 !important;
    }

    /* Skiper68 animated text overlay inside KYC inputs */
    html body #main-content .kyc-wizard-section .kyc-wizard-card .skiper68-web-overlay,
    html body #main-content .kyc-wizard-section .kyc-wizard-card .skiper68-web-overlay .skiper68-char,
    html body #main-content .kyc-wizard-section .kyc-wizard-card .skiper68-web-overlay .skiper68-char-textarea {
        color: #0f172a !important;
        -webkit-text-fill-color: #0f172a !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .skiper68-web-overlay .skiper68-web-placeholder {
        color: #64748b !important;
        -webkit-text-fill-color: #64748b !important;
        opacity: 0.65 !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-input-hint {
        font-size: 11.5px;
        color: #475569 !important;
        margin-top: 2px;
        line-height: 1.4;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-inline-error {
        color: #b91c1c !important;
        background: #fef2f2 !important;
        border: 1px solid #fecaca !important;
        padding: 12px 16px !important;
        border-radius: 10px !important;
        font-size: 13.5px !important;
        font-weight: 600 !important;
        margin-top: 14px !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-inline-error span {
        color: #b91c1c !important;
    }

    /* Document Upload Cards (Step 4) */
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-doc-section-title,
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-doc-section-title span {
        font-size: 14px;
        font-weight: 700;
        color: #0f172a !important;
        margin: 18px 0 10px 0;
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .kyc-doc-upload-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
        margin-bottom: 20px;
    }

    .kyc-pan-signature-layout {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-items: start;
        gap: 16px;
        margin-bottom: 20px;
    }

    .kyc-pan-upload-group {
        grid-column: auto;
        min-width: 0;
    }

    .kyc-pan-upload-group .kyc-doc-upload-grid {
        grid-template-columns: 1fr;
        margin-bottom: 0;
    }

    .kyc-signature-upload-group {
        grid-column: auto;
        width: 100%;
        min-width: 0;
        justify-self: stretch;
    }
        min-width: 0;
        display: flex;
        flex-direction: column;
    }

    .kyc-signature-upload-group .kyc-doc-section-title span {
        margin: 0 !important;
    }

    .doc-upload-box {
        background: #f8fafc;
        border: 1.5px dashed #cbd5e1;
        border-radius: 12px;
        padding: 18px 16px;
        text-align: center;
        transition: all 0.2s ease;
        position: relative;
    }

    .doc-upload-box:hover {
        border-color: #4338CA;
        background: #fcfdff;
    }

    .doc-upload-box.has-file {
        border-style: solid;
        border-color: #10b981;
        background: #f0fdf4;
    }

    .doc-upload-label {
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
    }

    .doc-cloud-icon {
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: #eef2ff;
        color: #4338CA;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 2px;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-slot-title {
        font-size: 13.5px;
        font-weight: 700;
        color: #0f172a !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-slot-sub {
        font-size: 11.5px;
        color: #475569 !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-upload-pill {
        display: inline-block;
        background: #ffffff !important;
        border: 1px solid #cbd5e1 !important;
        color: #334155 !important;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 14px;
        border-radius: 6px;
        margin-top: 6px;
        transition: all 0.2s ease;
    }

    .doc-upload-box:hover .doc-upload-pill {
        background: #4338CA !important;
        color: #ffffff !important;
        border-color: #4338CA !important;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-hint-format {
        font-size: 10.5px;
        color: #64748b !important;
    }

    /* Selected Document State */
    .doc-file-selected {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
    }
    .doc-badge-ready {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #dcfce7;
        color: #16a34a !important;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 9999px;
    }
    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-filename {
        font-size: 12px;
        font-weight: 600;
        color: #0f172a !important;
        max-width: 220px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-filesize {
        font-size: 11px;
        color: #475569 !important;
    }
    .doc-file-actions {
        display: flex;
        gap: 8px;
        margin-top: 6px;
    }
    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-btn-change {
        font-size: 11px;
        font-weight: 600;
        color: #4338CA !important;
        background: #eef2ff !important;
        padding: 4px 10px;
        border-radius: 6px;
        cursor: pointer;
    }
    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-btn-remove {
        display: inline-grid;
        place-items: center;
        width: 32px;
        height: 32px;
        padding: 0;
        color: #dc2626 !important;
        background: #fff1f2 !important;
        border: 1px solid #fecdd3;
        border-radius: 8px;
        cursor: pointer;
        transition: background-color .18s ease, border-color .18s ease, transform .18s ease;
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-btn-remove:hover {
        background: #ffe4e6 !important;
        border-color: #fda4af;
        transform: translateY(-1px);
    }

    html body #main-content .kyc-wizard-section .kyc-wizard-card .doc-btn-remove svg {
        width: 16px;
        height: 16px;
        stroke: currentColor;
        fill: none;
        stroke-width: 1.8;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    /* Regulatory Declarations Checkboxes (Step 4) */
    .kyc-declarations-wrap {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 16px 18px;
        margin-top: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }
    .kyc-declaration-label {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12.5px;
        color: #334155 !important;
        line-height: 1.5;
        cursor: pointer;
        margin: 0;
    }
    .kyc-declaration-label strong {
        color: #0f172a !important;
        font-weight: 700;
    }
    .kyc-declaration-label input[type="checkbox"] {
        width: 17px !important;
        height: 17px !important;
        accent-color: #4338CA;
        margin-top: 2px;
        flex-shrink: 0;
    }

    /* Clean checkbox + crisp dark text in declarations (no duplicate pseudo-element ticks) */
    .kyc-declarations-wrap .uiverse-checkbox-wrapper {
        display: flex;
        align-items: flex-start;
        width: 100%;
    }
    .kyc-declarations-wrap .uiverse-inp-cbx {
        position: absolute;
        opacity: 0;
        width: 0 !important;
        height: 0 !important;
        margin: 0 !important;
        pointer-events: none;
    }
    .kyc-declarations-wrap .uiverse-cbx {
        display: flex !important;
        align-items: flex-start !important;
        gap: 10px !important;
        cursor: pointer;
        user-select: none;
        width: 100%;
        margin: 0 !important;
    }
    .kyc-declarations-wrap .uiverse-cbx::before,
    .kyc-declarations-wrap .uiverse-cbx::after,
    .kyc-declarations-wrap .uiverse-cbx span::before,
    .kyc-declarations-wrap .uiverse-cbx span::after {
        display: none !important;
        content: none !important;
    }
    .kyc-declarations-wrap .uiverse-cbx > span:first-child {
        position: relative;
        width: 18px;
        height: 18px;
        min-width: 18px;
        border-radius: 5px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        margin-top: 2px;
        transition: all 0.2s ease;
    }
    .kyc-declarations-wrap .uiverse-cbx > span:first-child svg {
        fill: none;
        stroke: #ffffff;
        stroke-width: 2.2;
        stroke-linecap: round;
        stroke-linejoin: round;
        opacity: 0;
        transition: opacity 0.15s ease;
    }
    .kyc-declarations-wrap .uiverse-inp-cbx:checked + .uiverse-cbx > span:first-child {
        background: #4338CA;
        border-color: #4338CA;
    }
    .kyc-declarations-wrap .uiverse-inp-cbx:checked + .uiverse-cbx > span:first-child svg {
        opacity: 1;
    }
    .kyc-declarations-wrap .uiverse-cbx > span:last-child,
    .kyc-declarations-wrap label {
        color: #334155 !important;
        -webkit-text-fill-color: #334155 !important;
        font-size: 13px !important;
        line-height: 1.55 !important;
        font-weight: 500 !important;
    }
    .kyc-declarations-wrap .uiverse-cbx > span:last-child strong {
        color: #0f172a !important;
        -webkit-text-fill-color: #0f172a !important;
        font-weight: 700 !important;
    }

    /* Optimized View More toggle chip & light-themed MITC details box */
    .kyc-mitc-view-more-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        margin-left: 6px;
        padding: 2px 10px;
        border-radius: 9999px;
        background: rgba(79, 70, 229, 0.08);
        border: 1px solid rgba(79, 70, 229, 0.22);
        color: #4338ca;
        font-weight: 600;
        font-size: 11.5px;
        line-height: 1.4;
        cursor: pointer;
        text-decoration: none;
        vertical-align: middle;
        transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
    }
    .kyc-mitc-view-more-btn:hover {
        background: rgba(79, 70, 229, 0.14);
        border-color: rgba(79, 70, 229, 0.38);
    }
    .kyc-mitc-view-more-btn svg {
        transition: transform 0.2s ease;
    }
    .kyc-mitc-view-more-btn[aria-expanded="true"] svg {
        transform: rotate(180deg);
    }

    .kyc-mitc-details-box {
        margin-top: 14px;
        padding: 16px;
        border-radius: 14px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
    }
    .kyc-mitc-clauses-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-size: 13px;
        color: #334155;
        line-height: 1.55;
    }
    .kyc-mitc-clause-card {
        padding: 11px 14px;
        border-radius: 10px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        color: #334155 !important;
    }
    .kyc-mitc-clause-card strong {
        color: #0f172a !important;
        -webkit-text-fill-color: #0f172a !important;
        font-weight: 700 !important;
    }
    .kyc-mitc-clause-card a {
        color: #4f46e5 !important;
        -webkit-text-fill-color: #4f46e5 !important;
        font-weight: 600 !important;
        text-decoration: underline !important;
    }
    .kyc-mitc-preview-card {
        margin-top: 12px;
        padding: 14px 16px;
        border-radius: 12px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
    }
    .kyc-mitc-preview-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
    }
    .kyc-mitc-preview-title {
        font-weight: 700;
        color: #0f172a;
        font-size: 14px;
    }
    .kyc-mitc-preview-sub {
        font-size: 12.5px;
        color: #64748b;
        margin-top: 2px;
    }
    .kyc-mitc-toggle-btn {
        padding: 9px 18px;
        border-radius: 9999px;
        background: linear-gradient(135deg, #0284c7 0%, #4f46e5 100%);
        color: #ffffff;
        font-weight: 700;
        font-size: 13px;
        border: 1px solid transparent;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14);
        transition: transform 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
    }
    .kyc-mitc-toggle-btn:hover {
        background: linear-gradient(135deg, #0369a1 0%, #4338ca 100%);
        box-shadow: 0 6px 16px rgba(15, 23, 42, 0.2);
        transform: translateY(-1px);
    }
    .kyc-mitc-notice {
        margin-top: 10px;
        padding: 10px 12px;
        border-radius: 8px;
        background: #fffbeb;
        border: 1px solid #fde68a;
        color: #92400e;
        font-size: 12.5px;
    }
    .kyc-mitc-agreement-content {
        margin-top: 14px;
        padding: 18px 20px;
        border-radius: 10px;
        background: #ffffff;
        color: #172033 !important;
        -webkit-text-fill-color: #172033 !important;
        border: 1px solid #cbd5e1;
        max-height: 360px;
        overflow-y: auto;
        font-size: 13.5px;
        line-height: 1.7;
        scrollbar-gutter: stable;
    }
    .kyc-mitc-agreement-content .mitc-plain-document {
        display: block;
        margin: 0;
        padding: 0;
        color: #172033 !important;
        -webkit-text-fill-color: #172033 !important;
        background: transparent !important;
        border: 0 !important;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace !important;
        font-size: inherit !important;
        font-weight: 400 !important;
        line-height: inherit !important;
        letter-spacing: normal !important;
        white-space: pre-wrap !important;
        overflow-wrap: anywhere;
        opacity: 1 !important;
    }
    @media (max-width: 640px) {
        .kyc-mitc-agreement-content { padding: 14px; max-height: 52vh; font-size: 12.5px; }
    }

    /* ------------------------------------
       BOTTOM NAVIGATION BAR
       ------------------------------------ */
    .kyc-wizard-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 26px;
        padding-top: 18px;
        border-top: 1px solid #f1f5f9;
    }

    /* Circular Back Arrow Button */
    .kyc-btn-circle-back {
        width: 44px;
        height: 44px;
        border-radius: 50%;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #475569;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.2s ease;
    }

    .kyc-btn-circle-back:hover {
        background: #f8fafc;
        border-color: #94a3b8;
        color: #0f172a;
    }

    .kyc-footer-right {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    /* Primary Action & Submit Buttons (Clean Modern Pill without heavy glow) */
    .kyc-btn-primary-next,
    .kyc-submit-btn {
        background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%) !important;
        color: #ffffff !important;
        border: 1px solid transparent !important;
        border-radius: 10px !important;
        padding: 11px 24px !important;
        font-size: 14px !important;
        font-weight: 600 !important;
        cursor: pointer !important;
        display: inline-flex;
        align-items: center !important;
        justify-content: center !important;
        gap: 8px !important;
        box-shadow: 0 2px 6px rgba(37, 99, 235, 0.18) !important;
        transition: background-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease !important;
    }

    .kyc-submit-btn[style*="none"],
    .kyc-btn-primary-next[style*="none"],
    #kycFinalSubmitBtn[style*="none"],
    #kycNextBtn[style*="none"] {
        display: none !important;
    }

    .kyc-btn-primary-next:hover,
    .kyc-submit-btn:hover {
        background: linear-gradient(135deg, #1d4ed8 0%, #4338ca 100%) !important;
        border-color: transparent !important;
        box-shadow: 0 4px 12px rgba(37, 99, 235, 0.24) !important;
        transform: translateY(-1px) !important;
        color: #ffffff !important;
    }

    /* Inline Validation Toast / Error Box */
    .kyc-inline-error {
        background: #fee2e2;
        border: 1px solid #fca5a5;
        color: #b91c1c;
        border-radius: 8px;
        padding: 10px 14px;
        font-size: 13px;
        font-weight: 500;
        margin-bottom: 18px;
        display: flex;
        align-items: center;
        gap: 8px;
    }

    /* Thank You View */
    html body #main-content .kyc-wizard-section .kyc-thankyou-card {
        background: #ffffff !important;
        background-color: #ffffff !important;
        border-radius: 24px;
        border: 1px solid #e2e8f0 !important;
        box-shadow: 0 20px 45px -12px rgba(15, 23, 42, 0.08) !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        padding: 50px 40px;
        text-align: center;
        max-width: 720px;
        margin: 0 auto;
        color: #0f172a !important;
    }

    .kyc-thankyou-badge-circle {
        width: 68px;
        height: 68px;
        border-radius: 50%;
        background: #dcfce7;
        color: #16a34a;
        font-size: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 20px;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card h1,
    html body #main-content .kyc-wizard-section .kyc-thankyou-card h2,
    html body #main-content .kyc-wizard-section .kyc-thankyou-card h3,
    html body #main-content .kyc-wizard-section .kyc-thankyou-card h4,
    html body #main-content .kyc-wizard-section .kyc-thankyou-card strong {
        color: #0f172a !important;
        -webkit-text-fill-color: #0f172a !important;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card p {
        color: #475569 !important;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card .kyc-ref-label {
        color: #64748b !important;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card span.kyc-ref-id-badge {
        color: #4338CA !important;
        -webkit-text-fill-color: #4338CA !important;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card .kyc-status-pill,
    html body #main-content .kyc-wizard-section .kyc-thankyou-card .kyc-status-pill span {
        color: #854d0e !important;
        background: #fef9c3 !important;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card a.kyc-thankyou-btn-primary {
        background: linear-gradient(135deg, #0284c7 0%, #4f46e5 100%) !important;
        color: #ffffff !important;
        border: 1px solid rgba(56, 189, 248, 0.5) !important;
        box-shadow: 0 0 20px rgba(56, 189, 248, 0.26), 0 8px 20px rgba(15, 23, 42, 0.28) !important;
        transition: transform 0.25s ease, box-shadow 0.25s ease !important;
    }

    html body #main-content .kyc-wizard-section .kyc-thankyou-card a.kyc-thankyou-btn-primary:hover {
        transform: translateY(-2px);
        box-shadow: 0 0 25px rgba(56, 189, 248, 0.4), 0 10px 25px rgba(15, 23, 42, 0.32) !important;
    }

    /* Mobile-only Step Summary + 4-Segment Progress Bar (hidden on desktop) */
    .kyc-mobile-step-meta {
        display: none;
    }

    /* Responsive Breakdown */
    @media (max-width: 860px) {
        .kyc-wizard-grid {
            grid-template-columns: 1fr;
        }
        .kyc-wizard-sidebar {
            border-right: none;
            border-bottom: 1px solid #edf2f7;
            padding: 24px 20px;
        }
        .kyc-wizard-main {
            padding: 26px 20px;
        }
        .kyc-form-grid-2,
        .kyc-form-grid-3,
        .kyc-doc-upload-grid {
            grid-template-columns: 1fr;
        }
        .kyc-pan-upload-group .kyc-doc-upload-grid {
            grid-template-columns: 1fr !important;
        }
        .kyc-stepper-nav {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 8px;
        }
        .kyc-step-connector {
            display: none;
        }
    }

    @media (max-width: 560px) {
        .kyc-pan-signature-layout {
            grid-template-columns: 1fr;
        }
        .kyc-pan-upload-group .kyc-doc-upload-grid {
            grid-template-columns: 1fr !important;
        }
        .kyc-signature-upload-group {
            width: 100%;
        }
    }

    /* Keep the KYC step headings clean while leaving the shared contact form styling intact. */
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-heading {
        padding-left: 0 !important;
    }
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-heading::before,
    html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-heading::after {
        display: none !important;
        content: none !important;
        animation: none !important;
    }

    /* Mobile Compact Single-Row Stepper (<= 767px only) */
    @media (max-width: 767px) {
        body .section.kyc-wizard-section,
        body .section.kyc-wizard-section.skyline-kyc-hero {
            padding: 20px 12px 60px !important;
        }
        .kyc-wizard-container,
        .kyc-form-view,
        html body #main-content .kyc-wizard-section .kyc-wizard-card,
        html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-wizard-grid {
            width: 100% !important;
            max-width: 100% !important;
            display: flex !important;
            flex-direction: column !important;
            box-sizing: border-box !important;
        }
        html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-wizard-sidebar {
            display: flex !important;
            flex-direction: column !important;
            grid-template-columns: none !important;
            padding: 16px 14px 14px !important;
            width: 100% !important;
            max-width: 100% !important;
            flex: 0 0 auto !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
        }
        html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-wizard-sidebar > div {
            width: 100% !important;
            min-width: 0 !important;
            max-width: 100% !important;
            box-sizing: border-box !important;
        }
        .kyc-sidebar-top {
            margin-bottom: 14px !important;
            width: 100% !important;
            min-width: 0 !important;
        }
        .kyc-stepper-nav {
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 4px !important;
            width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
        }
        .kyc-step-item:not(.active) {
            flex: 0 0 auto !important;
            padding: 0 !important;
            gap: 0 !important;
            background: transparent !important;
            box-shadow: none !important;
        }
        .kyc-step-item:not(.active) .kyc-step-label-group {
            display: none !important;
        }
        .kyc-step-item.active {
            flex: 0 1 auto !important;
            min-width: 0 !important;
            padding: 5px 10px 5px 6px !important;
            gap: 6px !important;
            border-radius: 12px !important;
            background: #f1f5f9 !important;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05) !important;
        }
        .kyc-step-item.active .kyc-step-label-group {
            display: flex !important;
            min-width: 0 !important;
            overflow: hidden !important;
        }
        html body #main-content .kyc-wizard-section .kyc-wizard-card .kyc-step-item.active .kyc-step-title {
            font-size: 12.5px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
        }
        .kyc-step-node {
            width: 28px !important;
            height: 28px !important;
            font-size: 12px !important;
        }
        .kyc-step-connector {
            display: block !important;
            flex: 1 1 6px !important;
            min-width: 6px !important;
            width: auto !important;
        }
        .kyc-mobile-step-meta {
            display: block !important;
            margin-top: 14px !important;
            width: 100% !important;
            min-width: 0 !important;
            box-sizing: border-box !important;
        }
        .kyc-mobile-step-text {
            font-size: 12.5px !important;
            color: #475569 !important;
            margin-bottom: 8px !important;
            font-weight: 500 !important;
            line-height: 1.35 !important;
        }
        .kyc-mobile-step-text strong {
            color: #0f172a !important;
            font-weight: 700 !important;
        }
        .kyc-mobile-progress-bars {
            display: grid !important;
            grid-template-columns: repeat(4, 1fr) !important;
            gap: 6px !important;
            width: 100% !important;
        }
        .kyc-mobile-bar-seg {
            display: block !important;
            height: 4px !important;
            border-radius: 999px !important;
            background: #e2e8f0 !important;
            transition: background-color 0.25s ease !important;
        }
        .kyc-mobile-bar-seg.active,
        .kyc-mobile-bar-seg.completed {
            background: #2563eb !important;
        }
    }

    /* Native DOB Date Picker visibility on dark-themed root */
    .kyc-input-field input[type="date"],
    #kyc-dob {
        color-scheme: light !important;
        color: #0f172a !important;
        display: flex !important;
        align-items: center !important;
        cursor: pointer !important;
    }
    .kyc-input-field input[type="date"]::-webkit-calendar-picker-indicator,
    #kyc-dob::-webkit-calendar-picker-indicator {
        display: block !important;
        opacity: 1 !important;
        visibility: visible !important;
        filter: none !important;
        cursor: pointer !important;
        padding: 4px !important;
    }
</style>
@endpush

    <section class="section kyc-wizard-section skyline-kyc-hero">
        <div class="kyc-wizard-container">

            {{-- 1. THE WIZARD FORM VIEW --}}
            <div class="kyc-form-view">
                {{-- THE MAIN MULTI-STEP WIZARD FORM --}}
                <form class="kyc-form kyc-wizard-card skyline-reveal stagger-delay-1" method="POST" action="{{ route('kyc.submit') }}" enctype="multipart/form-data">
                    @csrf

                    <div class="kyc-wizard-grid">

                        {{-- =========================================================
                             LEFT SIDEBAR: STEPPER & REAL-TIME PROGRESS
                             ========================================================= --}}
                        <aside class="kyc-wizard-sidebar">
                            <div>
                                <div class="kyc-sidebar-top">
                                    <div>
                                        <h2 class="kyc-sidebar-heading">KYC</h2>
                                    </div>
                                    {{-- Step label + Circular Progress Indicator (SVG) --}}
                                    <div class="kyc-top-right-progress">
                                        <span class="kyc-top-step-label" id="kycTopStepLabel">Step 1 of 4</span>
                                        <div class="kyc-progress-ring-wrap" title="Current Step Progress">
                                            <svg class="kyc-progress-svg" viewBox="0 0 52 52">
                                                <circle class="kyc-progress-circle-bg" cx="26" cy="26" r="22" />
                                                <circle class="kyc-progress-circle-bar" id="kycProgressCircle" cx="26" cy="26" r="22" />
                                            </svg>
                                            <div class="kyc-progress-count" id="kycProgressCount">1/4</div>
                                        </div>
                                    </div>
                                </div>

                                {{-- Horizontal Stepper Navigation --}}
                                <nav class="kyc-stepper-nav" aria-label="KYC Progress Steps">
                                    {{-- STEP 1 NAV --}}
                                    <div class="kyc-step-item active" id="step-nav-1" onclick="handleStepNavClick(1)">
                                        <div class="kyc-step-node" id="step-node-1">
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                                                <circle cx="12" cy="7" r="4"></circle>
                                            </svg>
                                        </div>
                                        <div class="kyc-step-label-group">
                                            <span class="kyc-step-title">1. Personal Details</span>
                                        </div>
                                    </div>
                                    <div class="kyc-step-connector" id="connector-1"></div>

                                    {{-- STEP 2 NAV --}}
                                    <div class="kyc-step-item" id="step-nav-2" onclick="handleStepNavClick(2)">
                                        <div class="kyc-step-node" id="step-node-2">2</div>
                                        <div class="kyc-step-label-group">
                                            <span class="kyc-step-title">Contact &amp; Identity</span>
                                        </div>
                                    </div>
                                    <div class="kyc-step-connector" id="connector-2"></div>

                                    {{-- STEP 3 NAV --}}
                                    <div class="kyc-step-item" id="step-nav-3" onclick="handleStepNavClick(3)">
                                        <div class="kyc-step-node" id="step-node-3">3</div>
                                        <div class="kyc-step-label-group">
                                            <span class="kyc-step-title">Address &amp; Financial</span>
                                        </div>
                                    </div>
                                    <div class="kyc-step-connector" id="connector-3"></div>

                                    {{-- STEP 4 NAV --}}
                                    <div class="kyc-step-item" id="step-nav-4" onclick="handleStepNavClick(4)">
                                        <div class="kyc-step-node" id="step-node-4">4</div>
                                        <div class="kyc-step-label-group">
                                            <span class="kyc-step-title">Document Uploads</span>
                                        </div>
                                    </div>
                                </nav>

                                {{-- Mobile-only Step Summary & 4-Segment Progress Bar --}}
                                <div class="kyc-mobile-step-meta" aria-live="polite">
                                    <div class="kyc-mobile-step-text" id="kycMobileStepText">
                                        Step 1 of 4: <strong id="kycMobileStepTitle">Personal details</strong>
                                    </div>
                                    <div class="kyc-mobile-progress-bars" id="kycMobileProgressBars" aria-hidden="true">
                                        <span class="kyc-mobile-bar-seg active" data-step="1"></span>
                                        <span class="kyc-mobile-bar-seg" data-step="2"></span>
                                        <span class="kyc-mobile-bar-seg" data-step="3"></span>
                                        <span class="kyc-mobile-bar-seg" data-step="4"></span>
                                    </div>
                                </div>
                            </div>
                        </aside>

                        {{-- =========================================================
                             RIGHT MAIN CONTENT: WIZARD STEP PANES
                             ========================================================= --}}
                        <main class="kyc-wizard-main">
                            <div>
                                {{-- Dynamic Top Error Banners for AJAX & Session Errors --}}
                                @if (session('success'))
                                    <div class="kyc-inline-error" style="background: #dcfce7; border-color: #86efac; color: #15803d;">
                                        ✓ {{ session('success') }}
                                    </div>
                                @endif

                                @if ($errors->any())
                                    <div class="kyc-inline-error">
                                        ⚠ <span style="margin-left: 4px;">{{ $errors->first() }}</span>
                                    </div>
                                @endif

                                <div id="kycTopError" style="display: none;" class="kyc-inline-error"></div>
                                <div id="kycStepClientError" style="display: none;" class="kyc-inline-error"></div>

                                {{-- STEP 1: PERSONAL INFORMATION --}}
                                <div class="kyc-step-pane" id="kyc-step-1">
                                    <div class="kyc-step-pane-header">
                                        <h3 class="kyc-step-heading">Personal Information</h3>
                                        <p class="kyc-step-description">Provide your legal personal information exactly as printed on your government records.</p>
                                    </div>

                                    <div class="kyc-form-grid-2">
                                        <div class="kyc-input-field">
                                            <label>Full Legal Name (as per PAN) <span class="req">*</span></label>
                                            <input type="text" name="fullName" value="{{ old('fullName', old('name')) }}" required pattern="[A-Za-z\s]+" title="Only letters and spaces are allowed (no special characters or numbers)." placeholder="e.g. Rajesh Kumar Sharma" />
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Father's / Spouse's Name <span class="req">*</span></label>
                                            <input type="text" name="fatherSpouseName" value="{{ old('fatherSpouseName', old('father_name')) }}" required pattern="[A-Za-z\s]+" title="Only letters and spaces are allowed (no special characters or numbers)." placeholder="e.g. Anand Kumar Sharma" />
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Mother's Name <span class="req">*</span></label>
                                            <input type="text" name="motherName" value="{{ old('motherName', old('mother_name')) }}" required pattern="[A-Za-z\s]+" title="Only letters and spaces are allowed (no special characters or numbers)." placeholder="e.g. Sunita Devi" />
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Date of Birth <span class="req">*</span></label>
                                            <input
                                                type="date"
                                                name="dob"
                                                id="kyc-dob"
                                                class="date-picker-input"
                                                value="{{ old('dob', old('date_of_birth')) }}"
                                                required
                                                max="{{ now()->subYears(18)->format('Y-m-d') }}"
                                                onclick="try { this.showPicker && this.showPicker(); } catch (e) {}"
                                            />
                                            <div id="dob-age-error" style="display: none; color: #ef4444; font-size: 12.5px; font-weight: 600; margin-top: 4px;">
                                                ⚠ You must be at least 18 years old to complete KYC verification.
                                            </div>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Gender</label>
                                            <select name="gender">
                                                <option value="Male" {{ old('gender') === 'Male' ? 'selected' : '' }}>Male</option>
                                                <option value="Female" {{ old('gender') === 'Female' ? 'selected' : '' }}>Female</option>
                                                <option value="Other" {{ old('gender') === 'Other' ? 'selected' : '' }}>Other</option>
                                            </select>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Marital Status</label>
                                            <select name="maritalStatus">
                                                <option value="Single" {{ old('maritalStatus') === 'Single' ? 'selected' : '' }}>Single</option>
                                                <option value="Married" {{ old('maritalStatus', 'Married') === 'Married' ? 'selected' : '' }}>Married</option>
                                                <option value="Other" {{ old('maritalStatus') === 'Other' ? 'selected' : '' }}>Other</option>
                                            </select>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Mobile Number (WhatsApp Enabled) <span class="req">*</span></label>
                                            <input type="tel" name="mobile" id="kyc-mobile-input" value="{{ old('mobile', old('phone')) }}" required inputmode="numeric" pattern="[0-9]{10}" maxlength="10" title="Enter a valid 10-digit mobile number." placeholder="e.g. 9876543210" />
                                            <span class="kyc-input-hint">Used to deliver real-time research calls &amp; alerts.</span>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Email Address <span class="req">*</span></label>
                                            <input type="email" name="email" id="kyc-email-input" value="{{ old('email') }}" required placeholder="e.g. name@example.com" />
                                            <span class="kyc-input-hint">Login credentials &amp; MITC agreement will be sent here.</span>
                                        </div>
                                    </div>
                                </div>

                                {{-- STEP 2: REGULATORY IDENTIFICATION --}}
                                <div class="kyc-step-pane" id="kyc-step-2" style="display: none;">
                                    <div class="kyc-step-pane-header">
                                        <h3 class="kyc-step-heading">Regulatory Identification</h3>
                                        <p class="kyc-step-description">Enter your tax and identity numbers for regulatory verification.</p>
                                    </div>

                                    <div class="kyc-form-grid-2">
                                        <div class="kyc-input-field">
                                            <label>Permanent Account Number (PAN) <span class="req">*</span></label>
                                            <input
                                                type="text"
                                                name="pan"
                                                value="{{ old('pan', old('pan_number')) }}"
                                                required
                                                pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"
                                                title="Enter a valid 10-character PAN (e.g. ABCDE1234F)."
                                                placeholder="e.g. ABCDE1234F"
                                                style="text-transform: uppercase; letter-spacing: 0.08em;"
                                                maxlength="10"
                                                oninput="this.value = this.value.toUpperCase()"
                                            />
                                            <span class="kyc-input-hint">Mandatory 10-character alphanumeric PAN.</span>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Aadhaar Card Number (UIDAI) <span class="req">*</span></label>
                                            <input
                                                type="text"
                                                name="aadhaar"
                                                value="{{ old('aadhaar', old('aadhaar_number')) }}"
                                                required
                                                inputmode="numeric"
                                                pattern="[0-9]{12}"
                                                title="Enter a valid 12-digit Aadhaar number."
                                                placeholder="Enter 12-digit Aadhaar number"
                                                style="letter-spacing: 0.08em;"
                                                maxlength="12"
                                            />
                                            <span class="kyc-input-hint">12-digit UIDAI identity number.</span>
                                        </div>
                                    </div>
                                </div>

                                {{-- STEP 3: RESIDENTIAL ADDRESS & FINANCIAL PROFILE --}}
                                <div class="kyc-step-pane" id="kyc-step-3" style="display: none;">
                                    <div class="kyc-step-pane-header">
                                        <h3 class="kyc-step-heading">Address &amp; Risk Profiling</h3>
                                        <p class="kyc-step-description">Permanent residence address and statutory SEBI investor suitability assessment.</p>
                                    </div>

                                    <div class="kyc-form-grid-2" style="margin-bottom: 18px;">
                                        <div class="kyc-input-field">
                                            <label>Address Line 1 (Flat / House / Building) <span class="req">*</span></label>
                                            <input type="text" name="address1" value="{{ old('address1', old('address')) }}" required placeholder="e.g. Flat 402, Sapphire Heights" />
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Address Line 2 (Street / Road / Landmark)</label>
                                            <input type="text" name="address2" value="{{ old('address2', old('address_line2')) }}" placeholder="e.g. MG Road, Near Central Mall" />
                                        </div>
                                    </div>

                                    <div class="kyc-form-grid-3" style="margin-bottom: 22px;">
                                        <div class="kyc-input-field">
                                            <label>City / Town <span class="req">*</span></label>
                                            <input type="text" name="city" value="{{ old('city') }}" required placeholder="e.g. Mumbai" />
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>State / Union Territory <span class="req">*</span></label>
                                            <select name="state">
                                                @foreach ($indianStates as $st)
                                                    <option value="{{ $st }}" {{ (old('state') === $st || (!old('state') && $st === 'Maharashtra')) ? 'selected' : '' }}>{{ $st }}</option>
                                                @endforeach
                                            </select>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>PIN Code <span class="req">*</span></label>
                                            <input type="text" name="pincode" value="{{ old('pincode') }}" required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" title="Enter a valid 6-digit PIN code." placeholder="e.g. 400001" />
                                            <input type="hidden" name="country" value="India" />
                                        </div>
                                    </div>

                                    <div class="kyc-form-grid-2">
                                        <div class="kyc-input-field">
                                            <label>Occupation / Employment Type</label>
                                            <select name="occupation">
                                                <option value="Salaried" selected>Salaried (Private / Public / Govt)</option>
                                                <option value="Self-Employed / Business">Self-Employed / Business</option>
                                                <option value="Professional">Professional (Doctor, CA, Lawyer, Tech)</option>
                                                <option value="Student">Student</option>
                                                <option value="Retired">Retired</option>
                                                <option value="Homemaker">Homemaker</option>
                                                <option value="Other">Other</option>
                                            </select>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Annual Income Range (Gross)</label>
                                            <select name="income_range">
                                                <option value="Below ₹1 Lakh">Below ₹1 Lakh</option>
                                                <option value="₹1 Lakh - ₹5 Lakhs">₹1 Lakh - ₹5 Lakhs</option>
                                                <option value="₹5 Lakhs - ₹10 Lakhs" selected>₹5 Lakhs - ₹10 Lakhs</option>
                                                <option value="₹10 Lakhs - ₹25 Lakhs">₹10 Lakhs - ₹25 Lakhs</option>
                                                <option value="Above ₹25 Lakhs">Above ₹25 Lakhs</option>
                                            </select>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Trading &amp; Capital Market Experience</label>
                                            <select name="experience">
                                                <option value="Beginner / Less than 1 Year">Beginner / Less than 1 Year</option>
                                                <option value="1 - 3 Years" selected>1 - 3 Years</option>
                                                <option value="3 - 5 Years">3 - 5 Years</option>
                                                <option value="More than 5 Years">More than 5 Years</option>
                                            </select>
                                        </div>

                                        <div class="kyc-input-field">
                                            <label>Politically Exposed Person (PEP) Status</label>
                                            <select name="is_pep">
                                                <option value="0" selected>No — Not a PEP or related to PEP</option>
                                                <option value="1">Yes — I am or related to a PEP</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {{-- STEP 4: DOCUMENT UPLOADS & REGULATORY DECLARATIONS --}}
                                <div class="kyc-step-pane" id="kyc-step-4" style="display: none;">
                                    <div class="kyc-step-pane-header">
                                        <h3 class="kyc-step-heading">Document Uploads &amp; Consent</h3>
                                        <p class="kyc-step-description">Upload legible, un-cropped photos or PDFs of your Aadhaar Card and PAN Card, then accept the undertaking.</p>
                                    </div>

                                    <div class="kyc-doc-section-title">
                                        <span>1. Aadhaar Card (UIDAI)</span>
                                    </div>

                                    <div class="kyc-doc-upload-grid">
                                        {{-- Aadhaar Front --}}
                                        <div class="doc-upload-box">
                                            <input type="file" id="aadhaar-front" name="aadhaarFront" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                            <div class="doc-file-selected" style="display: none;">
                                                <div class="doc-icon-preview">
                                                    <img src="" alt="Aadhaar Front" width="56" height="56" class="doc-thumb-preview" style="object-fit: cover; display: none; border-radius: 6px; margin: 6px 0;" />
                                                    <span class="doc-file-icon">
                                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color: #94a3b8; margin: 6px 0;">
                                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                            <polyline points="14 2 14 8 20 8"></polyline>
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
                                                    <button type="button" class="doc-btn-remove" aria-label="Remove selected document" title="Remove file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7"/></svg></button>
                                                </div>
                                            </div>
                                            <label for="aadhaar-front" class="doc-upload-label">
                                                <div class="doc-cloud-icon">
                                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                                                </div>
                                                <span class="doc-slot-title">Aadhaar Front Side <span style="color: #ef4444;">*</span></span>
                                                <span class="doc-slot-sub">Showing photo, full name &amp; DOB</span>
                                                <span class="doc-upload-pill">Choose File</span>
                                                <span class="doc-hint-format">JPG, PNG, PDF (Max 10MB)</span>
                                            </label>
                                            <span class="kyc-doc-err" id="err-aadhaarFront" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                        </div>

                                        {{-- Aadhaar Back --}}
                                        <div class="doc-upload-box">
                                            <input type="file" id="aadhaar-back" name="aadhaarBack" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                            <div class="doc-file-selected" style="display: none;">
                                                <div class="doc-icon-preview">
                                                    <img src="" alt="Aadhaar Back" width="56" height="56" class="doc-thumb-preview" style="object-fit: cover; display: none; border-radius: 6px; margin: 6px 0;" />
                                                    <span class="doc-file-icon">
                                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color: #94a3b8; margin: 6px 0;">
                                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                            <polyline points="14 2 14 8 20 8"></polyline>
                                                        </svg>
                                                    </span>
                                                </div>
                                                <div class="doc-file-details">
                                                    <span class="doc-slot-title">Aadhaar Card — Back Side</span>
                                                    <span class="doc-filename"></span>
                                                    <span class="doc-filesize"></span>
                                                </div>
                                                <div class="doc-file-actions">
                                                    <label for="aadhaar-back" class="doc-btn-change">Change</label>
                                                    <button type="button" class="doc-btn-remove" aria-label="Remove selected document" title="Remove file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7"/></svg></button>
                                                </div>
                                            </div>
                                            <label for="aadhaar-back" class="doc-upload-label">
                                                <div class="doc-cloud-icon">
                                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                                                </div>
                                                <span class="doc-slot-title">Aadhaar Back Side <span style="color: #ef4444;">*</span></span>
                                                <span class="doc-slot-sub">Showing address &amp; QR code</span>
                                                <span class="doc-upload-pill">Choose File</span>
                                                <span class="doc-hint-format">JPG, PNG, PDF (Max 10MB)</span>
                                            </label>
                                            <span class="kyc-doc-err" id="err-aadhaarBack" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                        </div>
                                    </div>

                                    <div class="kyc-pan-signature-layout">
                                    <div class="kyc-pan-upload-group">
                                    <div class="kyc-doc-section-title">
                                        <span>2. PAN Card (Income Tax Department)</span>
                                    </div>

                                    <div class="kyc-doc-upload-grid">
                                        {{-- PAN Front --}}
                                        <div class="doc-upload-box">
                                            <input type="file" id="pan-front" name="panDoc" accept="image/jpeg,image/png,image/webp,application/pdf" style="display: none;" />
                                            <div class="doc-file-selected" style="display: none;">
                                                <div class="doc-icon-preview">
                                                    <img src="" alt="PAN Front" width="56" height="56" class="doc-thumb-preview" style="object-fit: cover; display: none; border-radius: 6px; margin: 6px 0;" />
                                                    <span class="doc-file-icon">
                                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color: #94a3b8; margin: 6px 0;">
                                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                            <polyline points="14 2 14 8 20 8"></polyline>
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
                                                    <button type="button" class="doc-btn-remove" aria-label="Remove selected document" title="Remove file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7"/></svg></button>
                                                </div>
                                            </div>
                                            <label for="pan-front" class="doc-upload-label">
                                                <div class="doc-cloud-icon">
                                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                                                </div>
                                                <span class="doc-slot-title">PAN Front Side <span style="color: #ef4444;">*</span></span>
                                                <span class="doc-slot-sub">Showing photo, PAN &amp; signature</span>
                                                <span class="doc-upload-pill">Choose File</span>
                                                <span class="doc-hint-format">JPG, PNG, PDF (Max 10MB)</span>
                                            </label>
                                            <span class="kyc-doc-err" id="err-panDoc" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                        </div>
                                    </div>
                                    </div>
                                    {{-- Signature has a separate numbered heading, aligned beside PAN Card. --}}
                                    <div class="kyc-signature-upload-group">
                                        <div class="kyc-doc-section-title">
                                            <span>3. Signature (for MITC)</span>
                                        </div>
                                        <div class="doc-upload-box">
                                            <input type="file" id="kyc-signature" name="signature" accept="image/jpeg,image/png" style="display: none;" />
                                            <div class="doc-file-selected" style="display: none;">
                                                <div class="doc-icon-preview">
                                                    <img src="" alt="Signature" width="56" height="56" class="doc-thumb-preview" style="object-fit: cover; display: none; border-radius: 6px; margin: 6px 0;" />
                                                    <span class="doc-file-icon">
                                                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="color: #94a3b8; margin: 6px 0;">
                                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                            <polyline points="14 2 14 8 20 8"></polyline>
                                                        </svg>
                                                    </span>
                                                </div>
                                                <div class="doc-file-details">
                                                    <span class="doc-slot-title">Specimen Signature</span>
                                                    <span class="doc-filename"></span>
                                                    <span class="doc-filesize"></span>
                                                </div>
                                                <div class="doc-file-actions">
                                                    <label for="kyc-signature" class="doc-btn-change">Change</label>
                                                    <button type="button" class="doc-btn-remove" aria-label="Remove selected document" title="Remove file"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v7m4-7v7"/></svg></button>
                                                </div>
                                            </div>
                                            <label for="kyc-signature" class="doc-upload-label">
                                                <div class="doc-cloud-icon">
                                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
                                                </div>
                                                <span class="doc-slot-title">Specimen Signature <span style="color: #ef4444;">*</span></span>
                                                <span class="doc-slot-sub">Clear signature on white paper for MITC Agreement</span>
                                                <span class="doc-upload-pill">Choose File</span>
                                                <span class="doc-hint-format">JPG, PNG (Max 10MB)</span>
                                            </label>
                                            <span class="kyc-doc-err" id="err-signature" style="display: none; color: #ef4444; font-size: 11.5px; font-weight: 600; padding: 4px 8px; text-align: center;"></span>
                                        </div>
                                    </div>
                                    </div>

                                    {{-- Regulatory Undertaking & 4 Declarations (Merged KYC + MITC) --}}
                                    <div class="kyc-declarations-wrap">
                                        <x-ui.uiverse-checkbox id="kyc-declaration1" name="declaration1" :required="true" :checked="true" wrapperClass="kyc-declaration-label">
                                            I declare that all identity proofs, residential details, and documents submitted are authentic, complete, and legally valid.
                                        </x-ui.uiverse-checkbox>

                                        <x-ui.uiverse-checkbox id="kyc-declaration2" name="declaration2" :required="true" :checked="true" wrapperClass="kyc-declaration-label">
                                            I authorize {{ config('app.name', 'KYC Portal') }} to cross-verify my Aadhaar and PAN records with UIDAI, NSDL, and authorized KRAs under SEBI guidelines.
                                        </x-ui.uiverse-checkbox>

                                        <x-ui.uiverse-checkbox id="kyc-declaration3" name="declaration3" :required="true" :checked="true" wrapperClass="kyc-declaration-label">
                                            I acknowledge that capital markets involve financial risk, and I accept the Terms of Service and Risk Disclosures.
                                        </x-ui.uiverse-checkbox>

                                        <x-ui.uiverse-checkbox id="kyc-declaration4" name="declaration4" value="1" :required="true" :checked="true" wrapperClass="kyc-declaration-label">
                                            I have read and accept the statutory <strong>MITC (Most Important Terms &amp; Conditions)</strong> agreement,
                                            Privacy Policy, and authorize creating my MITC compliance record alongside KYC.
                                            <button
                                                type="button"
                                                id="mitcViewMoreBtn"
                                                class="kyc-mitc-view-more-btn"
                                                aria-expanded="false"
                                                aria-controls="mitcViewMoreBox"
                                                onclick="toggleMitcViewMore(event, this)"
                                            >
                                                <span id="mitcViewMoreLabel">View More</span>
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                                    <polyline points="6 9 12 15 18 9"></polyline>
                                                </svg>
                                            </button>
                                        </x-ui.uiverse-checkbox>
                                    </div>

                                    {{-- Collapsible MITC Agreement Details & Live Preview --}}
                                    <div id="mitcViewMoreBox" class="kyc-mitc-details-box" style="display: none;">
                                        <div class="kyc-mitc-clauses-list">
                                            <div class="kyc-mitc-clause-card">
                                                <strong>I Agree:</strong> I have reviewed, understood, and accept all the terms, conditions, risk disclosures, and regulatory clauses specified in this MITC Agreement.
                                            </div>
                                            <div class="kyc-mitc-clause-card">
                                                <strong>Privacy Policy:</strong> I have read and agree to the <a href="{{ url('/privacy-policy') }}" target="_blank">Privacy Policy</a> and authorize processing of my compliance records.
                                            </div>
                                        </div>

                                        <div class="kyc-mitc-preview-card">
                                            <div class="kyc-mitc-preview-header">
                                                <div>
                                                    <div class="kyc-mitc-preview-title">Most Important Terms and Conditions (MITC) Agreement</div>
                                                    <div class="kyc-mitc-preview-sub">Review the live compliance agreement pre-filled with your KYC details above.</div>
                                                </div>
                                                <button
                                                    type="button"
                                                    id="kycToggleMitcBtn"
                                                    class="kyc-mitc-toggle-btn"
                                                    onclick="toggleKycMitcAgreement()"
                                                >View MITC Agreement</button>
                                            </div>

                                            <div id="kycMitcPreviewNotice" class="kyc-mitc-notice" style="display: none;">
                                                Please enter at least your <strong>Full Name</strong> in Section 01 to preview your live MITC Agreement.
                                            </div>

                                            <div id="kycMitcAgreementContent" class="kyc-mitc-agreement-content" style="display: none;"></div>
                                        </div>

                                        @php
                                            $kycMitcRawTemplate = \App\Models\Setting::get('mitc_agreement_template') ?: \App\Support\MitcHelper::getDefaultTemplate();
                                        @endphp
                                    </div>
                                </div>
                            </div>

                            {{-- =========================================================
                                 BOTTOM NAVIGATION BAR (BACK & NEXT / SUBMIT)
                                 ========================================================= --}}
                            <div class="kyc-wizard-footer">
                                <button type="button" class="kyc-btn-circle-back" id="kycBackBtn" onclick="prevStep()" style="visibility: hidden;" title="Previous Step">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                        <path d="M19 12H5M12 19l-7-7 7-7"/>
                                    </svg>
                                </button>

                                <div style="display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #94a3b8; font-weight: 500;">
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                        <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                                    </svg>
                                    <span>Your data is encrypted and stored securely</span>
                                </div>

                                <div class="kyc-footer-right">
                                    <button type="button" class="kyc-btn-primary-next" id="kycNextBtn" onclick="nextStep()">
                                        <span id="kycNextBtnLabel">Next Step &rarr;</span>
                                    </button>

                                    <button type="submit" class="kyc-submit-btn" id="kycFinalSubmitBtn" style="display: none !important;">
                                        <span>Submit KYC Verification</span>
                                    </button>
                                </div>
                            </div>

                            <div id="kycSubmitError" style="display: {{ ($errors->has('already_submitted') || $errors->has('email') || $errors->has('mobile') || $errors->has('phone')) ? 'block' : 'none' }}; margin-top: 14px;" class="kyc-inline-error">
                                ⚠ <span id="kycSubmitErrorText">{{ $errors->first('already_submitted') ?: $errors->first('email') ?: $errors->first('mobile') ?: $errors->first('phone') }}</span>
                            </div>
                        </main>
                    </div>
                </form>
            </div>

            {{-- 2. THANK YOU VIEW (TRIGGERED ON SUCCESSFUL SUBMISSION) --}}
            <div class="kyc-thankyou-view" style="display: none;">
                <div class="kyc-thankyou-card">
                    <div class="kyc-thankyou-badge-circle" style="position: relative; background: transparent; width: 120px; height: 120px; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; overflow: visible;">
                        <img src="{{ asset('images/check.gif') }}" alt="KYC Verified Check" style="width: 76px; height: 76px; object-fit: contain; display: block; position: relative; z-index: 1;" />
                        <img src="{{ asset('images/celebration.gif') }}" alt="KYC Celebration" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 136px; height: 136px; object-fit: contain; pointer-events: none; z-index: 2;" />
                    </div>
                    <h1 style="font-size: 26px; font-weight: 800; color: #0f172a; margin-bottom: 8px;">KYC Application Submitted!</h1>
                    <p style="font-size: 14.5px; color: #64748b; max-width: 540px; margin: 0 auto 24px;">
                        Thank you, <strong id="kyc-applicant-name" style="color: #0f172a;">Valued Client</strong>. Your regulatory KYC documents have been securely registered with our compliance desk.
                    </p>

                    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 16px; padding: 24px; margin-bottom: 28px; text-align: left;">
                        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-bottom: 18px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0;">
                            <div>
                                <span class="kyc-ref-label" style="font-size: 11.5px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; display: block;">
                                    Application Reference ID
                                </span>
                                <span class="kyc-ref-id-badge" style="font-size: 18px; font-weight: 800; color: #4338CA; letter-spacing: 0.05em;">
                                    WM-KYC-{{ rand(100000, 999999) }}
                                </span>
                            </div>
                            <span class="kyc-status-pill" style="display: inline-flex; align-items: center; gap: 6px; background: #fef9c3; color: #854d0e; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 9999px;">
                                <video id="kycWaitClockVideo" autoplay loop muted playsinline preload="auto" onloadedmetadata="this.playbackRate = 0.4;" style="width: 22px; height: 22px; border-radius: 50%; object-fit: cover; display: block; flex-shrink: 0;">
                                    <source src="{{ asset('videos/wait-clock.webm') }}" type="video/webm">
                                    <source src="{{ asset('videos/wait-clock.mp4') }}" type="video/mp4">
                                </video>
                                <span>Under Verification Review</span>
                            </span>
                        </div>

                        <h4 style="font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 14px 0;">Next Steps</h4>
                        <div style="display: flex; flex-direction: column; gap: 12px;">
                            <div style="display: flex; align-items: flex-start; gap: 12px;">
                                <div style="width: 22px; height: 22px; border-radius: 50%; background: #dcfce7; color: #16a34a; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; margin-top: 1px;">✓</div>
                                <div style="font-size: 13px; color: #475569;">
                                    <strong style="color: #0f172a;">1. Digital Intake &amp; Encryption</strong>
                                    <p style="margin: 2px 0 0 0; color: #64748b;">Your identity proofs and address documents were securely encrypted and stored.</p>
                                </div>
                            </div>
                            <div style="display: flex; align-items: flex-start; gap: 12px;">
                                <div style="width: 22px; height: 22px; border-radius: 50%; background: #e0e7ff; color: #4338CA; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; margin-top: 1px;">⟳</div>
                                <div style="font-size: 13px; color: #475569;">
                                    <strong style="color: #0f172a;">2. Compliance Officer Review &amp; KRA Check (In Progress)</strong>
                                    <p style="margin: 2px 0 0 0; color: #64748b;">Turnaround time is typically 2 to 4 business hours.</p>
                                </div>
                            </div>
                            <div style="display: flex; align-items: flex-start; gap: 12px;">
                                <div style="width: 22px; height: 22px; border-radius: 50%; background: #f1f5f9; color: #94a3b8; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 800; flex-shrink: 0; margin-top: 1px;">3</div>
                                <div style="font-size: 13px; color: #475569;">
                                    <strong style="color: #0f172a;">3. Research Access &amp; Advisory Activation</strong>
                                    <p style="margin: 2px 0 0 0; color: #64748b;">You will receive your Client ID and WhatsApp trading alert credentials.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px;">
                        <p style="margin: 0; font-size: 13.5px; color: #475569; font-weight: 500;">
                            Redirecting to Client Login in <strong id="kycRedirectCountdown" style="color: #4f46e5; font-weight: 800;">5</strong> seconds...
                        </p>
                        <a href="{{ url('/client') }}" class="kyc-thankyou-btn-primary" style="display: inline-flex; align-items: center; gap: 8px; background: linear-gradient(135deg, #4f46e5 0%, #6366f1 100%); color: #ffffff; padding: 12px 24px; border-radius: 10px; font-size: 14px; font-weight: 600; text-decoration: none;">
                            Go to Client Login &rarr;
                        </a>
                    </div>
                </div>
            </div>

        </div>
    </section>

@push('scripts')
<script>
    (function () {
        let currentStep = 1;
        const totalSteps = 4;

        // DOM elements
        const progressCircle = document.getElementById('kycProgressCircle');
        const progressCount = document.getElementById('kycProgressCount');
        const backBtn = document.getElementById('kycBackBtn');
        const nextBtn = document.getElementById('kycNextBtn');
        const nextBtnLabel = document.getElementById('kycNextBtnLabel');
        const finalSubmitBtn = document.getElementById('kycFinalSubmitBtn');
        const stepClientError = document.getElementById('kycStepClientError');

        // Circumference of r=22 is 2 * pi * 22 ≈ 138.2
        const circumference = 138.2;

        function showStepError(msg) {
            if (stepClientError) {
                stepClientError.textContent = '⚠ ' + msg;
                stepClientError.style.display = 'flex';
                stepClientError.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }

        function clearStepError() {
            if (stepClientError) {
                stepClientError.style.display = 'none';
                stepClientError.textContent = '';
            }
        }

        function updateProgress(step) {
            if (progressCount) {
                progressCount.textContent = step + '/' + totalSteps;
            }
            const topStepLabel = document.getElementById('kycTopStepLabel');
            if (topStepLabel) {
                topStepLabel.textContent = 'Step ' + step + ' of ' + totalSteps;
            }
            if (progressCircle) {
                const fraction = step / totalSteps;
                const offset = circumference - (fraction * circumference);
                progressCircle.style.strokeDashoffset = offset;
                if (step === totalSteps) {
                    progressCircle.style.stroke = '#10b981';
                } else {
                    progressCircle.style.stroke = '#3b82f6';
                }
            }

            // Update mobile-only step summary & 4-segment bar
            const mobileStepTitles = {
                1: 'Personal details',
                2: 'Contact & Identity',
                3: 'Address & Financial',
                4: 'Document Uploads'
            };
            const mobileStepText = document.getElementById('kycMobileStepText');
            if (mobileStepText) {
                mobileStepText.innerHTML = 'Step ' + step + ' of ' + totalSteps + ': <strong id="kycMobileStepTitle">' + (mobileStepTitles[step] || '') + '</strong>';
            }
            document.querySelectorAll('#kycMobileProgressBars .kyc-mobile-bar-seg').forEach(function (seg) {
                const segStep = parseInt(seg.getAttribute('data-step'), 10);
                seg.classList.remove('active', 'completed');
                if (segStep < step) {
                    seg.classList.add('completed');
                } else if (segStep === step) {
                    seg.classList.add('active');
                }
            });
        }

        function updateStepperNav(step) {
            for (let i = 1; i <= totalSteps; i++) {
                const navItem = document.getElementById('step-nav-' + i);
                const node = document.getElementById('step-node-' + i);
                const connector = document.getElementById('connector-' + i);

                if (!navItem || !node) continue;

                navItem.classList.remove('active', 'completed');

                if (i < step) {
                    navItem.classList.add('completed');
                    if (!node.querySelector('video')) {
                        node.innerHTML = '<video autoplay muted playsinline preload="auto" style="width: 100%; height: 100%; object-fit: cover; transform: scale(1.85); transform-origin: center center; display: block;"><source src="{{ asset("videos/tick-mark.webm") }}" type="video/webm"></video>';
                        const vid = node.querySelector('video');
                        if (vid) {
                            vid.playbackRate = 0.7;
                            vid.addEventListener('loadedmetadata', function () { this.playbackRate = 0.7; });
                            vid.addEventListener('play', function () { this.playbackRate = 0.7; });
                        }
                    }
                    if (connector) connector.classList.add('completed');
                } else if (i === step) {
                    navItem.classList.add('active');
                    if (connector) connector.classList.remove('completed');
                    // Restore original icon for active step
                    if (i === 1) node.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';
                    if (i === 2) node.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>';
                    if (i === 3) node.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>';
                    if (i === 4) node.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="12" y1="18" x2="12" y2="12"></line><line x1="9" y1="15" x2="15" y2="15"></line></svg>';
                } else {
                    if (connector) connector.classList.remove('completed');
                    node.textContent = i;
                }
            }
        }

        window.goToStep = function (step) {
            if (step < 1 || step > totalSteps) return;
            clearStepError();

            // Toggle panes with smooth transition animation
            for (let i = 1; i <= totalSteps; i++) {
                const pane = document.getElementById('kyc-step-' + i);
                if (pane) {
                    if (i === step) {
                        pane.classList.remove('kyc-step-enter');
                        pane.style.display = 'block';
                        void pane.offsetWidth;
                        pane.classList.add('kyc-step-enter');
                    } else {
                        pane.style.display = 'none';
                        pane.classList.remove('kyc-step-enter');
                    }
                }
            }

            currentStep = step;
            updateProgress(step);
            updateStepperNav(step);

            // Update Back button visibility
            if (backBtn) {
                if (step === 1) {
                    backBtn.style.visibility = 'hidden';
                } else {
                    backBtn.style.visibility = 'visible';
                }
            }

            // Update Next / Submit button
            if (step === totalSteps) {
                if (nextBtn) nextBtn.style.setProperty('display', 'none', 'important');
                if (finalSubmitBtn) finalSubmitBtn.style.setProperty('display', 'inline-flex', 'important');
            } else {
                if (nextBtn) {
                    nextBtn.style.setProperty('display', 'inline-flex', 'important');
                    if (nextBtnLabel) nextBtnLabel.textContent = "Next";
                }
                if (finalSubmitBtn) finalSubmitBtn.style.setProperty('display', 'none', 'important');
            }

            // Smoothly align viewport with form card if scrolled past it
            const formCard = document.querySelector('.kyc-wizard-card');
            if (formCard) {
                const rect = formCard.getBoundingClientRect();
                if (rect.top < 20 || rect.top > 300) {
                    window.scrollTo({
                        top: window.pageYOffset + rect.top - 50,
                        behavior: 'smooth'
                    });
                }
            }
        };

        window.prevStep = function () {
            if (currentStep > 1) {
                goToStep(currentStep - 1);
            }
        };

        window.validateCurrentStep = function () {
            clearStepError();
            const nameRegex = /^[A-Za-z\s]+$/;
            const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

            if (currentStep === 1) {
                const fullName = document.querySelector('input[name="fullName"]');
                const father = document.querySelector('input[name="fatherSpouseName"]');
                const mother = document.querySelector('input[name="motherName"]');
                const dob = document.querySelector('input[name="dob"]');

                if (!fullName || !fullName.value.trim() || !nameRegex.test(fullName.value.trim())) {
                    showStepError("Full Legal Name must contain only letters and spaces (no special characters or numbers).");
                    fullName?.focus();
                    return false;
                }
                if (!father || !father.value.trim() || !nameRegex.test(father.value.trim())) {
                    showStepError("Father's / Spouse's Name must contain only letters and spaces (no special characters or numbers).");
                    father?.focus();
                    return false;
                }
                if (!mother || !mother.value.trim() || !nameRegex.test(mother.value.trim())) {
                    showStepError("Mother's Name must contain only letters and spaces (no special characters or numbers).");
                    mother?.focus();
                    return false;
                }
                if (!dob || !dob.value) {
                    showStepError("Please select your Date of Birth.");
                    dob?.focus();
                    return false;
                }

                // Check age >= 18
                const dobVal = new Date(dob.value);
                const today = new Date();
                let age = today.getFullYear() - dobVal.getFullYear();
                const m = today.getMonth() - dobVal.getMonth();
                if (m < 0 || (m === 0 && today.getDate() < dobVal.getDate())) age--;

                if (age < 18) {
                    showStepError("Applicant must be at least 18 years old to complete KYC verification.");
                    dob.focus();
                    return false;
                }

                const mobile = document.querySelector('input[name="mobile"]');
                const email = document.querySelector('input[name="email"]');
                const mobileDigits = mobile ? mobile.value.replace(/\D/g, '') : '';
                if (!mobile || !/^\d{10}$/.test(mobileDigits)) {
                    showStepError("Please enter a valid 10-digit Mobile Number.");
                    mobile?.focus();
                    return false;
                }
                if (!email || !email.value.trim() || !/^\S+@\S+\.\S+$/.test(email.value.trim())) {
                    showStepError("Please enter a valid Email Address.");
                    email?.focus();
                    return false;
                }
                return true;
            }

            if (currentStep === 2) {
                const pan = document.querySelector('input[name="pan"]');
                const aadhaar = document.querySelector('input[name="aadhaar"]');
                const panVal = pan ? pan.value.trim().toUpperCase() : '';
                if (!pan || !panRegex.test(panVal)) {
                    showStepError("Please enter a valid 10-character PAN number (e.g. ABCDE1234F).");
                    pan?.focus();
                    return false;
                }
                const aadhaarDigits = aadhaar ? aadhaar.value.replace(/\D/g, '') : '';
                if (!aadhaar || !/^\d{12}$/.test(aadhaarDigits)) {
                    showStepError("Please enter a valid 12-digit Aadhaar Card number.");
                    aadhaar?.focus();
                    return false;
                }
                return true;
            }

            if (currentStep === 3) {
                const addr1 = document.querySelector('input[name="address1"]');
                const city = document.querySelector('input[name="city"]');
                const pin = document.querySelector('input[name="pincode"]');

                if (!addr1 || !addr1.value.trim()) {
                    showStepError("Please enter Address Line 1.");
                    addr1?.focus();
                    return false;
                }
                if (!city || !city.value.trim()) {
                    showStepError("Please enter City / Town.");
                    city?.focus();
                    return false;
                }
                const pinDigits = pin ? pin.value.replace(/\D/g, '') : '';
                if (!pin || !/^\d{6}$/.test(pinDigits)) {
                    showStepError("Please enter a valid 6-digit PIN code.");
                    pin?.focus();
                    return false;
                }
                return true;
            }

            return true;
        };

        let kycProgressResumed = false;

        function applyProfileToForm(profile) {
            if (!profile) return;
            const setVal = (name, val) => {
                if (val === undefined || val === null || val === '') return;
                const el = document.querySelector(`[name="${name}"]`);
                if (el) el.value = val;
            };
            Object.entries(profile).forEach(([k, v]) => setVal(k, v));
        }

        async function lookupAndResumeProgress() {
            const emailEl = document.querySelector('input[name="email"]');
            const mobileEl = document.querySelector('input[name="mobile"]');
            const email = emailEl ? emailEl.value.trim() : '';
            const mobile = mobileEl ? mobileEl.value.trim() : '';
            if (!email && !mobile) return false;

            try {
                const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
                const res = await fetch('{{ route('kyc.lookup-progress') }}', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrf,
                    },
                    body: JSON.stringify({ email, mobile }),
                });
                const json = await res.json();
                if (json.found && json.profile) {
                    applyProfileToForm(json.profile);
                    if (!json.is_completed && json.progress_step > 1 && !kycProgressResumed) {
                        kycProgressResumed = true;
                        goToStep(json.progress_step);
                        return true;
                    }
                }
            } catch (e) {
                // ignore lookup failure
            }
            return false;
        }

        document.getElementById('kyc-email-input')?.addEventListener('blur', function () {
            if (currentStep === 1 && this.value.trim()) {
                void lookupAndResumeProgress();
            }
        });

        window.nextStep = async function () {
            if (!validateCurrentStep()) return;

            const nextBtn = document.getElementById('kycNextBtn');
            const origText = nextBtn ? nextBtn.innerHTML : '';
            if (nextBtn) {
                nextBtn.disabled = true;
                nextBtn.innerHTML = '<span>Saving...</span>';
            }

            try {
                if (currentStep === 1 && !kycProgressResumed) {
                    const resumed = await lookupAndResumeProgress();
                    if (resumed) return;
                }

                const form = document.querySelector('.kyc-form');
                const formData = new FormData(form);
                const payload = { step: currentStep };
                ['fullName', 'fatherSpouseName', 'motherName', 'dob', 'gender', 'maritalStatus', 'mobile', 'email', 'pan', 'aadhaar', 'address1', 'address2', 'city', 'state', 'pincode', 'country', 'occupation', 'income_range', 'experience', 'is_pep'].forEach((k) => {
                    const v = formData.get(k);
                    if (v !== null) payload[k] = v;
                });

                const csrf = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
                await fetch('{{ route('kyc.save-step') }}', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrf,
                    },
                    body: JSON.stringify(payload),
                });
            } catch (e) {
                // allow proceeding even if background save fails
            } finally {
                if (nextBtn) {
                    nextBtn.disabled = false;
                    nextBtn.innerHTML = origText;
                }
            }

            goToStep(currentStep + 1);
        };

        window.handleStepNavClick = function (targetStep) {
            // Allow navigating backwards anytime, or forward only if validated
            if (targetStep < currentStep) {
                goToStep(targetStep);
            } else if (targetStep > currentStep) {
                if (validateCurrentStep()) {
                    goToStep(targetStep);
                }
            }
        };

        // Initialize at Step 1
        goToStep(1);

        // =========================================================
        // LIVE MITC AGREEMENT PREVIEW (MERGED KYC + MITC)
        // =========================================================
        const rawMitcTemplate = @json($kycMitcRawTemplate ?? '');
        function buildLiveMitcHtml() {
            const getVal = (selectors) => {
                for (const sel of selectors) {
                    const el = document.querySelector(sel);
                    if (el && el.value && el.value.trim()) return el.value.trim();
                }
                return '';
            };
            const userName = getVal(['input[name="fullName"]']) || '[Client Full Name]';
            const fatherName = getVal(['input[name="fatherSpouseName"]']) || '[Not provided]';
            const dobRaw = getVal(['input[name="dob"]']);
            const dobParts = dobRaw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
            const dob = dobParts ? dobParts[3] + '-' + dobParts[2] + '-' + dobParts[1] : (dobRaw || '[Not provided]');
            const userEmail = getVal(['input[name="email"]']) || '[Client Email]';
            const userPhone = getVal(['input[name="mobile"]']) || '[Client Mobile]';
            const userPan = (getVal(['input[name="pan"]']) || '[PAN Number]').toUpperCase();
            const addrParts = [
                getVal(['input[name="address1"]']),
                getVal(['input[name="address2"]']),
                getVal(['input[name="city"]']),
                getVal(['input[name="state"]']),
                getVal(['input[name="pincode"]']),
            ].filter(Boolean);
            const fullAddress = addrParts.length ? addrParts.join(', ') : '[Client Address]';
            const todayStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
            const replacements = {
                '{name}': userName,
                '{user_name}': userName,
                '{full_name}': userName,
                '{client_name}': userName,
                '{fathers_name}': fatherName,
                '{father_name}': fatherName,
                '{fathername}': fatherName,
                '{dob}': dob,
                '{date_of_birth}': dob,
                '{email}': userEmail,
                '{user_email}': userEmail,
                '{registered_email}': userEmail,
                '{phone}': userPhone,
                '{mobile}': userPhone,
                '{registered_mobile}': userPhone,
                '{user_phone}': userPhone,
                '{pan}': userPan,
                '{pan_number}': userPan,
                '{address}': fullAddress,
                '{date}': todayStr,
                '{agreement_date}': todayStr,
                '{current_date}': todayStr,
                '{signature}': '[Digitally Signed via Specimen Signature Attached by ' + userName + ']',
            };
            let result = rawMitcTemplate || '';
            for (const [key, val] of Object.entries(replacements)) {
                result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'gi'), () => val);
            }

            const escapeHtml = value => value.replace(/[&<>"']/g, char => ({
                '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
            }[char]));
            const plainText = result.replace(/\r/g, '').replace(/\u00a0/g, ' ');
            return '<pre class="mitc-plain-document">' + escapeHtml(plainText) + '</pre>';
        }

        window.toggleMitcViewMore = function (e, btn) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            const box = document.getElementById('mitcViewMoreBox');
            const label = document.getElementById('mitcViewMoreLabel');
            if (!box || !btn) return;
            const open = box.style.display === 'none';
            box.style.display = open ? 'block' : 'none';
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (label) label.textContent = open ? 'View Less' : 'View More';
        };

        window.toggleKycMitcAgreement = function () {
            const contentBox = document.getElementById('kycMitcAgreementContent');
            const noticeBox = document.getElementById('kycMitcPreviewNotice');
            const btn = document.getElementById('kycToggleMitcBtn');
            const nameInput = document.querySelector('input[name="fullName"]');
            const isOpen = contentBox && contentBox.style.display !== 'none';
            if (isOpen) {
                contentBox.style.display = 'none';
                if (noticeBox) noticeBox.style.display = 'none';
                if (btn) btn.textContent = 'View MITC Agreement';
                return;
            }
            if (!nameInput || !nameInput.value.trim()) {
                if (noticeBox) noticeBox.style.display = 'block';
                if (contentBox) contentBox.style.display = 'none';
                return;
            }
            if (noticeBox) noticeBox.style.display = 'none';
            if (contentBox) {
                contentBox.innerHTML = buildLiveMitcHtml();
                contentBox.style.display = 'block';
            }
            if (btn) btn.textContent = 'Hide MITC Agreement';
        };
        (function () {
            const waitClock = document.getElementById('kycWaitClockVideo');
            if (waitClock) {
                waitClock.playbackRate = 0.4;
                waitClock.addEventListener('play', function () {
                    this.playbackRate = 0.4;
                });
            }
        })();
    })();
</script>
@endpush
</x-layouts.app>
