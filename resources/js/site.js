// Site-wide Interactive UI Scripts for Moneyara Research

document.addEventListener('DOMContentLoaded', () => {
    initMotionAndScroll();
    initSiteLoader();
    initNavigation();
    initFaqAccordion();
    initPricingTabs();
    initKycUploads();
    initLoginOtp();
    initForms();
});

// 1. Motion Effects, Scroll Detection & Pointer Glow (Skyline Engine)
function initMotionAndScroll() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced) {
        document.body.classList.add('js-ready');

        // 4 Stats Cards: Dedicated Top-to-Bottom Scroll Reveal
        const statCards = document.querySelectorAll('.tv-stat-card, .stat-grid > div');
        statCards.forEach((card, idx) => {
            card.classList.add('skyline-card-ttb');
            card.style.transitionDelay = `${idx * 0.14}s`;
        });

        const statSection = document.querySelector('.tv-stats-section, .stats, .stat-grid');
        const statObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        statCards.forEach((c) => c.classList.add('is-revealed'));
                        statObserver.disconnect();
                    }
                });
            },
            { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
        );
        if (statSection) {
            statObserver.observe(statSection);
        } else {
            statCards.forEach((c) => statObserver.observe(c));
        }

        // All card grid containers across Home, About, Pricing, Payments, Services, Contact, etc.
        const grids = document.querySelectorAll(
            '.service-grid, .detail-grid, .why-grid, .article-grid, .testimonial-grid, .pricing-tables-stack, .payment-details-grid, .about-grid, .insight-grid, .faq-grid, .contact-grid'
        );

        // Every row of cards gets the left-to-right class with sequential stagger (0s, 0.12s, 0.24s, 0.36s...)
        const allCards = [];
        grids.forEach((grid) => {
            Array.from(grid.children).forEach((card, idx) => {
                card.classList.add('skyline-card-ltr');
                card.style.transitionDelay = `${(idx % 6) * 0.12}s`;
                allCards.push(card);
            });
        });

        // Other individual cards not directly inside these grids
        document.querySelectorAll(
            '.service-card-modern, .detail-grid article, .pricing-table-card, .payment-method-card, .article-grid > a, .testimonial-grid > div, .why-grid > div, .form-card, .regulatory-card, .mitc-form, .kyc-section-card'
        ).forEach((c) => {
            if (!c.classList.contains('skyline-card-ltr') && !c.classList.contains('skyline-card-ttb')) {
                c.classList.add('skyline-card-ltr');
                allCards.push(c);
            }
        });

        // Section titles & headings fade up
        const titles = document.querySelectorAll('.section-title, .pricing-header, .payment-details-wrap > h2');
        titles.forEach((t) => t.classList.add('skyline-reveal-item'));

        // Observer for row cards (Left-To-Right entrance)
        const cardObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('is-revealed');
                        // If a grid triggered, reveal its child cards
                        const children = entry.target.querySelectorAll('.skyline-card-ltr');
                        children.forEach((c) => c.classList.add('is-revealed'));
                        cardObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
        );

        grids.forEach((g) => cardObserver.observe(g));
        allCards.forEach((c) => cardObserver.observe(c));
        titles.forEach((t) => cardObserver.observe(t));

        // For elements above the fold on initial load, trigger entrance after brief delay so user sees them animate
        const windowHeight = window.innerHeight || 800;
        setTimeout(() => {
            if (statSection) {
                const sRect = statSection.getBoundingClientRect();
                if (sRect.top < windowHeight * 0.75) {
                    statCards.forEach((c) => c.classList.add('is-revealed'));
                }
            }

            allCards.forEach((c) => {
                const rect = c.getBoundingClientRect();
                if (rect.top < windowHeight * 0.85) {
                    c.classList.add('is-revealed');
                }
            });
            titles.forEach((t) => {
                const rect = t.getBoundingClientRect();
                if (rect.top < windowHeight * 0.85) {
                    t.classList.add('is-revealed');
                }
            });
        }, 150);

        // Fallback safety timeout for other content
        setTimeout(() => {
            allCards.forEach((c) => c.classList.add('is-revealed'));
            titles.forEach((t) => t.classList.add('is-revealed'));
        }, 3000);
    }

    const pointer = (e) => {
        document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
        document.documentElement.style.setProperty('--my', `${e.clientY}px`);
    };

    const scroll = () => {
        document.body.classList.toggle('has-scrolled', window.scrollY > 20);
    };

    window.addEventListener('pointermove', pointer, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    scroll();
}

// 2. Initial Site Loader
function initSiteLoader() {
    const loader = document.querySelector('.site-loader');
    if (!loader) return;
    
    // Check session storage to only show loader on first visit in session
    if (sessionStorage.getItem('site_loader_shown')) {
        loader.classList.add('loader-done');
        return;
    }

    window.setTimeout(() => {
        loader.classList.add('loader-done');
        sessionStorage.setItem('site_loader_shown', 'true');
    }, 1200);
}

// 3. Navigation Drawer & Dropdowns
function initNavigation() {
    const menuBtn = document.querySelector('.menu');
    const nav = document.querySelector('.nav');

    if (menuBtn && nav) {
        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            nav.classList.toggle('open');
        });
    }

    // Dropdown menus (Services, More)
    const dropdowns = document.querySelectorAll('.nav-dropdown');
    dropdowns.forEach((dd) => {
        const trigger = dd.querySelector('button');
        if (!trigger) return;

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = dd.classList.contains('open');
            // Close other dropdowns
            dropdowns.forEach((d) => d.classList.remove('open'));
            if (!isOpen) dd.classList.add('open');
        });
    });

    // Close on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.nav-dropdown')) {
            dropdowns.forEach((d) => d.classList.remove('open'));
        }
        if (nav && !e.target.closest('.header')) {
            nav.classList.remove('open');
        }
    });
}

// 4. FAQ Accordion Toggle
function initFaqAccordion() {
    const faqButtons = document.querySelectorAll('.faq-grid button');
    faqButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const isCurrentlyOpen = btn.classList.contains('active');
            
            // Close all
            faqButtons.forEach((b) => {
                b.classList.remove('active');
                const symbol = b.querySelector('b');
                if (symbol) symbol.textContent = '+';
                const answer = b.querySelector('.faq-answer');
                if (answer) answer.style.display = 'none';
            });

            // Toggle selected if not open before
            if (!isCurrentlyOpen) {
                btn.classList.add('active');
                const symbol = btn.querySelector('b');
                if (symbol) symbol.textContent = '−';
                const answer = btn.querySelector('.faq-answer');
                if (answer) answer.style.display = 'block';
            }
        });
    });
}

