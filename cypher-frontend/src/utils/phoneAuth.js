import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import { firebaseAuth } from './firebase';

let _confirmationResult = null;
let _recaptchaVerifier = null;
let _recaptchaContainer = null;

export function destroyRecaptcha() {
    if (_recaptchaVerifier) {
        try { _recaptchaVerifier.clear(); } catch (_) {}
        _recaptchaVerifier = null;
    }
    if (_recaptchaContainer && _recaptchaContainer.parentNode) {
        _recaptchaContainer.parentNode.removeChild(_recaptchaContainer);
        _recaptchaContainer = null;
    }
}

function createFreshVerifier() {
    // Always destroy any existing verifier first
    destroyRecaptcha();

    // Create a completely new DOM element and append directly to body
    // This completely bypasses any React rendering issues
    const container = document.createElement('div');
    container.id = `recaptcha-container-${Date.now()}`;
    container.style.display = 'none';
    document.body.appendChild(container);
    _recaptchaContainer = container;

    _recaptchaVerifier = new RecaptchaVerifier(firebaseAuth, container, {
        size: 'invisible',
        callback: () => {},
        'expired-callback': () => { destroyRecaptcha(); },
    });

    return _recaptchaVerifier;
}

export function formatPhoneNumber(phone) {
    const trimmed = phone.trim();
    if (trimmed.startsWith('+')) return trimmed;
    return `+${trimmed.replace(/\D/g, '')}`;
}

export async function sendPhoneOTP(phoneNumber) {
    const formatted = formatPhoneNumber(phoneNumber);
    const verifier = createFreshVerifier();
    try {
        // Explicitly render the reCAPTCHA before use — required in Firebase v10+
        // to ensure the token is initialized before signInWithPhoneNumber is called.
        await verifier.render();
        _confirmationResult = await signInWithPhoneNumber(firebaseAuth, formatted, verifier);
        return _confirmationResult;
    } catch (err) {
        destroyRecaptcha();
        throw err;
    }
}

export async function confirmPhoneOTP(otp) {
    if (!_confirmationResult) throw new Error('No pending verification. Send code first.');
    const credential = await _confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken();
    _confirmationResult = null;
    destroyRecaptcha();
    return idToken;
}
