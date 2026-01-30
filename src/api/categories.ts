const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'https://inventory.createyourmeta-iv.com';
const API_TOKEN = import.meta.env.VITE_API_TOKEN;

export interface CategoryApiResponse {
  _id: string;
  name: string;
  slug?: string;
  description?: string;
}

export interface CategoriesApiResponse {
  success: boolean;
  categories: CategoryApiResponse[];
}

export async function fetchCategories(
  token?: string
): Promise<CategoriesApiResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const authToken = token || API_TOKEN;
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${API_BASE_URL}/api/categories`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(
      errorData.message || `Failed to fetch categories: ${response.statusText}`
    );
  }

  return response.json();
}