// 5. Pricing Tabs Toggle
function initPricingTabs() {
    const tabButtons = document.querySelectorAll('.pricing-tab-btn');
    if (!tabButtons.length) return;

    tabButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const category = btn.dataset.tab; // "trader" or "investor"
            tabButtons.forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');

            const tables = document.querySelectorAll('.pricing-table-card');
            tables.forEach((tbl) => {
                if (tbl.dataset.category === category) {
                    tbl.style.display = 'block';
                } else {
                    tbl.style.display = 'none';
                }
            });
        });
    });
}

// 6. KYC Document Drag & Drop Preview
function initKycUploads() {
    const uploadBoxes = document.querySelectorAll('.doc-upload-box');
    uploadBoxes.forEach((box) => {
        const fileInput = box.querySelector('input[type="file"]');
        if (!fileInput) return;

        ['dragover', 'dragenter'].forEach((type) => {
            box.addEventListener(type, (e) => {
                e.preventDefault();
                box.classList.add('drag-over');
            });
        });

        ['dragleave', 'dragend', 'drop'].forEach((type) => {
            box.addEventListener(type, (e) => {
                e.preventDefault();
                box.classList.remove('drag-over');
            });
        });

        box.addEventListener('drop', (e) => {
            if (e.dataTransfer.files && e.dataTransfer.files.length) {
                const droppedFile = e.dataTransfer.files[0];
                if (fileInput.id === 'inputSignature' || fileInput.name === 'signature') {
                    const ext = droppedFile.name.split('.').pop().toLowerCase();
                    const isImg = ['image/jpeg', 'image/jpg', 'image/png'].includes(droppedFile.type) || ['jpg', 'jpeg', 'png'].includes(ext);
                    if (!isImg) {
                        alert('Error: Signature must be an image in JPG, JPEG, or PNG format only.');
                        fileInput.value = '';
                        return;
                    }
                }
                fileInput.files = e.dataTransfer.files;
                handleDocChange(box, fileInput.files[0]);
            }
        });

        fileInput.addEventListener('change', () => {
            if (fileInput.files && fileInput.files.length) {
                const pickedFile = fileInput.files[0];
                if (fileInput.id === 'inputSignature' || fileInput.name === 'signature') {
                    const ext = pickedFile.name.split('.').pop().toLowerCase();
                    const isImg = ['image/jpeg', 'image/jpg', 'image/png'].includes(pickedFile.type) || ['jpg', 'jpeg', 'png'].includes(ext);
                    if (!isImg) {
                        alert('Error: Signature must be an image in JPG, JPEG, or PNG format only.');
                        fileInput.value = '';
                        box.classList.remove('has-file');
                        const selected = box.querySelector('.doc-file-selected');
                        const label = box.querySelector('.doc-upload-label');
                        if (selected) selected.style.display = 'none';
                        if (label) label.style.display = 'flex';
                        return;
                    }
                }
                handleDocChange(box, fileInput.files[0]);
            }
        });

        const removeBtn = box.querySelector('.doc-btn-remove');
        if (removeBtn) {
            removeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                fileInput.value = '';
                box.classList.remove('has-file');
                const selected = box.querySelector('.doc-file-selected');
                const label = box.querySelector('.doc-upload-label');
                const thumb = box.querySelector('.doc-thumb-preview');
                const icon = box.querySelector('.doc-file-icon');
                if (thumb) {
                    thumb.src = '';
                    thumb.style.display = 'none';
                }
                if (icon) icon.style.display = '';
                if (selected) selected.style.display = 'none';
                if (label) label.style.display = 'flex';
            });
        }
    });

    function handleDocChange(box, file) {
        if (!file) return;
        box.classList.add('has-file');
        const selected = box.querySelector('.doc-file-selected');
        const label = box.querySelector('.doc-upload-label');
        const filename = box.querySelector('.doc-filename');
        const filesize = box.querySelector('.doc-filesize');
        const thumb = box.querySelector('.doc-thumb-preview');
        const icon = box.querySelector('.doc-file-icon');

        if (selected) selected.style.display = 'flex';
        if (label) label.style.display = 'none';
        if (filename) filename.textContent = file.name;
        if (filesize) filesize.textContent = `${(file.size / (1024 * 1024)).toFixed(2)} MB`;

        if (thumb && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                thumb.src = e.target.result;
                thumb.style.display = 'block';
                if (icon) icon.style.display = 'none';
            };
            reader.readAsDataURL(file);
        } else {
            if (thumb) {
                thumb.src = '';
                thumb.style.display = 'none';
            }
            if (icon) icon.style.display = 'inline-flex';
        }
    }
}

// 7. Login OTP Auto-Advance
function initLoginOtp() {
    const otpInputs = document.querySelectorAll('.otp-fields input');
    if (!otpInputs.length) return;

    otpInputs.forEach((input, index) => {
        input.addEventListener('input', (e) => {
            const digit = e.target.value.replace(/\D/g, '').slice(-1);
            e.target.value = digit;
            if (digit && index < otpInputs.length - 1) {
                otpInputs[index + 1].focus();
            }
            checkOtpComplete();
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Backspace' && !input.value && index > 0) {
                otpInputs[index - 1].focus();
            }
        });
    });

    function checkOtpComplete() {
        const verifyBtn = document.querySelector('.verify-otp-btn');
        if (!verifyBtn) return;
        const allFilled = Array.from(otpInputs).every((i) => i.value.length === 1);
        verifyBtn.disabled = !allFilled;
    }
}

