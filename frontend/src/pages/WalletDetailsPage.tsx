import { useEffect, useState, type FormEvent } from 'react'
import './WalletDetailsPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest } from '../services/api'

type Wallet = {
  id: string
  name: string
  category: string
  target: number | string | null
  description: string | null
  balance: number | string
  created_at: string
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

function formatCurrency(amount: number | string) {
  return `₦${Number(amount).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function WalletDetailsPage() {
  const walletId = window.location.pathname.split('/')[2]

  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEditForm, setShowEditForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Savings')
  const [target, setTarget] = useState('')
  const [description, setDescription] = useState('')

  useEffect(() => {
    async function loadWallet() {
      try {
        const data = await apiRequest<Wallet>(
          `/api/wallets/${walletId}`
        )

        setWallet(data)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load this wallet.'
        )
      } finally {
        setLoading(false)
      }
    }

    if (walletId) {
      void loadWallet()
    } else {
      setError('Invalid wallet address.')
      setLoading(false)
    }
  }, [walletId])

  function openEditForm() {
    if (!wallet) return

    setName(wallet.name)
    setCategory(wallet.category)
    setTarget(wallet.target?.toString() ?? '')
    setDescription(wallet.description ?? '')
    setShowEditForm(true)
    setMessage('')
    setError('')
  }

  async function updateWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!wallet) return

    const targetAmount =
      target.trim() === '' ? null : Number(target)

    if (
      targetAmount !== null &&
      (!Number.isFinite(targetAmount) || targetAmount <= 0)
    ) {
      setError('Please enter a valid positive target amount.')
      return
    }

    if (name.trim().length < 2) {
      setError('Wallet name must contain at least 2 characters.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const updatedWallet = await apiRequest<Wallet>(
        `/api/wallets/${wallet.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: name.trim(),
            category,
            target: targetAmount,
            description: description.trim() || null,
          }),
        }
      )

      setWallet(updatedWallet)
      setShowEditForm(false)
      setMessage('Wallet updated successfully.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not update this wallet.'
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main className="wallet-details-page">
        <p style={{ padding: '40px' }}>Loading wallet...</p>
      </main>
    )
  }

  if (!wallet) {
    return (
      <main className="wallet-details-page">
        <header className="details-header">
          <a href="/dashboard" className="details-brand">
            <img src={logo} alt="PaySplit logo" />
            <span>PaySplit</span>
          </a>
        </header>

        <section className="wallet-not-found">
          <h1>Wallet unavailable</h1>
          <p>
            {error || 'This wallet could not be found.'}
          </p>
          <a href="/wallets">← Back to My Wallets</a>
        </section>
      </main>
    )
  }

  const numericBalance = Number(wallet.balance)
  const numericTarget =
    wallet.target === null ? null : Number(wallet.target)

  const progress =
    numericTarget !== null && numericTarget > 0
      ? Math.min((numericBalance / numericTarget) * 100, 100)
      : null

  const remaining =
    numericTarget !== null
      ? Math.max(numericTarget - numericBalance, 0)
      : null

  return (
    <main className="wallet-details-page">
      <header className="details-header">
        <a href="/dashboard" className="details-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>PaySplit</span>
        </a>

        <nav className="details-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/wallets" className="active">Destinations</a>
        </nav>

        <a href="/wallets" className="details-back-link">
          ← All Wallets
        </a>
      </header>

      <section className="wallet-details-content">
        <div className="details-breadcrumb">
          <a href="/wallets">My Wallets</a>
          <span>/</span>
          <span>{wallet.name}</span>
        </div>

        <div className="details-heading">
          <div>
            <p className="details-eyebrow">WALLET DETAILS</p>
            <h1>{wallet.name}</h1>
            <p>{wallet.description || 'No description added.'}</p>
          </div>

          <button
            className="edit-wallet-button"
            onClick={openEditForm}
          >
            Edit Wallet
          </button>
        </div>

        <section className="wallet-details-summary">
          <div className="details-balance-card">
            <span>Displayed Balance</span>
            <strong>{formatCurrency(wallet.balance)}</strong>
            <small>{wallet.category} wallet</small>
          </div>

          <div className="details-target-card">
            <span>Wallet Target</span>

            <strong>
              {numericTarget !== null
                ? formatCurrency(numericTarget)
                : 'No target set'}
            </strong>

            {progress !== null ? (
              <>
                <div className="details-progress-track">
                  <div
                    className="details-progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="details-progress-info">
                  <span>{progress.toFixed(1)}% completed</span>
                  <span>
                    {formatCurrency(remaining ?? 0)} remaining
                  </span>
                </div>
              </>
            ) : (
              <small>No target has been configured.</small>
            )}
          </div>

          <div className="details-allocation-card">
            <span>Wallet Category</span>
            <strong>{wallet.category}</strong>
            <small>Configured destination</small>
          </div>
        </section>

        <section className="allocation-section">
          <div className="allocation-heading">
            <div>
              <h2>Wallet Information</h2>
              <p>Details saved to your PaySplit account.</p>
            </div>
          </div>

          <div className="wallet-information-card">
            <div>
              <span>Wallet Name</span>
              <strong>{wallet.name}</strong>
            </div>

            <div>
              <span>Category</span>
              <strong>{wallet.category}</strong>
            </div>

            <div>
              <span>Description</span>
              <strong>{wallet.description || 'Not provided'}</strong>
            </div>

            <div>
              <span>Created</span>
              <strong>
                {new Date(wallet.created_at).toLocaleDateString('en-NG', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </strong>
            </div>
          </div>
        </section>

        <div className="details-demo-note">
          PaySplit demonstration environment. Displayed balances are
          informational only. No real financial transactions are processed.
        </div>
      </section>

      {showEditForm && (
        <div
          className="details-modal-overlay"
          onClick={() => !saving && setShowEditForm(false)}
        >
          <section
            className="details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-wallet-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="details-modal-heading">
              <div>
                <p>WALLET SETTINGS</p>
                <h2 id="edit-wallet-title">Edit Wallet</h2>
              </div>

              <button
                className="details-modal-close"
                onClick={() => setShowEditForm(false)}
                disabled={saving}
                aria-label="Close edit form"
              >
                ×
              </button>
            </div>

            <form onSubmit={updateWallet}>
              <div className="details-form-field">
                <label htmlFor="edit-wallet-name">Wallet Name</label>
                <input
                  id="edit-wallet-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={100}
                  required
                />
              </div>

              <div className="details-form-field">
                <label htmlFor="edit-wallet-category">Category</label>
                <select
                  id="edit-wallet-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {categories.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="details-form-field">
                <label htmlFor="edit-wallet-target">
                  Target Amount
                </label>
                <input
                  id="edit-wallet-target"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Leave empty for no target"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                />
              </div>

              <div className="details-form-field">
                <label htmlFor="edit-wallet-description">
                  Description
                </label>
                <textarea
                  id="edit-wallet-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={500}
                />
              </div>

              {error && (
                <p className="wallet-form-error" role="alert">
                  {error}
                </p>
              )}

              <div className="details-modal-actions">
                <button
                  type="button"
                  className="details-cancel-button"
                  onClick={() => setShowEditForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="details-save-button"
                  disabled={saving}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {message && (
        <div className="details-toast" role="status">
          {message}
          <button
            onClick={() => setMessage('')}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}
    </main>
  )
}

export default WalletDetailsPage