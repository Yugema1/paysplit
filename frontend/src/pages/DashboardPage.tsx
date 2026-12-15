import { useEffect, useState } from 'react'
import './DashboardPage.css'
import logo from '../assets/logo-transparent.png'
import {
  apiRequest,
  clearAccessToken,
} from '../services/api'

type ActivityFilter =
  | 'All'
  | 'Transactions'
  | 'Wallets'
  | 'Beneficiaries'
  | 'Split Rules'

interface User {
  id: string
  full_name: string
  email: string
  is_active: boolean
}

interface Wallet {
  id: string
  name: string
  category: string
  balance: number
  target: number | null
  description: string | null
}

interface Beneficiary {
  id: string
  name: string
  category: string
  bank_name: string
  account_name: string
  account_number_masked: string
}

interface Transaction {
  id: string
  reference: string
  destination: string
  destination_type: string
  category: string
  status: string
  amount: number
  timestamp: string
}

interface SplitRule {
  id: string
  name: string
  method: string
  value: number
  priority: number
  status: string
}

interface KYCProfile {
  overall_status: string
  profile_status: string
  identity_status: string
  liveness_status: string
  liveness_required: boolean
}

interface SalaryAccount {
  id: string
  demo_bank_name: string
  demo_account_name: string
  demo_account_reference: string
  status: string
  expected_salary_day: number | null
  created_at: string
  updated_at: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(amount)

function DashboardPage() {
  const [activeFilter, setActiveFilter] =
    useState<ActivityFilter>('All')

  const [showNotification, setShowNotification] = useState(false)
  const [showProfile, setShowProfile] = useState(false)
  const [message, setMessage] = useState('')

  const [user, setUser] = useState<User | null>(null)
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [rules, setRules] = useState<SplitRule[]>([])
  const [kycProfile, setKycProfile] = useState<KYCProfile | null>(null)
  const [salaryAccount, setSalaryAccount] = useState<SalaryAccount | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const today = new Date()

  const formattedDate = today.toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [
          userData,
          walletData,
          beneficiaryData,
          transactionData,
          ruleData,
          kycData,
          salaryData,
        ] = await Promise.all([
          apiRequest<User>('/api/auth/me'),
          apiRequest<Wallet[]>('/api/wallets'),
          apiRequest<Beneficiary[]>('/api/beneficiaries'),
          apiRequest<Transaction[]>('/api/transactions?limit=5'),
          apiRequest<SplitRule[]>('/api/split-rules'),
          apiRequest<KYCProfile>('/api/kyc/me'),

          // A missing salary account is an expected first-time state.
          apiRequest<SalaryAccount>('/api/salary-account/me')
            .catch(() => null),
        ])

        setUser(userData)
        setWallets(walletData)
        setBeneficiaries(beneficiaryData)
        setTransactions(transactionData)
        setRules(ruleData)
        setKycProfile(kycData)
        setSalaryAccount(salaryData)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load dashboard information.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadDashboard()
  }, [])

  function handleDemoAction(action: string) {
    setMessage(`${action} is not available yet.`)
  }

  function handleLogout() {
    clearAccessToken()
    window.location.replace('/login')
  }

  const firstName = user?.full_name.split(' ')[0] || 'User'

  const totalWalletBalance = wallets.reduce(
    (total, wallet) => total + Number(wallet.balance),
    0
  )

  const activeRules = rules.filter(
    (rule) => rule.status === 'Active'
  )

  const showTransactions =
    activeFilter === 'All' || activeFilter === 'Transactions'

  const showWallets =
    activeFilter === 'All' || activeFilter === 'Wallets'

  const showBeneficiaries =
    activeFilter === 'All' || activeFilter === 'Beneficiaries'

  const showRules =
    activeFilter === 'All' || activeFilter === 'Split Rules'

  const hasVisibleActivity =
    (showTransactions && transactions.length > 0) ||
    (showWallets && wallets.length > 0) ||
    (showBeneficiaries && beneficiaries.length > 0) ||
    (showRules && rules.length > 0)

  return (
    <main className="dashboard-page">
      <header className="dashboard-header">
        <a href="/" className="dashboard-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>Paysplit</span>
        </a>

        <nav className="dashboard-nav">
          <a href="/dashboard" className="active">Dashboard</a>
          <a href="/transactions">Transactions</a>
          <a href="/wallets">Destination</a>
          <a href="/split-rules">Split Rules</a>
          <a href="/analytics">Analytics</a>
        </nav>

        <div className="dashboard-header-actions">
          <button
            className="header-icon-button"
            aria-label="Search"
            onClick={() => handleDemoAction('Search')}
          >
            ⌕
          </button>

          <div className="dropdown-container">
            <button
              className="header-icon-button"
              aria-label="Notifications"
              onClick={() => {
                setShowNotification(!showNotification)
                setShowProfile(false)
              }}
            >
              ♧
            </button>

            {showNotification && (
              <div className="dashboard-dropdown notification-dropdown">
                <strong>Notifications</strong>
                <p>You have no new notifications.</p>
              </div>
            )}
          </div>

          <div className="dropdown-container">
            <button
              className="profile-button"
              onClick={() => {
                setShowProfile(!showProfile)
                setShowNotification(false)
              }}
            >
              <span className="profile-avatar">
                {firstName.charAt(0).toUpperCase()}
              </span>
              <span>{firstName}</span>
              <span>⌄</span>
            </button>

            {showProfile && (
              <div className="dashboard-dropdown profile-dropdown">
                <strong>{user?.full_name || 'Loading profile...'}</strong>
                <p>{user?.email}</p>
                <a href="/profile">View Profile</a>
                <a
                  href="/login"
                  onClick={(event) => {
                    event.preventDefault()
                    handleLogout()
                  }}
                >
                  Sign out
                </a>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="dashboard-welcome">
        <div className="welcome-text">
          <p className="welcome-eyebrow">YOUR FINANCIAL OVERVIEW</p>
          <h1>
            Good {today.getHours() < 12
              ? 'Morning'
              : today.getHours() < 17
                ? 'Afternoon'
                : 'Evening'}, {firstName}!
          </h1>
          <p>{formattedDate}</p>
        </div>

        <div className="welcome-notification">
          <div className="notification-top">
            <span>♧ Notification</span>
            <button onClick={() => setShowNotification(true)}>
              View →
            </button>
          </div>

          <h3>Welcome to PaySplit</h3>
          <p>Your dashboard is connected to your account.</p>
          <div className="notification-progress">
            <span />
          </div>
        </div>

        <div className="welcome-actions">
          <button
            className="export-button"
            onClick={() => handleDemoAction('Export')}
          >
            Export ↥
          </button>

          <a href="/wallets" className="create-wallet-button">
            + Create Wallet
          </a>
        </div>
      </section>

      <section className="onboarding-banner">
        <div className="onboarding-icon">
          {kycProfile?.overall_status === 'Approved' ? '✓' : '♙'}
        </div>

        <div className="onboarding-text">
          <h3>
            {kycProfile?.overall_status === 'Approved'
              ? 'Account Verified'
              : 'Account Verification'}
          </h3>

          <p>
            {kycProfile?.overall_status === 'Approved'
              ? 'Your PaySplit demo onboarding has been completed successfully.'
              : 'Complete account verification to access additional PaySplit features.'}
          </p>
        </div>

        <a href="/kyc" className="kyc-onboarding-button">
          {kycProfile?.overall_status === 'Approved'
            ? 'View Verification'
            : 'Complete Onboarding'}
          <span>→</span>
        </a>
      </section>

      {error && (
        <div className="dashboard-toast" role="alert">
          {error}
        </div>
      )}

      <section className="account-summary">
        <div className="salary-balance">
          <p className="summary-label">Salary Account</p>

          {salaryAccount ? (
            <>
              <h2>{salaryAccount.demo_bank_name}</h2>

              <p className="account-details">
                {salaryAccount.demo_account_name}
              </p>

              <p className="salary-reference">
                Reference: {salaryAccount.demo_account_reference}
              </p>

              <div className="salary-account-meta">
                <span className={`salary-status status-${salaryAccount.status.toLowerCase()}`}>
                  {salaryAccount.status}
                </span>

                {salaryAccount.expected_salary_day && (
                  <span className="salary-payday">
                    Payday: {salaryAccount.expected_salary_day}
                  </span>
                )}
              </div>

              <a href="/salary-account" className="salary-account-link">
                View Account Details →
              </a>
            </>
          ) : (
            <>
              <h2>{loading ? 'Loading...' : 'Not connected'}</h2>

              <p className="account-details">
                {loading
                  ? 'Checking salary account...'
                  : 'No salary account created yet.'}
              </p>

              {!loading && (
                <a href="/salary-account" className="salary-account-link">
                  Set Up Salary Account →
                </a>
              )}
            </>
          )}
        </div>

        <div className="summary-card">
          <div className="summary-card-heading">
            <span>Split Allocation</span>
            <span>›</span>
          </div>
          <h2>{loading ? '...' : activeRules.length}</h2>
          <p>Active split rules</p>
        </div>

        <div className="summary-card">
          <div className="summary-card-heading">
            <span>Total in Wallets</span>
            <span>›</span>
          </div>
          <h2>
            {loading ? '...' : formatCurrency(totalWalletBalance)}
          </h2>
          <p>
            {wallets.length} wallet{wallets.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="summary-card">
          <div className="summary-card-heading">
            <span>Expected Next Split Run</span>
            <span>›</span>
          </div>
          <h2>—</h2>
          <p>
            Fund Status: <span className="unavailable">Unavailable</span>
          </p>
        </div>
      </section>

      <section className="dashboard-analytics">
        <div className="cash-flow-panel">
          <div className="panel-heading">
            <div>
              <h3>Salary Allocation &amp; Split Cash Flow</h3>
              <div className="chart-balance">
                {formatCurrency(0)}
                <span>Analytics not available yet</span>
              </div>
            </div>

            <div className="chart-controls">
              <span className="legend-item">
                <i className="legend-wallet" /> Wallets
              </span>
              <span className="legend-item">
                <i className="legend-beneficiary" /> Beneficiaries
              </span>
            </div>
          </div>

          <div className="chart-area">
            <div className="chart-y-axis">
              <span>₦65</span>
              <span>₦45</span>
              <span>₦25</span>
              <span>₦0</span>
              <span>-₦25</span>
              <span>-₦45</span>
              <span>-₦65</span>
            </div>

            <div className="chart-plot">
              <div className="chart-grid">
                {Array.from({ length: 7 }).map((_, index) => (
                  <div className="chart-grid-line" key={index} />
                ))}
                <div className="chart-zero-line" />
              </div>

              <div className="chart-months">
                <span>No cash-flow analytics available yet</span>
              </div>
            </div>
          </div>
        </div>

        <div className="salary-partition-panel" id="salary-partition">
          <div className="panel-heading">
            <h3>Salary Partition</h3>
            <button onClick={() => window.location.href = '/split-rules'}>
              See rules →
            </button>
          </div>

          <div className="partition-chart">
            <div className="partition-ring">
              <div className="partition-center">
                <span>Active Rules</span>
                <strong>{loading ? '...' : activeRules.length}</strong>
                <small>Configured rules</small>
              </div>
            </div>
          </div>

          <div className="partition-legend">
            <div>
              <strong>{wallets.length}</strong>
              <span>Wallets</span>
            </div>
            <div>
              <strong>{beneficiaries.length}</strong>
              <span>Beneficiaries</span>
            </div>
          </div>
        </div>
      </section>

      <section className="dashboard-bottom">
        <div className="activity-panel" id="recent-activity">
          <div className="activity-heading">
            <h3>Recent Activity &amp; Splits</h3>

            <div className="activity-controls">
              <div className="activity-filters">
                {(
                  ['All', 'Transactions', 'Wallets', 'Beneficiaries', 'Split Rules'] as ActivityFilter[]
                ).map((filter) => (
                  <button
                    key={filter}
                    className={activeFilter === filter ? 'selected' : ''}
                    onClick={() => setActiveFilter(filter)}
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="activity-table-wrapper">
            <a href="/transactions" className="wallet-dashboard-link">
              View Full Ledger →
            </a>

            <table className="activity-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Destination / Rule</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Amount</th>
                </tr>
              </thead>

              <tbody>
                {showTransactions && transactions.map((transaction) => (
                  <tr key={`transaction-${transaction.id}`}>
                    <td>↗</td>
                    <td>{transaction.destination}</td>
                    <td>{transaction.category}</td>
                    <td>
                      {new Date(transaction.timestamp).toLocaleDateString('en-GB')}
                    </td>
                    <td>{transaction.status}</td>
                    <td>{formatCurrency(Number(transaction.amount))}</td>
                  </tr>
                ))}

                {showWallets && wallets.map((wallet) => (
                  <tr key={`wallet-${wallet.id}`}>
                    <td>▱</td>
                    <td>{wallet.name}</td>
                    <td>{wallet.category}</td>
                    <td>—</td>
                    <td>Available</td>
                    <td>{formatCurrency(Number(wallet.balance))}</td>
                  </tr>
                ))}

                {showBeneficiaries && beneficiaries.map((beneficiary) => (
                  <tr key={`beneficiary-${beneficiary.id}`}>
                    <td>↗</td>
                    <td>{beneficiary.name}</td>
                    <td>{beneficiary.bank_name}</td>
                    <td>—</td>
                    <td>Configured</td>
                    <td>—</td>
                  </tr>
                ))}

                {showRules && rules.map((rule) => (
                  <tr key={`rule-${rule.id}`}>
                    <td>⇄</td>
                    <td>{rule.name}</td>
                    <td>Split Rule · {rule.method}</td>
                    <td>—</td>
                    <td>{rule.status}</td>
                    <td>
                      {Number(rule.value).toLocaleString('en-NG')}
                      {rule.method === 'Percentage' ? '%' : ' NGN'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!loading && !hasVisibleActivity && (
              <div className="empty-activity">
                <div className="empty-activity-icon">↗</div>
                <h3>No activity yet</h3>
                <p>Transactions will appear here when available.</p>
              </div>
            )}
          </div>
        </div>

        <div className="wallets-panel" id="wallets">
          <div className="panel-heading">
            <h3>Wallets</h3>
            <span>›</span>
          </div>

          {wallets.length > 0 ? (
            <div className="wallet-list">
              {wallets.slice(0, 5).map((wallet) => (
                <a
                  href={`/wallets/${wallet.id}`}
                  className="wallet-dashboard-link"
                  key={wallet.id}
                >
                  <strong>{wallet.name}</strong>
                  <span>{wallet.category}</span>
                  <strong>{formatCurrency(Number(wallet.balance))}</strong>
                </a>
              ))}
            </div>
          ) : (
            <div className="empty-wallets">
              <div className="wallet-empty-icon">▱</div>
              <h3>{loading ? 'Loading wallets...' : 'No wallet yet'}</h3>
              <p>You have no wallet to display yet.</p>
              <a href="/wallets" className="wallet-dashboard-link">
                Create Wallet
              </a>
            </div>
          )}
        </div>
      </section>

      {message && (
        <div className="dashboard-toast" role="status">
          <span>{message}</span>
          <button onClick={() => setMessage('')} aria-label="Dismiss message">
            ×
          </button>
        </div>
      )}

      <p className="demo-disclaimer">
        PaySplit demonstration environment. No real financial transactions
        are processed.
      </p>
    </main>
  )
}

export default DashboardPage