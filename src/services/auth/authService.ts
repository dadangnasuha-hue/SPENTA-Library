import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { isBootstrapAdminEmail } from '../../constants/library';
import type { UserInviteRecord, UserProfile, UserRole } from '../../types/library';
import { auth, db } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errorHandler';
import { emailToInviteId } from '../members/memberService';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle(): Promise<UserProfile> {
  const cred = await signInWithPopup(auth, googleProvider);
  return ensureUserProfile(cred.user);
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const inFlightProfiles = new Map<string, Promise<UserProfile>>();

export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const existingPromise = inFlightProfiles.get(firebaseUser.uid);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<UserProfile> => {
    const path = `users/${firebaseUser.uid}`;
    if (!firebaseUser.email || !firebaseUser.emailVerified) {
      throw new Error(
        'Email akun Google belum terverifikasi. Gunakan akun Google aktif dengan email terverifikasi.'
      );
    }

    // Ensure the Firebase Auth ID token is ready for Firestore security rules
    await firebaseUser.getIdToken();

    const ref = doc(db, 'users', firebaseUser.uid);
    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }

    const isBootstrap =
      firebaseUser.emailVerified && isBootstrapAdminEmail(firebaseUser.email);

    const normalizedEmail = firebaseUser.email.trim().toLowerCase();
    let activeInvite: UserInviteRecord | null = null;
    if (!isBootstrap && normalizedEmail && normalizedEmail.length <= 128) {
      try {
        const inviteId = emailToInviteId(normalizedEmail);
        const inviteSnap = await getDoc(doc(db, 'userInvites', inviteId));
        if (inviteSnap.exists()) {
          const inviteData = inviteSnap.data() as Omit<UserInviteRecord, 'id'>;
          if (inviteData.email === normalizedEmail && inviteData.status === 'active') {
            activeInvite = { id: inviteSnap.id, ...inviteData };
          }
        }
      } catch {
        // Non-blocking: fall back to standard role assignment if invite lookup fails
      }
    }

    if (snap.exists()) {
      const data = snap.data() as UserProfile;
      if (isBootstrap && (data.role !== 'super_admin' || data.status !== 'active')) {
        try {
          await updateDoc(ref, {
            role: 'super_admin',
            status: 'active',
            updatedAt: serverTimestamp(),
          });
          return {
            ...data,
            uid: firebaseUser.uid,
            role: 'super_admin',
            status: 'active',
          };
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      if (activeInvite && data.role === 'siswa' && activeInvite.role !== 'siswa') {
        try {
          await updateDoc(ref, {
            role: activeInvite.role,
            status: activeInvite.status,
            updatedAt: serverTimestamp(),
          });
          return {
            ...data,
            uid: firebaseUser.uid,
            role: activeInvite.role,
            status: activeInvite.status,
          };
        } catch {
          // Keep existing profile if invite claim is denied
        }
      }
      return {
        ...data,
        uid: firebaseUser.uid,
      };
    }

    const initialRole: UserRole = isBootstrap
      ? 'super_admin'
      : activeInvite
        ? activeInvite.role
        : 'siswa';
    const rawDisplayName = (
      firebaseUser.displayName?.trim() ||
      activeInvite?.displayName?.trim() ||
      normalizedEmail.split('@')[0] ||
      'Pengguna'
    ).slice(0, 120);
    const profilePayload = {
      uid: firebaseUser.uid,
      displayName: rawDisplayName,
      email: firebaseUser.email.trim().slice(0, 180),
      photoURL: (firebaseUser.photoURL || '').trim().slice(0, 500),
      role: initialRole,
      status: 'active' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, profilePayload);
    } catch (error) {
      // If another tab/listener created the doc just before us, read it instead of failing
      try {
        const retrySnap = await getDoc(ref);
        if (retrySnap.exists()) {
          return { ...(retrySnap.data() as UserProfile), uid: firebaseUser.uid };
        }
      } catch {
        // Fall through to structured error handler below
      }
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      uid: profilePayload.uid,
      displayName: profilePayload.displayName,
      email: profilePayload.email,
      photoURL: profilePayload.photoURL,
      role: profilePayload.role,
      status: profilePayload.status,
    };
  })();

  inFlightProfiles.set(firebaseUser.uid, task);
  try {
    return await task;
  } finally {
    inFlightProfiles.delete(firebaseUser.uid);
  }
}

export async function fetchUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return snap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateOwnDisplayName(uid: string, displayName: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: displayName.trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
