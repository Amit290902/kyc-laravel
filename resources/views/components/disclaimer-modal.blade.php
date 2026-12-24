@props(['content' => ''])

@php
    $trimmedContent = trim((string) $content);
@endphp

@if ($trimmedContent !== '')
<style>
#siteDisclaimerBackdrop {
    position: fixed !important;
    top: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    left: 0 !important;
    inset: 0 !important;
    z-index: 2147483000 !important;
    display: none !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 20px !important;
    background: rgba(11, 14, 20, 0.54) !important;
    backdrop-filter: blur(2px) !important;
    -webkit-backdrop-filter: blur(2px) !important;
    box-sizing: border-box !important;
}

#siteDisclaimerBackdrop.is-open {
    display: flex !important;
}

#siteDisclaimerBackdrop .site-disclaimer-modal {
    width: 100% !important;
    max-width: 680px !important;
    max-height: 86vh !important;
    margin: auto !important;
    display: flex !important;
    flex-direction: column !important;
    background: #131722 !important;
    border: 1px solid #2a2e39 !important;
    border-radius: 16px !important;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72) !important;
    overflow: hidden !important;
    box-sizing: border-box !important;
}

#siteDisclaimerBackdrop .site-disclaimer-header {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 12px !important;
    padding: 16px 22px !important;
    background: #181b24 !important;
    border-bottom: 1px solid #2a2e39 !important;
    flex-shrink: 0 !important;
}

#siteDisclaimerBackdrop .site-disclaimer-title {
    margin: 0 !important;
    font-size: 16px !important;
    font-weight: 800 !important;
    letter-spacing: 0.06em !important;
    color: #ffffff !important;
    line-height: 1.2 !important;
}

#siteDisclaimerBackdrop .site-disclaimer-close-btn {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    width: 34px !important;
    height: 34px !important;
    padding: 0 !important;
    border-radius: 9px !important;
    background: rgba(255, 255, 255, 0.08) !important;
    border: 1px solid #2a2e39 !important;
    color: #d1d5db !important;
    cursor: pointer !important;
    flex-shrink: 0 !important;
}

#siteDisclaimerBackdrop .site-disclaimer-close-btn:hover,
#siteDisclaimerBackdrop .site-disclaimer-close-btn:focus-visible {
    background: #ffffff !important;
    border-color: #ffffff !important;
    color: #000000 !important;
    outline: none !important;
}

#siteDisclaimerBackdrop .site-disclaimer-body {
    padding: 20px 22px !important;
    flex: 1 1 auto !important;
    min-height: 0 !important;
    max-height: calc(86vh - 134px) !important;
    overflow-y: auto !important;
    overscroll-behavior: contain !important;
    -webkit-overflow-scrolling: touch !important;
    scrollbar-width: thin !important;
    scrollbar-color: #3a4050 transparent !important;
}

#siteDisclaimerBackdrop .site-disclaimer-content {
    font-size: 14px !important;
    line-height: 1.72 !important;
    color: #d1d5db !important;
    white-space: pre-line !important;
    word-break: break-word !important;
}

#siteDisclaimerBackdrop .site-disclaimer-footer {
    display: flex !important;
    align-items: center !important;
    justify-content: flex-end !important;
    padding: 14px 22px !important;
    background: #181b24 !important;
    border-top: 1px solid #2a2e39 !important;
    flex-shrink: 0 !important;
}

#siteDisclaimerBackdrop .site-disclaimer-accept-btn {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    min-height: 42px !important;
    padding: 10px 24px !important;
    border-radius: 9999px !important;
    background: #ffffff !important;
    color: #000000 !important;
    font-size: 14px !important;
    font-weight: 700 !important;
    line-height: 1 !important;
    border: none !important;
    cursor: pointer !important;
    box-shadow: 0 2px 14px rgba(255, 255, 255, 0.2) !important;
}

#siteDisclaimerBackdrop .site-disclaimer-accept-btn:hover {
    transform: translateY(-1px) scale(1.02) !important;
    box-shadow: 0 4px 20px rgba(255, 255, 255, 0.35) !important;
}

@media (max-width: 768px) {
    #siteDisclaimerBackdrop {
        padding: 14px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-modal {
        max-height: 88vh !important;
        border-radius: 14px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-header {
        padding: 14px 18px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-body {
        padding: 16px 18px !important;
        max-height: calc(88vh - 126px) !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-content {
        font-size: 13.5px !important;
        line-height: 1.65 !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-footer {
        padding: 12px 18px !important;
    }
}

@media (max-width: 480px) {
    #siteDisclaimerBackdrop {
        padding: 10px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-modal {
        max-height: 90vh !important;
        border-radius: 12px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-header {
        padding: 12px 15px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-title {
        font-size: 14.5px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-body {
        padding: 14px 15px !important;
        max-height: calc(90vh - 120px) !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-content {
        font-size: 13px !important;
        line-height: 1.6 !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-footer {
        padding: 12px 15px !important;
    }

    #siteDisclaimerBackdrop .site-disclaimer-accept-btn {
        width: 100% !important;
    }
}
</style>

<div
    id="siteDisclaimerBackdrop"
    class="site-disclaimer-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="siteDisclaimerTitle"
    aria-hidden="true"
>
    <div class="site-disclaimer-modal">
        <div class="site-disclaimer-header">
            <h2 id="siteDisclaimerTitle" class="site-disclaimer-title">DISCLAIMER</h2>
            <button
                type="button"
                id="siteDisclaimerCloseBtn"
                class="site-disclaimer-close-btn"
                aria-label="Close disclaimer"
            >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M18 6 6 18"/>
                    <path d="m6 6 12 12"/>
                </svg>
            </button>
        </div>

        <div class="site-disclaimer-body">
            <div class="site-disclaimer-content">{{ $trimmedContent }}</div>
        </div>

        <div class="site-disclaimer-footer">
            <button type="button" id="siteDisclaimerAcceptBtn" class="tv-cta-btn site-disclaimer-accept-btn">
                Accept &amp; Continue
            </button>
        </div>
    </div>
</div>

<script>
(function () {
    const STORAGE_KEY = 'worthmarket_site_disclaimer_accepted';
    const backdrop = document.getElementById('siteDisclaimerBackdrop');
    if (!backdrop) return;

    const acceptBtn = document.getElementById('siteDisclaimerAcceptBtn');
    const closeBtn = document.getElementById('siteDisclaimerCloseBtn');

    function openDisclaimerModal() {
        backdrop.classList.add('is-open');
        backdrop.setAttribute('aria-hidden', 'false');
        if (window.getComputedStyle(backdrop).position === 'fixed') {
            document.documentElement.classList.add('site-disclaimer-open');
            document.body.style.overflow = 'hidden';
        }
    }

    function closeDisclaimerModal() {
        backdrop.classList.remove('is-open');
        backdrop.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('site-disclaimer-open');
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
        try {
            sessionStorage.setItem(STORAGE_KEY, '1');
        } catch (e) {}
    }

    let alreadyAccepted = false;
    try {
        alreadyAccepted = sessionStorage.getItem(STORAGE_KEY) === '1';
    } catch (e) {}

    if (!alreadyAccepted) {
        openDisclaimerModal();
    }

    acceptBtn?.addEventListener('click', closeDisclaimerModal);
    closeBtn?.addEventListener('click', closeDisclaimerModal);

    document.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && backdrop.classList.contains('is-open')) {
            closeDisclaimerModal();
        }
    });
})();
</script>
@endif
