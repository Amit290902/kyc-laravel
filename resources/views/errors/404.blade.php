<x-layouts.app
    title="404 — Page Not Found | Worth Market Research"
    description="The page you requested could not be located."
    :hide-chrome="true"
>
@push('styles')
<style>
    body .section.not-found-section {
        background: #ffffff !important;
        min-height: 100vh;
        position: relative;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 64px 20px !important;
    }

    .not-found-stage {
        position: relative;
        width: 100%;
        max-width: 1240px;
        margin: 0 auto;
        min-height: 360px;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .not-found-plug-left,
    .not-found-plug-right {
        position: absolute;
        top: 50%;
        pointer-events: none;
        user-select: none;
        z-index: 1;
    }

    .not-found-plug-left {
        left: -40px;
        width: clamp(220px, 28vw, 390px);
        transform: translateY(-38%);
    }

    .not-found-plug-right {
        right: -40px;
        width: clamp(220px, 28vw, 390px);
        transform: translateY(-58%);
    }

    .not-found-center {
        position: relative;
        z-index: 2;
        text-align: center;
        max-width: 480px;
        margin: 0 auto;
        padding: 12px 16px;
    }

    .not-found-code {
        font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif !important;
        font-size: clamp(78px, 11vw, 128px);
        font-weight: 850;
        line-height: 0.95;
        letter-spacing: -0.045em;
        color: #111827 !important;
        margin: 0;
    }

    body .not-found-section h1.not-found-heading {
        font-family: 'Plus Jakarta Sans', 'Inter', -apple-system, sans-serif !important;
        font-size: clamp(24px, 3vw, 36px) !important;
        font-weight: 750 !important;
        line-height: 1.2 !important;
        letter-spacing: -0.025em !important;
        color: #111827 !important;
        -webkit-text-fill-color: #111827 !important;
        margin: 10px 0 12px !important;
    }

    body .not-found-section p.not-found-desc {
        color: #64748b !important;
        font-size: 14.5px !important;
        line-height: 1.65 !important;
        max-width: 410px;
        margin: 0 auto 26px !important;
    }

    .not-found-home-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 12px 28px;
        border-radius: 9999px;
        background: #434ce6 !important;
        color: #ffffff !important;
        font-size: 14.5px;
        font-weight: 600;
        text-decoration: none;
        box-shadow: 0 10px 24px -8px rgba(67, 76, 230, 0.55);
        transition: transform 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
    }

    .not-found-home-btn:hover {
        background: #373fc9 !important;
        color: #ffffff !important;
        transform: translateY(-2px);
        box-shadow: 0 14px 28px -8px rgba(67, 76, 230, 0.65);
    }

    @media (max-width: 900px) {
        .not-found-plug-left {
            left: -80px;
            width: 220px;
            opacity: 0.7;
        }
        .not-found-plug-right {
            right: -80px;
            width: 220px;
            opacity: 0.7;
        }
    }

    @media (max-width: 600px) {
        body .section.not-found-section {
            min-height: 58vh;
            padding: 48px 16px !important;
        }
        .not-found-plug-left,
        .not-found-plug-right {
            display: none;
        }
    }
</style>
@endpush

    <section class="section not-found-section">
        <div class="not-found-stage">
            {{-- Left Unplugged Male Plug Illustration --}}
            <svg class="not-found-plug-left" viewBox="0 0 380 260" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M-20 205 C 35 160, 55 245, 118 228 C 165 215, 185 162, 222 142" stroke="#D5DFEE" stroke-width="7" stroke-linecap="round" fill="none"/>
                <g transform="translate(232, 118) rotate(-18)">
                    <ellipse cx="0" cy="0" rx="34" ry="44" fill="#434CE6"/>
                    <rect x="0" y="-44" width="26" height="88" fill="#434CE6"/>
                    <ellipse cx="26" cy="0" rx="34" ry="44" fill="#FFFFFF" stroke="#D5DFEE" stroke-width="2.5"/>
                    <ellipse cx="26" cy="0" rx="22" ry="30" fill="none" stroke="#E8EFF8" stroke-width="1.5"/>
                    <rect x="26" y="-16" width="38" height="9" rx="4.5" fill="#CBD5E1"/>
                    <rect x="26" y="8" width="38" height="9" rx="4.5" fill="#CBD5E1"/>
                </g>
            </svg>

            {{-- Center 404 Copy & Action --}}
            <div class="not-found-center">
                <div class="not-found-code">404</div>
                <h1 class="not-found-heading">Page not found</h1>
                <p class="not-found-desc">
                    The page you are looking for doesn&apos;t exist or may have been moved. Please check the URL or return to the homepage.
                </p>
                <a href="{{ route('home') }}" class="not-found-home-btn">
                    Go back home
                </a>
            </div>

            {{-- Right Unplugged Socket Plug Illustration --}}
            <svg class="not-found-plug-right" viewBox="0 0 380 240" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                <path d="M138 92 C 195 92, 215 48, 265 62 C 308 74, 330 40, 400 72" stroke="#D5DFEE" stroke-width="7" stroke-linecap="round" fill="none"/>
                <g transform="translate(96, 102) rotate(-12)">
                    <ellipse cx="0" cy="0" rx="34" ry="44" fill="#434CE6"/>
                    <rect x="0" y="-44" width="28" height="88" fill="#434CE6"/>
                    <ellipse cx="28" cy="0" rx="34" ry="44" fill="#FFFFFF" stroke="#D5DFEE" stroke-width="2.5"/>
                    <ellipse cx="28" cy="0" rx="16" ry="21" fill="#D5DFEE"/>
                </g>
            </svg>
        </div>
    </section>
</x-layouts.app>
