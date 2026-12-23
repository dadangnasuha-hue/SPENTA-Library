import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { AccountStatus, MemberRecord, UserInviteRecord, UserProfile, UserRole } from '../../types/library';
import { generateSafeId, sanitizeCode } from '../../utils/format';
import { logActivity } from '../firebase/activityService';
import { auth, db } from '../firebase/config';
import { OperationType, handleFirestoreError } from '../firebase/errorHandler';

export async function fetchMembers(max = 100): Promise<MemberRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'members'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MemberRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'members');
  }
}

export async function fetchMemberByUserId(userId: string): Promise<MemberRecord | null> {
  try {
    const snap = await getDocs(query(collection(db, 'members'), where('userId', '==', userId), limit(1)));
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<MemberRecord, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'members');
  }
}

export interface MemberInput {
  memberCode: string;
  userId?: string;
  fullName: string;
  identityNumber?: string;
  memberType: 'siswa' | 'guru' | 'pegawai';
  className?: string;
  gender: 'L' | 'P';
  email?: string;
  phone?: string;
  address?: string;
  status: 'active' | 'inactive' | 'suspended';
  maxLoanLimit?: number;
}

export async function createMember(input: MemberInput): Promise<string> {
  const code = sanitizeCode(input.memberCode);
  if (code.length < 3) {
    throw new Error('Kode anggota minimal 3 karakter alfanumerik.');
  }
  const dup = await getDocs(query(collection(db, 'members'), where('memberCode', '==', code), limit(1)));
  if (!dup.empty) {
    throw new Error(`Kode anggota "${code}" sudah terdaftar. Gunakan kode unik.`);
  }

  const id = generateSafeId('MBR');
  const maxLoan = Math.min(20, Math.max(1, Math.floor(Number(input.maxLoanLimit || 3))));
  try {
    await setDoc(doc(db, 'members', id), {
      memberCode: code,
      userId: (input.userId || '').trim().slice(0, 128),
      fullName: input.fullName.trim().slice(0, 120),
      identityNumber: (input.identityNumber || '').trim().slice(0, 40),
      memberType: input.memberType,
      className: (input.className || '').trim().slice(0, 40),
      gender: input.gender,
      email: (input.email || '').trim().slice(0, 180),
      phone: (input.phone || '').trim().slice(0, 30),
      address: (input.address || '').trim().slice(0, 300),
      photoURL: '',
      status: input.status,
      maxLoanLimit: maxLoan,
      isDemo: false,
      registeredAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Menambah anggota', `${code} - ${input.fullName}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `members/${id}`);
  }
}

export async function bulkCreateMembers(
  inputs: MemberInput[],
  existingCodes: Set<string>
): Promise<{ created: number; skipped: number }> {
  if (inputs.length === 0) return { created: 0, skipped: 0 };

  const normalizedExisting = new Set(Array.from(existingCodes).map((c) => sanitizeCode(c)));
  const seen = new Set<string>();
  const toCreate: (MemberInput & { memberCode: string })[] = [];
  let skipped = 0;

  for (const input of inputs) {
    const code = sanitizeCode(input.memberCode);
    const fullName = input.fullName.trim().slice(0, 120);
    if (code.length < 3 || fullName.length < 2 || normalizedExisting.has(code) || seen.has(code)) {
      skipped++;
      continue;
    }
    seen.add(code);
    toCreate.push({
      ...input,
      memberCode: code,
      fullName,
    });
  }

  if (toCreate.length === 0) return { created: 0, skipped };

  const CHUNK_SIZE = 400;
  let created = 0;
  for (let i = 0; i < toCreate.length; i += CHUNK_SIZE) {
    const chunk = toCreate.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const id = generateSafeId('MBR');
      const maxLoan = Math.min(20, Math.max(1, Math.floor(Number(item.maxLoanLimit || 3))));
      batch.set(doc(db, 'members', id), {
        memberCode: item.memberCode,
        userId: (item.userId || '').trim().slice(0, 128),
        fullName: item.fullName,
        identityNumber: (item.identityNumber || '').trim().slice(0, 40),
        memberType: item.memberType,
        className: (item.className || '').trim().slice(0, 40),
        gender: item.gender,
        email: (item.email || '').trim().slice(0, 180),
        phone: (item.phone || '').trim().slice(0, 30),
        address: (item.address || '').trim().slice(0, 300),
        photoURL: '',
        status: item.status,
        maxLoanLimit: maxLoan,
        isDemo: false,
        registeredAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
      created += chunk.length;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'members');
    }
  }

  if (created > 0) {
    await logActivity('Import data anggota', `${created} anggota ditambahkan (${skipped} dilewati)`);
  }
  return { created, skipped };
}

export async function updateMember(id: string, input: Partial<MemberInput>): Promise<void> {
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (input.userId !== undefined) payload.userId = input.userId.trim().slice(0, 128);
  if (input.fullName !== undefined) payload.fullName = input.fullName.trim().slice(0, 120);
  if (input.identityNumber !== undefined) payload.identityNumber = input.identityNumber.trim().slice(0, 40);
  if (input.memberType !== undefined) payload.memberType = input.memberType;
  if (input.className !== undefined) payload.className = input.className.trim().slice(0, 40);
  if (input.gender !== undefined) payload.gender = input.gender;
  if (input.email !== undefined) payload.email = input.email.trim().slice(0, 180);
  if (input.phone !== undefined) payload.phone = input.phone.trim().slice(0, 30);
  if (input.address !== undefined) payload.address = input.address.trim().slice(0, 300);
  if (input.status !== undefined) payload.status = input.status;
  if (input.maxLoanLimit !== undefined) {
    payload.maxLoanLimit = Math.min(20, Math.max(1, Math.floor(Number(input.maxLoanLimit))));
  }

  try {
    await updateDoc(doc(db, 'members', id), payload);
    await logActivity('Memperbarui anggota', String(input.fullName || id));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${id}`);
  }
}

export async function updateMemberStatus(id: string, status: 'active' | 'inactive' | 'suspended', name: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'members', id), { status, updatedAt: serverTimestamp() });
    await logActivity('Mengubah status anggota', `${name} → ${status}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `members/${id}`);
  }
}

export async function deleteMember(id: string, name: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'members', id));
    await logActivity('Menghapus anggota', name);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `members/${id}`);
  }
}

