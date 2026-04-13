import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';

const firebaseConfig = {
    apiKey: "AIzaSyBEW2ve0sCrrEyxxZfeFcYkr1kcuKhelbM",
    authDomain: "cypher-37157.firebaseapp.com",
    projectId: "cypher-37157",
    storageBucket: "cypher-37157.firebasestorage.app",
    messagingSenderId: "869649813675",
    appId: "1:869649813675:web:16f8d68a885c4d7a81a7ee",
};

const app = initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);
