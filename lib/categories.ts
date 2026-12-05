export interface SystemCategory {
  id: string;
  slug: string;
  name: string;
  icon: string;
  color: string;
  kind: "expense" | "income" | "transfer" | "investment";
  sortOrder: number;
}

export const SYSTEM_CATEGORIES: SystemCategory[] = [
  {
    id: "cat_food",
    slug: "food-dining",
    name: "Food & dining",
    icon: "UtensilsCrossed",
    color: "#E07A5F",
    kind: "expense",
    sortOrder: 10,
  },
  {
    id: "cat_groceries",
    slug: "groceries",
    name: "Groceries",
    icon: "ShoppingBasket",
    color: "#78A66B",
    kind: "expense",
    sortOrder: 20,
  },
  {
    id: "cat_coffee",
    slug: "coffee-beverages",
    name: "Coffee & beverages",
    icon: "Coffee",
    color: "#B58B62",
    kind: "expense",
    sortOrder: 30,
  },
  {
    id: "cat_shopping",
    slug: "shopping",
    name: "Shopping",
    icon: "ShoppingBag",
    color: "#7C6AEF",
    kind: "expense",
    sortOrder: 40,
  },
  {
    id: "cat_transport",
    slug: "transportation",
    name: "Transportation",
    icon: "CarFront",
    color: "#4F8FBF",
    kind: "expense",
    sortOrder: 50,
  },
  {
    id: "cat_fuel",
    slug: "fuel",
    name: "Fuel",
    icon: "Fuel",
    color: "#8A7D5B",
    kind: "expense",
    sortOrder: 60,
  },
  {
    id: "cat_rent",
    slug: "rent",
    name: "Rent",
    icon: "House",
    color: "#3D5A80",
    kind: "expense",
    sortOrder: 70,
  },
  {
    id: "cat_utilities",
    slug: "electricity-utilities",
    name: "Electricity & utilities",
    icon: "Zap",
    color: "#E0A12E",
    kind: "expense",
    sortOrder: 80,
  },
  {
    id: "cat_entertainment",
    slug: "entertainment",
    name: "Entertainment",
    icon: "Clapperboard",
    color: "#C36D96",
    kind: "expense",
    sortOrder: 90,
  },
  {
    id: "cat_subscriptions",
    slug: "subscriptions",
    name: "Subscriptions",
    icon: "Repeat2",
    color: "#9A6FC4",
    kind: "expense",
    sortOrder: 100,
  },
  {
    id: "cat_health",
    slug: "healthcare",
    name: "Healthcare",
    icon: "HeartPulse",
    color: "#D75C6A",
    kind: "expense",
    sortOrder: 110,
  },
  {
    id: "cat_education",
    slug: "education",
    name: "Education",
    icon: "GraduationCap",
    color: "#5D8AC4",
    kind: "expense",
    sortOrder: 120,
  },
  {
    id: "cat_travel",
    slug: "travel",
    name: "Travel",
    icon: "Plane",
    color: "#4C9A9A",
    kind: "expense",
    sortOrder: 130,
  },
  {
    id: "cat_personal",
    slug: "personal-care",
    name: "Personal care",
    icon: "Sparkles",
    color: "#C6879B",
    kind: "expense",
    sortOrder: 140,
  },
  {
    id: "cat_bills",
    slug: "bills-emis",
    name: "Bills & EMIs",
    icon: "ReceiptText",
    color: "#8C6A55",
    kind: "expense",
    sortOrder: 150,
  },
  {
    id: "cat_investments",
    slug: "investments",
    name: "Investments",
    icon: "TrendingUp",
    color: "#0A9166",
    kind: "investment",
    sortOrder: 160,
  },
  {
    id: "cat_transfers",
    slug: "transfers",
    name: "Transfers",
    icon: "ArrowLeftRight",
    color: "#70819D",
    kind: "transfer",
    sortOrder: 170,
  },
  {
    id: "cat_misc",
    slug: "miscellaneous",
    name: "Miscellaneous",
    icon: "Shapes",
    color: "#8B95A7",
    kind: "expense",
    sortOrder: 180,
  },
  {
    id: "cat_income",
    slug: "income",
    name: "Income",
    icon: "ArrowDownLeft",
    color: "#0A9166",
    kind: "income",
    sortOrder: 190,
  },
];

export const SPENDING_CATEGORIES = SYSTEM_CATEGORIES.filter(
  (category) => category.kind === "expense",
);

export const CATEGORY_BY_ID = new Map(
  SYSTEM_CATEGORIES.map((category) => [category.id, category]),
);

export const CATEGORY_BY_SLUG = new Map(
  SYSTEM_CATEGORIES.map((category) => [category.slug, category]),
);

export const DEFAULT_CATEGORY_COLOR = "#8B95A7";
export const DEFAULT_CATEGORY_ICON = "Shapes";
