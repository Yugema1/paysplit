import { useEffect, useState, type FormEvent } from 'react'
import './WalletsPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest } from '../services/api'

type Wallet = {
  id: string
  name: string
  category: string
  target: number | string | null
  description: string
  balance: number | string
  created_at: string
}

type BackendSplitRule = {
  id: string
  name: string
  wallet_id: string | null
  beneficiary_id: string | null
  method: string
  value: number | string
  priority: number
  status: 'Active' | 'Paused' | 'Draft'
  created_at: string
  updated_at: string
}

const categories = [
  'Savings',
  'Emergency',
  'Rent',
  'Bills',
  'Education',
  'Travel',
  'Investment',
  'Other',
]

function WalletsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [rules, setRules] = useState<BackendSplitRule[]>([])
  const [showForm, setShowForm] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Savings')
  const [target, setTarget] = useState('')
  const [description, setDescription] = useState('')

  async function loadWalletData() {
    setLoading(true)

    try {
      const [walletData, ruleData] = await Promise.all([
        apiRequest<Wallet[]>('/api/wallets'),
        apiRequest<BackendSplitRule[]>('/api/split-rules'),
      ])

      setWallets(walletData)
      setRules(ruleData)
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not load your wallets. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadWalletData()
  }, [])

  const totalBalance = wallets.reduce(
    (total, wallet) => total + Number(wallet.balance || 0),
    0,
  )

  const activeRules = rules.filter(
    (rule) => rule.status === 'Active',
  )

  function getWalletRule(walletId: string) {
    return rules.find((rule) => rule.wallet_id === walletId)
  }

  function formatAmount(amount: number | string | null) {
    return Number(amount ?? 0).toLocaleString('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  }

  async function deleteWallet(walletId: string) {
    const wallet = wallets.find((item) => item.id === walletId)

    if (!wallet) return

    const confirmed = window.confirm(
      `Delete the wallet "${wallet.name}"? This action cannot be undone.`,
    )

    if (!confirmed) return

    setDeletingId(walletId)
    setMessage('')

    try {
      await apiRequest(`/api/wallets/${walletId}`, {
        method: 'DELETE',
      })

      await loadWalletData()
      setMessage('Wallet deleted successfully.')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not delete this wallet. Please try again.',
      )
    } finally {
      setDeletingId(null)
    }
  }

  async function saveWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const targetAmount =
      target.trim() === '' ? null : Number(target)

    if (
      targetAmount !== null &&
      (!Number.isFinite(targetAmount) || targetAmount <= 0)
    ) {
      setMessage('Please enter a valid positive target amount.')
      return
    }

    if (!name.trim()) {
      setMessage('Please enter a wallet name.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      await apiRequest<Wallet>('/api/wallets', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          category,
          target: targetAmount,
          description: description.trim(),
        }),
      })

      await loadWalletData()

      setName('')
      setCategory('Savings')
      setTarget('')
      setDescription('')
      setShowForm(false)
      setMessage('Your wallet was created successfully.')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not create your wallet. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  function closeForm() {
    if (saving) return

    setShowForm(false)
    setMessage('')
  }

  return (
    <main className="wallets-page">
      <header className="wallets-header">
        <a href="/dashboard" className="wallets-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>Paysplit</span>
        </a>

        <nav className="wallets-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/transactions">Transactions</a>
          <a href="/wallets" className="active">Wallets</a>
          <a href="/beneficiaries">Beneficiaries</a>
          <a href="/split-rules">Split Rules</a>
        </nav>

        <a href="/dashboard" className="back-dashboard">
          ← Dashboard
        </a>
      </header>

      <section className="wallets-content">
        <div className="wallets-page-heading">
          <div>
            <p className="wallets-eyebrow">YOUR DESTINATIONS</p>
            <h1>My Wallets</h1>
            <p>
              Organise your money around the things that matter.
            </p>
          </div>

          <button
            className="wallet-create-button"
            onClick={() => setShowForm(true)}
          >
            + Create Wallet
          </button>
        </div>

        <div className="wallets-overview">
          <div className="wallet-overview-card">
            <span>Total Wallets</span>
            <strong>{wallets.length}</strong>
          </div>

          <div className="wallet-overview-card">
            <span>Total Wallet Balance</span>
            <strong>₦{formatAmount(totalBalance)}</strong>
          </div>

          <div className="wallet-overview-card">
            <span>Active Split Rules</span>
            <strong>{activeRules.length}</strong>
          </div>
        </div>

        <section className="wallet-list-section">
          <div className="wallet-list-heading">
            <h2>All Wallets</h2>
            <span>{wallets.length} wallets</span>
          </div>

          {loading ? (
            <div className="wallets-empty-state">
              <h3>Loading your wallets...</h3>
              <p>Please wait while we retrieve your wallet records.</p>
            </div>
          ) : wallets.length === 0 ? (
            <div className="wallets-empty-state">
              <div className="wallets-empty-icon">▱</div>
              <h3>No wallet created yet</h3>
              <p>
                Create your first wallet to organise your savings,
                bills, emergency funds and other financial goals.
              </p>

              <button onClick={() => setShowForm(true)}>
                Create Your First Wallet
              </button>
            </div>
          ) : (
            <div className="wallet-cards-grid">
              {wallets.map((wallet) => {
                const balance = Number(wallet.balance || 0)
                const targetAmount =
                  wallet.target === null
                    ? null
                    : Number(wallet.target)

                const progress =
                  targetAmount && targetAmount > 0
                    ? Math.min(
                        (balance / targetAmount) * 100,
                        100,
                      )
                    : null

                const walletRule = getWalletRule(wallet.id)

                return (
                  <article
                    className="wallet-card"
                    key={wallet.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => {
                      window.location.href = `/wallets/${wallet.id}`
                    }}
                    onKeyDown={(event) => {
                      if (
                        event.key === 'Enter' ||
                        event.key === ' '
                      ) {
                        event.preventDefault()
                        window.location.href = `/wallets/${wallet.id}`
                      }
                    }}
                  >
                    <div className="wallet-card-top">
                      <div className="wallet-category-icon">▱</div>
                      <span>{wallet.category}</span>
                    </div>

                    <h3>{wallet.name}</h3>

                    <p className="wallet-description">
                      {wallet.description || 'No description added.'}
                    </p>

                    <div className="wallet-card-balance">
                      <span>Available Balance</span>
                      <strong>₦{formatAmount(wallet.balance)}</strong>
                    </div>

                    {targetAmount !== null && (
                      <div className="wallet-target">
                        <div className="wallet-target-heading">
                          <span>Target</span>
                          <strong>
                            ₦{formatAmount(targetAmount)}
                          </strong>
                        </div>

                        <div className="wallet-progress-track">
                          <div
                            className="wallet-progress-fill"
                            style={{
                              width: `${progress ?? 0}%`,
                            }}
                          />
                        </div>

                        <small>
                          {(progress ?? 0).toFixed(1)}% completed
                        </small>
                      </div>
                    )}

                    <div className="wallet-card-footer">
                      <span>Split rule</span>
                      <strong>
                        {walletRule
                          ? walletRule.status
                          : 'Not configured'}
                      </strong>
                    </div>

                    <a
                      href={
                        walletRule
                          ? '/split-rules'
                          : `/split-rules?destinationType=Wallet&destinationId=${encodeURIComponent(wallet.id)}`
                      }
                      className="wallet-split-rule-link"
                      onClick={(event) => event.stopPropagation()}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      {walletRule
                        ? 'View Split Rule →'
                        : '+ Create Split Rule'}
                    </a>

                    <button
                      type="button"
                      className="wallet-delete-button"
                      disabled={deletingId === wallet.id}
                      onClick={(event) => {
                        event.stopPropagation()
                        void deleteWallet(wallet.id)
                      }}
                      onKeyDown={(event) => event.stopPropagation()}
                    >
                      {deletingId === wallet.id
                        ? 'Deleting...'
                        : 'Delete Wallet'}
                    </button>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      </section>

      {showForm && (
        <div
          className="wallet-modal-overlay"
          onClick={closeForm}
        >
          <section
            className="wallet-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-form-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="wallet-modal-heading">
              <div>
                <p>NEW DESTINATION</p>
                <h2 id="wallet-form-title">Create Wallet</h2>
                <span>
                  Enter the details for your new wallet.
                </span>
              </div>

              <button
                className="wallet-modal-close"
                onClick={closeForm}
                aria-label="Close form"
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveWallet}>
              <div className="wallet-form-field">
                <label htmlFor="wallet-name">Wallet Name *</label>
                <input
                  id="wallet-name"
                  type="text"
                  placeholder="e.g. Emergency Fund"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={50}
                  required
                />
              </div>

              <div className="wallet-form-field">
                <label htmlFor="wallet-category">Category *</label>
                <select
                  id="wallet-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="wallet-form-field">
                <label htmlFor="wallet-target">
                  Target Amount <span>(Optional)</span>
                </label>

                <div className="wallet-amount-input">
                  <span>₦</span>
                  <input
                    id="wallet-target"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Enter target amount"
                    value={target}
                    onChange={(event) => setTarget(event.target.value)}
                  />
                </div>
              </div>

              <div className="wallet-form-field">
                <label htmlFor="wallet-description">
                  Description <span>(Optional)</span>
                </label>
                <textarea
                  id="wallet-description"
                  placeholder="What is this wallet for?"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={200}
                />
              </div>

              <div className="wallet-form-note">
                Your new wallet will start with a balance of ₦0.00.
                Setting a target does not lock funds.
              </div>

              <div className="wallet-form-actions">
                <button
                  type="button"
                  className="wallet-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="wallet-save-button"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Wallet'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {message && (
        <div className="wallet-toast" role="status">
          {message}
          <button
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      <p className="wallets-disclaimer">
        PaySplit demonstration · Wallets and balances are retrieved
        from your account. No real money is involved.
      </p>
    </main>
  )
}

export default WalletsPage
