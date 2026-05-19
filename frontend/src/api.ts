const API_BASE = import.meta.env.VITE_API_URL || '/api';

export type Product = {
  id: string;
  name: string;
  rate: number;
  unit: string;
  date?: string;
  source?: string;
};

export type ProductsResponse = {
  category: string;
  products: Product[];
  history?: Record<string, { date: string; rate: number }[]>;
  source?: string;
  warning?: string;
  fetchedAt?: string;
};

export type CompareRequest = {
  category: string;
  amount?: number;
  ltv?: number;
  termYears?: number;
  preference?: string;
};

export type CompareResponse = {
  analysis: string;
  criteria: CompareRequest;
  model?: string;
};

export type RecommendationResponse = {
  recommendation: string;
  criteria: string;
  model?: string;
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || data.detail || 'Request failed');
  }
  return data as T;
}

export const api = {
  getProducts: (category: string) =>
    request<ProductsResponse>(`/products/${category}`),

  compare: (body: CompareRequest) =>
    request<CompareResponse>('/compare', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getRecommendations: (criteria: string, category: string) =>
    request<RecommendationResponse>(
      `/recommendations?criteria=${encodeURIComponent(criteria)}&category=${category}`,
    ),
};
