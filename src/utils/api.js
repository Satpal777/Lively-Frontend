import { config } from './config';

export function isTokenValid() {
  const token = localStorage.getItem('aura_token');
  if (!token) return false;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const now = Math.floor(Date.now() / 1000);
    return payload.exp > now;
  } catch (e) {
    return false;
  }
}

export async function fetchWithAuth(path, options = {}) {
  const token = localStorage.getItem('aura_token');

  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const response = await fetch(`${config.API_URL}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    // Token is invalid or expired
    localStorage.removeItem('aura_token');
    localStorage.removeItem('aura_user');
    window.location.href = '/';
    throw new Error('Unauthorized');
  }

  return response;
}
