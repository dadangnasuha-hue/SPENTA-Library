import { collection, doc, getDocs, limit, orderBy, query, serverTimestamp, setDoc } from 'firebase/firestore';
import type { ActivityLogRecord } from '../../types/library';
import { generateSafeId } from '../../utils/format';
import { auth, db } from './config';
import { OperationType, handleFirestoreError } from './errorHandler';

export async function logActivity(action: string, target: string, actorName?: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const id = generateSafeId('LOG');
  const path = `activityLogs/${id}`;
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      actorUid: user.uid,
      actorName: (actorName || user.displayName || user.email || 'Pengguna').slice(0, 120),
      action: action.slice(0, 120),
      target: target.slice(0, 180),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Activity log skipped:', path, error);
  }
}

export async function fetchActivityLogs(max = 30): Promise<ActivityLogRecord[]> {
  try {
    const q = query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLogRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activityLogs');
  }
}