// 8. Client-side Form Interactivity (Contact, KYC, MITC, Login)
function initForms() {
    // Contact form submit
    const contactForm = document.querySelector('.contact-form-card');
    if (contactForm) {
        const contactPhoneInp = contactForm.querySelector('input[name="phone"]');
        if (contactPhoneInp) {
            contactPhoneInp.addEventListener('input', () => {
                const cleaned = contactPhoneInp.value.replace(/\D/g, '').slice(0, 10);
                if (contactPhoneInp.value !== cleaned) contactPhoneInp.value = cleaned;
            });
        }

        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const submitBtn = contactForm.querySelector('.form-submit');
            const success = contactForm.querySelector('.form-success-box');
            const errorBox = contactForm.querySelector('.form-error-box');
            const fields = contactForm.querySelector('.form-fields-wrap');

            if (contactPhoneInp) {
                const phoneVal = contactPhoneInp.value.replace(/\D/g, '');
                contactPhoneInp.value = phoneVal;
                if (!/^\d{10}$/.test(phoneVal)) {
                    if (errorBox) {
                        errorBox.textContent = 'Please enter a valid 10-digit mobile number.';
                        errorBox.style.display = 'block';
                    }
                    contactPhoneInp.focus();
                    return;
                }
            }

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
            }
            if (errorBox) errorBox.style.display = 'none';

            try {
                const formData = new FormData(contactForm);
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
                    || contactForm.querySelector('input[name="_token"]')?.value;

                const headers = {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                };
                if (csrfToken) {
                    headers['X-CSRF-TOKEN'] = csrfToken;
                }

                const response = await fetch(contactForm.action || '/contact', {
                    method: 'POST',
                    body: formData,
                    headers: headers
                });

                if (response.status === 419) {
                    contactForm.submit();
                    return;
                }

                const data = await response.json();

                if (response.ok && data.success) {
                    if (success) {
                        success.textContent = '✓ ' + (data.message || 'Your inquiry has been securely registered.');
                        success.style.display = 'block';
                    }
                    if (fields) fields.style.display = 'none';
                } else {
                    let errMsg = data.message || 'Unable to submit inquiry. Please review your details.';
                    if (data.errors) {
                        errMsg = Object.values(data.errors).flat().join('<br>');
                    }
                    if (errorBox) {
                        errorBox.innerHTML = errMsg;
                        errorBox.style.display = 'block';
                    }
                }
            } catch (err) {
                contactForm.submit();
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = 'Submit Inquiry <span>&rarr;</span>';
                }
            }
        });
    }

    // Login step toggle & backend communication
    const loginEmailForm = document.querySelector('#login-email-form');
    const loginOtpForm = document.querySelector('#login-otp-form');
    const loginSuccessBox = document.querySelector('#login-success-box');
    const changeEmailBtn = document.querySelector('.login-back');
    const loginErrorBox = document.querySelector('.login-error-box');

    let currentClientEmail = '';

    if (loginEmailForm && loginOtpForm) {
        loginEmailForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const emailInput = loginEmailForm.querySelector('input[type="email"]');
            const submitBtn = loginEmailForm.querySelector('.form-submit');
            if (!emailInput || !emailInput.value) return;

            if (loginErrorBox) loginErrorBox.style.display = 'none';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Sending OTP...';
            }

            try {
                const formData = new FormData(loginEmailForm);
                const response = await fetch(loginEmailForm.dataset.action || '/client-login/send-otp', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'Accept': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    currentClientEmail = emailInput.value;
                    const targetSpan = document.querySelector('#otp-email-target');
                    if (targetSpan) targetSpan.textContent = currentClientEmail;

                    loginEmailForm.style.display = 'none';
                    loginOtpForm.style.display = 'block';

                    // Clear OTP inputs for manual user entry (no autofill)
                    const otpInputs = loginOtpForm.querySelectorAll('.otp-fields input');
                    otpInputs.forEach((inp) => {
                        inp.value = '';
                    });
                    const verifyBtn = loginOtpForm.querySelector('.verify-otp-btn');
                    if (verifyBtn) verifyBtn.disabled = true;

                    const firstOtp = loginOtpForm.querySelector('input');
                    if (firstOtp) setTimeout(() => firstOtp.focus(), 100);
                } else {
                    let errMsg = data.message || 'Unable to send verification OTP. Please try again.';
                    if (data.errors) {
                        errMsg = Object.values(data.errors).flat().join('<br>');
                    }
                    if (loginErrorBox) {
                        loginErrorBox.innerHTML = errMsg;
                        loginErrorBox.style.display = 'block';
                    }
                }
            } catch (err) {
                if (loginErrorBox) {
                    loginErrorBox.textContent = 'Network error. Please try again.';
                    loginErrorBox.style.display = 'block';
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = 'Send OTP <span>&rarr;</span>';
                }
            }
        });

        if (changeEmailBtn) {
            changeEmailBtn.addEventListener('click', () => {
                if (loginErrorBox) loginErrorBox.style.display = 'none';
                loginOtpForm.style.display = 'none';
                loginEmailForm.style.display = 'block';
            });
        }

        const resendBtn = loginOtpForm.querySelector('.resend-otp');
        if (resendBtn) {
            resendBtn.addEventListener('click', async () => {
                if (!currentClientEmail) return;
                resendBtn.disabled = true;
                resendBtn.textContent = 'Resending...';
                if (loginErrorBox) loginErrorBox.style.display = 'none';

                try {
                    const csrfToken = loginOtpForm.querySelector('input[name="_token"]')?.value || '';
                    const response = await fetch(loginEmailForm.dataset.action || '/client-login/send-otp', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Accept': 'application/json',
                            'X-CSRF-TOKEN': csrfToken,
                            'X-Requested-With': 'XMLHttpRequest'
                        },
                        body: JSON.stringify({ email: currentClientEmail })
                    });
                    const data = await response.json();
                    if (response.ok && data.success) {
                        const infoBox = document.querySelector('.login-info-box');
                        if (infoBox) {
                            infoBox.textContent = 'A new 4-digit verification code has been dispatched to your email.';
                            infoBox.style.display = 'block';
                            setTimeout(() => { infoBox.style.display = 'none'; }, 5000);
                        }
                        const otpInputs = loginOtpForm.querySelectorAll('.otp-fields input');
                        otpInputs.forEach((i) => { i.value = ''; });
                        const firstOtp = loginOtpForm.querySelector('input');
                        if (firstOtp) firstOtp.focus();
                    } else {
                        if (loginErrorBox) {
                            loginErrorBox.textContent = data.message || 'Failed to resend OTP.';
                            loginErrorBox.style.display = 'block';
                        }
                    }
                } catch (err) {
                    if (loginErrorBox) {
                        loginErrorBox.textContent = 'Network error while resending OTP.';
                        loginErrorBox.style.display = 'block';
                    }
                } finally {
                    setTimeout(() => {
                        resendBtn.disabled = false;
                        resendBtn.textContent = 'Resend OTP';
                    }, 3000);
                }
            });
        }

        loginOtpForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const otpInputs = loginOtpForm.querySelectorAll('.otp-fields input');
            const otp = Array.from(otpInputs).map(i => i.value).join('');
            const verifyBtn = loginOtpForm.querySelector('.verify-otp-btn');

            if (loginErrorBox) loginErrorBox.style.display = 'none';
            if (verifyBtn) {
                verifyBtn.disabled = true;
                verifyBtn.textContent = 'Verifying...';
            }

            try {
                const csrfToken = loginOtpForm.querySelector('input[name="_token"]')?.value || '';
                const response = await fetch(loginOtpForm.dataset.action || '/client-login/verify-otp', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({
                        email: currentClientEmail,
                        otp: otp
                    })
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    if (data.token) {
                        try {
                            localStorage.setItem('client_token', data.token);
                            sessionStorage.setItem('client_token', data.token);
                        } catch (e) {}
                    }
                    loginOtpForm.style.display = 'none';
                    if (loginSuccessBox) loginSuccessBox.style.display = 'block';
                    setTimeout(() => {
                        window.location.href = data.redirect || '/client';
                    }, 1200);
                } else {
                    let errMsg = data.message || 'Verification failed. Please check the code.';
                    if (data.errors) {
                        errMsg = Object.values(data.errors).flat().join('<br>');
                    }
                    if (loginErrorBox) {
                        loginErrorBox.innerHTML = errMsg;
                        loginErrorBox.style.display = 'block';
                    }
                }
            } catch (err) {
                if (loginErrorBox) {
                    loginErrorBox.textContent = 'Network error during verification. Please try again.';
                    loginErrorBox.style.display = 'block';
                }
            } finally {
                if (verifyBtn) {
                    verifyBtn.disabled = false;
                    verifyBtn.innerHTML = 'Verify &amp; Login <span>&rarr;</span>';
                }
            }
        });
    }

    // Forgot Password form handlers
    const toggleForgotBtn = document.querySelector('#toggle-forgot-password-btn');
    const loginForgotForm = document.querySelector('#login-forgot-form');
    const forgotBackBtn = document.querySelector('.forgot-back-btn');
    const loginInfoBox = document.querySelector('.login-info-box');

    if (toggleForgotBtn && loginForgotForm && loginEmailForm) {
        toggleForgotBtn.addEventListener('click', () => {
            if (loginErrorBox) loginErrorBox.style.display = 'none';
            if (loginInfoBox) loginInfoBox.style.display = 'none';
            loginEmailForm.style.display = 'none';
            if (loginOtpForm) loginOtpForm.style.display = 'none';
            loginForgotForm.style.display = 'block';

            const emailInp = loginEmailForm.querySelector('input[type="email"]');
            const forgotEmailInp = loginForgotForm.querySelector('#forgot-email-input');
            if (emailInp && forgotEmailInp && emailInp.value) {
                forgotEmailInp.value = emailInp.value;
            }
        });

        if (forgotBackBtn) {
            forgotBackBtn.addEventListener('click', () => {
                if (loginErrorBox) loginErrorBox.style.display = 'none';
                if (loginInfoBox) loginInfoBox.style.display = 'none';
                loginForgotForm.style.display = 'none';
                loginEmailForm.style.display = 'block';
            });
        }

        loginForgotForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const emailInp = loginForgotForm.querySelector('#forgot-email-input');
            const submitBtn = loginForgotForm.querySelector('.form-submit');
            if (!emailInp || !emailInp.value) return;

            if (loginErrorBox) loginErrorBox.style.display = 'none';
            if (loginInfoBox) loginInfoBox.style.display = 'none';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Sending Link...';
            }

            try {
                const csrfToken = loginForgotForm.querySelector('input[name="_token"]')?.value || '';
                const response = await fetch(loginForgotForm.dataset.action || '/forgot-password', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest'
                    },
                    body: JSON.stringify({ email: emailInp.value })
                });

                const data = await response.json();
                if (response.ok && data.success) {
                    if (loginInfoBox) {
                        loginInfoBox.textContent = data.message || 'Password reset link sent to your email (valid for 5 minutes).';
                        loginInfoBox.style.display = 'block';
                    }
                    emailInp.value = '';
                } else {
                    let errMsg = data.message || 'Unable to process password reset request.';
                    if (data.errors) {
                        errMsg = Object.values(data.errors).flat().join('<br>');
                    }
                    if (loginErrorBox) {
                        loginErrorBox.innerHTML = errMsg;
                        loginErrorBox.style.display = 'block';
                    }
                }
            } catch (err) {
                if (loginErrorBox) {
                    loginErrorBox.textContent = 'Network error. Please try again.';
                    loginErrorBox.style.display = 'block';
                }
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = 'Send Reset Link <span>&rarr;</span>';
                }
            }
        });
    }

    // KYC form submission
    const kycForm = document.querySelector('.kyc-form');
    if (kycForm) {
        // If Digio redirected back into a popup window, notify opener and close popup
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('digio_step_done') || urlParams.has('digio_doc_id')) {
            if (window.opener && !window.opener.closed) {
                try {
                    window.opener.postMessage({ type: 'DIGIO_STEP_RETURN' }, window.location.origin);
                } catch {}
                window.close();
            } else {
                urlParams.delete('digio_step_done');
                const cleanUrl = window.location.pathname + (urlParams.toString() ? '?' + urlParams.toString() : '');
                window.history.replaceState({}, '', cleanUrl);
            }
        }

        let redirectTimerStarted = false;
        function startClientLoginRedirectCountdown() {
            if (redirectTimerStarted) return;
            redirectTimerStarted = true;
            let seconds = 5;
            const countdownEl = document.getElementById('kycRedirectCountdown');
            if (countdownEl) countdownEl.textContent = String(seconds);
            const timer = setInterval(() => {
                seconds -= 1;
                if (countdownEl) countdownEl.textContent = String(Math.max(0, seconds));
                if (seconds <= 0) {
                    clearInterval(timer);
                    window.location.href = '/client';
                }
            }, 1000);
        }

        const pendingState = window.__PENDING_DIGIO_KYC__;
        if (pendingState && pendingState.kyc_id) {
            const formView = document.querySelector('.kyc-form-view');
            const pendingView = document.querySelector('.kyc-digio-pending-view');
            const thankyouView = document.querySelector('.kyc-thankyou-view');

            const targetName = document.querySelector('#kyc-applicant-name');
            if (targetName) targetName.textContent = pendingState.applicantName || 'Valued Client';
            const digioName = document.querySelector('#digio-applicant-name');
            if (digioName) digioName.textContent = pendingState.applicantName || 'Valued Client';
            document.querySelectorAll('.kyc-ref-id-badge').forEach((el) => {
                if (pendingState.referenceId) el.textContent = pendingState.referenceId;
            });

            if (pendingState.verification_status === 'verified') {
                if (formView) formView.style.display = 'none';
                if (pendingView) pendingView.style.display = 'none';
                if (thankyouView) {
                    thankyouView.style.display = 'block';
                    startClientLoginRedirectCountdown();
                }
            } else if (pendingState.digio?.request_id && pendingView) {
                if (formView) formView.style.display = 'none';
                if (thankyouView) thankyouView.style.display = 'none';
                pendingView.style.display = 'block';

                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
                    || kycForm.querySelector('input[name="_token"]')?.value;
                const resumeHeaders = {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                };
                if (csrfToken) resumeHeaders['X-CSRF-TOKEN'] = csrfToken;

                runDigioVerificationFlow(pendingState, resumeHeaders, pendingView, thankyouView);
            }
        }

        const dobInput = kycForm.querySelector('input[name="dob"]');
        const dobAgeError = document.querySelector('#dob-age-error');

        function checkDobAge(showAlert = false) {
            if (!dobInput || !dobInput.value) return true;
            const dobVal = new Date(dobInput.value);
            if (isNaN(dobVal.getTime())) return true;

            const today = new Date();
            let age = today.getFullYear() - dobVal.getFullYear();
            const monthDiff = today.getMonth() - dobVal.getMonth();
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dobVal.getDate())) {
                age--;
            }

            const errorText = 'You must be at least 18 years old to complete KYC verification.';

            if (age < 18) {
                if (dobAgeError) {
                    dobAgeError.textContent = '⚠ ' + errorText;
                    dobAgeError.style.display = 'block';
                }
                dobInput.style.borderColor = '#ef4444';
                dobInput.setCustomValidity(errorText);
                if (showAlert) {
                    dobInput.focus();
                    dobInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                return false;
            } else {
                if (dobAgeError) {
                    dobAgeError.style.display = 'none';
                }
                dobInput.style.borderColor = '';
                dobInput.setCustomValidity('');
                return true;
            }
        }

        if (dobInput) {
            dobInput.addEventListener('change', () => checkDobAge(false));
            dobInput.addEventListener('input', () => checkDobAge(false));
        }

        function setKycDocError(docName, errorMsg) {
            const errEl = document.getElementById('err-' + docName);
            if (errEl) {
                errEl.textContent = errorMsg;
                errEl.style.display = 'block';
            }
            const inputEl = kycForm.querySelector(`input[name="${docName}"]`);
            const uploadBox = inputEl?.closest('.doc-upload-box');
            if (uploadBox) {
                uploadBox.style.borderColor = '#ef4444';
            }
        }

        function clearKycErrors() {
            document.querySelectorAll('.kyc-doc-err').forEach(el => {
                el.style.display = 'none';
                el.textContent = '';
            });
            document.querySelectorAll('.kyc-form .doc-upload-box').forEach(el => {
                if (!el.classList.contains('has-file')) el.style.borderColor = '';
            });
            const topErr = document.getElementById('kycTopError');
            if (topErr) {
                topErr.style.display = 'none';
                topErr.textContent = '';
            }
            const submitErr = document.getElementById('kycSubmitError');
            if (submitErr) {
                submitErr.style.display = 'none';
                const submitErrText = document.getElementById('kycSubmitErrorText');
                if (submitErrText) submitErrText.textContent = '';
            }
        }

        // Auto-clear doc errors when file selected
        kycForm.querySelectorAll('.doc-upload-box input[type="file"]').forEach(inp => {
            inp.addEventListener('change', () => {
                const errEl = document.getElementById('err-' + inp.name);
                if (errEl) errEl.style.display = 'none';
                const uploadBox = inp.closest('.doc-upload-box');
                if (uploadBox) uploadBox.style.borderColor = '';
            });
        });

        // Sanitize Name, PAN, and Aadhaar inputs on the public KYC form
        const nameRegex = /^[A-Za-z\s]+$/;
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
        const aadhaarRegex = /^\d{12}$/;

        ['fullName', 'fatherSpouseName', 'motherName'].forEach(fieldName => {
            const inp = kycForm.querySelector(`input[name="${fieldName}"]`);
            if (inp) {
                inp.addEventListener('input', () => {
                    const cleaned = inp.value.replace(/[^A-Za-z\s]/g, '');
                    if (inp.value !== cleaned) inp.value = cleaned;
                });
            }
        });

        const panInput = kycForm.querySelector('input[name="pan"]');
        if (panInput) {
            panInput.addEventListener('input', () => {
                const cleaned = panInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
                if (panInput.value !== cleaned) panInput.value = cleaned;
            });
        }

        const aadhaarInput = kycForm.querySelector('input[name="aadhaar"]');
        if (aadhaarInput) {
            aadhaarInput.addEventListener('input', () => {
                const cleaned = aadhaarInput.value.replace(/\D/g, '').slice(0, 12);
                if (aadhaarInput.value !== cleaned) aadhaarInput.value = cleaned;
            });
        }

        const mobileInput = kycForm.querySelector('input[name="mobile"]');
        if (mobileInput) {
            mobileInput.addEventListener('input', () => {
                const cleaned = mobileInput.value.replace(/\D/g, '').slice(0, 10);
                if (mobileInput.value !== cleaned) mobileInput.value = cleaned;
            });
        }

        kycForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearKycErrors();

            const showTopFieldError = (msg, inputEl) => {
                const topErr = document.getElementById('kycTopError');
                if (topErr) {
                    topErr.textContent = msg;
                    topErr.style.display = 'block';
                    topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                if (inputEl) inputEl.focus();
            };

            const fullNameInp = kycForm.querySelector('input[name="fullName"]');
            const fatherInp = kycForm.querySelector('input[name="fatherSpouseName"]');
            const motherInp = kycForm.querySelector('input[name="motherName"]');

            if (fullNameInp && (!fullNameInp.value.trim() || !nameRegex.test(fullNameInp.value.trim()))) {
                showTopFieldError('Full Legal Name must contain only letters and spaces (no special characters or numbers).', fullNameInp);
                return;
            }
            if (fatherInp && fatherInp.value.trim() && !nameRegex.test(fatherInp.value.trim())) {
                showTopFieldError("Father's / Spouse's Name must contain only letters and spaces (no special characters or numbers).", fatherInp);
                return;
            }
            if (motherInp && motherInp.value.trim() && !nameRegex.test(motherInp.value.trim())) {
                showTopFieldError("Mother's Name must contain only letters and spaces (no special characters or numbers).", motherInp);
                return;
            }

            if (panInput) {
                const panVal = panInput.value.trim().toUpperCase();
                panInput.value = panVal;
                if (!panRegex.test(panVal)) {
                    showTopFieldError('Please enter a valid 10-character PAN number (e.g. ABCDE1234F).', panInput);
                    return;
                }
            }

            if (aadhaarInput) {
                const aadhaarVal = aadhaarInput.value.replace(/\D/g, '');
                aadhaarInput.value = aadhaarVal;
                if (!aadhaarRegex.test(aadhaarVal)) {
                    showTopFieldError('Please enter a valid 12-digit Aadhaar card number.', aadhaarInput);
                    return;
                }
            }

            if (mobileInput) {
                const mobileVal = mobileInput.value.replace(/\D/g, '');
                mobileInput.value = mobileVal;
                if (!/^\d{10}$/.test(mobileVal)) {
                    showTopFieldError('Please enter a valid 10-digit mobile number.', mobileInput);
                    return;
                }
            }

            if (!checkDobAge(false)) {
                if (dobInput) dobInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                return;
            }

            const aadhaarFront = kycForm.querySelector('input[name="aadhaarFront"]');
            const aadhaarBack = kycForm.querySelector('input[name="aadhaarBack"]');
            const panFront = kycForm.querySelector('input[name="panDoc"]');
            const signatureInput = kycForm.querySelector('input[name="signature"]');

            let hasMissingDoc = false;
            let firstMissingBox = null;

            if (!aadhaarFront || !aadhaarFront.files || !aadhaarFront.files[0]) {
                setKycDocError('aadhaarFront', '⚠ Please upload Aadhaar Card Front Side.');
                hasMissingDoc = true;
                if (!firstMissingBox) firstMissingBox = aadhaarFront?.closest('.doc-upload-box');
            }
            if (!aadhaarBack || !aadhaarBack.files || !aadhaarBack.files[0]) {
                setKycDocError('aadhaarBack', '⚠ Please upload Aadhaar Card Back Side.');
                hasMissingDoc = true;
                if (!firstMissingBox) firstMissingBox = aadhaarBack?.closest('.doc-upload-box');
            }
            if (!panFront || !panFront.files || !panFront.files[0]) {
                setKycDocError('panDoc', '⚠ Please upload PAN Card Front Side.');
                hasMissingDoc = true;
                if (!firstMissingBox) firstMissingBox = panFront?.closest('.doc-upload-box');
            }
            if (signatureInput && (!signatureInput.files || !signatureInput.files[0])) {
                setKycDocError('signature', '⚠ Please upload Specimen Signature for MITC Agreement.');
                hasMissingDoc = true;
                if (!firstMissingBox) firstMissingBox = signatureInput?.closest('.doc-upload-box');
            }

            if (hasMissingDoc) {
                if (firstMissingBox) {
                    firstMissingBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
                return;
            }

            const formContainer = document.querySelector('.kyc-form-view');
            const thankyouContainer = document.querySelector('.kyc-thankyou-view');
            const submitBtn = kycForm.querySelector('.kyc-submit-btn');

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<span class="kyc-submit-spinner" aria-hidden="true"></span>';
            }

            try {
                const formData = new FormData(kycForm);
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
                    || kycForm.querySelector('input[name="_token"]')?.value;

                const headers = {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                };
                if (csrfToken) {
                    headers['X-CSRF-TOKEN'] = csrfToken;
                }

                const kycSubmitUrl = kycForm.getAttribute('action') || '/kyc';
                let response = await fetch(kycSubmitUrl, {
                    method: 'POST',
                    body: formData,
                    headers: headers,
                    credentials: 'same-origin'
                });

                if (response.status === 419) {
                    try {
                        const csrfRes = await fetch('/api/client/csrf', {
                            headers: { 'Accept': 'application/json' },
                            credentials: 'same-origin'
                        });
                        if (csrfRes.ok) {
                            const csrfData = await csrfRes.json();
                            const freshToken = csrfData?.data?.token;
                            if (freshToken) {
                                const metaCsrf = document.querySelector('meta[name="csrf-token"]');
                                if (metaCsrf) metaCsrf.setAttribute('content', freshToken);
                                const tokenInput = kycForm.querySelector('input[name="_token"]');
                                if (tokenInput) tokenInput.value = freshToken;

                                formData.set('_token', freshToken);
                                headers['X-CSRF-TOKEN'] = freshToken;

                                response = await fetch(kycSubmitUrl, {
                                    method: 'POST',
                                    body: formData,
                                    headers: headers,
                                    credentials: 'same-origin'
                                });
                            }
                        }
                    } catch (refreshErr) {
                        // If token refresh fails, proceed to 419 notice below
                    }
                }

                if (response.status === 419) {
                    const topErr = document.getElementById('kycTopError');
                    if (topErr) {
                        topErr.textContent = 'Your security session has expired. Please try clicking "Submit KYC" again.';
                        topErr.style.display = 'block';
                        topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = '<span>Start KYC Verification &rarr;</span>';
                    }
                    return;
                }

                let data = null;
                try {
                    data = await response.json();
                } catch (e) {
                    data = null;
                }

                if (response.ok && data && data.success) {
                    if (data.digio && data.digio.workflow_url) {
                        window.location.href = data.digio.workflow_url;
                        return;
                    }

                    const targetName = document.querySelector('#kyc-applicant-name');
                    if (targetName) targetName.textContent = data.applicantName || 'Valued Client';

                    const digioName = document.querySelector('#digio-applicant-name');
                    if (digioName) digioName.textContent = data.applicantName || 'Valued Client';

                    const pendingRefBadge = document.querySelector('#digio-pending-ref-id');
                    if (pendingRefBadge && data.referenceId) pendingRefBadge.textContent = data.referenceId;

                    document.querySelectorAll('.kyc-ref-id-badge').forEach((el) => {
                        if (data.referenceId) el.textContent = data.referenceId;
                    });

                    const pendingContainer = document.querySelector('.kyc-digio-pending-view');

                    if (data.digio && data.digio.request_id && pendingContainer) {
                        if (formContainer) formContainer.style.display = 'none';
                        if (thankyouContainer) thankyouContainer.style.display = 'none';
                        pendingContainer.style.display = 'block';
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        runDigioVerificationFlow(data, headers, pendingContainer, thankyouContainer);
                    } else if (data.digio_enabled) {
                        const topErr = document.getElementById('kycTopError');
                        if (topErr) {
                            topErr.textContent = data.digio_error || 'Unable to start Digio verification. Please try again.';
                            topErr.style.display = 'block';
                            topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                        if (submitBtn) {
                            submitBtn.disabled = false;
                            submitBtn.innerHTML = '<span>Start KYC Verification &rarr;</span>';
                        }
                    } else if (formContainer && thankyouContainer) {
                        formContainer.style.display = 'none';
                        thankyouContainer.style.display = 'block';
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        startClientLoginRedirectCountdown();
                    }
                } else {
                    let alreadySubmittedMsg = data?.errors?.already_submitted?.[0]
                        || (data?.errors?.email && typeof data.errors.email[0] === 'string' && data.errors.email[0].includes('already') ? data.errors.email[0] : null)
                        || (data?.errors?.phone && typeof data.errors.phone[0] === 'string' && data.errors.phone[0].includes('already') ? data.errors.phone[0] : null)
                        || (data?.errors?.mobile && typeof data.errors.mobile[0] === 'string' && data.errors.mobile[0].includes('already') ? data.errors.mobile[0] : null)
                        || (data?.message && data.message.includes('already') ? data.message : null);

                    const submitErr = document.getElementById('kycSubmitError');
                    const submitErrText = document.getElementById('kycSubmitErrorText');
                    if (alreadySubmittedMsg && submitErr && submitErrText) {
                        submitErrText.textContent = typeof alreadySubmittedMsg === 'string' ? alreadySubmittedMsg : alreadySubmittedMsg[0];
                        submitErr.style.display = 'block';
                        submitErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    } else {
                        const topErr = document.getElementById('kycTopError');
                        let errMsg = (data && data.message) || 'KYC verification submission failed. Please verify the required fields.';
                        if (data && data.errors) {
                            errMsg = Object.values(data.errors).flat().join(' | ');
                        }
                        if (topErr) {
                            topErr.textContent = errMsg;
                            topErr.style.display = 'block';
                            topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.innerHTML = '<span>Start KYC Verification &rarr;</span>';
                    }
                }
            } catch (err) {
                const topErr = document.getElementById('kycTopError');
                if (topErr) {
                    topErr.textContent = 'Connection error. Please check your internet connection and try submitting again.';
                    topErr.style.display = 'block';
                    topErr.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }
            } finally {
                if (submitBtn && (!formContainer || formContainer.style.display !== 'none')) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = '<span>Start KYC Verification &rarr;</span>';
                }
            }
        });
    }
}

