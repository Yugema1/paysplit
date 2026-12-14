const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const TOKEN_KEY = 'paysplit_access_token'

export function getAccessToken(): string | null {
  return (
    localStorage.getItem(TOKEN_KEY) ||
    sessionStorage.getItem(TOKEN_KEY)
  )
}

export function saveAccessToken(
  token: string,
  remember: boolean
): void {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)

  const storage = remember ? localStorage : sessionStorage
  storage.setItem(TOKEN_KEY, token)
}

export function clearAccessToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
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

  // Handle expired or invalid authentication centrally.
  if (response.status === 401) {
    clearAccessToken()

    // Don't redirect when the user is already on a public page.
    if (
      window.location.pathname !== '/login' &&
      window.location.pathname !== '/register'
    ) {
      window.location.replace('/login')
    }

    throw new Error('Your session has expired. Please log in again.')
  }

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