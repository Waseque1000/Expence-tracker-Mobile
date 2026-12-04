export type Category =
  | "House Rent"
  | "Fixed Bazar"
  | "Utilities Bill"
  | "Food"
  | "Transport"
  | "Shopping"
  | "Bills"
  | "Medical"
  | "Other";

export type PaymentMethod = "Cash" | "Bank" | "Credit Card" | "Digital";

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: Category;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: number;
  updatedAt: number;
  pendingSync?: boolean;
}

export interface PendingOperation {
  id: string;
  type: "upsert" | "delete";
  expenseId: string;
  payload?: Expense;
  timestamp: number;
}

export const CATEGORIES: { label: Category; color: string; icon: string }[] = [
  { label: "House Rent", color: "#0284c7", icon: "home" },
  { label: "Fixed Bazar", color: "#16a34a", icon: "shopping-bag" },
  { label: "Utilities Bill", color: "#f59e0b", icon: "zap" },
  { label: "Food", color: "#ea580c", icon: "utensils" },
  { label: "Transport", color: "#3b82f6", icon: "car" },
  { label: "Shopping", color: "#ec4899", icon: "shopping-cart" },
  { label: "Bills", color: "#8b5cf6", icon: "receipt" },
  { label: "Medical", color: "#ef4444", icon: "heart-pulse" },
  { label: "Other", color: "#64748b", icon: "more-horizontal" },
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  "Cash",
  "Bank",
  "Credit Card",
  "Digital",
];