function setDigioStepBadge(el, label, state) {
    if (!el) return;
    el.textContent = label;
    if (state === 'done') {
        el.style.background = 'rgba(34, 197, 94, 0.2)';
        el.style.color = '#86efac';
    } else if (state === 'active') {
        el.style.background = 'rgba(56, 189, 248, 0.22)';
        el.style.color = '#7dd3fc';
    } else if (state === 'failed') {
        el.style.background = 'rgba(239, 68, 68, 0.2)';
        el.style.color = '#fca5a5';
    }
}

function launchDigioGateway({ environment, requestId, identifier, token, fallbackUrl, checkDone }) {
    return new Promise((resolve) => {
        let settled = false;
        let pollTimer = null;

        const finish = (res) => {
            if (settled) return;
            settled = true;
            if (pollTimer) clearInterval(pollTimer);
            window.removeEventListener('message', onPopupMessage);
            resolve(res || {});
        };

        const onPopupMessage = async (event) => {
            if (event?.data?.type === 'DIGIO_STEP_RETURN') {
                if (typeof checkDone === 'function') await checkDone();
                finish({ returnedFromPopup: true });
            }
        };
        window.addEventListener('message', onPopupMessage);

        if (typeof window.Digio === 'function' && requestId && identifier) {
            try {
                const digio = new window.Digio({
                    environment: environment === 'production' ? 'production' : 'sandbox',
                    callback: function (response) {
                        finish(response || {});
                    },
                    is_iframe: true,
                });
                digio.init();
                digio.submit(requestId, identifier, token || '');

                if (typeof checkDone === 'function') {
                    pollTimer = setInterval(async () => {
                        if (await checkDone()) {
                            finish({ completedViaPoll: true });
                        }
                    }, 3000);
                }
                return;
            } catch (e) {
                // Fall back to popup URL below
            }
        }

        if (fallbackUrl) {
            const popup = window.open(fallbackUrl, 'digio_gateway_popup', 'width=540,height=740,scrollbars=yes,resizable=yes');
            pollTimer = setInterval(async () => {
                if (typeof checkDone === 'function' && (await checkDone())) {
                    if (popup && !popup.closed) popup.close();
                    finish({ completedViaPoll: true });
                    return;
                }
                if (!popup || popup.closed) {
                    finish({ popupClosed: true });
                }
            }, 2500);
            return;
        }

        finish({ missingUrl: true });
    });
}

