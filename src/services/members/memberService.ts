import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type { MemberRecord, UserProfile, UserRole } from '../../types/library';
import { generateSafeId, sanitizeCode } from '../../utils/format';
import { logActivity } from '../firebase/activityService';
import { db } from '../firebase/config';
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
