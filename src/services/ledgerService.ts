import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ExpenseEntry,
  ExpenseType,
  FiadoEntry,
  PaymentMethod,
  Product,
  Sale,
} from '../types/finance';
import { getTodayISO } from '../utils/finance';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Usuário não autenticado.');
  }
  return uid;
}

function clampStr(value: string, maxLength: number): string {
  return (value || '').trim().slice(0, maxLength);
}

function sanitizeAmount(value: number): number {
  const rounded = Math.round(Number(value) * 100) / 100;
  if (!Number.isFinite(rounded) || rounded <= 0 || rounded > 10000000) {
    throw new Error('Valor inválido. Informe um valor entre R$ 0,01 e R$ 10.000.000,00.');
  }
  return rounded;
}

function sanitizeCostAmount(value: number): number {
  const rounded = Math.round(Number(value || 0) * 100) / 100;
  if (!Number.isFinite(rounded) || rounded < 0 || rounded > 10000000) {
    throw new Error('Custo inválido.');
  }
  return rounded;
}

function assertDateISO(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    throw new Error('Data inválida.');
  }
  return dateStr;
}

export function subscribeSales(
  uid: string,
  onData: (items: Sale[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'sales';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: Sale[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Sale, 'id'>),
      }));
      rows.sort((a, b) => b.saleDate.localeCompare(a.saleDate));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export function subscribeFiados(
  uid: string,
  onData: (items: FiadoEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'fiados';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: FiadoEntry[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FiadoEntry, 'id'>),
      }));
      rows.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pendente' ? -1 : 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export function subscribeExpenses(
  uid: string,
  onData: (items: ExpenseEntry[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'expenses';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: ExpenseEntry[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ExpenseEntry, 'id'>),
      }));
      rows.sort((a, b) => b.entryDate.localeCompare(a.entryDate));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export function subscribeProducts(
  uid: string,
  onData: (items: Product[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'products';
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: Product[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Product, 'id'>),
      }));
      rows.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        } else {
          throw wrapped;
        }
      }
    }
  );
}

