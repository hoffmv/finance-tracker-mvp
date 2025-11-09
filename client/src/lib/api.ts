// client/src/lib/api.ts
export const API_BASE = '/api';

async function j<T>(res: Response): Promise<T> {
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export const Accounts = {
  list: () => fetch(`${API_BASE}/accounts`).then(j),
  create: (payload: any) =>
    fetch(`${API_BASE}/accounts`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    }).then(j),
  delete: (id: number | string) =>
    fetch(`${API_BASE}/accounts/${id}`, { method: 'DELETE' }) // backend already supports this
};
