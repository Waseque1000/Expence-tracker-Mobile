import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  disableNetwork,
  doc,
  enableNetwork,
  onSnapshot,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type {
  Category,
  Expense,
  PaymentMethod,
  PendingOperation,
} from "@/types";

interface AddExpenseInput {
  title: string;
  amount: number;
  category: Category;
  paymentMethod: PaymentMethod;
  date?: string;
  note?: string;
}

interface OfflineStoreContextValue {
  user: User | null;
  authLoading: boolean;
  isOnline: boolean;
  syncing: boolean;
  pendingCount: number;
  expenses: Expense[];
  totalSpent: number;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  loginWithGooglePopup: () => Promise<void>;
  loginWithGoogleIdToken: (idToken: string) => Promise<void>;
  logout: () => Promise<void>;
  addExpense: (input: AddExpenseInput) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  syncNow: () => Promise<void>;
}

const OfflineStoreContext = createContext<OfflineStoreContextValue | null>(null);

function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const expensesKey = (uid: string) => `@expenseflow/expenses/${uid}`;
const queueKey = (uid: string) => `@expenseflow/pending_ops/${uid}`;

export function OfflineStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [pendingOps, setPendingOps] = useState<PendingOperation[]>([]);

  const pendingOpsRef = useRef<PendingOperation[]>([]);
  pendingOpsRef.current = pendingOps;

  const isSyncingRef = useRef(false);

  // 1. Watch Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) {
        setExpenses([]);
        setPendingOps([]);
      }
    });
    return unsub;
  }, []);

  // 2. Watch network connectivity & toggle Firestore network
  useEffect(() => {
    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(
        state.isConnected && state.isInternetReachable !== false
      );
      setIsOnline(online);
      if (online) {
        enableNetwork(db).catch(() => {});
      } else {
        disableNetwork(db).catch(() => {});
      }
    });
    return () => unsub();
  }, []);

  // 3. Load cached expenses and pending ops from AsyncStorage on login
  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      try {
        const [rawExpenses, rawQueue] = await Promise.all([
          AsyncStorage.getItem(expensesKey(user.uid)),
          AsyncStorage.getItem(queueKey(user.uid)),
        ]);
        if (cancelled) return;

        const parsedQueue: PendingOperation[] = rawQueue
          ? JSON.parse(rawQueue)
          : [];
        const parsedExpenses: Expense[] = rawExpenses
          ? JSON.parse(rawExpenses)
          : [];

        const pendingIds = new Set(parsedQueue.map((op) => op.expenseId));
        setPendingOps(parsedQueue);
        setExpenses(
          parsedExpenses.map((e) => ({
            ...e,
            pendingSync: pendingIds.has(e.id),
          }))
        );
      } catch {
        // Ignore corrupted cache
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  // Helper to persist local cache
  const saveLocal = useCallback(
    async (uid: string, nextExpenses: Expense[], nextOps: PendingOperation[]) => {
      await Promise.all([
        AsyncStorage.setItem(expensesKey(uid), JSON.stringify(nextExpenses)),
        AsyncStorage.setItem(queueKey(uid), JSON.stringify(nextOps)),
      ]);
    },
    []
  );

  // 4. Sync pending queue to Firestore when online
  const syncNow = useCallback(async () => {
    if (!user || !isOnline || isSyncingRef.current) return;
    const ops = [...pendingOpsRef.current];
    if (ops.length === 0) return;

    isSyncingRef.current = true;
    setSyncing(true);

    try {
      let remaining = [...ops];
      for (const op of ops) {
        const ref = doc(db, "users", user.uid, "expenses", op.expenseId);
        if (op.type === "upsert" && op.payload) {
          const { pendingSync: _ignore, ...cleanPayload } = op.payload;
          await setDoc(ref, cleanPayload, { merge: true });
        } else if (op.type === "delete") {
          await deleteDoc(ref);
        }
        remaining = remaining.filter((item) => item.id !== op.id);
        setPendingOps(remaining);
        await AsyncStorage.setItem(
          queueKey(user.uid),
          JSON.stringify(remaining)
        );
      }

      setExpenses((prev) => {
        const updated = prev.map((e) => ({ ...e, pendingSync: false }));
        AsyncStorage.setItem(
          expensesKey(user.uid),
          JSON.stringify(updated)
        ).catch(() => {});
        return updated;
      });
    } catch {
      // Keep remaining ops in queue; will retry when connection stabilizes
    } finally {
      isSyncingRef.current = false;
      setSyncing(false);
    }
  }, [user, isOnline]);

  // Trigger auto-sync whenever we come online or have pending ops
  useEffect(() => {
    if (user && isOnline && pendingOps.length > 0) {
      syncNow();
    }
  }, [user, isOnline, pendingOps.length, syncNow]);

  // 5. Subscribe to Firestore real-time updates when online
  useEffect(() => {
    if (!user || !isOnline) return;

    const q = query(
      collection(db, "users", user.uid, "expenses"),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const serverItems: Expense[] = snapshot.docs.map((d) => ({
          ...(d.data() as Omit<Expense, "id">),
          id: d.id,
          pendingSync: false,
        }));

        // Apply any un-synced local ops on top so offline edits aren't lost
        const ops = pendingOpsRef.current;
        const deletedIds = new Set(
          ops.filter((o) => o.type === "delete").map((o) => o.expenseId)
        );
        const upserts = new Map<string, Expense>();
        for (const op of ops) {
          if (op.type === "upsert" && op.payload) {
            upserts.set(op.expenseId, { ...op.payload, pendingSync: true });
          }
        }

        const mergedMap = new Map<string, Expense>();
        for (const item of serverItems) {
          if (!deletedIds.has(item.id)) {
            mergedMap.set(item.id, item);
          }
        }
        for (const [id, item] of upserts.entries()) {
          mergedMap.set(id, item);
        }

        const merged = Array.from(mergedMap.values()).sort(
          (a, b) => b.createdAt - a.createdAt
        );
        setExpenses(merged);
        AsyncStorage.setItem(
          expensesKey(user.uid),
          JSON.stringify(merged)
        ).catch(() => {});
      },
      () => {
        // Ignore snapshot errors while transitioning offline
      }
    );

    return () => unsub();
  }, [user, isOnline]);

  // 6. Mutations (always write to local storage first, then sync if online)
  const addExpense = useCallback(
    async (input: AddExpenseInput) => {
      if (!user) return;
      const now = Date.now();
      const newExpense: Expense = {
        id: generateId(),
        title: input.title.trim(),
        amount: input.amount,
        category: input.category,
        paymentMethod: input.paymentMethod,
        date: input.date || todayISO(),
        note: input.note?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
        pendingSync: !isOnline,
      };

      const op: PendingOperation = {
        id: generateId(),
        type: "upsert",
        expenseId: newExpense.id,
        payload: newExpense,
        timestamp: now,
      };

      const nextExpenses = [newExpense, ...expenses];
      const nextOps = [...pendingOpsRef.current, op];

      setExpenses(nextExpenses);
      setPendingOps(nextOps);
      await saveLocal(user.uid, nextExpenses, nextOps);

      if (isOnline) {
        syncNow();
      }
    },
    [user, isOnline, expenses, saveLocal, syncNow]
  );

  const deleteExpense = useCallback(
    async (id: string) => {
      if (!user) return;
      const now = Date.now();
      const op: PendingOperation = {
        id: generateId(),
        type: "delete",
        expenseId: id,
        timestamp: now,
      };

      const nextExpenses = expenses.filter((e) => e.id !== id);
      const nextOps = [
        ...pendingOpsRef.current.filter((o) => o.expenseId !== id),
        op,
      ];

      setExpenses(nextExpenses);
      setPendingOps(nextOps);
      await saveLocal(user.uid, nextExpenses, nextOps);

      if (isOnline) {
        syncNow();
      }
    },
    [user, isOnline, expenses, saveLocal, syncNow]
  );

  const login = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
    },
    []
  );

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const loginWithGooglePopup = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  }, []);

  const loginWithGoogleIdToken = useCallback(async (idToken: string) => {
    const credential = GoogleAuthProvider.credential(idToken);
    await signInWithCredential(auth, credential);
  }, []);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, e) => sum + e.amount, 0),
    [expenses]
  );

  const value = useMemo<OfflineStoreContextValue>(
    () => ({
      user,
      authLoading,
      isOnline,
      syncing,
      pendingCount: pendingOps.length,
      expenses,
      totalSpent,
      login,
      register,
      loginWithGooglePopup,
      loginWithGoogleIdToken,
      logout,
      addExpense,
      deleteExpense,
      syncNow,
    }),
    [
      user,
      authLoading,
      isOnline,
      syncing,
      pendingOps.length,
      expenses,
      totalSpent,
      login,
      register,
      loginWithGooglePopup,
      loginWithGoogleIdToken,
      logout,
      addExpense,
      deleteExpense,
      syncNow,
    ]
  );

  return (
    <OfflineStoreContext.Provider value={value}>
      {children}
    </OfflineStoreContext.Provider>
  );
}

export function useOfflineStore(): OfflineStoreContextValue {
  const ctx = useContext(OfflineStoreContext);
  if (!ctx) {
    throw new Error("useOfflineStore must be used inside OfflineStoreProvider");
  }
  return ctx;
}
