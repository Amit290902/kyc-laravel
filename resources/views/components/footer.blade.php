@php
    $siteDataService = app(\App\Services\SiteDataService::class);
    $settings = $siteDataService->getSettings();
    $footerServiceCategories = $siteDataService->getActiveServiceCategories();
    $footerRegulatoryLinks = $siteDataService->getFooterRegulatoryLinks();
@endphp

<footer>
    {{-- CTA Strip --}}
    <div class="cta-strip">
        <div class="wrap cta-inner">
            <div>
                <h2>Ready to Start Your Investment Journey?</h2>
                <p>
                    Complete your KYC in 2 minutes to unlock high-conviction research, institutional-grade insights, and direct analyst support.
                </p>
            </div>
            <a href="{{ route('kyc') }}" class="gold-btn big">
                Start KYC Now
            </a>
        </div>
    </div>

    {{-- Enlarged Footer Main --}}
    <div class="footer-main">
        <div class="wrap">
            <div class="footer-grid-enlarged">
                {{-- Col 1: Brand & Compliance --}}
                <div class="footer-col">
                    <a href="{{ route('home') }}" class="logo light brand-logo footer-brand">
                        <x-brand-logo variant="footer" />
                    </a>
                    <p class="footer-brand-p">
                        {{ $settings['site_tagline'] ?? "Empowering active traders and discerning investors with data-driven research, risk-first discipline, and certified market intelligence from Worth Market Research." }}
                    </p>
                    <div class="footer-reg-box">
                        <div>Prop. {{ $settings['owner_name'] ?? 'Proprietor' }} (Research Analyst)</div>
                        <div><strong>SEBI Registration No:</strong> {{ (!empty($settings['sebi_registration_no']) && $settings['sebi_registration_no'] !== 'N/A') ? $settings['sebi_registration_no'] : 'INH000030700' }}</div>
                        <div><strong>BSE Enlistment No:</strong> {{ (!empty($settings['bse_enlistment_number']) && $settings['bse_enlistment_number'] !== 'N/A') ? $settings['bse_enlistment_number'] : '7575' }}</div>
                        <div class="footer-cert-btn-wrap">
                            <a href="{{ route('certificate.view') }}" target="_blank" rel="noopener noreferrer" class="footer-cert-btn">
                                View Certificate
                            </a>
                        </div>
                    </div>
                    <div class="footer-social-row">
                        <a href="https://x.com" target="_blank" rel="noopener noreferrer" class="footer-social-icon" aria-label="X (Twitter)" title="X">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 24.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                        </a>
                        <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" class="footer-social-icon" aria-label="LinkedIn" title="LinkedIn">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
                            </svg>
                        </a>
                        <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" class="footer-social-icon" aria-label="Instagram" title="Instagram">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                            </svg>
                        </a>
                        <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" class="footer-social-icon" aria-label="YouTube" title="YouTube">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                            </svg>
                        </a>
                    </div>
                    <div class="footer-app-download-wrap">
                        <a href="{{ asset('app/Worth Market Research-Research.apk') }}" download="Worth Market Research-Research.apk" class="tv-cta-btn footer-download-app-btn" aria-label="Download Android App">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                                <path d="M12 3v12"/>
                                <path d="m7 10 5 5 5-5"/>
                                <path d="M5 20h14"/>
                            </svg>
                            <span style="color: #000000 !important;">Download App</span>
                        </a>
                    </div>
                </div>

                {{-- Col 2: Quick Links --}}
                <div class="footer-col">
                    <h4>Quick Links</h4>
                    <ul>
                        <li><a href="{{ route('home') }}">Home</a></li>
                        <li><a href="{{ route('about') }}">About Us</a></li>
                        @foreach ($footerServiceCategories as $cat)
                            <li><a href="{{ $cat['url'] }}">{{ $cat['name'] }}</a></li>
                        @endforeach
                        <li><a href="{{ route('pricing') }}">Pricing Plans</a></li>
                        <li><a href="{{ route('payments') }}">Make Payment</a></li>
                        <li><a href="{{ route('contact') }}">Contact Support</a></li>
                    </ul>
                </div>

                {{-- Col 3: Regulatory Links --}}
                <div class="footer-col">
                    <h4>Regulatory & Disclosures</h4>
                    <ul>
                        @foreach ($footerRegulatoryLinks as $item)
                            <li><a href="{{ $item['url'] }}">{{ $item['title'] }}</a></li>
                        @endforeach
                    </ul>
                </div>

                {{-- Col 4: Contact & Desk --}}
                <div class="footer-col">
                    <h4>Contact & Desk</h4>
                    <div class="footer-contact-list">
                        <div class="footer-contact-item">
                            <span>☎</span>
                            <span>
                                <small>KYC & Client Helpline</small>
                                <strong>{{ $settings['contact_phone'] ?? '+91 00000 00000' }}</strong>
                            </span>
                        </div>
                        <div class="footer-contact-item">
                            <span>✉</span>
                            <span>
                                <small>Official Support Desk</small>
                                <strong>{{ $settings['contact_email'] ?? 'support@kyc-portal.local' }}</strong>
                            </span>
                        </div>
                        <div class="footer-contact-item">
                            <span>⚖</span>
                            <span>
                                <small>Compliance Officer</small>
                                <strong>{{ $settings['compliance_officer_email'] ?? 'compliance@kyc-portal.local' }}</strong>
                            </span>
                        </div>
                        <div class="footer-contact-item">
                            <span>⌾</span>
                            <span>
                                <small>Registered Office</small>
                                <strong>{{ $settings['office_address'] ?? 'Seoni, Madhya Pradesh, 480661' }}</strong>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {{-- Full-width Risk Warning Banner --}}
            <style>
                .footer-risk-link {
                    cursor: pointer;
                    text-decoration: none;
                    transition: color 0.25s ease, transform 0.25s ease;
                }
                .footer-risk-link span {
                    display: inline-block;
                    transition: color 0.25s ease, transform 0.25s ease, text-shadow 0.25s ease;
                }
                .footer-risk-link svg {
                    transition: transform 0.25s ease, color 0.25s ease, filter 0.25s ease;
                }
                body .footer-main .footer-risk-link:hover span,
                .footer-risk-link:hover span {
                    color: var(--gold, #c8a050) !important;
                    transform: translate(1px, -1px);
                    text-shadow: 0 0 8px rgba(200, 160, 80, 0.4);
                }
                body .footer-main .footer-risk-link:hover svg,
                .footer-risk-link:hover svg {
                    color: var(--gold, #c8a050) !important;
                    transform: translate(2px, -2px);
                    filter: drop-shadow(0 0 6px rgba(200, 160, 80, 0.7));
                }
            </style>
            <div class="footer-risk-banner">
                <div class="footer-risk-text">
                    <strong>Standard Regulatory Warning:</strong> Investment in securities market are subject to market risks. Read all the related documents carefully before investing. Registration granted by SEBI, enlistment with BSE and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors. The securities quoted are for illustration only and are not recommendatory.
                </div>
                <div class="footer-risk-links" aria-label="Regulatory Grievance Portals">
                    <a href="https://share.google/aJdyqHlNVBgxOcRwF" target="_blank" rel="noopener noreferrer" class="footer-risk-link">
                        <span>SEBI SCORES</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M7 17 17 7"/>
                            <path d="M7 7h10v10"/>
                        </svg>
                    </a>
                    <a href="https://share.google/mTdkg6zsn3iL8ETxG" target="_blank" rel="noopener noreferrer" class="footer-risk-link">
                        <span>SMART ODR</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M7 17 17 7"/>
                            <path d="M7 7h10v10"/>
                        </svg>
                    </a>
                    <a href="https://share.google/ATpCCaFsCglHek1bU" target="_blank" rel="noopener noreferrer" class="footer-risk-link">
                        <span>BSE</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M7 17 17 7"/>
                            <path d="M7 7h10v10"/>
                        </svg>
                    </a>
                </div>
            </div>

            {{-- Copyright Row --}}
            <div class="legal">
                <span>{{ $settings['copyright_text'] ?? ('© ' . date('Y') . ' Worth Market Research Private Limited. All rights reserved.') }}</span>
                <span>Designed for Disciplined Market Participants</span>
            </div>
        </div>
    </div>
</footer>
