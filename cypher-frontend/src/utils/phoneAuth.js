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

export async function sendPhoneOTP(phoneNumber, containerId = 'recaptcha-container') {
    clearRecaptcha();
    _recaptchaVerifier = new RecaptchaVerifier(firebaseAuth, containerId, { size: 'invisible' });
    _confirmationResult = await signInWithPhoneNumber(firebaseAuth, phoneNumber, _recaptchaVerifier);
    return _confirmationResult;
}

export async function confirmPhoneOTP(otp) {
    if (!_confirmationResult) throw new Error('No pending verification. Send code first.');
    const credential = await _confirmationResult.confirm(otp);
    const idToken = await credential.user.getIdToken();
    clearRecaptcha();
    return idToken;
}
