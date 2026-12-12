export type Chain = {
  id: string;
  slug: string;
  name: string;
  description: string;
  color: string;
  logoUrl?: string | null;
};

export type Branch = {
  id: string;
  chainId: string;
  name: string;
  citySlug: string;
  neighborhood: string | null;
  address: string;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  hours: string | null;
  active: boolean;
};

export type Category = { slug: string; name: string; icon: string };

export type Product = {
  id: string;
  name: string;
  brand: string;
  barcode: string | null;
  categorySlug: string;
  description: string;
  size: string; // p.sh. "2 L"
  imageUrl?: string | null;
  createdAt?: string;
  active: boolean;
};

export type PriceRec = {
  productId: string;
  branchId: string;
  price: number;
  previousPrice: number | null;
  currency: "EUR";
  updatedAt: string; // ISO
  source: string; // admin | csv | api | feed | demo
  verified: "verified" | "unverified" | "demo";
};

export type Promo = {
  id: string;
  productId: string;
  branchId: string;
  originalPrice: number;
  promoPrice: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
};

export type HistoryPoint = { productId: string; branchId: string; price: number; recordedAt: string };

export type Dataset = {
  isDemo: boolean;
  chains: Chain[];
  branches: Branch[];
  products: Product[];
  prices: PriceRec[];
  promotions: Promo[];
  history: HistoryPoint[];
};

/** Një çmim i veprueshëm për një produkt në një degë (pas aplikimit të promocioneve). */
export type Offer = {
  productId: string;
  branch: Branch;
  chain: Chain;
  price: number;
  originalPrice: number | null; // çmimi para zbritjes/promocionit
  discountPct: number; // 0 nëse nuk ka
  promoStartsAt: string | null;
  promoEndsAt: string | null;
  updatedAt: string;
  source: string;
  verified: PriceRec["verified"];
  stale: boolean; // i vjetër (>14 ditë) ose i pa-verifikuar
};

export type ProductView = {
  product: Product;
  category: Category | undefined;
  offers: Offer[]; // të renditura nga më i lirë
  best: Offer | null;
  maxDiscount: number;
};

export type BasketItem = { productId: string; qty: number };

export type BasketRow = {
  branch: Branch;
  chain: Chain;
  total: number;
  missing: { productId: string; name: string }[];
  complete: boolean;
  lines: { productId: string; name: string; qty: number; unit: number; sum: number }[];
};

export type SplitLine = { productId: string; name: string; qty: number; unit: number; sum: number; chainName: string; branchName: string };
export type SplitBasket = { total: number; lines: SplitLine[]; stores: number; saving: number };

export type BasketResult = {
  split: SplitBasket | null; // "rruga më e lirë": çdo produkt aty ku është më lirë (vetëm nëse kursen ≥ €0.01 dhe përfshin ≥2 markete)
  complete: BasketRow[]; // të renditura nga më i lirë
  incomplete: BasketRow[]; // të renditura nga më pak produkte që mungojnë
  cheapest: BasketRow | null;
  savingVsSecond: number | null; // ndryshimi me të dytin më të lirë
  savingVsMostExpensive: number | null;
};
