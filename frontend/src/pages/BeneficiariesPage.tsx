import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './BeneficiariesPage.css'
import logo from '../assets/logo-transparent.png'

type Beneficiary = {
  id: string
  name: string
  category: string
  bankName: string
  accountNumber: string
  accountName: string
  narration: string
  dateAdded: string
}

type SplitRule = {
  id: string
  name: string
  destinationType: 'Wallet' | 'Beneficiary'
  destinationId: string
  method: 'Fixed amount' | 'Percentage'
  value: number
  priority: number
  status: 'Active' | 'Paused' | 'Draft'
  createdAt: string
  updatedAt: string
}

type FilterStatus = 'All' | 'Active' | 'Paused'

const STORAGE_KEY = 'paysplit-demo-beneficiaries'
const RULES_STORAGE_KEY = 'paysplit-demo-split-rules'

const categories = [
  'Emergency',
  'Food & Drinks',
  'Family',
  'Personal',
  'Rent',
  'Utilities',
  'Education',
  'Bills',
  'Other',
]

const demoAccounts: Record<string, string> = {
  '0000000001': 'Alex Morgan (Demo)',
  '0000000002': 'Taylor James (Demo)',
  '0000000003': 'Jordan Lee (Demo)',
}

const demoBanks = [
  'PaySplit Demo Bank',
  'Sample Trust Bank',
  'Example Digital Bank',
]

function maskAccountNumber(accountNumber: string) {
  return `*****${accountNumber.slice(-4)}`
}