function captureCameraVideoVerification(kycId, headers) {
    return new Promise(async (resolve) => {
        const box = document.getElementById('camera-video-box');
        const preview = document.getElementById('camera-preview');
        const startBtn = document.getElementById('camera-start-btn');
        const uploadLabel = document.getElementById('camera-upload-label');
        const fileInput = document.getElementById('camera-file-input');
        const countdownEl = document.getElementById('camera-countdown');
        const statusText = document.getElementById('camera-status-text');

        if (!box || !preview || !startBtn) {
            resolve(false);
            return;
        }

        box.style.display = 'block';
        let stream = null;
        let settled = false;

        const stopStream = () => {
            if (stream) {
                stream.getTracks().forEach((t) => t.stop());
                stream = null;
            }
            preview.srcObject = null;
        };

        const finish = (ok) => {
            if (settled) return;
            settled = true;
            stopStream();
            if (ok) box.style.display = 'none';
            resolve(ok);
        };

        const uploadBlob = async (blob, filename) => {
            if (countdownEl) {
                countdownEl.style.display = 'block';
                countdownEl.textContent = 'Uploading video...';
            }
            const fd = new FormData();
            fd.append('kyc_id', kycId || '');
            fd.append('video', blob, filename);

            try {
                const uploadHeaders = { ...headers };
                delete uploadHeaders['Content-Type'];
                const res = await fetch('/kyc/digio/video/upload', {
                    method: 'POST',
                    headers: uploadHeaders,
                    credentials: 'same-origin',
                    body: fd,
                });
                if (res.ok) {
                    finish(true);
                    return true;
                }
            } catch {
                // Fall through to retry message
            }
            if (statusText) statusText.textContent = 'Upload failed. Please try recording or uploading your video again.';
            startBtn.disabled = false;
            return false;
        };

        const initCamera = async () => {
            if (!navigator.mediaDevices?.getUserMedia) {
                if (statusText) {
                    statusText.style.color = '#fca5a5';
                    statusText.textContent = 'Live camera requires HTTPS or localhost. Please click "Upload Selfie Video" below.';
                }
                if (uploadLabel) {
                    uploadLabel.style.display = 'inline-block';
                    uploadLabel.style.borderColor = '#38bdf8';
                    uploadLabel.style.color = '#7dd3fc';
                }
                return false;
            }
            try {
                stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
                preview.srcObject = stream;
                if (statusText) {
                    statusText.style.color = '#94a3b8';
                    statusText.textContent = 'Look into your camera and click "Record 5s Video" to verify your live presence.';
                }
                return true;
            } catch (err) {
                const reason = err?.name || 'PermissionDenied';
                if (statusText) {
                    statusText.style.color = '#fca5a5';
                    statusText.textContent = reason === 'NotFoundError'
                        ? 'No camera device found on this computer. Please click "Upload Selfie Video" below (or open on a phone/laptop with a camera).'
                        : `Camera blocked (${reason}). Click the (i) icon in Chrome's address bar to Allow Camera (or use http://localhost:8000), OR click "Upload Selfie Video".`;
                }
                if (uploadLabel) {
                    uploadLabel.style.display = 'inline-block';
                    uploadLabel.style.borderColor = '#38bdf8';
                    uploadLabel.style.color = '#7dd3fc';
                }
                return false;
            }
        };

        if (fileInput) {
            fileInput.onchange = async () => {
                const file = fileInput.files?.[0];
                if (file) {
                    startBtn.disabled = true;
                    await uploadBlob(file, file.name || 'video_verification.webm');
                }
            };
        }

        await initCamera();

        startBtn.disabled = false;
        startBtn.textContent = 'Record 5s Video →';
        startBtn.onclick = async () => {
            if (!stream) {
                const ok = await initCamera();
                if (!ok) return;
            }

            startBtn.disabled = true;
            const chunks = [];
            let recorder;
            try {
                recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
            } catch {
                recorder = new MediaRecorder(stream);
            }

            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = async () => {
                const blob = new Blob(chunks, { type: recorder.mimeType || 'video/webm' });
                await uploadBlob(blob, 'video_verification.webm');
            };

            recorder.start();
            let remaining = 5;
            if (countdownEl) {
                countdownEl.style.display = 'block';
                countdownEl.textContent = `Recording live video... ${remaining}s`;
            }
            const timer = setInterval(() => {
                remaining -= 1;
                if (remaining > 0) {
                    if (countdownEl) countdownEl.textContent = `Recording live video... ${remaining}s`;
                } else {
                    clearInterval(timer);
                    if (recorder.state !== 'inactive') recorder.stop();
                }
            }, 1000);
        };
    });
}

