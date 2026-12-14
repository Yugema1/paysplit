const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

export function getAccessToken(): string | null {
  return (
    localStorage.getItem('paysplit_access_token') ||
    sessionStorage.getItem('paysplit_access_token')
  )
}

export function saveAccessToken(
  token: string,
  remember: boolean
): void {
  localStorage.removeItem('paysplit_access_token')
  sessionStorage.removeItem('paysplit_access_token')

  const storage = remember ? localStorage : sessionStorage
  storage.setItem('paysplit_access_token', token)
}

export function clearAccessToken(): void {
  localStorage.removeItem('paysplit_access_token')
  sessionStorage.removeItem('paysplit_access_token')
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAccessToken()
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    let errorMessage = 'Something went wrong. Please try again.'

    if (typeof data?.detail === 'string') {
      errorMessage = data.detail
    } else if (Array.isArray(data?.detail)) {
      errorMessage = data.detail
        .map((item: { msg?: string }) => item.msg || 'Invalid input')
        .join(', ')
    }

    throw new Error(errorMessage)
  }

  return data as T
}
