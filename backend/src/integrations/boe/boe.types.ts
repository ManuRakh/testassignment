export type ProductItem = {
  id: string;
  name: string;
  rate: number;
  unit: string;
  date?: string;
  source: string;
};

export type ProductsPayload = {
  category: string;
  products: ProductItem[];
  history: Record<string, { date: string; rate: number }[]>;
  source: string;
  warning?: string;
  fetchedAt: string;
};

export type HistoryRow = {
  series: string;
  date: string;
  rate: number;
  unit: string;
};