function BeneficiariesPage() {
  const currentPath = window.location.pathname
  const beneficiaryId = currentPath.split('/')[2]

  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([])
  const [splitRules, setSplitRules] = useState<SplitRule[]>([])
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('All')

  const [bankName, setBankName] = useState(demoBanks[0])
  const [category, setCategory] = useState('Emergency')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [narration, setNarration] = useState('')

  useEffect(() => {
    try {
      const savedBeneficiaries = localStorage.getItem(STORAGE_KEY)
      const savedRules = localStorage.getItem(RULES_STORAGE_KEY)

      if (savedBeneficiaries) {
        setBeneficiaries(JSON.parse(savedBeneficiaries) as Beneficiary[])
      }

      if (savedRules) {
        setSplitRules(JSON.parse(savedRules) as SplitRule[])
      }
    } catch {
      setMessage('Could not load saved demo data.')
    } finally {
      setLoading(false)
    }
  }, [])

  const selectedBeneficiary = beneficiaries.find(
    (item) => item.id === beneficiaryId,
  )

  function persistBeneficiaries(updated: Beneficiary[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
    setBeneficiaries(updated)
  }

  function persistSplitRules(updated: SplitRule[]) {
    localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(updated))
    setSplitRules(updated)
  }

  function getBeneficiaryRule(id: string) {
    return splitRules.find(
      (rule) =>
        rule.destinationType === 'Beneficiary' &&
        rule.destinationId === id,
    )
  }

  const filteredBeneficiaries = useMemo(() => {
    const query = search.trim().toLowerCase()

    return beneficiaries.filter((item) => {
      const rule = splitRules.find(
        (entry) =>
          entry.destinationType === 'Beneficiary' &&
          entry.destinationId === item.id,
      )

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.bankName.toLowerCase().includes(query) ||
        item.accountNumber.includes(query) ||
        item.category.toLowerCase().includes(query)

      const matchesStatus =
        filterStatus === 'All' ||
        (filterStatus === 'Active' && rule?.status === 'Active') ||
        (filterStatus === 'Paused' && rule?.status === 'Paused')

      return matchesSearch && matchesStatus
    })
  }, [beneficiaries, splitRules, search, filterStatus])

  function resetForm() {
    setBankName(demoBanks[0])
    setCategory('Emergency')
    setAccountNumber('')
    setAccountName('')
    setNarration('')
    setEditingId(null)
    setShowForm(false)
  }

  function openCreateForm() {
    resetForm()
    setShowForm(true)
    setMessage('')
  }

  function openEditForm(item: Beneficiary) {
    setBankName(item.bankName)
    setCategory(item.category)
    setAccountNumber(item.accountNumber)
    setAccountName(item.accountName)
    setNarration(item.narration)
    setEditingId(item.id)
    setShowForm(true)
    setMessage('')
  }

  function lookupDemoAccount(value: string) {
    const cleaned = value.replace(/\D/g, '').slice(0, 10)

    setAccountNumber(cleaned)

    if (cleaned.length === 10 && demoAccounts[cleaned]) {
      setAccountName(demoAccounts[cleaned])
      setMessage('')
    } else {
      setAccountName('')

      if (cleaned.length === 10) {
        setMessage('Account not found. Use one of the listed demo accounts.')
      } else {
        setMessage('')
      }
    }
  }

  function saveRecord(): Beneficiary | null {
    if (!accountName || !demoAccounts[accountNumber]) {
      setMessage('Please use a valid fictional demo account number.')
      return null
    }

    const beneficiary: Beneficiary = {
      id: editingId ?? crypto.randomUUID(),
      name: accountName,
      category,
      bankName,
      accountNumber,
      accountName,
      narration: narration.trim(),
      dateAdded:
        beneficiaries.find((item) => item.id === editingId)?.dateAdded ??
        new Date().toISOString(),
    }

    try {
      const updated = editingId
        ? beneficiaries.map((item) =>
            item.id === editingId ? beneficiary : item,
          )
        : [...beneficiaries, beneficiary]

      persistBeneficiaries(updated)
      return beneficiary
    } catch {
      setMessage('Could not save the Beneficiary. Please try again.')
      return null
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const wasEditing = Boolean(editingId)
    const saved = saveRecord()

    if (!saved) return

    resetForm()
    setMessage(
      wasEditing
        ? 'Demo Beneficiary updated successfully.'
        : 'Demo Beneficiary saved successfully.',
    )
  }

  function createRuleNow() {
    const saved = saveRecord()

    if (!saved) return

    window.location.href = createRuleLink(saved.id)
  }

  function deleteBeneficiary(id: string) {
    const confirmed = window.confirm(
      'Delete this demo Beneficiary? Its linked demo Split Rule will also be removed.',
    )

    if (!confirmed) return

    const updatedBeneficiaries = beneficiaries.filter(
      (item) => item.id !== id,
    )

    const updatedRules = splitRules.filter(
      (rule) =>
        !(
          rule.destinationType === 'Beneficiary' &&
          rule.destinationId === id
        ),
    )

    try {
      persistBeneficiaries(updatedBeneficiaries)
      persistSplitRules(updatedRules)
      setMessage('Demo Beneficiary and its linked Split Rule deleted.')

      if (beneficiaryId) {
        window.location.href = '/beneficiaries'
      }
    } catch {
      setMessage('Could not delete the Beneficiary.')
    }
  }

  function createRuleLink(id: string) {
    return `/split-rules?destinationType=Beneficiary&destinationId=${encodeURIComponent(id)}`
  }

  function formatDate(value: string) {
    return new Date(value).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  function renderHeader() {
    return (
      <header className="beneficiaries-header">
        <a href="/dashboard" className="beneficiaries-brand">
          <img src={logo} alt="PaySplit" />
          <span>Paysplit</span>
        </a>

        <nav className="beneficiaries-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/transactions">Transactions</a>
          <a href="/wallets" className="active">
            Destination
          </a>
          <a href="/split-rules">Split Rules</a>
        </nav>

        <div className="beneficiaries-header-actions">
          <button type="button" aria-label="Search" className="header-icon-button">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.5" />
              <path d="m16 16 4.2 4.2" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="Notifications"
            className="header-icon-button"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
              <path d="M10 21h4" />
            </svg>
          </button>

          <div className="beneficiaries-profile">
            <span className="profile-avatar">P</span>
            <span>Paul</span>
          </div>
        </div>
      </header>
    )
  }

  function renderMessage() {
    return (
      <div className="beneficiary-toast" role="status">
        <span>{message}</span>
        <button onClick={() => setMessage('')} aria-label="Dismiss message">
          ×
        </button>
      </div>
    )
  }

  function renderForm() {
    return (
      <div className="beneficiary-modal-overlay" onClick={resetForm}>
        <section
          className="beneficiary-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="beneficiary-form-title"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="beneficiary-modal-heading">
            <h2 id="beneficiary-form-title">
              Add Recipient/Beneficiary
            </h2>

            <button
              className="beneficiary-modal-close"
              onClick={resetForm}
              aria-label="Close form"
              type="button"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSave}>
            <div className="beneficiary-form-field beneficiary-bank-field">
              <label htmlFor="beneficiary-bank">Bank Name *</label>
              <select
                id="beneficiary-bank"
                value={bankName}
                onChange={(event) => setBankName(event.target.value)}
                required
              >
                {demoBanks.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="beneficiary-form-row">
              <div className="beneficiary-form-field">
                <label htmlFor="beneficiary-account">
                  Account Number (10 Digits)
                </label>

                <input
                  id="beneficiary-account"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(event) => lookupDemoAccount(event.target.value)}
                  placeholder="e.g. 0000000001"
                  maxLength={10}
                  required
                />

                {accountName && (
                  <div className="beneficiary-account-lookup">
                    <span>{accountName}</span>
                    <span className="lookup-check">✓</span>
                  </div>
                )}
              </div>

              <div className="beneficiary-form-field">
                <label htmlFor="beneficiary-category">Select Category</label>
                <select
                  id="beneficiary-category"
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
            </div>

            <div className="beneficiary-form-field">
              <label htmlFor="beneficiary-narration">
                Payment Narration / Reference Note (optional)
              </label>

              <input
                id="beneficiary-narration"
                value={narration}
                onChange={(event) => setNarration(event.target.value)}
                placeholder="e.g., payment for rent"
                maxLength={100}
              />
            </div>

            <div className="beneficiary-form-demo-note">
              Fictional demo account details only. No bank connection or
              transfer takes place.
              <br />
              Demo account numbers: 0000000001, 0000000002, 0000000003.
            </div>

            <div className="beneficiary-form-actions">
              <button
                type="submit"
                className="beneficiary-cancel-button"
                disabled={!accountName}
              >
                Save
              </button>

              <button
                type="button"
                className="beneficiary-save-button"
                disabled={!accountName}
                onClick={createRuleNow}
              >
                Create Rule
              </button>
            </div>
          </form>
        </section>
      </div>
    )
  }

  if (loading) {
    return <main className="beneficiaries-page">Loading...</main>
  }

  if (beneficiaryId) {
    if (!selectedBeneficiary) {
      return (
        <main className="beneficiaries-page">
          {renderHeader()}
          <section className="beneficiaries-content">
            <div className="beneficiary-not-found">
              <h1>Beneficiary not found</h1>
              <p>This demo Beneficiary may have been deleted.</p>
              <a href="/beneficiaries">← Back to Beneficiaries</a>
            </div>
          </section>
        </main>
      )
    }

    const linkedRule = getBeneficiaryRule(selectedBeneficiary.id)

    return (
      <main className="beneficiaries-page">
        {renderHeader()}

        <section className="beneficiaries-content">
          <h1 className="beneficiaries-title">Destinations</h1>

          <div className="beneficiary-breadcrumb">
            <a href="/dashboard">Dashboard</a>
            <span>/</span>
            <a href="/beneficiaries">Destinations</a>
            <span>/</span>
            <span>{selectedBeneficiary.name}</span>
          </div>

          <div className="beneficiary-detail-panel">
            <div className="beneficiary-detail-heading">
              <div>
                <h2>{selectedBeneficiary.name}</h2>
                <span>{selectedBeneficiary.category}</span>
              </div>

              <div className="beneficiary-detail-actions">
                <button
                  className="beneficiary-edit-button"
                  onClick={() => openEditForm(selectedBeneficiary)}
                >
                  Edit
                </button>
                <button
                  className="beneficiary-delete-button"
                  onClick={() => deleteBeneficiary(selectedBeneficiary.id)}
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="beneficiary-information-grid">
              <div>
                <span>Bank Name</span>
                <strong>{selectedBeneficiary.bankName}</strong>
              </div>
              <div>
                <span>Account Number</span>
                <strong>
                  {maskAccountNumber(selectedBeneficiary.accountNumber)}
                </strong>
              </div>
              <div>
                <span>Recipient / Entity</span>
                <strong>{selectedBeneficiary.accountName}</strong>
              </div>
              <div>
                <span>Category</span>
                <strong>{selectedBeneficiary.category}</strong>
              </div>
              <div>
                <span>Date Added</span>
                <strong>{formatDate(selectedBeneficiary.dateAdded)}</strong>
              </div>
              <div>
                <span>Payment Narration</span>
                <strong>{selectedBeneficiary.narration || '—'}</strong>
              </div>
            </div>
          </div>

          <div className="beneficiary-detail-panel">
            <h2>Linked Split Rule</h2>

            {linkedRule ? (
              <div className="beneficiary-linked-rule-details">
                <p><span>Rule name</span><strong>{linkedRule.name}</strong></p>
                <p>
                  <span>Allocation</span>
                  <strong>
                    {linkedRule.method} ·{' '}
                    {linkedRule.method === 'Percentage'
                      ? `${linkedRule.value}%`
                      : `₦${linkedRule.value.toLocaleString('en-NG')}`}
                  </strong>
                </p>
                <p><span>Priority</span><strong>{linkedRule.priority}</strong></p>
                <p>
                  <span>Status</span>
                  <strong className={`beneficiary-rule-status beneficiary-rule-status-${linkedRule.status.toLowerCase()}`}>
                    {linkedRule.status}
                  </strong>
                </p>
              </div>
            ) : (
              <p className="beneficiary-no-rule">
                No split rule has been configured for this Beneficiary.
              </p>
            )}

            <a
              href={
                linkedRule
                  ? '/split-rules'
                  : createRuleLink(selectedBeneficiary.id)
              }
              className="beneficiary-rule-action"
            >
              {linkedRule ? 'View Split Rule' : 'Create Rule'}
            </a>
          </div>
        </section>

        {showForm && renderForm()}
        {message && renderMessage()}
      </main>
    )
  }

  return (
    <main className="beneficiaries-page">
      {renderHeader()}

      <section className="beneficiaries-content">
        <h1 className="beneficiaries-title">Destinations</h1>

        <div className="beneficiary-breadcrumb">
          <a href="/dashboard">Dashboard</a>
          <span>/</span>
          <span>Destinations</span>
        </div>

        <section className="beneficiary-table-panel">
          <div className="beneficiary-destination-toolbar">
            <div className="beneficiary-tabs">
              <a href="/wallets">Wallet</a>
              <a href="/beneficiaries" className="active">Beneficiary</a>
            </div>

            <button
              className="beneficiary-create-button"
              onClick={openCreateForm}
            >
              + Add beneficiary
            </button>
          </div>

          <div className="beneficiary-table-toolbar">
            <h2>All Beneficiary</h2>

            <div className="beneficiary-table-controls">
              <label className="beneficiary-search">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="10.8" cy="10.8" r="6.5" />
                  <path d="m16 16 4.2 4.2" />
                </svg>
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search"
                  aria-label="Search beneficiaries"
                />
              </label>

              <div className="beneficiary-filter-group">
                {(['All', 'Active', 'Paused'] as FilterStatus[]).map(
                  (status) => (
                    <button
                      key={status}
                      className={filterStatus === status ? 'active' : ''}
                      onClick={() => setFilterStatus(status)}
                    >
                      {status}
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="beneficiary-table-scroll">
            <table className="beneficiary-table">
              <thead>
                <tr>
                  <th className="checkbox-column">
                    <input type="checkbox" aria-label="Select all beneficiaries" />
                  </th>
                  <th>Recipient / Entity</th>
                  <th>Bank Name</th>
                  <th>Account Number</th>
                  <th>Category</th>
                  <th>Next split</th>
                  <th className="action-column">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredBeneficiaries.map((item) => {
                  const rule = getBeneficiaryRule(item.id)

                  return (
                    <tr key={item.id}>
                      <td className="checkbox-column">
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.name}`}
                        />
                      </td>

                      <td className="recipient-cell">{item.name}</td>
                      <td>{item.bankName}</td>
                      <td>{maskAccountNumber(item.accountNumber)}</td>

                      <td>
                        <span className="beneficiary-category-tag">
                          {item.category}
                        </span>
                      </td>

                      <td className="next-split-cell">
                        {rule ? rule.status : '—'}
                      </td>

                      <td className="action-column">
                        <div className="beneficiary-row-actions">
                          <a
                            href={`/beneficiaries/${item.id}`}
                            title="View beneficiary"
                            aria-label={`View ${item.name}`}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
                              <circle cx="12" cy="12" r="2.5" />
                            </svg>
                          </a>

                          <button
                            type="button"
                            title="Edit beneficiary"
                            aria-label={`Edit ${item.name}`}
                            onClick={() => openEditForm(item)}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M12 20h9" />
                              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                            </svg>
                          </button>

                          <button
                            type="button"
                            className="delete-action"
                            title="Delete beneficiary"
                            aria-label={`Delete ${item.name}`}
                            onClick={() => deleteBeneficiary(item.id)}
                          >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="m19 6-1 14H6L5 6" />
                              <path d="M10 11v5M14 11v5" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}

                {filteredBeneficiaries.length === 0 && (
                  <tr>
                    <td colSpan={7} className="beneficiary-no-results">
                      {beneficiaries.length === 0
                        ? 'No beneficiaries have been added yet.'
                        : 'No beneficiaries match your search or filter.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="beneficiary-table-footer">
            Showing {filteredBeneficiaries.length} of {beneficiaries.length}{' '}
            beneficiaries
          </div>
        </section>

        <div className="beneficiary-demo-note">
          PaySplit demonstration. These are fictional payment destinations
          stored locally in this browser. No transfers occur.
        </div>
      </section>

      {showForm && renderForm()}
      {message && renderMessage()}
    </main>
  )
}

export default BeneficiariesPage