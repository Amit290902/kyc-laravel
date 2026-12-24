@php
    $isSuperAdmin = false;
    $isRegularAdmin = false;
    $isClient = false;
    $adminUser = null;
    $clientUser = null;

    $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));
    $regularAdminCode = (string) config('admin.panel_route_code', env('ADMIN_PANEL_ROUTE_CODE', 'XqRkPmVzNt'));

    $superAdminDashboardUrl = url('/' . $superAdminCode);
    $regularAdminDashboardUrl = url('/' . $regularAdminCode);
    $clientDashboardUrl = route('client.portal');

    // 1. Check Admin Authentication (Super Admin vs Regular Admin)
    try {
        if (\Illuminate\Support\Facades\Auth::guard('admin')->check()) {
            $adminUser = \Illuminate\Support\Facades\Auth::guard('admin')->user();
        } elseif (request()->hasSession() && request()->session()->has('admin_id')) {
            $adminUser = \App\Models\Admin::find(request()->session()->get('admin_id'));
        } else {
            $adminCookie = request()->cookie('admin_token');
            if ($adminCookie && is_string($adminCookie) && !in_array($adminCookie, ['undefined', 'null', ''], true)) {
                $cachedAdminId = \Illuminate\Support\Facades\Cache::get('admin_token_' . $adminCookie);
                if ($cachedAdminId) {
                    $adminUser = \App\Models\Admin::find($cachedAdminId);
                } else {
                    $adminUser = \App\Models\Admin::where('remember_token', $adminCookie)->first();
                    if ($adminUser) {
                        \Illuminate\Support\Facades\Cache::put('admin_token_' . $adminCookie, $adminUser->id, now()->addDays(90));
                    }
                }
            }
        }

        if ($adminUser) {
            if ($adminUser->isSuperAdmin()) {
                $isSuperAdmin = true;
            } else {
                $isRegularAdmin = true;
            }
        }
    } catch (\Throwable $e) {
        $isSuperAdmin = false;
        $isRegularAdmin = false;
    }

    $isAdmin = ($isSuperAdmin || $isRegularAdmin);
    $adminDashboardUrl = $isSuperAdmin ? $superAdminDashboardUrl : $regularAdminDashboardUrl;

    // 2. Check Client Authentication (only if not admin)
    if (!$isAdmin) {
        try {
            if (\Illuminate\Support\Facades\Auth::guard('web')->check()) {
                $clientUser = \Illuminate\Support\Facades\Auth::guard('web')->user();
            } elseif (request()->hasSession() && request()->session()->has('client_id')) {
                $clientUser = \App\Models\User::find(request()->session()->get('client_id'));
            } else {
                $clientCookie = request()->cookie('client_token');
                if ($clientCookie && is_string($clientCookie) && !in_array($clientCookie, ['undefined', 'null', ''], true)) {
                    $cachedClientId = \Illuminate\Support\Facades\Cache::get('client_token_' . $clientCookie);
                    if ($cachedClientId) {
                        $clientUser = \App\Models\User::find($cachedClientId);
                    } else {
                        $clientUser = \App\Models\User::where('remember_token', $clientCookie)->first();
                        if ($clientUser) {
                            \Illuminate\Support\Facades\Cache::put('client_token_' . $clientCookie, $clientUser->id, now()->addDays(90));
                        }
                    }
                }
            }

            if ($clientUser && ($clientUser->status === 'active' || empty($clientUser->status))) {
                $isClient = true;
            }
        } catch (\Throwable $e) {
            $isClient = false;
        }
    }

    $headerServiceCategories = app(\App\Services\SiteDataService::class)->getActiveServiceCategories();
    $primaryServiceUrl = $headerServiceCategories[0]['url'] ?? url('/services');
@endphp
<x-site-loader />
<x-topbar />

