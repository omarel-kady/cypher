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

function ensureRecaptcha(containerOrId) {
    let container = containerOrId;
    if (typeof containerOrId === 'string') {
        container = document.getElementById(containerOrId);
    }
    if (!container) throw new Error(`reCAPTCHA container not found`);

    // If already initialized for this container, reuse it
    if (_recaptchaVerifier && _recaptchaContainerId === container.id) {
        if (container.querySelector('div')) {
            return _recaptchaVerifier;
        }
    }

    destroyRecaptcha();
    
    // Crucial: Clear all children before creating new one
    while (container.firstChild) {
        container.removeChild(container.firstChild);
    }

    _recaptchaVerifier = new RecaptchaVerifier(firebaseAuth, container, { size: 'invisible' });
    _recaptchaContainerId = container.id;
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
