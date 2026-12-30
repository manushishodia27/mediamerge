export async function api(path, { token, body, form } = {}) {
  const res = await fetch(`/api${path}`, {
    method: body || form ? 'POST' : 'GET',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: form || (body && JSON.stringify(body)),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.reason || data.error || res.statusText);
  return data;
}