<header class="tv-header">
    {{-- Full-Screen Blurred Backdrop for Mobile Navigation --}}
    <div class="tv-mobile-nav-backdrop" id="tv-mobile-backdrop" aria-hidden="true"></div>

    <div class="tv-nav-container">
        {{-- Left section: Logo --}}
        <div class="tv-header-left">
            <a href="{{ route('home') }}" class="tv-logo-link">
                <x-brand-logo variant="header" />
            </a>
        </div>

        {{-- Center Navigation: Only Moneyvia original options --}}
        <nav class="tv-nav" id="tv-nav-menu">
            {{-- Home --}}
            <a href="{{ route('home') }}" class="tv-nav-link {{ request()->is('/') ? 'active' : '' }}">
                Home
            </a>

            {{-- About --}}
            <a href="{{ route('about') }}" class="tv-nav-link {{ request()->is('about') ? 'active' : '' }}">
                About
            </a>

            {{-- Services Dropdown --}}
            <div class="tv-nav-dropdown {{ request()->is('services*') ? 'active-dropdown' : '' }}">
                <a
                    href="{{ $primaryServiceUrl }}"
                    class="tv-nav-link tv-dropdown-trigger {{ request()->is('services*') ? 'active' : '' }}"
                    aria-expanded="false"
                >
                    <span>Services</span>
                    <span class="tv-caret" aria-hidden="true">
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                    </span>
                </a>
                @if (!empty($headerServiceCategories))
                    <div class="tv-dropdown-menu">
                        @foreach ($headerServiceCategories as $cat)
                            <a
                                href="{{ $cat['url'] }}"
                                class="tv-dropdown-item {{ request()->is('services/' . $cat['slug']) ? 'active' : '' }}"
                            >
                                <span class="tv-dropdown-item-title">{{ $cat['name'] }}</span>
                            </a>
                        @endforeach
                    </div>
                @endif
            </div>

            {{-- Pricing --}}
            <a href="{{ route('pricing') }}" class="tv-nav-link {{ request()->is('pricing') ? 'active' : '' }}">
                Pricing
            </a>

            {{-- Payments --}}
            <a href="{{ route('payments') }}" class="tv-nav-link {{ request()->is('payments') ? 'active' : '' }}">
                Payments
            </a>

            {{-- Research --}}
            <a href="{{ route('research') }}" class="tv-nav-link {{ request()->is('research') ? 'active' : '' }}">
                Research
            </a>

            {{-- Contact --}}
            <a href="{{ route('contact') }}" class="tv-nav-link {{ request()->is('contact') ? 'active' : '' }}">
                Contact
            </a>

            {{-- MITC (Commented out — handled inside KYC flow)
            <a href="{{ route('mitc') }}" class="tv-nav-link {{ request()->is('mitc') ? 'active' : '' }}">
                MITC
            </a>
            --}}

            {{-- Mobile Drawer Action Buttons --}}
            <div class="tv-mobile-drawer-actions">
                <a href="{{ route('kyc') }}" class="tv-mobile-drawer-btn tv-mobile-kyc">
                    Start KYC Verification
                </a>
                @if (! request()->routeIs('kyc'))
                    <a href="{{ route('kyc') }}" class="tv-mobile-drawer-btn tv-mobile-kyc">
                        Start KYC
                    </a>
                @endif
                @if ($isSuperAdmin)
                    <a href="{{ $superAdminDashboardUrl }}" class="tv-mobile-drawer-btn tv-mobile-login tv-mobile-auth-dynamic-btn" data-auth-type="super_admin">
                        Dashboard
                    </a>
                @elseif ($isRegularAdmin)
                    <a href="{{ $regularAdminDashboardUrl }}" class="tv-mobile-drawer-btn tv-mobile-login tv-mobile-auth-dynamic-btn" data-auth-type="admin">
                        Dashboard
                    </a>
                @elseif ($isClient)
                    <a href="{{ $clientDashboardUrl }}" class="tv-mobile-drawer-btn tv-mobile-login tv-mobile-auth-dynamic-btn" data-auth-type="client">
                        Dashboard
                    </a>
                @else
                    <a href="{{ route('login') }}" class="tv-mobile-drawer-btn tv-mobile-login tv-mobile-auth-dynamic-btn" data-auth-type="guest">
                        Client Login
                    </a>
                @endif
            </div>
        </nav>

        {{-- Right section: Start KYC Verification, Client Login / Dashboard & Mobile Hamburger Button --}}
        <div class="tv-header-right">
            <a href="{{ route('kyc') }}" class="tv-kyc-link">
                Start KYC Verification
            </a>

            @if ($isSuperAdmin)
                <a href="{{ $superAdminDashboardUrl }}" class="tv-cta-btn tv-client-login-btn tv-auth-dynamic-btn" data-auth-type="super_admin">
                    Dashboard
                </a>
            @elseif ($isRegularAdmin)
                <a href="{{ $regularAdminDashboardUrl }}" class="tv-cta-btn tv-client-login-btn tv-auth-dynamic-btn" data-auth-type="admin">
                    Dashboard
                </a>
            @elseif ($isClient)
                <a href="{{ $clientDashboardUrl }}" class="tv-cta-btn tv-client-login-btn tv-auth-dynamic-btn" data-auth-type="client">
                    Dashboard
                </a>
            @else
                <a href="{{ route('login') }}" class="tv-cta-btn tv-client-login-btn tv-auth-dynamic-btn" data-auth-type="guest">
                    Client Login
                </a>
            @endif

            {{-- Mobile Hamburger Button (Properly positioned at far right on mobile) --}}
            <button
                class="tv-mobile-menu-btn"
                id="tv-mobile-toggle"
                aria-label="Toggle navigation"
                aria-expanded="false"
                type="button"
            >
                <span class="tv-bar"></span>
                <span class="tv-bar"></span>
                <span class="tv-bar"></span>
            </button>
        </div>
    </div>
