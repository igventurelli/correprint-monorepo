export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:3001').replace(/\/$/, '')

export function apiFetch(path: string, init?: RequestInit) {
  return fetch(`${API_URL}${path}`, init)
}

export function apiUrl(path: string) {
  return `${API_URL}${path}`
}
