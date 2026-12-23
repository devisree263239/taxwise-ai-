import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  query,
  where,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { compareTaxRegimes, type TaxInput, type Regime } from './lib/taxEngine';
import { clampMoney, isValidFirestoreId, sanitizeDisplayName, sanitizePlanName } from './lib/validation';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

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
  const message = error instanceof Error ? error.message : String(error);
  const errInfo: FirestoreErrorInfo = {
    error: message,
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

export async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export interface SavedTaxPlan extends Omit<TaxInput, 'financialYear'> {
  id: string;
  ownerId: string;
  financialYear: string;
  recommendedRegime: Regime;
  grossTotalIncome: number;
  newRegimeTax: number;
  oldRegimeTax: number;
  taxSavings: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function signInWithGoogle(): Promise<User> {
  const credential = await signInWithPopup(auth, googleProvider);
  await upsertUserProfile(credential.user);
  return credential.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export async function upsertUserProfile(user: User): Promise<void> {
  if (!user.uid || !isValidFirestoreId(user.uid)) return;
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    const displayName = sanitizeDisplayName(user.displayName);
    const email = (user.email || '').trim().slice(0, 254);
    if (!email) return;

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

function buildTaxPlanPayload(ownerId: string, input: TaxInput) {
  const sanitized: TaxInput = {
    ...input,
    planName: sanitizePlanName(input.planName),
    basicSalary: clampMoney(input.basicSalary),
    hraReceived: clampMoney(input.hraReceived),
    specialAllowances: clampMoney(input.specialAllowances),
    savingsInterest: clampMoney(input.savingsInterest),
    fdOtherInterest: clampMoney(input.fdOtherInterest),
    rentalIncomeNet: clampMoney(input.rentalIncomeNet),
    businessIncome: clampMoney(input.businessIncome),
    otherTaxableIncome: clampMoney(input.otherTaxableIncome),
    annualRentPaid: clampMoney(input.annualRentPaid),
    professionalTax: Math.min(clampMoney(input.professionalTax), 2500),
    sec80C: clampMoney(input.sec80C),
    sec80CCD1B: clampMoney(input.sec80CCD1B),
    sec80CCD2: clampMoney(input.sec80CCD2),
    sec80DSelf: clampMoney(input.sec80DSelf),
    sec80DParents: clampMoney(input.sec80DParents),
    sec24bHomeLoanInterest: clampMoney(input.sec24bHomeLoanInterest),
    sec80EEducationLoan: clampMoney(input.sec80EEducationLoan),
    sec80GDonations: clampMoney(input.sec80GDonations),
    secOtherDeductions: clampMoney(input.secOtherDeductions),
  };

  const comparison = compareTaxRegimes(sanitized);

  return {
    ownerId,
    planName: sanitized.planName,
    financialYear: sanitized.financialYear || 'FY 2025-26',
    recommendedRegime: comparison.recommendedRegime,
    grossTotalIncome: comparison.newRegime.grossTotalIncome,
    newRegimeTax: comparison.newRegime.totalTaxPayable,
    oldRegimeTax: comparison.oldRegime.totalTaxPayable,
    taxSavings: comparison.taxSavings,
    ageCategory: sanitized.ageCategory,
    isSalaried: sanitized.isSalaried,
    employmentSector: sanitized.employmentSector,
    cityType: sanitized.cityType,
    parentsAreSenior: sanitized.parentsAreSenior,
    basicSalary: sanitized.basicSalary,
    hraReceived: sanitized.hraReceived,
    specialAllowances: sanitized.specialAllowances,
    savingsInterest: sanitized.savingsInterest,
    fdOtherInterest: sanitized.fdOtherInterest,
    rentalIncomeNet: sanitized.rentalIncomeNet,
    businessIncome: sanitized.businessIncome,
    otherTaxableIncome: sanitized.otherTaxableIncome,
    annualRentPaid: sanitized.annualRentPaid,
    professionalTax: sanitized.professionalTax,
    sec80C: sanitized.sec80C,
    sec80CCD1B: sanitized.sec80CCD1B,
    sec80CCD2: sanitized.sec80CCD2,
    sec80DSelf: sanitized.sec80DSelf,
    sec80DParents: sanitized.sec80DParents,
    sec24bHomeLoanInterest: sanitized.sec24bHomeLoanInterest,
    sec80EEducationLoan: sanitized.sec80EEducationLoan,
    sec80GDonations: sanitized.sec80GDonations,
    secOtherDeductions: sanitized.secOtherDeductions,
  };
}

export async function listTaxPlans(userId: string): Promise<SavedTaxPlan[]> {
  if (!userId || !isValidFirestoreId(userId)) return [];
  const colPath = `users/${userId}/taxPlans`;
  try {
    const q = query(
      collection(db, colPath),
      where('ownerId', '==', userId),
      limit(25)
    );
    const snap = await getDocs(q);
    const plans = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SavedTaxPlan, 'id'>),
    }));
    plans.sort((a, b) => {
      const ta = a.updatedAt?.toMillis?.() ?? 0;
      const tb = b.updatedAt?.toMillis?.() ?? 0;
      return tb - ta;
    });
    return plans;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createTaxPlan(userId: string, input: TaxInput): Promise<string> {
  if (!userId || !isValidFirestoreId(userId)) {
    throw new Error('You must be signed in to save a tax plan.');
  }
  const colPath = `users/${userId}/taxPlans`;
  try {
    const payload = buildTaxPlanPayload(userId, input);
    const ref = await addDoc(collection(db, colPath), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, colPath);
  }
}

export async function updateTaxPlan(userId: string, planId: string, input: TaxInput): Promise<void> {
  if (!userId || !isValidFirestoreId(userId) || !isValidFirestoreId(planId)) {
    throw new Error('Invalid tax plan identifier.');
  }
  const docPath = `users/${userId}/taxPlans/${planId}`;
  try {
    const payload = buildTaxPlanPayload(userId, input);
    await updateDoc(doc(db, 'users', userId, 'taxPlans', planId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteTaxPlan(userId: string, planId: string): Promise<void> {
  if (!userId || !isValidFirestoreId(userId) || !isValidFirestoreId(planId)) {
    throw new Error('Invalid tax plan identifier.');
  }
  const docPath = `users/${userId}/taxPlans/${planId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'taxPlans', planId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
