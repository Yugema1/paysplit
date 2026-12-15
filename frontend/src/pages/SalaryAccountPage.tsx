import { useEffect, useState, type FormEvent } from 'react'
import './SalaryAccountPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest, clearAccessToken } from '../services/api'

interface SalaryAccount {
  id: string
  demo_bank_name: string
  demo_account_name: string
  demo_account_reference: string
  status: string
  employer_name: string | null
  demo_monthly_salary_amount: string | number | null
  expected_salary_day: number | null
  created_at: string
  updated_at: string
}

function SalaryAccountPage() {
  const [account, setAccount] = useState<SalaryAccount | null>(null)

  const [employerName, setEmployerName] = useState('')
  const [salaryAmount, setSalaryAmount] = useState('')
  const [salaryDay, setSalaryDay] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadAccount() {
      try {
        const data = await apiRequest<SalaryAccount>(
          '/api/salary-account/me'
        )

        setAccount(data)
        setEmployerName(data.employer_name || '')
        setSalaryAmount(
          data.demo_monthly_salary_amount?.toString() || ''
        )
        setSalaryDay(
          data.expected_salary_day?.toString() || ''
        )
      } catch (err) {
        if (
          err instanceof Error &&
          err.message.includes('session has expired')
        ) {
          return
        }

        // A missing account is an expected first-time state.
        setAccount(null)
      } finally {
        setLoading(false)
      }
    }

    loadAccount()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setError('')
    setSuccess('')

    const trimmedEmployer = employerName.trim()
    const amount = Number(salaryAmount)
    const day = Number(salaryDay)

    if (trimmedEmployer.length < 2) {
      setError('Enter a valid fictional employer name.')
      return
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a valid demonstration salary amount.')
      return
    }

    if (!Number.isInteger(day) || day < 1 || day > 31) {
      setError('Enter a valid payday between 1 and 31.')
      return
    }

    setSaving(true)

    try {
      const payload = {
        employer_name: trimmedEmployer,
        demo_monthly_salary_amount: salaryAmount,
        expected_salary_day: day,
      }

      const data = account
        ? await apiRequest<SalaryAccount>(
            '/api/salary-account/me',
            {
              method: 'PATCH',
              body: JSON.stringify(payload),
            }
          )
        : await apiRequest<SalaryAccount>(
            '/api/salary-account/me',
            {
              method: 'POST',
              body: JSON.stringify(payload),
            }
          )

      setAccount(data)
      setEmployerName(data.employer_name || '')
      setSalaryAmount(
        data.demo_monthly_salary_amount?.toString() || ''
      )
      setSalaryDay(
        data.expected_salary_day?.toString() || ''
      )

      setSuccess(
        account
          ? 'Your demo salary account details have been updated.'
          : 'Your demo salary account has been created successfully.'
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save salary account details.'
      )
    } finally {
      setSaving(false)
    }
  }

  function handleLogout() {
    clearAccessToken()
    window.location.replace('/login')
  }

  function formatDemoSalary(
    amount: string | number | null
  ): string {
    if (amount === null || amount === undefined || amount === '') {
      return 'Not configured'
    }

    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(Number(amount))
  }

  if (loading) {
    return (
      <main className="dashboard-page salary-account-page">
        <p className="salary-loading">Loading salary account...</p>
      </main>
    )
  }

  return (
    <main className="dashboard-page salary-account-page">
      <header className="dashboard-header">
        <a href="/" className="dashboard-brand">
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
          <a href="/dashboard" className="salary-back-link">
            Back to Dashboard
          </a>

          <button
            className="salary-logout-button"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </header>

      <section className="salary-page-heading">
        <div>
          <p className="salary-eyebrow">ACCOUNT MANAGEMENT</p>
          <h1>Salary Account</h1>
          <p>
            Manage your PaySplit demo salary account and expected payday.
          </p>
        </div>
      </section>

      {error && (
        <div className="salary-message salary-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="salary-message salary-success" role="status">
          {success}
        </div>
      )}

      <section className="salary-account-layout">
        <div className="salary-account-main">
          <div className="salary-account-card">
            <div className="salary-card-heading">
              <div>
                <span className="salary-card-label">
                  PAYSplit DEMO BANK
                </span>
                <h2>Salary Account</h2>
              </div>

              <span className="salary-card-icon">₦</span>
            </div>

            {account ? (
              <>
                <div className="salary-account-number">
                  <span>Demo account reference</span>
                  <strong>{account.demo_account_reference}</strong>
                </div>

                <div className="salary-account-holder">
                  <div>
                    <span>Account name</span>
                    <strong>{account.demo_account_name}</strong>
                  </div>

                  <div>
                    <span>Bank</span>
                    <strong>{account.demo_bank_name}</strong>
                  </div>
                </div>

                <div className="salary-card-footer">
                  <span>DEMONSTRATION ACCOUNT</span>
                  <span>PaySplit</span>
                </div>
              </>
            ) : (
              <div className="salary-empty-account">
                <div className="salary-empty-icon">＋</div>
                <h3>No salary account yet</h3>
                <p>
                  Set up your fictional PaySplit demo salary account
                  using the form.
                </p>
              </div>
            )}
          </div>

          <div className="salary-information-card">
            <div className="salary-section-heading">
              <div>
                <h2>Account Information</h2>
                <p>Your salary account configuration.</p>
              </div>
            </div>

            {account ? (
              <div className="salary-information-list">
                <div>
                  <span>Account status</span>
                  <strong
                    className={`salary-account-status status-${account.status.toLowerCase()}`}
                  >
                    {account.status}
                  </strong>
                </div>

                <div>
                  <span>Employer</span>
                  <strong>
                    {account.employer_name || 'Not configured'}
                  </strong>
                </div>

                <div>
                  <span>Monthly demo salary</span>
                  <strong>
                    {formatDemoSalary(
                      account.demo_monthly_salary_amount
                    )}
                  </strong>
                </div>

                <div>
                  <span>Expected payday</span>
                  <strong>
                    {account.expected_salary_day
                      ? `Day ${account.expected_salary_day} of each month`
                      : 'Not configured'}
                  </strong>
                </div>

                <div>
                  <span>Account type</span>
                  <strong>Demo Salary Account</strong>
                </div>
              </div>
            ) : (
              <p className="salary-empty-information">
                Your account information will appear here after setup.
              </p>
            )}
          </div>
        </div>

        <aside className="salary-setup-card">
          <div className="salary-section-heading">
            <div>
              <h2>
                {account
                  ? 'Update Salary Details'
                  : 'Set Up Salary Account'}
              </h2>

              <p>
                {account
                  ? 'Update your demonstration salary information.'
                  : 'Enter fictional details to configure your demo salary account.'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="employer-name">
              Employer Name
            </label>

            <input
              id="employer-name"
              type="text"
              placeholder="e.g. Demo Technologies Ltd"
              value={employerName}
              onChange={(event) =>
                setEmployerName(event.target.value)
              }
              maxLength={150}
              required
            />

            <small>
              Use a fictional employer name for this demonstration.
            </small>

            <label htmlFor="salary-amount" style={{ marginTop: '20px' }}>
              Monthly Salary Amount (Demo)
            </label>

            <input
              id="salary-amount"
              type="number"
              min="0.01"
              step="0.01"
              placeholder="e.g. 250000"
              value={salaryAmount}
              onChange={(event) =>
                setSalaryAmount(event.target.value)
              }
              required
            />

            <small>
              Enter a fictional amount. This is not actual income information.
            </small>

            <label htmlFor="salary-day" style={{ marginTop: '20px' }}>
              Expected Payday
            </label>

            <input
              id="salary-day"
              type="number"
              min="1"
              max="31"
              placeholder="e.g. 25"
              value={salaryDay}
              onChange={(event) =>
                setSalaryDay(event.target.value)
              }
              required
            />

            <small>
              Enter a day between 1 and 31.
            </small>

            <button
              type="submit"
              className="salary-submit-button"
              disabled={saving}
            >
              {saving
                ? 'Saving...'
                : account
                  ? 'Save Changes'
                  : 'Create Demo Account'}
            </button>
          </form>

          <div className="salary-setup-note">
            <span>ⓘ</span>
            <p>
              This is a demonstration setup. It does not connect to a
              real bank or process salary payments.
            </p>
          </div>
        </aside>
      </section>

      <p className="demo-disclaimer">
        PaySplit demonstration environment. No real financial
        transactions are processed.
      </p>
    </main>
  )
}

export default SalaryAccountPage