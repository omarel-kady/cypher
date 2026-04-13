import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { firebaseAuth } from './firebase';

let _confirmationResult = null;
let _recaptchaVerifier = null;

function clearRecaptcha() {
    if (_recaptchaVerifier) {
        try { _recaptchaVerifier.clear(); } catch (_) {}
        _recaptchaVerifier = null;
    }
}

function getOrCreateRecaptcha(containerId) {
    const container = document.getElementById(containerId);
    if (!container) throw new Error(`reCAPTCHA container #${containerId} not found`);

    // Clear previous instance first
    clearRecaptcha();
    // Wipe inner HTML to allow fresh render
    container.innerHTML = '';

    _recaptchaVerifier = new RecaptchaVerifier(firebaseAuth, container, { size: 'invisible' });
    return _recaptchaVerifier;
}

export function formatPhoneNumber(phone) {
    // Already has + prefix — return as-is
    if (phone.startsWith('+')) return phone;
    // Strip non-digits and prepend +
    const digits = phone.replace(/\D/g, '');
    return `+${digits}`;
}

export async function sendPhoneOTP(phoneNumber, containerId = 'recaptcha-container') {
    const formatted = formatPhoneNumber(phoneNumber);
    const verifier = getOrCreateRecaptcha(containerId);
    _confirmationResult = await signInWithPhoneNumber(firebaseAuth, formatted, verifier);
    return _confirmationResult;
}

export async function confirmPhoneOTP(otp) {
    if (!_confirmationResult) throw new Error('No pending verification. Send code first.');
    const credential = await _confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken();
    _confirmationResult = null;
    return idToken;
}
