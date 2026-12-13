import { useState, type FormEvent } from 'react'
import './RegisterPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest } from '../services/api'

interface RegisterResponse {
  id: string
  full_name: string
  email: string
  is_active: boolean
}

function RegisterPage() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setMessage('')
    setIsError(false)

    if (password.length < 8) {
      setIsError(true)
      setMessage('Your password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setIsError(true)
      setMessage('Your passwords do not match.')
      return
    }

    setIsLoading(true)

    try {
      const result = await apiRequest<RegisterResponse>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({
            full_name: `${firstName.trim()} ${lastName.trim()}`,
            email: email.trim(),
            password,
          }),
        }
      )

      setMessage(
        `Account created successfully for ${result.full_name}. Redirecting to login...`
      )

      window.setTimeout(() => {
        window.location.href = '/login'
      }, 1800)
    } catch (error) {
      setIsError(true)
      setMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create your account. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="register-page">
      <section className="register-card">
        <a href="/" className="register-close" aria-label="Return to home">
          ×
        </a>

        <header className="register-header">
          <a href="/" className="register-logo">
            <img src={logo} alt="PaySplit logo" />
          </a>

          <h1>Create an account</h1>

          <p>Enter your details to create an account</p>
        </header>

        <form className="register-form" onSubmit={handleSubmit}>
          <div className="register-name-fields">
            <div className="register-field">
              <label htmlFor="firstName">First Name</label>

              <input
                type="text"
                id="firstName"
                name="firstName"
                placeholder="Enter first name"
                autoComplete="given-name"
                value={firstName}
                onChange={(event) => setFirstName(event.target.value)}
                required
              />
            </div>

            <div className="register-field">
              <label htmlFor="lastName">Last Name</label>

              <input
                type="text"
                id="lastName"
                name="lastName"
                placeholder="Enter last name"
                autoComplete="family-name"
                value={lastName}
                onChange={(event) => setLastName(event.target.value)}
                required
              />
            </div>
          </div>

          <div className="register-field">
            <label htmlFor="email">Email Address</label>

            <input
              type="email"
              id="email"
              name="email"
              placeholder="Enter your email address"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="password">Password</label>

            <input
              type="password"
              id="password"
              name="password"
              placeholder="Create a password (minimum 8 characters)"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>

          <div className="register-field">
            <label htmlFor="confirmPassword">Confirm Password</label>

            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              placeholder="Enter your password again"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>

          {message && (
            <p
              className="register-message"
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
            className="register-submit"
            disabled={isLoading}
          >
            {isLoading ? 'Creating account...' : 'Confirm'}
          </button>
        </form>

        <footer className="register-footer">
          <p>
            Already have an account?{' '}
            <a href="/login">Sign in</a>
          </p>
        </footer>
      </section>
    </main>
  )
}

export default RegisterPage
