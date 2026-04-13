import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { firebaseAuth } from './firebase';

let _confirmationResult = null;
let _recaptchaVerifier = null;
let _recaptchaContainerId = null;

export function destroyRecaptcha() {
    if (_recaptchaVerifier) {
        try { _recaptchaVerifier.clear(); } catch (_) {}
        _recaptchaVerifier = null;
        _recaptchaContainerId = null;
    }
}

function ensureRecaptcha(containerId) {
    // Reuse existing verifier if same container and still valid
    if (_recaptchaVerifier && _recaptchaContainerId === containerId) {
        return _recaptchaVerifier;
    }
    destroyRecaptcha();

    const container = document.getElementById(containerId);
    if (!container) throw new Error(`reCAPTCHA container #${containerId} not found`);
    container.innerHTML = '';

    _recaptchaVerifier = new RecaptchaVerifier(firebaseAuth, container, { size: 'invisible' });
    _recaptchaContainerId = containerId;
    return _recaptchaVerifier;
}

export function formatPhoneNumber(phone) {
    if (phone.startsWith('+')) return phone;
    return `+${phone.replace(/\D/g, '')}`;
}

export async function sendPhoneOTP(phoneNumber, containerId = 'recaptcha-container') {
    const formatted = formatPhoneNumber(phoneNumber);
    const verifier = ensureRecaptcha(containerId);
    _confirmationResult = await signInWithPhoneNumber(firebaseAuth, formatted, verifier);
    return _confirmationResult;
}

export async function confirmPhoneOTP(otp) {
    if (!_confirmationResult) throw new Error('No pending verification. Send code first.');
    const credential = await _confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken();
    _confirmationResult = null;
    destroyRecaptcha();
    return idToken;
}
