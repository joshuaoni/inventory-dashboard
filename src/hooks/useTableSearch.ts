import { useState, useMemo } from 'react';

export function useTableSearch<T>(
  data: T[],
  getSearchText: (item: T) => string | string[],
) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return data;
    return data.filter((item) => {
      const raw = getSearchText(item);
      const fields = Array.isArray(raw) ? raw : [raw];
      return fields.some((f) => f.toLowerCase().includes(q));
    });
  }, [data, search, getSearchText]);

  return { search, setSearch, filtered };
}
