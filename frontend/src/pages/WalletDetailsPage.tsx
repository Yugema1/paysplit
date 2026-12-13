import { useEffect, useState, type FormEvent } from 'react'
import './WalletDetailsPage.css'
import logo from '../assets/logo-transparent.png'

type Allocation = {
  id: string
  amount: number
  date: string
}

type Wallet = {
  id: string
  name: string
  category: string
  target: number | null
  description: string
  balance: number
  allocations?: Allocation[]
}

const STORAGE_KEY = 'paysplit-demo-wallets'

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

function formatCurrency(amount: number) {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function WalletDetailsPage() {
  const walletId = window.location.pathname.split('/')[2]

  const [wallet, setWallet] = useState<Wallet | null>(null)
  const [loading, setLoading] = useState(true)
  const [showEditForm, setShowEditForm] = useState(false)
  const [showAllocationForm, setShowAllocationForm] = useState(false)
  const [message, setMessage] = useState('')

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Savings')
  const [target, setTarget] = useState('')
  const [description, setDescription] = useState('')
  const [allocationAmount, setAllocationAmount] = useState('')

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (saved) {
        const wallets = JSON.parse(saved) as Wallet[]
        const selectedWallet = wallets.find(
          (item) => item.id === walletId,
        )

        if (selectedWallet) {
          setWallet(selectedWallet)
        }
      }
    } catch {
      setMessage('Could not load this demo wallet.')
    } finally {
      setLoading(false)
    }
  }, [walletId])

  function saveWallet(updatedWallet: Wallet) {
    const saved = localStorage.getItem(STORAGE_KEY)
    const wallets = saved ? (JSON.parse(saved) as Wallet[]) : []

    const updatedWallets = wallets.map((item) =>
      item.id === updatedWallet.id ? updatedWallet : item,
    )

    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedWallets))
    setWallet(updatedWallet)
  }

  function openEditForm() {
    if (!wallet) return

    setName(wallet.name)
    setCategory(wallet.category)
    setTarget(wallet.target?.toString() ?? '')
    setDescription(wallet.description)
    setShowEditForm(true)
    setMessage('')
  }

  function updateWallet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!wallet) return

    const targetAmount = target.trim() === '' ? null : Number(target)

    if (
      targetAmount !== null &&
      (!Number.isFinite(targetAmount) || targetAmount <= 0)
    ) {
      setMessage('Please enter a valid positive target amount.')
      return
    }

    try {
      const updatedWallet: Wallet = {
        ...wallet,
        name: name.trim(),
        category,
        target: targetAmount,
        description: description.trim(),
      }

      saveWallet(updatedWallet)
      setShowEditForm(false)
      setMessage('Wallet details updated successfully.')
    } catch {
      setMessage('Could not update this wallet. Please try again.')
    }
  }

  function addDemoAllocation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!wallet) return

    const amount = Number(allocationAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      setMessage('Enter a valid positive allocation amount.')
      return
    }

    const allocation: Allocation = {
      id: crypto.randomUUID(),
      amount,
      date: new Date().toISOString(),
    }

    const updatedWallet: Wallet = {
      ...wallet,
      balance: wallet.balance + amount,
      allocations: [...(wallet.allocations ?? []), allocation],
    }

    try {
      saveWallet(updatedWallet)
      setAllocationAmount('')
      setShowAllocationForm(false)
      setMessage('Demo allocation added successfully.')
    } catch {
      setMessage('Could not save the demo allocation.')
    }
  }

  if (loading) {
    return <main className="wallet-details-page">Loading wallet...</main>
  }

  if (!wallet) {
    return (
      <main className="wallet-details-page">
        <header className="details-header">
          <a href="/wallets" className="details-brand">
            <img src={logo} alt="PaySplit logo" />
            <span>PaySplit</span>
          </a>
        </header>

        <section className="wallet-not-found">
          <h1>Wallet not found</h1>
          <p>This wallet may have been deleted or may no longer exist.</p>
          <a href="/wallets">← Back to My Wallets</a>
        </section>
      </main>
    )
  }

  const progress =
    wallet.target && wallet.target > 0
      ? Math.min((wallet.balance / wallet.target) * 100, 100)
      : null

  const remaining =
    wallet.target !== null
      ? Math.max(wallet.target - wallet.balance, 0)
      : null

  const allocations = [...(wallet.allocations ?? [])].reverse()

  return (
    <main className="wallet-details-page">
      <header className="details-header">
        <a href="/dashboard" className="details-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>PaySplit</span>
        </a>

        <nav className="details-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/wallets" className="active">Destination</a>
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
            <span>Available Balance</span>
            <strong>{formatCurrency(wallet.balance)}</strong>
            <small>{wallet.category} wallet</small>
          </div>

          <div className="details-target-card">
            <span>Wallet Target</span>
            <strong>
              {wallet.target !== null
                ? formatCurrency(wallet.target)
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
                  <span>{formatCurrency(remaining ?? 0)} remaining</span>
                </div>
              </>
            ) : (
              <small>You have not set a target for this wallet.</small>
            )}
          </div>

          <div className="details-allocation-card">
            <span>Total Allocations</span>
            <strong>{wallet.allocations?.length ?? 0}</strong>
            <small>Demo allocations recorded</small>
          </div>
        </section>

        <section className="allocation-section">
          <div className="allocation-heading">
            <div>
              <h2>Allocation History</h2>
              <p>Review the demo allocations recorded for this wallet.</p>
            </div>

            <button
              className="add-allocation-button"
              onClick={() => {
                setShowAllocationForm(true)
                setMessage('')
              }}
            >
              + Add Allocation
            </button>
          </div>

          {allocations.length === 0 ? (
            <div className="allocation-empty-state">
              <div className="allocation-empty-icon">＋</div>
              <h3>No allocations yet</h3>
              <p>
                This wallet has no recorded demo allocations.
                Add one to see how its balance and target progress change.
              </p>
              <button onClick={() => setShowAllocationForm(true)}>
                Add First Allocation
              </button>
            </div>
          ) : (
            <div className="allocation-table-wrapper">
              <table className="allocation-table">
                <thead>
                  <tr>
                    <th>DESCRIPTION</th>
                    <th>DATE</th>
                    <th>AMOUNT</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>
                  {allocations.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="allocation-name">
                          <span>＋</span>
                          <div>
                            <strong>Demo allocation</strong>
                            <small>Wallet balance update</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        {new Date(item.date).toLocaleDateString('en-NG', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      <td className="allocation-amount">
                        +{formatCurrency(item.amount)}
                      </td>

                      <td>
                        <span className="allocation-status">Recorded</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="details-demo-note">
          Demo mode: allocations update only the wallet data stored in this
          browser. No bank account or real money is involved.
        </div>
      </section>

      {showEditForm && (
        <div
          className="details-modal-overlay"
          onClick={() => setShowEditForm(false)}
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
                  maxLength={50}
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
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>

              <div className="details-form-field">
                <label htmlFor="edit-wallet-target">Target Amount</label>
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
                <label htmlFor="edit-wallet-description">Description</label>
                <textarea
                  id="edit-wallet-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  maxLength={200}
                />
              </div>

              <div className="details-modal-actions">
                <button
                  type="button"
                  className="details-cancel-button"
                  onClick={() => setShowEditForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="details-save-button">
                  Save Changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {showAllocationForm && (
        <div
          className="details-modal-overlay"
          onClick={() => setShowAllocationForm(false)}
        >
          <section
            className="details-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="allocation-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="details-modal-heading">
              <div>
                <p>DEMO MODE</p>
                <h2 id="allocation-title">Add Allocation</h2>
                <span>
                  This records a simulated amount in your wallet.
                </span>
              </div>

              <button
                className="details-modal-close"
                onClick={() => setShowAllocationForm(false)}
                aria-label="Close allocation form"
              >
                ×
              </button>
            </div>

            <form onSubmit={addDemoAllocation}>
              <div className="details-form-field">
                <label htmlFor="allocation-amount">Allocation Amount</label>
                <div className="details-amount-input">
                  <span>₦</span>
                  <input
                    id="allocation-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="Enter an amount"
                    value={allocationAmount}
                    onChange={(event) =>
                      setAllocationAmount(event.target.value)
                    }
                    required
                  />
                </div>
              </div>

              <div className="allocation-demo-warning">
                This is only a demonstration. It will increase the displayed
                wallet balance in your browser. It will not transfer money.
              </div>

              <div className="details-modal-actions">
                <button
                  type="button"
                  className="details-cancel-button"
                  onClick={() => setShowAllocationForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="details-save-button">
                  Record Allocation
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