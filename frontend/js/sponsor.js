'use strict';

(function initSponsorPage() {
    const apiBase = (window.XPLOITX_CONFIG && window.XPLOITX_CONFIG.API_BASE_URL)
        ? String(window.XPLOITX_CONFIG.API_BASE_URL).replace(/\/+$/, '')
        : '';

    const form = document.getElementById('sponsor-inquiry-form');
    if (!form) return;

    const captchaPromptEl = document.getElementById('sponsor-captcha-prompt');
    const captchaTokenEl = document.getElementById('sponsor-captcha-token');
    const captchaAnswerEl = document.getElementById('sponsor-captcha-answer');
    const captchaRefreshBtn = document.getElementById('sponsor-captcha-refresh');
    const submitBtn = document.getElementById('sponsor-submit-btn');
    const globalErrEl = document.getElementById('sponsor-form-error');
    const successBoxEl = document.getElementById('sponsor-success-box');
    const successIdEl = document.getElementById('sponsor-success-id');

    const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const URL_RX = /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/.*)?$/i;
    const PHONE_RX = /^\d{10}$/;

    function setFieldError(fieldId, msg) {
        const input = document.getElementById(fieldId);
        const errEl = document.querySelector(`[data-error-for="${fieldId}"]`);
        if (input) {
            if (msg) {
                input.setAttribute('aria-invalid', 'true');
                input.classList.add('border-red-500', 'ring-1', 'ring-red-200');
            } else {
                input.removeAttribute('aria-invalid');
                input.classList.remove('border-red-500', 'ring-1', 'ring-red-200');
            }
        }
        if (errEl) {
            if (msg) {
                errEl.textContent = msg;
                errEl.classList.remove('hidden');
            } else {
                errEl.textContent = '';
                errEl.classList.add('hidden');
            }
        }
    }

    function clearAllErrors() {
        form.querySelectorAll('[data-error-for]').forEach((el) => {
            const fid = el.getAttribute('data-error-for');
            setFieldError(fid, '');
        });
        if (globalErrEl) {
            globalErrEl.textContent = '';
            globalErrEl.classList.add('hidden');
        }
    }

    function showGlobalError(msg) {
        if (!globalErrEl) return;
        globalErrEl.textContent = msg;
        globalErrEl.classList.remove('hidden');
    }

    async function loadCaptcha() {
        if (captchaPromptEl) captchaPromptEl.textContent = 'Loading security challenge...';
        try {
            const res = await fetch(`${apiBase}/api/auth/captcha-challenge`);
            const data = await res.json();
            if (!res.ok || !data.token) {
                if (captchaPromptEl) captchaPromptEl.textContent = 'Unable to load challenge. Click refresh.';
                return;
            }
            if (captchaTokenEl) captchaTokenEl.value = data.token;
            if (captchaPromptEl) captchaPromptEl.textContent = data.question;
            if (captchaAnswerEl) captchaAnswerEl.value = '';
            updateSubmitButtonState();
        } catch {
            if (captchaPromptEl) captchaPromptEl.textContent = 'Connection error. Click refresh to retry.';
            updateSubmitButtonState();
        }
    }

    function validateField(fieldId, { silent = false } = {}) {
        const el = document.getElementById(fieldId);
        if (!el) return true;
        const val = String(el.value || '').trim();
        let errorMsg = '';

        switch (fieldId) {
            case 'sponsor-company':
                if (val.length < 2 || val.length > 120) {
                    errorMsg = 'Please enter a valid company or organization name (2–120 characters).';
                }
                break;
            case 'sponsor-website':
                if (val && !URL_RX.test(val)) {
                    errorMsg = 'Website must be a valid URL starting with http:// or https://.';
                }
                break;
            case 'sponsor-contact':
                if (val.length < 2 || val.length > 100 || !/^[a-zA-Z\s.'-]+$/.test(val)) {
                    errorMsg = 'Please enter a valid contact person name (letters, spaces, dots, hyphens).';
                }
                break;
            case 'sponsor-designation':
                if (val.length < 2 || val.length > 100) {
                    errorMsg = 'Please enter your designation or role.';
                }
                break;
            case 'sponsor-email':
                if (!EMAIL_RX.test(val)) {
                    errorMsg = 'Please enter a valid official email address.';
                }
                break;
            case 'sponsor-phone': {
                if (!PHONE_RX.test(val)) {
                    errorMsg = 'Please enter a valid 10-digit phone / WhatsApp number.';
                }
                break;
            }
            case 'sponsor-industry':
                if (!val) {
                    errorMsg = 'Please select your industry or sector.';
                }
                break;
            case 'sponsor-tier':
                if (!val) {
                    errorMsg = 'Please select a preferred sponsorship tier.';
                }
                break;
            case 'sponsor-amount':
                if (val !== '' && (Number.isNaN(Number(val)) || Number(val) < 0)) {
                    errorMsg = 'Estimated sponsorship amount cannot be negative.';
                }
                break;
            case 'sponsor-location':
                if (val.length < 2 || val.length > 120) {
                    errorMsg = 'Please enter your city and country.';
                }
                break;
            case 'sponsor-notes':
                if (val.length > 1500) {
                    errorMsg = 'Notes cannot exceed 1500 characters.';
                }
                break;
            case 'sponsor-captcha-answer':
                if (!/^-?\d{1,4}$/.test(val)) {
                    errorMsg = 'Please enter the numeric answer to the security verification.';
                }
                break;
            case 'sponsor-consent':
                if (!el.checked) {
                    errorMsg = 'Please confirm that our sponsorship team may contact you.';
                }
                break;
            default:
                break;
        }

        if (errorMsg) {
            if (!silent) setFieldError(fieldId, errorMsg);
            return false;
        }
        setFieldError(fieldId, '');
        return true;
    }

    const fieldIds = [
        'sponsor-company',
        'sponsor-website',
        'sponsor-contact',
        'sponsor-designation',
        'sponsor-email',
        'sponsor-phone',
        'sponsor-industry',
        'sponsor-tier',
        'sponsor-amount',
        'sponsor-location',
        'sponsor-notes',
        'sponsor-captcha-answer',
        'sponsor-consent'
    ];

    const lockHintEl = document.getElementById('sponsor-lock-hint');

    function isFormReady() {
        if (!captchaTokenEl || !captchaTokenEl.value) return false;
        return fieldIds.every((fid) => validateField(fid, { silent: true }));
    }

    function updateSubmitButtonState() {
        if (!submitBtn) return;
        const ready = isFormReady();
        submitBtn.disabled = !ready;
        if (ready) {
            submitBtn.removeAttribute('aria-disabled');
            submitBtn.className = 'w-full sm:w-auto px-8 py-3.5 rounded-xl bg-xGreen hover:bg-xGreenDark text-slate-950 font-extrabold text-sm shadow-md transition inline-flex items-center justify-center gap-2 cursor-pointer';
            submitBtn.innerHTML = '<i class="fas fa-paper-plane" id="sponsor-submit-icon"></i><span id="sponsor-submit-label">SUBMIT SPONSORSHIP INQUIRY</span>';
            if (lockHintEl) {
                lockHintEl.textContent = 'All required fields verified — ready to submit.';
                lockHintEl.className = 'text-[11px] font-mono text-emerald-700 font-semibold';
            }
        } else {
            submitBtn.setAttribute('aria-disabled', 'true');
            submitBtn.className = 'w-full sm:w-auto px-8 py-3.5 rounded-xl bg-slate-200 text-slate-500 font-extrabold text-sm shadow-sm transition inline-flex items-center justify-center gap-2 cursor-not-allowed opacity-80';
            submitBtn.innerHTML = '<i class="fas fa-lock" id="sponsor-submit-icon"></i><span id="sponsor-submit-label">COMPLETE ALL REQUIRED FIELDS TO UNLOCK</span>';
            if (lockHintEl) {
                lockHintEl.textContent = 'Button unlocks automatically once all required details, security CAPTCHA, and consent are completed.';
                lockHintEl.className = 'text-[11px] font-mono text-slate-500';
            }
        }
    }

    fieldIds.forEach((fid) => {
        const el = document.getElementById(fid);
        if (!el) return;
        if (el.type === 'checkbox' || el.tagName === 'SELECT') {
            el.addEventListener('change', () => {
                validateField(fid);
                updateSubmitButtonState();
            });
        } else {
            el.addEventListener('blur', () => {
                validateField(fid);
                updateSubmitButtonState();
            });
            el.addEventListener('input', () => {
                if (fid === 'sponsor-phone') {
                    const digitsOnly = el.value.replace(/\D/g, '').slice(0, 10);
                    if (el.value !== digitsOnly) el.value = digitsOnly;
                }
                updateSubmitButtonState();
            });
        }
    });

    // Quick-select buttons on tier cards
    document.querySelectorAll('[data-select-tier]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const tier = btn.getAttribute('data-select-tier');
            const selectEl = document.getElementById('sponsor-tier');
            if (selectEl && tier) {
                selectEl.value = tier;
                setFieldError('sponsor-tier', '');
                updateSubmitButtonState();
            }
            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    if (captchaRefreshBtn) {
        captchaRefreshBtn.addEventListener('click', () => loadCaptcha());
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearAllErrors();

        let firstInvalidId = null;
        for (const fid of fieldIds) {
            if (!validateField(fid) && !firstInvalidId) {
                firstInvalidId = fid;
            }
        }
        if (firstInvalidId) {
            const target = document.getElementById(firstInvalidId);
            if (target) {
                target.focus();
                target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            showGlobalError('Please fix the highlighted fields before submitting.');
            return;
        }

        const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin mr-2"></i><span>SUBMITTING INQUIRY...</span>';
        }

        try {
            const payload = {
                companyName: document.getElementById('sponsor-company').value.trim(),
                website: document.getElementById('sponsor-website').value.trim(),
                contactPerson: document.getElementById('sponsor-contact').value.trim(),
                designation: document.getElementById('sponsor-designation').value.trim(),
                email: document.getElementById('sponsor-email').value.trim(),
                phone: document.getElementById('sponsor-phone').value.trim(),
                industryCategory: document.getElementById('sponsor-industry').value.trim(),
                sponsorshipTier: document.getElementById('sponsor-tier').value.trim(),
                estimatedAmount: Number(document.getElementById('sponsor-amount').value || 0),
                location: document.getElementById('sponsor-location').value.trim(),
                notes: document.getElementById('sponsor-notes').value.trim(),
                captchaToken: captchaTokenEl ? captchaTokenEl.value : '',
                captchaAnswer: captchaAnswerEl ? captchaAnswerEl.value.trim() : ''
            };

            const res = await fetch(`${apiBase}/api/sponsors/inquiry`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));

            if (!res.ok) {
                showGlobalError(data.error || 'Could not submit inquiry. Please verify your details.');
                await loadCaptcha();
                return;
            }

            form.classList.add('hidden');
            if (successBoxEl) {
                successBoxEl.classList.remove('hidden');
                if (successIdEl) successIdEl.textContent = data.inquiryId || 'SPN-INQ';
            }
        } catch {
            showGlobalError('Network error while submitting sponsorship inquiry. Please try again.');
        } finally {
            updateSubmitButtonState();
        }
    });

    loadCaptcha();
})();
