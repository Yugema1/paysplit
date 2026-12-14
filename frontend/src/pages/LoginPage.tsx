import { useState, type FormEvent } from 'react'
import './LoginPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest, saveAccessToken } from '../services/api'

interface LoginResponse {
  access_token: string
  token_type: string
}

function LoginPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isError, setIsError] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setMessage('')
    setIsError(false)
    setIsLoading(true)

    try {
      const result = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      })

      saveAccessToken(result.access_token, remember)

      setMessage('Login successful. Redirecting...')
      window.location.href = '/dashboard'
    } catch (error) {
      setIsError(true)
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to log in. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <a href="/" className="login-close" aria-label="Return to home">
          ×
        </a>

        <div className="login-header">
          <a href="/" className="login-logo">
            <img src={logo} alt="PaySplit logo" />
          </a>

          <h1>Welcome back!</h1>

          <p>
            Please enter your details, to log in to your account
          </p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="email">Email</label>

            <input
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">Password</label>

            <div className="password-input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div className="login-options">
            <label className="remember-option">
              <input
                type="checkbox"
                name="remember"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <span>Remember me on this device</span>
            </label>

            <a href="/forgot-password" className="forgot-link">
              Forgot password
            </a>
          </div>

          {message && (
            <p
              className="login-message"
              role="status"
              style={
                isError
                  ? { background: '#fef3f2', color: '#b42318' }
                  : undefined
              }
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="login-submit"
            disabled={isLoading}
          >
            {isLoading ? 'Logging in...' : 'Confirm'}
          </button>
        </form>

        <div className="login-footer">
          <p>
            Don’t have an account?{' '}
            <a href="/register">Create One</a>
          </p>
        </div>
      </section>
    </main>
  )
}

export default LoginPage
