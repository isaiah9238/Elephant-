import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  documentId,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  DavePeridotTribute,
  MandalaPreset,
  MotherDedication,
} from './types/mandala';
import {
  buildSanctuaryFirestorePayload,
  buildVariationFirestorePayload,
  isValidFirestoreId,
  parseSanctuaryFromFirestore,
  parseVariationFromFirestore,
  sanitizeVariationDocId,
} from './utils/cloudSyncValidation';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export { onAuthStateChanged, type User };

export async function signInWithGooglePopup(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutFromCloud(): Promise<void> {
  await signOut(auth);
}

/**
 * Loads or initializes the user's private cloud sanctuary and saved variations on sign-in.
 * Quota-efficient: uses one-time getDoc + bounded getDocs(limit(50)) instead of polling.
 */
export async function hydrateOrInitializeCloudSanctuary(
  user: User,
  localMother: MotherDedication,
  localDave: DavePeridotTribute,
  localVariations: MandalaPreset[]
): Promise<{
  mother: MotherDedication;
  dave: DavePeridotTribute;
  variations: MandalaPreset[];
}> {
  const uid = user.uid;
  if (!isValidFirestoreId(uid) || !user.emailVerified) {
    return {
      mother: localMother,
      dave: localDave,
      variations: localVariations,
    };
  }

  const sanctuaryPath = `sanctuaries/${uid}`;
  const sanctuaryRef = doc(db, 'sanctuaries', uid);

  let resolvedMother = localMother;
  let resolvedDave = localDave;
  let sanctuaryExists = false;

  try {
    const snap = await getDoc(sanctuaryRef);
    sanctuaryExists = snap.exists();
    if (snap.exists()) {
      const parsed = parseSanctuaryFromFirestore(
        snap.data() as Record<string, unknown>
      );
      resolvedMother = parsed.mother;
      resolvedDave = parsed.dave;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, sanctuaryPath);
  }

  if (!sanctuaryExists) {
    try {
      const batch = writeBatch(db);
      const sanctuaryPayload = buildSanctuaryFirestorePayload(
        uid,
        localMother,
        localDave
      );
      batch.set(sanctuaryRef, {
        ...sanctuaryPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const boundedLocal = localVariations.slice(0, 10);
      for (const preset of boundedLocal) {
        const varId = sanitizeVariationDocId(preset.id);
        const varRef = doc(db, 'sanctuaries', uid, 'variations', varId);
        const varPayload = buildVariationFirestorePayload(uid, preset);
        batch.set(varRef, {
          ...varPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      return {
        mother: localMother,
        dave: localDave,
        variations: boundedLocal,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, sanctuaryPath);
    }
  }

  const variationsPath = `sanctuaries/${uid}/variations`;
  try {
    const variationsQuery = query(
      collection(db, 'sanctuaries', uid, 'variations'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      orderBy(documentId(), 'asc'),
      limit(50)
    );
    const snap = await getDocs(variationsQuery);
    const cloudVariations: MandalaPreset[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseVariationFromFirestore(
        docSnap.id,
        docSnap.data() as Record<string, unknown>
      );
      if (parsed) {
        cloudVariations.push(parsed);
      }
    });

    return {
      mother: resolvedMother,
      dave: resolvedDave,
      variations: cloudVariations,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, variationsPath);
  }
}

/**
 * Saves updated Mother's Sanctuary dedication and Dave's Peridot tribute on explicit user save/compose.
 */
export async function syncSanctuaryDedicationsToCloud(
  user: User,
  mother: MotherDedication,
  dave: DavePeridotTribute
): Promise<void> {
  const uid = user.uid;
  if (!isValidFirestoreId(uid) || !user.emailVerified) return;

  const sanctuaryPath = `sanctuaries/${uid}`;
  const sanctuaryRef = doc(db, 'sanctuaries', uid);
  const payload = buildSanctuaryFirestorePayload(uid, mother, dave);

  let existsAlready = false;
  try {
    const existingSnap = await getDoc(sanctuaryRef);
    existsAlready = existingSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, sanctuaryPath);
  }

  if (!existsAlready) {
    try {
      await setDoc(sanctuaryRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, sanctuaryPath);
    }
  }

  const { ownerId: _immutableOwnerId, ...mutableFields } = payload;
  try {
    await updateDoc(sanctuaryRef, {
      ...mutableFields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, sanctuaryPath);
  }
}

/**
 * Saves a single user-created mandala variation under /sanctuaries/{uid}/variations/{variationId}.
 */
export async function saveVariationToCloud(
  user: User,
  preset: MandalaPreset,
  mother: MotherDedication,
  dave: DavePeridotTribute
): Promise<void> {
  const uid = user.uid;
  if (!isValidFirestoreId(uid) || !user.emailVerified) return;

  const varId = sanitizeVariationDocId(preset.id);
  const sanctuaryRef = doc(db, 'sanctuaries', uid);
  const varPath = `sanctuaries/${uid}/variations/${varId}`;
  const varRef = doc(db, 'sanctuaries', uid, 'variations', varId);
  const varPayload = buildVariationFirestorePayload(uid, preset);

  let parentExists = false;
  try {
    const parentSnap = await getDoc(sanctuaryRef);
    parentExists = parentSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `sanctuaries/${uid}`);
  }

  try {
    if (!parentExists) {
      const batch = writeBatch(db);
      const sanctuaryPayload = buildSanctuaryFirestorePayload(uid, mother, dave);
      batch.set(sanctuaryRef, {
        ...sanctuaryPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(varRef, {
        ...varPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } else {
      await setDoc(varRef, {
        ...varPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, varPath);
  }
}

/**
 * Deletes a single user-created mandala variation from Firestore.
 */
export async function deleteVariationFromCloud(
  user: User,
  presetId: string
): Promise<void> {
  const uid = user.uid;
  if (!isValidFirestoreId(uid) || !user.emailVerified) return;

  const varId = sanitizeVariationDocId(presetId);
  const varPath = `sanctuaries/${uid}/variations/${varId}`;
  const varRef = doc(db, 'sanctuaries', uid, 'variations', varId);

  try {
    await deleteDoc(varRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, varPath);
  }
}
