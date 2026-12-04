import test from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIES,
  PAYMENT_METHODS,
  type Expense,
  type PendingOperation,
} from "../src/types/index.ts";

function mergeServerAndPending(
  serverItems: Expense[],
  ops: PendingOperation[]
): Expense[] {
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

  return Array.from(mergedMap.values()).sort(
    (a, b) => b.createdAt - a.createdAt
  );
}

test("mobile: categories and payment methods are defined", () => {
  assert.equal(CATEGORIES.length, 9);
  assert.ok(CATEGORIES.some((c) => c.label === "Food"));
  assert.deepEqual(PAYMENT_METHODS, [
    "Cash",
    "Bank",
    "Credit Card",
    "Digital",
  ]);
});

test("mobile: offline merge keeps pending upserts and applies pending deletes", () => {
  const serverItems: Expense[] = [
    {
      id: "srv-1",
      title: "Rent",
      amount: 12000,
      category: "House Rent",
      paymentMethod: "Bank",
      date: "2026-11-01",
      createdAt: 1000,
      updatedAt: 1000,
      pendingSync: false,
    },
    {
      id: "srv-2",
      title: "To Delete Offline",
      amount: 300,
      category: "Food",
      paymentMethod: "Cash",
      date: "2026-11-02",
      createdAt: 2000,
      updatedAt: 2000,
      pendingSync: false,
    },
  ];

  const pendingOps: PendingOperation[] = [
    {
      id: "op-1",
      type: "delete",
      expenseId: "srv-2",
      timestamp: 2500,
    },
    {
      id: "op-2",
      type: "upsert",
      expenseId: "local-1",
      payload: {
        id: "local-1",
        title: "Offline Coffee",
        amount: 150,
        category: "Food",
        paymentMethod: "Cash",
        date: "2026-11-30",
        createdAt: 3000,
        updatedAt: 3000,
      },
      timestamp: 3000,
    },
  ];

  const merged = mergeServerAndPending(serverItems, pendingOps);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, "local-1");
  assert.equal(merged[0].pendingSync, true);
  assert.equal(merged[1].id, "srv-1");
  assert.equal(merged[1].pendingSync, false);
});