export async function createProduct(name: string, price: number): Promise<void> {
  const uid = requireUid();
  const path = 'products';
  const cleanName = clampStr(name, 120);
  if (!cleanName) throw new Error('Informe o nome do produto.');

  try {
    await addDoc(collection(db, path), {
      ownerId: uid,
      name: cleanName,
      price: sanitizeAmount(price),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(id: string, name: string, price: number): Promise<void> {
  requireUid();
  const path = `products/${id}`;
  const cleanName = clampStr(name, 120);
  if (!cleanName) throw new Error('Informe o nome do produto.');

  try {
    await updateDoc(doc(db, 'products', id), {
      name: cleanName,
      price: sanitizeAmount(price),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  requireUid();
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SaleInput {
  description: string;
  customerName: string;
  category: string;
  amount: number;
  costAmount: number;
  paymentMethod: PaymentMethod;
  saleDate: string;
  notes: string;
}

export async function createSale(input: SaleInput): Promise<void> {
  const uid = requireUid();
  const path = 'sales';
  const description = clampStr(input.description, 160);
  const category = clampStr(input.category, 60) || 'Produtos';
  if (!description) throw new Error('Informe a descrição da venda.');

  try {
    await addDoc(collection(db, path), {
      ownerId: uid,
      description,
      customerName: clampStr(input.customerName, 120),
      category,
      amount: sanitizeAmount(input.amount),
      costAmount: sanitizeCostAmount(input.costAmount),
      paymentMethod: input.paymentMethod,
      saleDate: assertDateISO(input.saleDate),
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSale(id: string, input: SaleInput): Promise<void> {
  requireUid();
  const path = `sales/${id}`;
  const description = clampStr(input.description, 160);
  const category = clampStr(input.category, 60) || 'Produtos';
  if (!description) throw new Error('Informe a descrição da venda.');

  try {
    await updateDoc(doc(db, 'sales', id), {
      description,
      customerName: clampStr(input.customerName, 120),
      category,
      amount: sanitizeAmount(input.amount),
      costAmount: sanitizeCostAmount(input.costAmount),
      paymentMethod: input.paymentMethod,
      saleDate: assertDateISO(input.saleDate),
      notes: clampStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSale(id: string): Promise<void> {
  requireUid();
  const path = `sales/${id}`;
  try {
    await deleteDoc(doc(db, 'sales', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface FiadoInput {
  customerName: string;
  customerPhone: string;
  description: string;
  amount: number;
  paidAmount?: number;
  saleDate: string;
  dueDate: string;
  notes: string;
}

export async function createFiado(input: FiadoInput): Promise<void> {
  const uid = requireUid();
  const path = 'fiados';
  const customerName = clampStr(input.customerName, 120);
  const description = clampStr(input.description, 200);
  if (!customerName) throw new Error('Informe o nome do cliente.');
  if (!description) throw new Error('Informe o que foi vendido no fiado.');

  const amount = sanitizeAmount(input.amount);
  const paidAmount = Math.round(Number(input.paidAmount || 0) * 100) / 100;
  if (paidAmount < 0 || paidAmount >= amount) {
    throw new Error('O valor de entrada deve ser menor que o total da venda fiado.');
  }

  try {
    await addDoc(collection(db, path), {
      ownerId: uid,
      customerName,
      customerPhone: clampStr(input.customerPhone, 30),
      description,
      amount,
      paidAmount,
      saleDate: assertDateISO(input.saleDate),
      dueDate: assertDateISO(input.dueDate),
      status: 'pendente',
      paidDate: '',
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFiadoDetails(
  id: string,
  input: Omit<FiadoInput, 'paidAmount'>
): Promise<void> {
  requireUid();
  const path = `fiados/${id}`;
  const customerName = clampStr(input.customerName, 120);
  const description = clampStr(input.description, 200);
  if (!customerName) throw new Error('Informe o nome do cliente.');
  if (!description) throw new Error('Informe a descrição.');

  try {
    await updateDoc(doc(db, 'fiados', id), {
      customerName,
      customerPhone: clampStr(input.customerPhone, 30),
      description,
      amount: sanitizeAmount(input.amount),
      saleDate: assertDateISO(input.saleDate),
      dueDate: assertDateISO(input.dueDate),
      notes: clampStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function registerFiadoPartialPayment(
  fiado: FiadoEntry,
  paymentDelta: number,
  extraNote?: string
): Promise<void> {
  requireUid();
  const path = `fiados/${fiado.id}`;
  const delta = Math.round(Number(paymentDelta) * 100) / 100;
  if (!Number.isFinite(delta) || delta <= 0) {
    throw new Error('Informe um valor de pagamento positivo.');
  }
  const nextPaid = Math.min(fiado.amount, Math.round((fiado.paidAmount + delta) * 100) / 100);
  const isFull = nextPaid >= fiado.amount;
  const updatedNotes = extraNote ? clampStr(extraNote, 300) : fiado.notes;

  try {
    if (isFull) {
      await updateDoc(doc(db, 'fiados', fiado.id), {
        paidAmount: fiado.amount,
        status: 'pagou',
        paidDate: getTodayISO(),
        notes: updatedNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'fiados', fiado.id), {
        paidAmount: nextPaid,
        notes: updatedNotes,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markFiadoPaid(fiado: FiadoEntry): Promise<void> {
  requireUid();
  const path = `fiados/${fiado.id}`;
  try {
    await updateDoc(doc(db, 'fiados', fiado.id), {
      paidAmount: fiado.amount,
      status: 'pagou',
      paidDate: getTodayISO(),
      notes: fiado.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFiado(id: string): Promise<void> {
  requireUid();
  const path = `fiados/${id}`;
  try {
    await deleteDoc(doc(db, 'fiados', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface ExpenseInput {
  entryType: ExpenseType;
  description: string;
  category: string;
  amount: number;
  entryDate: string;
  notes: string;
}

export async function createExpense(input: ExpenseInput): Promise<void> {
  const uid = requireUid();
  const path = 'expenses';
  const description = clampStr(input.description, 160);
  const category = clampStr(input.category, 60) || 'Outros';
  if (!description) throw new Error('Informe a descrição do lançamento.');

  try {
    await addDoc(collection(db, path), {
      ownerId: uid,
      entryType: input.entryType,
      description,
      category,
      amount: sanitizeAmount(input.amount),
      entryDate: assertDateISO(input.entryDate),
      notes: clampStr(input.notes, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateExpense(id: string, input: ExpenseInput): Promise<void> {
  requireUid();
  const path = `expenses/${id}`;
  const description = clampStr(input.description, 160);
  const category = clampStr(input.category, 60) || 'Outros';
  if (!description) throw new Error('Informe a descrição do lançamento.');

  try {
    await updateDoc(doc(db, 'expenses', id), {
      entryType: input.entryType,
      description,
      category,
      amount: sanitizeAmount(input.amount),
      entryDate: assertDateISO(input.entryDate),
      notes: clampStr(input.notes, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(id: string): Promise<void> {
  requireUid();
  const path = `expenses/${id}`;
  try {
    await deleteDoc(doc(db, 'expenses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
