import { useEffect, useState, type FormEvent } from 'react'
import './ProfilePage.css'
import logo from '../assets/logo-transparent.png'
import {
  apiRequest,
  clearAccessToken,
} from '../services/api'

interface User {
  id: string
  full_name: string
  email: string
  is_active: boolean
}

interface KYCProfile {
  overall_status: string
  profile_status: string
  identity_status: string
  liveness_status: string
  liveness_required: boolean
}

interface SalaryAccount {
  demo_bank_name: string
  demo_account_name: string
  demo_account_reference: string
  status: string
  expected_salary_day: number | null
}

function ProfilePage() {
  const [user, setUser] = useState<User | null>(null)
  const [kyc, setKyc] = useState<KYCProfile | null>(null)
  const [salaryAccount, setSalaryAccount] =
    useState<SalaryAccount | null>(null)

  const [fullName, setFullName] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [copyMessage, setCopyMessage] = useState('')

  useEffect(() => {
    async function loadProfile() {
      try {
        const [userData, kycData, salaryData] = await Promise.all([
          apiRequest<User>('/api/auth/me'),
          apiRequest<KYCProfile>('/api/kyc/me'),
          apiRequest<SalaryAccount>('/api/salary-account/me')
            .catch(() => null),
        ])

        setUser(userData)
        setFullName(userData.full_name)
        setKyc(kycData)
        setSalaryAccount(salaryData)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load your profile.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')

    const trimmedName = fullName.trim()

    if (trimmedName.length < 2) {
      setError('Your name must contain at least 2 characters.')
      return
    }

    setSaving(true)

    try {
      const updatedUser = await apiRequest<User>('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: trimmedName,
        }),
      })

      setUser(updatedUser)
      setFullName(updatedUser.full_name)
      setSuccess('Your profile has been updated successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your profile.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function copyAccountReference() {
    if (!salaryAccount?.demo_account_reference) return

    try {
      await navigator.clipboard.writeText(
        salaryAccount.demo_account_reference
      )
      setCopyMessage('Demo reference copied.')
    } catch {
      setCopyMessage('Unable to copy. Please copy the reference manually.')
    }

    window.setTimeout(() => setCopyMessage(''), 3000)
  }

  function handleLogout() {
    clearAccessToken()
    window.location.replace('/login')
  }

  function getVerificationNextStep() {
    if (!kyc) return 'Verification information is unavailable.'

    if (kyc.overall_status === 'Approved') {
      return 'Your demo verification process is complete.'
    }

    if (kyc.profile_status !== 'Approved') {
      return 'Continue with your demo profile setup.'
    }

    if (kyc.identity_status !== 'Approved') {
      return 'Continue to the demo identity verification step.'
    }

    if (kyc.liveness_required && kyc.liveness_status !== 'Approved') {
      return 'Complete the simulated liveness step.'
    }

    return 'Review your verification details.'
  }

  if (loading) {
    return (
      <main className="dashboard-page profile-page">
        <p className="profile-loading">Loading your profile...</p>
      </main>
    )
  }

  return (
    <main className="dashboard-page profile-page">
      <header className="dashboard-header">
        <a href="/dashboard" className="dashboard-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>Paysplit</span>
        </a>

        <nav className="dashboard-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/transactions">Transactions</a>
          <a href="/wallets">Destination</a>
          <a href="/split-rules">Split Rules</a>
        </nav>

        <div className="dashboard-header-actions">
          <a href="/dashboard" className="profile-back-link">
            Back to Dashboard
          </a>

          <button
            className="profile-logout-button"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="profile-page-heading">
        <div>
          <p className="profile-eyebrow">ACCOUNT MANAGEMENT</p>
          <h1>My Profile</h1>
          <p>View and manage your PaySplit account information.</p>
        </div>
      </section>

      {error && (
        <div className="profile-message profile-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="profile-message profile-success" role="status">
          {success}
        </div>
      )}

      <section className="profile-layout">
        <div className="profile-main-column">
          <article className="profile-card">
            <div className="profile-card-heading">
              <div className="profile-large-avatar">
                {(user?.full_name || 'U').charAt(0).toUpperCase()}
              </div>

              <div>
                <h2>{user?.full_name || 'User'}</h2>
                <p>PaySplit Demo Account</p>
              </div>

              <span
                className={`profile-account-status ${
                  user?.is_active ? 'is-active' : 'is-inactive'
                }`}
              >
                {user?.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>

            <div className="profile-divider" />

            <form onSubmit={handleSave} className="profile-form">
              <div className="profile-section-heading">
                <div>
                  <h3>Personal Information</h3>
                  <p>Manage the profile information supported by PaySplit.</p>
                </div>
              </div>

              <div className="profile-field">
                <label htmlFor="profile-full-name">Full Name</label>
                <input
                  id="profile-full-name"
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  minLength={2}
                  maxLength={150}
                  required
                />
              </div>

              <div className="profile-field">
                <label htmlFor="profile-email">Email Address</label>
                <input
                  id="profile-email"
                  type="email"
                  value={user?.email || ''}
                  readOnly
                  disabled
                />
                <small>
                  Your registered email address cannot be changed here.
                </small>
              </div>

              <button
                type="submit"
                className="profile-save-button"
                disabled={saving || !user || fullName.trim() === user.full_name}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </article>

          <article className="profile-card">
            <div className="profile-section-heading">
              <div>
                <h3>Salary Account Details</h3>
                <p>Your configured fictional PaySplit demo account.</p>
              </div>

              <a href="/salary-account" className="profile-section-link">
                Manage →
              </a>
            </div>

            {salaryAccount ? (
              <>
                <div className="profile-account-reference">
                  <div>
                    <span>Demo Account Reference</span>
                    <strong>{salaryAccount.demo_account_reference}</strong>
                  </div>

                  <button
                    type="button"
                    onClick={copyAccountReference}
                  >
                    Copy
                  </button>
                </div>

                {copyMessage && (
                  <p className="profile-copy-message" role="status">
                    {copyMessage}
                  </p>
                )}

                <div className="profile-details-grid">
                  <div>
                    <span>Account Name</span>
                    <strong>{salaryAccount.demo_account_name}</strong>
                  </div>

                  <div>
                    <span>Demo Bank</span>
                    <strong>{salaryAccount.demo_bank_name}</strong>
                  </div>

                  <div>
                    <span>Account Status</span>
                    <strong>{salaryAccount.status}</strong>
                  </div>

                  <div>
                    <span>Expected Payday</span>
                    <strong>
                      {salaryAccount.expected_salary_day
                        ? `Day ${salaryAccount.expected_salary_day} of each month`
                        : 'Not configured'}
                    </strong>
                  </div>
                </div>
              </>
            ) : (
              <div className="profile-empty-state">
                <h4>No salary account configured</h4>
                <p>
                  Set up a fictional demo salary account to display its
                  details here.
                </p>
                <a href="/salary-account">Set Up Demo Account →</a>
              </div>
            )}
          </article>
        </div>

        <aside className="profile-side-column">
          <article className="profile-card verification-card">
            <div className="profile-section-heading">
              <div>
                <h3>Account Verification</h3>
                <p>Your demo onboarding progress.</p>
              </div>
            </div>

            <div className="verification-status-row">
              <span
                className={`verification-status ${
                  kyc?.overall_status === 'Approved'
                    ? 'verification-approved'
                    : 'verification-pending'
                }`}
              >
                {kyc?.overall_status || 'Unavailable'}
              </span>
            </div>

            <div className="verification-steps">
              <div>
                <span>Profile Basics</span>
                <strong>{kyc?.profile_status || 'Unavailable'}</strong>
              </div>

              <div>
                <span>Identity Verification</span>
                <strong>{kyc?.identity_status || 'Unavailable'}</strong>
              </div>

              {kyc?.liveness_required && (
                <div>
                  <span>Liveness Check</span>
                  <strong>{kyc.liveness_status}</strong>
                </div>
              )}
            </div>

            <div className="verification-next-step">
              <strong>Next Step</strong>
              <p>{getVerificationNextStep()}</p>
            </div>

            <a href="/kyc" className="profile-verification-link">
              View Verification Details →
            </a>
          </article>

          <article className="profile-demo-note">
            <span>ⓘ</span>
            <div>
              <strong>Demonstration Environment</strong>
              <p>
                PaySplit uses fictional demo information. Do not enter
                real bank details, identity numbers, or biometric data.
                No real financial transactions are processed.
              </p>
            </div>
          </article>
        </aside>
      </section>

      <p className="demo-disclaimer">
        PaySplit demonstration environment. No real financial
        transactions are processed.
      </p>
    </main>
  )
}

export default ProfilePage
