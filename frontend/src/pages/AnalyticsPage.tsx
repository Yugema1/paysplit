import { useEffect, useMemo, useState } from 'react'
import './AnalyticsPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest, clearAccessToken } from '../services/api'

interface Wallet {
  id: string
  name: string
  category: string
  balance: number
  target: number | null
}

interface Beneficiary {
  id: string
  name: string
  category: string
}

interface SplitRule {
  id: string
  name: string
  method: 'Fixed amount' | 'Percentage'
  value: number
  status: 'Active' | 'Paused' | 'Draft'
}

interface Transaction {
  id: string
  amount: number
  status: string
  timestamp: string
}

interface SalaryAccount {
  demo_monthly_salary_amount: number | null
  employer_name: string | null
  status: string
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
  }).format(amount)

function AnalyticsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([])
  const [rules, setRules] = useState<SplitRule[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [salaryAccount, setSalaryAccount] = useState<SalaryAccount | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showProfile, setShowProfile] = useState(false)

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const [
          walletData,
          beneficiaryData,
          ruleData,
          transactionData,
          salaryData,
        ] = await Promise.all([
          apiRequest<Wallet[]>('/api/wallets'),
          apiRequest<Beneficiary[]>('/api/beneficiaries'),
          apiRequest<SplitRule[]>('/api/split-rules'),
          apiRequest<Transaction[]>('/api/transactions?limit=100'),
          apiRequest<SalaryAccount>('/api/salary-account/me').catch(() => null),
        ])

        setWallets(walletData)
        setBeneficiaries(beneficiaryData)
        setRules(ruleData)
        setTransactions(transactionData)
        setSalaryAccount(salaryData)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load analytics information.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadAnalytics()
  }, [])

  const totalWalletBalance = useMemo(
    () => wallets.reduce((total, wallet) => total + Number(wallet.balance || 0), 0),
    [wallets]
  )

  const walletsWithTargets = wallets.filter(
    (wallet) => wallet.target !== null && Number(wallet.target) > 0
  )

  const totalWalletTargets = walletsWithTargets.reduce(
    (total, wallet) => total + Number(wallet.target || 0),
    0
  )

  const totalTargetBalance = walletsWithTargets.reduce(
    (total, wallet) => total + Number(wallet.balance || 0),
    0
  )

  const targetProgress = totalWalletTargets > 0
    ? (totalTargetBalance / totalWalletTargets) * 100
    : 0

  const activeRules = rules.filter((rule) => rule.status === 'Active')
  const pausedRules = rules.filter((rule) => rule.status === 'Paused')
  const draftRules = rules.filter((rule) => rule.status === 'Draft')

  function handleLogout() {
    clearAccessToken()
    window.location.replace('/login')
  }

  const firstName = 'Account'

  return (
    <main className="analytics-page">
      <header className="analytics-header">
        <a href="/dashboard" className="analytics-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>PaySplit</span>
        </a>

        <nav className="analytics-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/transactions">Transactions</a>
          <a href="/wallets">Destination</a>
          <a href="/split-rules">Split Rules</a>
          <a href="/analytics" className="active">Analytics</a>
        </nav>

        <div className="analytics-account">
          <button
            className="analytics-profile-button"
            onClick={() => setShowProfile(!showProfile)}
          >
            <span className="analytics-avatar">A</span>
            <span>{firstName}</span>
            <span>⌄</span>
          </button>

          {showProfile && (
            <div className="analytics-profile-menu">
              <a href="/profile">View Profile</a>
              <button onClick={handleLogout}>Sign out</button>
            </div>
          )}
        </div>
      </header>

      <section className="analytics-hero">
        <div>
          <p className="analytics-eyebrow">PAYSplit OVERVIEW</p>
          <h1>Analytics</h1>
          <p>Understand your configured salary allocation and wallet progress.</p>
        </div>
        <span className="analytics-demo-tag">DEMO DATA</span>
      </section>

      {error && <div className="analytics-error" role="alert">{error}</div>}

      <section className="analytics-metrics">
        <article className="analytics-metric-card">
          <div className="metric-icon blue">₦</div>
          <p>Total in Wallets</p>
          <h2>{loading ? 'Loading...' : formatCurrency(totalWalletBalance)}</h2>
          <span>Current recorded wallet balances</span>
        </article>

        <article className="analytics-metric-card">
          <div className="metric-icon green">◎</div>
          <p>Monthly Salary Plan</p>
          <h2>
            {loading
              ? 'Loading...'
              : salaryAccount?.demo_monthly_salary_amount
                ? formatCurrency(Number(salaryAccount.demo_monthly_salary_amount))
                : 'Not set'}
          </h2>
          <span>Fictional salary setup amount</span>
        </article>

        <article className="analytics-metric-card">
          <div className="metric-icon purple">↗</div>
          <p>Active Split Rules</p>
          <h2>{loading ? '...' : activeRules.length}</h2>
          <span>{rules.length} configured rules in total</span>
        </article>

        <article className="analytics-metric-card">
          <div className="metric-icon orange">▤</div>
          <p>Destinations</p>
          <h2>{loading ? '...' : wallets.length + beneficiaries.length}</h2>
          <span>{wallets.length} wallets · {beneficiaries.length} beneficiaries</span>
        </article>
      </section>

      <section className="analytics-main-grid">
        <article className="analytics-panel target-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Wallet Target Progress</h2>
              <p>Progress based on current wallet balances and saved targets.</p>
            </div>
            <a href="/wallets">View wallets →</a>
          </div>

          {loading ? (
            <div className="analytics-empty">Loading wallet information...</div>
          ) : walletsWithTargets.length === 0 ? (
            <div className="analytics-empty">
              <div className="analytics-empty-icon">◎</div>
              <h3>No wallet targets yet</h3>
              <p>Add a target to a wallet to see its progress here.</p>
              <a href="/wallets">Manage wallets</a>
            </div>
          ) : (
            <>
              <div className="target-overview">
                <div>
                  <span>Combined progress</span>
                  <strong>{Math.round(targetProgress)}%</strong>
                </div>
                <div className="target-overview-amount">
                  <strong>{formatCurrency(totalTargetBalance)}</strong>
                  <span>of {formatCurrency(totalWalletTargets)}</span>
                </div>
              </div>

              <div className="target-progress-track">
                <span style={{ width: `${Math.min(targetProgress, 100)}%` }} />
              </div>

              <div className="wallet-progress-list">
                {walletsWithTargets.map((wallet) => {
                  const balance = Number(wallet.balance || 0)
                  const target = Number(wallet.target || 0)
                  const progress = target > 0 ? (balance / target) * 100 : 0

                  return (
                    <div className="wallet-progress-item" key={wallet.id}>
                      <div className="wallet-progress-top">
                        <div>
                          <strong>{wallet.name}</strong>
                          <span>{wallet.category}</span>
                        </div>
                        <strong>{Math.round(progress)}%</strong>
                      </div>
                      <div className="wallet-progress-track">
                        <span style={{ width: `${Math.min(progress, 100)}%` }} />
                      </div>
                      <div className="wallet-progress-amounts">
                        <span>{formatCurrency(balance)}</span>
                        <span>Target: {formatCurrency(target)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </article>

        <article className="analytics-panel execution-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Split Rule Overview</h2>
              <p>Current configuration status.</p>
            </div>
            <a href="/split-rules">Manage →</a>
          </div>

          <div className="rule-total">
            <strong>{loading ? '...' : rules.length}</strong>
            <span>Total configured rules</span>
          </div>

          <div className="rule-status-list">
            <div>
              <span><i className="status-dot active-dot" /> Active</span>
              <strong>{loading ? '...' : activeRules.length}</strong>
            </div>
            <div>
              <span><i className="status-dot paused-dot" /> Paused</span>
              <strong>{loading ? '...' : pausedRules.length}</strong>
            </div>
            <div>
              <span><i className="status-dot draft-dot" /> Draft</span>
              <strong>{loading ? '...' : draftRules.length}</strong>
            </div>
          </div>

          <div className="analytics-note">
            <strong>Execution history unavailable</strong>
            <p>Configured rules are shown here. No completed split runs are currently recorded.</p>
          </div>
        </article>
      </section>

      <section className="analytics-main-grid analytics-secondary-grid">
        <article className="analytics-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Configured Split Rules</h2>
              <p>Review the rules currently saved to your account.</p>
            </div>
            <a href="/split-rules">View all →</a>
          </div>

          {loading ? (
            <div className="analytics-empty">Loading split rules...</div>
          ) : rules.length === 0 ? (
            <div className="analytics-empty">
              <h3>No split rules configured</h3>
              <p>Create a rule to define how your demonstration salary should be allocated.</p>
              <a href="/split-rules">Create a split rule</a>
            </div>
          ) : (
            <div className="analytics-table-wrap">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Rule</th>
                    <th>Method</th>
                    <th>Value</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rules.map((rule) => (
                    <tr key={rule.id}>
                      <td>{rule.name}</td>
                      <td>{rule.method}</td>
                      <td>
                        {rule.method === 'Percentage'
                          ? `${Number(rule.value)}%`
                          : formatCurrency(Number(rule.value))}
                      </td>
                      <td>
                        <span className={`rule-status-badge ${rule.status.toLowerCase()}`}>
                          {rule.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="analytics-panel summary-panel">
          <div className="analytics-panel-heading">
            <div>
              <h2>Activity Summary</h2>
              <p>Available account records.</p>
            </div>
          </div>

          <div className="summary-line">
            <span>Transaction records</span>
            <strong>{loading ? '...' : transactions.length}</strong>
          </div>
          <div className="summary-line">
            <span>Wallets</span>
            <strong>{loading ? '...' : wallets.length}</strong>
          </div>
          <div className="summary-line">
            <span>Beneficiaries</span>
            <strong>{loading ? '...' : beneficiaries.length}</strong>
          </div>
          <div className="summary-line">
            <span>Salary account</span>
            <strong>{loading ? '...' : salaryAccount ? salaryAccount.status : 'Not set'}</strong>
          </div>

          <div className="analytics-note">
            <strong>Cash-flow analytics unavailable</strong>
            <p>Historical inflows, distributions, and successful split execution are not available because no execution history is recorded.</p>
          </div>
        </article>
      </section>

      <footer className="analytics-disclaimer">
        PaySplit demonstration environment. All displayed salary and wallet information is fictional.
        No real financial transactions are processed.
      </footer>
    </main>
  )
}

export default AnalyticsPage