async function runDigioVerificationFlow(submitData, headers, pendingContainer, thankyouContainer) {
    const stepKyc = document.getElementById('digio-step-kyc');
    const stepVideo = document.getElementById('digio-step-video');
    const stepEsign = document.getElementById('digio-step-esign');
    const resumeWrap = document.getElementById('digio-resume-wrap');
    const resumeBtn = document.getElementById('digio-resume-btn');
    const flowError = document.getElementById('digio-flow-error');
    const overallBadge = document.getElementById('kyc-overall-status-badge');

    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const showFlowError = (msg) => {
        if (!flowError) return;
        if (msg) {
            flowError.textContent = msg;
            flowError.style.display = 'block';
        } else {
            flowError.textContent = '';
            flowError.style.display = 'none';
        }
    };

    const syncStatus = async () => {
        try {
            const res = await fetch(`/kyc/digio/status?sync=1&kyc_id=${encodeURIComponent(submitData.kyc_id || '')}`, {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            if (!res.ok) return null;
            const json = await res.json();
            const d = json?.data;
            if (!d) return null;
            if (d.digio_status === 'completed') setDigioStepBadge(stepKyc, '1. DigiLocker KYC: Verified ✓', 'done');
            if (d.digio_video_status === 'completed') setDigioStepBadge(stepVideo, '2. Video Verification: Verified ✓', 'done');
            if (d.digio_esign_status === 'signed') setDigioStepBadge(stepEsign, '3. Aadhaar eSign: Signed ✓', 'done');
            if (d.verification_status === 'verified') {
                if (overallBadge) overallBadge.textContent = '🟢 KYC, Video & eSign Verified';
                if (pendingContainer) pendingContainer.style.display = 'none';
                if (thankyouContainer) {
                    thankyouContainer.style.display = 'block';
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }
            }
            return d;
        } catch {
            return null;
        }
    };

    const executeSteps = async () => {
        if (resumeWrap) resumeWrap.style.display = 'none';
        showFlowError('');
        let current = await syncStatus();
        if (current?.verification_status === 'verified') return;

        // Step 1: DigiLocker KYC
        if (current?.digio_status !== 'completed') {
            const digio = submitData.digio;
            setDigioStepBadge(stepKyc, '1. DigiLocker KYC: In Progress...', 'active');

            const kycRes = await launchDigioGateway({
                environment: digio.environment,
                requestId: digio.request_id,
                identifier: digio.customer_identifier,
                token: digio.access_token,
                fallbackUrl: digio.workflow_url,
                checkDone: async () => (await syncStatus())?.digio_status === 'completed',
            });

            current = await syncStatus();
            if (kycRes?.error_code || current?.digio_status !== 'completed') {
                setDigioStepBadge(stepKyc, '1. DigiLocker KYC: Incomplete', 'failed');
                showFlowError(kycRes?.message || 'DigiLocker KYC was not completed. Please click Continue to finish.');
                if (resumeWrap) resumeWrap.style.display = 'block';
                return;
            }
            await sleep(600);
        }

        // Step 2: Video Verification
        if (current?.digio_video_status !== 'completed') {
            setDigioStepBadge(stepVideo, '2. Video Verification: In Progress...', 'active');
            let videoLaunchedViaDigio = false;
            if (submitData.video_template_configured) {
                try {
                    const vRes = await fetch('/kyc/digio/video/initiate', {
                        method: 'POST',
                        headers: { ...headers, 'Content-Type': 'application/json' },
                        credentials: 'same-origin',
                        body: JSON.stringify({ kyc_id: submitData.kyc_id }),
                    });
                    const vJson = await vRes.json();
                    const v = vJson?.data?.video;
                    if (vRes.ok && v?.request_id) {
                        videoLaunchedViaDigio = true;
                        await launchDigioGateway({
                            environment: v.environment,
                            requestId: v.request_id,
                            identifier: v.customer_identifier,
                            token: v.access_token,
                            fallbackUrl: v.workflow_url,
                            checkDone: async () => (await syncStatus())?.digio_video_status === 'completed',
                        });
                    }
                } catch {
                    // Fall back to camera video capture below
                }
            }

            if (!videoLaunchedViaDigio) {
                await captureCameraVideoVerification(submitData.kyc_id, headers);
            }

            current = await syncStatus();
            if (current?.digio_video_status !== 'completed') {
                setDigioStepBadge(stepVideo, '2. Video Verification: Incomplete', 'failed');
                showFlowError('Video Verification is not completed yet. Please complete it to continue.');
                if (resumeWrap) resumeWrap.style.display = 'block';
                return;
            }
            await sleep(600);
        }

        // Step 3: Aadhaar eSign via Digio
        if (current?.digio_esign_status !== 'signed') {
            setDigioStepBadge(stepEsign, '3. Aadhaar eSign: Preparing PDF...', 'active');
            try {
                const eRes = await fetch('/kyc/digio/esign/initiate', {
                    method: 'POST',
                    headers: { ...headers, 'Content-Type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({ kyc_id: submitData.kyc_id }),
                });
                const eJson = await eRes.json();
                const esign = eJson?.data?.esign;
                if (eRes.ok && esign?.document_id) {
                    setDigioStepBadge(stepEsign, '3. Aadhaar eSign: Awaiting Sign...', 'active');
                    await launchDigioGateway({
                        environment: esign.environment,
                        requestId: esign.document_id,
                        identifier: esign.customer_identifier,
                        token: esign.access_token,
                        fallbackUrl: esign.signing_url,
                        checkDone: async () => (await syncStatus())?.digio_esign_status === 'signed',
                    });
                } else {
                    showFlowError(eJson?.message || 'Unable to prepare Aadhaar eSign document.');
                }
            } catch {
                showFlowError('Network error while starting Aadhaar eSign. Please try again.');
            }

            current = await syncStatus();
            if (current?.digio_esign_status !== 'signed') {
                setDigioStepBadge(stepEsign, '3. Aadhaar eSign: Incomplete', 'failed');
                if (resumeWrap) resumeWrap.style.display = 'block';
                return;
            }
        }
    };

    if (resumeBtn) {
        resumeBtn.onclick = () => executeSteps();
    }

    await executeSteps();
}