</header>

<script>
    document.addEventListener('DOMContentLoaded', () => {
        const mobileBtn = document.getElementById('tv-mobile-toggle');
        const navMenu = document.getElementById('tv-nav-menu');
        const mobileBackdrop = document.getElementById('tv-mobile-backdrop');
        const headerEl = document.querySelector('.tv-header');

        const updateHeaderOffset = () => {
            if (headerEl) {
                const rect = headerEl.getBoundingClientRect();
                const bottomOffset = Math.max(0, Math.round(rect.bottom));
                document.documentElement.style.setProperty('--tv-header-bottom', `${bottomOffset}px`);
            }
        };

        const setDrawerState = (open) => {
            if (!navMenu || !mobileBtn) return;
            updateHeaderOffset();
            navMenu.classList.toggle('tv-nav-open', open);
            mobileBtn.classList.toggle('is-active', open);
            mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            document.documentElement.classList.toggle('mobile-menu-lock', open);
            document.body.classList.toggle('mobile-menu-lock', open);
            if (mobileBackdrop) {
                mobileBackdrop.classList.toggle('is-active', open);
            }
            if (!open) {
                // When drawer closes, also reset sub-dropdowns to closed state
                document.querySelectorAll('.tv-nav-dropdown').forEach(d => {
                    d.classList.remove('is-open', 'open');
                    const trig = d.querySelector('.tv-dropdown-trigger');
                    if (trig) trig.setAttribute('aria-expanded', 'false');
                });
            }
        };

        // Mobile Drawer Toggle
        if (mobileBtn && navMenu) {
            mobileBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = navMenu.classList.contains('tv-nav-open');
                setDrawerState(!isOpen);
            });

            if (mobileBackdrop) {
                mobileBackdrop.addEventListener('click', (e) => {
                    e.stopPropagation();
                    setDrawerState(false);
                });
            }

            // Close drawer when clicking outside
            document.addEventListener('click', (e) => {
                if (navMenu.classList.contains('tv-nav-open') && !navMenu.contains(e.target) && !mobileBtn.contains(e.target)) {
                    setDrawerState(false);
                }
            });

            // Close on escape key
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && navMenu.classList.contains('tv-nav-open')) {
                    setDrawerState(false);
                }
            });

            // Close drawer when clicking direct page navigation links
            navMenu.querySelectorAll('a:not(.tv-dropdown-trigger)').forEach(link => {
                link.addEventListener('click', () => {
                    setDrawerState(false);
                });
            });

            window.addEventListener('resize', () => {
                updateHeaderOffset();
                if (window.innerWidth > 991 && navMenu.classList.contains('tv-nav-open')) {
                    setDrawerState(false);
                }
            });

            window.addEventListener('scroll', () => {
                if (navMenu.classList.contains('tv-nav-open')) {
                    updateHeaderOffset();
                }
            }, { passive: true });
        }

        // Dropdown Management for both Desktop & Mobile
        const dropdowns = document.querySelectorAll('.tv-nav-dropdown');

        dropdowns.forEach((dd) => {
            let closeTimer = null;
            const trigger = dd.querySelector('.tv-dropdown-trigger');
            const menu = dd.querySelector('.tv-dropdown-menu');

            const isTouchOrMobile = () => {
                return window.innerWidth <= 991 || !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
            };

            const openDropdown = () => {
                if (closeTimer) clearTimeout(closeTimer);
                dropdowns.forEach(other => {
                    if (other !== dd) {
                        other.classList.remove('is-open', 'open');
                        const otherTrigger = other.querySelector('.tv-dropdown-trigger');
                        if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
                    }
                });
                dd.classList.add('is-open');
                if (trigger) trigger.setAttribute('aria-expanded', 'true');
            };

            const closeDropdown = () => {
                if (closeTimer) clearTimeout(closeTimer);
                dd.classList.remove('is-open', 'open');
                if (trigger) trigger.setAttribute('aria-expanded', 'false');
            };

            // Desktop hover behavior
            dd.addEventListener('mouseenter', () => {
                if (!isTouchOrMobile()) {
                    openDropdown();
                }
            });
            dd.addEventListener('mouseleave', () => {
                if (!isTouchOrMobile()) {
                    closeTimer = setTimeout(closeDropdown, 200);
                }
            });

            if (menu) {
                menu.addEventListener('mouseenter', () => {
                    if (closeTimer) clearTimeout(closeTimer);
                });
                menu.addEventListener('mouseleave', () => {
                    if (!isTouchOrMobile()) {
                        closeTimer = setTimeout(closeDropdown, 200);
                    }
                });
            }

            // Click/touch toggle behavior (both mobile and trigger button)
            if (trigger) {
                trigger.addEventListener('click', (e) => {
                    if (isTouchOrMobile() || trigger.tagName.toLowerCase() === 'button') {
                        e.preventDefault();
                        e.stopPropagation();
                        const isCurrentlyOpen = dd.classList.contains('is-open') || dd.classList.contains('open');
                        if (isCurrentlyOpen) {
                            closeDropdown();
                        } else {
                            openDropdown();
                        }
                    }
                });
            }
        });

        // Dynamic Auth / Dashboard state synchronization across local storage & cookies
        async function syncAuthHeaderState() {
            try {
                function getCookie(name) {
                    const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
                    return match ? decodeURIComponent(match[1]).trim() : null;
                }

                function isCleanToken(t) {
                    return t && typeof t === 'string' && !['undefined', 'null', ''].includes(t.trim());
                }

                function updateHeaderButtons(text, href, authType) {
                    document.querySelectorAll('.tv-auth-dynamic-btn').forEach(btn => {
                        btn.textContent = text;
                        btn.setAttribute('href', href);
                        btn.setAttribute('data-auth-type', authType);
                    });
                    document.querySelectorAll('.tv-mobile-auth-dynamic-btn').forEach(btn => {
                        btn.textContent = text;
                        btn.setAttribute('href', href);
                        btn.setAttribute('data-auth-type', authType);
                    });
                }

                // Check if user just performed a logout action (URL query, referrer, or session flash)
                const urlParams = new URLSearchParams(window.location.search);
                const isLogoutAction = urlParams.has('logout') || 
                                       window.location.pathname.includes('logout') || 
                                       document.referrer.includes('logout') || 
                                       @json(session()->has('success') && str_contains(strtolower((string) session('success')), 'logged out'));

                if (isLogoutAction) {
                    try {
                        localStorage.removeItem('client_token');
                        sessionStorage.removeItem('client_token');
                        localStorage.removeItem('admin_token');
                        sessionStorage.removeItem('admin_token');
                        document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                        document.cookie = 'client_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
                    } catch (e) {}

                    if (urlParams.has('logout')) {
                        try {
                            const cleanUrl = new URL(window.location.href);
                            cleanUrl.searchParams.delete('logout');
                            window.history.replaceState({}, document.title, cleanUrl.pathname + (cleanUrl.search ? cleanUrl.search : '') + cleanUrl.hash);
                        } catch (e) {}
                    }

                    updateHeaderButtons('Client Login', '{{ route("login") }}', 'guest');
                    return;
                }

                const rawAdminToken = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token') || getCookie('admin_token');
                const rawClientToken = localStorage.getItem('client_token') || sessionStorage.getItem('client_token') || getCookie('client_token');

                const hasTokens = isCleanToken(rawAdminToken) || isCleanToken(rawClientToken);
                const serverIsAuth = @json($isAdmin || $isClient);

                // If neither client tokens nor server session exist, keep Client Login
                if (!hasTokens && !serverIsAuth) {
                    updateHeaderButtons('Client Login', '{{ route("login") }}', 'guest');
                    return;
                }

                // Verify live state with backend auth status endpoint
                const headers = { 'Accept': 'application/json' };
                if (isCleanToken(rawAdminToken)) headers['X-Admin-Token'] = rawAdminToken.trim();
                if (isCleanToken(rawClientToken)) headers['X-Client-Token'] = rawClientToken.trim();

                const res = await fetch('{{ route("api.auth-status") }}', {
                    method: 'GET',
                    headers: headers,
                    credentials: 'include'
                });

                if (res.ok) {
                    const data = await res.json();
                    if (data && data.authenticated && data.dashboard_url) {
                        updateHeaderButtons('Dashboard', data.dashboard_url, data.role || 'user');
                    } else {
                        // User is NOT authenticated: purge any stale local tokens immediately
                        try {
                            localStorage.removeItem('admin_token');
                            sessionStorage.removeItem('admin_token');
                            localStorage.removeItem('client_token');
                            sessionStorage.removeItem('client_token');
                        } catch (e) {}
                        updateHeaderButtons('Client Login', '{{ route("login") }}', 'guest');
                    }
                }
            } catch (e) {
                // Network fail-safe
            }
        }

        syncAuthHeaderState();
        window.addEventListener('pageshow', syncAuthHeaderState);
        window.addEventListener('storage', syncAuthHeaderState);
    });
</script>
