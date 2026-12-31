import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { getFirebaseServices, resolveInitialAuthToken } from './client';

export function subscribeToAuth(
  callback: (user: User | null) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(services.auth, callback);
}

/**
 * Automatically establishes an auth session when Firebase is configured:
 * 1) Uses existing persisted session if present
 * 2) Otherwise tries custom token (__initial_auth_token)
 * 3) Otherwise falls back to anonymous auth for instant preview
 */
export async function ensureInitialAuthSession(): Promise<User | null> {
  const services = getFirebaseServices();
  if (!services) return null;

  if (services.auth.currentUser) {
    return services.auth.currentUser;
  }

  const customToken = resolveInitialAuthToken();
  if (customToken) {
    try {
      const cred = await signInWithCustomToken(services.auth, customToken);
      return cred.user;
    } catch {
      // Fall back to anonymous auth if the custom token is expired/invalid
    }
  }

  const cred = await signInAnonymously(services.auth);
  return cred.user;
}

export async function signInWithGooglePopup(): Promise<User> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* to .env.local.');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(services.auth, provider);
  return cred.user;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* to .env.local.');
  }
  const cred = await signInWithEmailAndPassword(services.auth, email, password);
  return cred.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<User> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* to .env.local.');
  }
  const cred = await createUserWithEmailAndPassword(
    services.auth,
    email,
    password
  );
  if (displayName?.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  return cred.user;
}

export async function signInGuestAnonymously(): Promise<User> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Firebase is not configured.');
  }
  const cred = await signInAnonymously(services.auth);
  return cred.user;
}

export async function signOutFirebase(): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}

export function formatAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/popup-closed-by-user':
      return 'Google Sign-In popup was closed.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider is not enabled in your Firebase console yet.';
    default:
      return error instanceof Error
        ? error.message.replace(/^Firebase:\s*/i, '')
        : 'Authentication failed. Please try again.';
  }
}
