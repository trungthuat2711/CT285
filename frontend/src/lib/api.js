// Gọi API backend; tự gắn JWT; trả lỗi tiếng Việt từ server
export async function api(path, { method = 'GET', body } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch('/api' + path, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== '/auth/login') { localStorage.clear(); location.href = '/login'; }
  if (!res.ok) throw new Error(data.error || 'Lỗi hệ thống');
  return data;
}