export async function fetchAllUsers(max = 100): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(max)));
    return snap.docs.map((d) => ({ ...(d.data() as UserProfile), uid: d.id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function updateUserRole(uid: string, role: UserRole, status: 'active' | 'inactive'): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      role,
      status,
      updatedAt: serverTimestamp(),
    });
    await logActivity('Memperbarui role user', `${uid} → ${role}`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

// ---- Pre-registered User Invites ----
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailToInviteId(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
}

export async function fetchUserInvites(max = 100): Promise<UserInviteRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'userInvites'), limit(max)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<UserInviteRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'userInvites');
  }
}

export async function createUserInvite(input: {
  email: string;
  displayName?: string;
  role: UserRole;
  status?: AccountStatus;
}): Promise<string> {
  const actor = auth.currentUser;
  if (!actor) throw new Error('Anda harus masuk sebagai Super Admin.');

  const normalizedEmail = input.email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalizedEmail) || normalizedEmail.length > 128) {
    throw new Error('Masukkan alamat email Google yang valid (maks. 128 karakter).');
  }

  const id = emailToInviteId(normalizedEmail);
  const path = `userInvites/${id}`;
  const ref = doc(db, 'userInvites', id);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    throw new Error(`Email "${normalizedEmail}" sudah ada dalam daftar pra-registrasi.`);
  }

  try {
    await setDoc(ref, {
      email: normalizedEmail,
      displayName: (input.displayName || '').trim().slice(0, 120),
      role: input.role,
      status: input.status || 'active',
      invitedByUid: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await logActivity('Pra-registrasi user', `${normalizedEmail} → ${input.role}`);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserInvite(
  id: string,
  role: UserRole,
  status: AccountStatus,
  displayName?: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    role,
    status,
    updatedAt: serverTimestamp(),
  };
  if (displayName !== undefined) {
    payload.displayName = displayName.trim().slice(0, 120);
  }
  try {
    await updateDoc(doc(db, 'userInvites', id), payload);
    await logActivity('Memperbarui pra-registrasi', `${id} → ${role} (${status})`);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `userInvites/${id}`);
  }
}

export async function deleteUserInvite(id: string, email: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userInvites', id));
    await logActivity('Menghapus pra-registrasi', email);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userInvites/${id}`);
  }
}
