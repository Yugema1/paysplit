import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './BeneficiariesPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest } from '../services/api'

type Beneficiary = {
  id: string
  name: string
  category: string
  bank_name: string
  account_name: string
  account_number_masked: string
  narration: string | null
  created_at: string
}

type SplitRule = {
  id: string
  name: string
  beneficiary_id: string | null
  wallet_id: string | null
  method: 'Fixed amount' | 'Percentage'
  value: number
  priority: number
  status: 'Active' | 'Paused' | 'Draft'
}

type FilterStatus = 'All' | 'Active' | 'Paused'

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

function BeneficiariesPage() {
  const beneficiaryId = window.location.pathname.split('/')[2]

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

  async function loadData() {
    try {
      const [beneficiaryData, ruleData] = await Promise.all([
        apiRequest<Beneficiary[]>('/api/beneficiaries'),
        apiRequest<SplitRule[]>('/api/split-rules'),
      ])

      setBeneficiaries(beneficiaryData)
      setSplitRules(ruleData)
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not load beneficiary information.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const selectedBeneficiary = beneficiaries.find(
    (item) => item.id === beneficiaryId,
  )

  function getBeneficiaryRule(id: string) {
    return splitRules.find((rule) => rule.beneficiary_id === id)
  }

  const filteredBeneficiaries = useMemo(() => {
    const query = search.trim().toLowerCase()

    return beneficiaries.filter((item) => {
      const rule = getBeneficiaryRule(item.id)

      const matchesSearch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.bank_name.toLowerCase().includes(query) ||
        item.account_number_masked.includes(query) ||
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
    setBankName(item.bank_name)
    setCategory(item.category)
    setAccountNumber('')
    setAccountName(item.account_name)
    setNarration(item.narration || '')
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
        setMessage('Account not found. Use one of the fictional demo accounts.')
      } else {
        setMessage('')
      }
    }
  }

  async function saveRecord(): Promise<boolean> {
    const isEditing = Boolean(editingId)

    if (!isEditing && (!accountNumber || !demoAccounts[accountNumber])) {
      setMessage('Please use a valid fictional demo account number.')
      return false
    }

    if (isEditing && accountNumber && !demoAccounts[accountNumber]) {
      setMessage('Please use a valid fictional demo account number.')
      return false
    }

    const payload: Record<string, string> = {
      name: accountName,
      category,
      bank_name: bankName,
      account_name: accountName,
      narration: narration.trim(),
    }

    // The API only returns masked account numbers.
    // During editing, leave the stored number unchanged unless a new
    // fictional demo number has been entered.
    if (accountNumber) {
      payload.account_number = accountNumber
    }

    try {
      if (editingId) {
        await apiRequest<Beneficiary>(
          `/api/beneficiaries/${editingId}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        )
      } else {
        await apiRequest<Beneficiary>('/api/beneficiaries', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
      }

      await loadData()
      return true
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not save the beneficiary.',
      )
      return false
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const wasEditing = Boolean(editingId)
    const saved = await saveRecord()

    if (!saved) return

    resetForm()
    setMessage(
      wasEditing
        ? 'Demo beneficiary updated successfully.'
        : 'Demo beneficiary saved successfully.',
    )
  }

  async function createRuleNow() {
    const saved = await saveRecord()

    if (!saved) return

    const latestBeneficiary = beneficiaries.find(
      (item) => item.id === editingId,
    )

    if (editingId && latestBeneficiary) {
      window.location.href = createRuleLink(latestBeneficiary.id)
      return
    }

    // Reload the list after creation and navigate to the new destination.
    try {
      const updated = await apiRequest<Beneficiary[]>('/api/beneficiaries')
      setBeneficiaries(updated)

      const created = updated.find(
        (item) =>
          item.account_name === accountName &&
          item.bank_name === bankName,
      )

      if (created) {
        window.location.href = createRuleLink(created.id)
      } else {
        setMessage('Beneficiary saved. Select it from Split Rules.')
      }
    } catch {
      setMessage('Beneficiary saved, but could not open Split Rules.')
    }
  }

  async function deleteBeneficiary(id: string) {
    const confirmed = window.confirm(
      'Delete this fictional demo beneficiary and its linked split rules?',
    )

    if (!confirmed) return

    try {
      const linkedRules = splitRules.filter(
        (rule) => rule.beneficiary_id === id,
      )

      // Remove linked rules first because the backend protects
      // beneficiaries that are still referenced by a split rule.
      for (const rule of linkedRules) {
        await apiRequest<void>(`/api/split-rules/${rule.id}`, {
          method: 'DELETE',
        })
      }

      await apiRequest<void>(`/api/beneficiaries/${id}`, {
        method: 'DELETE',
      })

      await loadData()
      setMessage('Demo beneficiary deleted successfully.')

      if (beneficiaryId) {
        window.location.href = '/beneficiaries'
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not delete the beneficiary.',
      )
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
          <a href="/wallets" className="active">Destination</a>
          <a href="/split-rules">Split Rules</a>
        </nav>

        <div className="beneficiaries-header-actions">
          <div className="beneficiaries-profile">
            <span className="profile-avatar">P</span>
            <span>PaySplit</span>
          </div>
        </div>
      </header>
    )
  }

  function renderMessage() {
    return (
      <div className="beneficiary-toast" role="status">
        <span>{message}</span>
        <button
          onClick={() => setMessage('')}
          aria-label="Dismiss message"
        >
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
              {editingId ? 'Edit Beneficiary' : 'Add Recipient/Beneficiary'}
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
                  {editingId
                    ? 'Change Account Number (optional)'
                    : 'Account Number (10 Digits)'}
                </label>

                <input
                  id="beneficiary-account"
                  inputMode="numeric"
                  value={accountNumber}
                  onChange={(event) => lookupDemoAccount(event.target.value)}
                  placeholder={
                    editingId
                      ? 'Leave blank to keep the existing number'
                      : 'e.g. 0000000001'
                  }
                  maxLength={10}
                  required={!editingId}
                />

                {editingId && (
                  <small>
                    Existing account: {
                      beneficiaries.find((item) => item.id === editingId)
                        ?.account_number_masked
                    }
                  </small>
                )}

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
                disabled={!editingId && !accountName}
              >
                Save
              </button>

              {!editingId && (
                <button
                  type="button"
                  className="beneficiary-save-button"
                  disabled={!accountName}
                  onClick={createRuleNow}
                >
                  Create Rule
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    )
  }

  if (loading) {
    return <main className="beneficiaries-page">Loading beneficiaries...</main>
  }

  if (beneficiaryId) {
    if (!selectedBeneficiary) {
      return (
        <main className="beneficiaries-page">
          {renderHeader()}
          <section className="beneficiaries-content">
            <div className="beneficiary-not-found">
              <h1>Beneficiary not found</h1>
              <p>This beneficiary may have been deleted or may belong to another account.</p>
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
                <strong>{selectedBeneficiary.bank_name}</strong>
              </div>

              <div>
                <span>Account Number</span>
                <strong>{selectedBeneficiary.account_number_masked}</strong>
              </div>

              <div>
                <span>Recipient / Entity</span>
                <strong>{selectedBeneficiary.account_name}</strong>
              </div>

              <div>
                <span>Category</span>
                <strong>{selectedBeneficiary.category}</strong>
              </div>

              <div>
                <span>Date Added</span>
                <strong>{formatDate(selectedBeneficiary.created_at)}</strong>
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
                <p>
                  <span>Rule name</span>
                  <strong>{linkedRule.name}</strong>
                </p>

                <p>
                  <span>Allocation</span>
                  <strong>
                    {linkedRule.method} ·{' '}
                    {linkedRule.method === 'Percentage'
                      ? `${linkedRule.value}%`
                      : `₦${linkedRule.value.toLocaleString('en-NG')}`}
                  </strong>
                </p>

                <p>
                  <span>Priority</span>
                  <strong>{linkedRule.priority}</strong>
                </p>

                <p>
                  <span>Status</span>
                  <strong className={`beneficiary-rule-status beneficiary-rule-status-${linkedRule.status.toLowerCase()}`}>
                    {linkedRule.status}
                  </strong>
                </p>
              </div>
            ) : (
              <p className="beneficiary-no-rule">
                No split rule has been configured for this beneficiary.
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
              <a href="/beneficiaries" className="active">
                Beneficiary
              </a>
            </div>

            <button
              className="beneficiary-create-button"
              onClick={openCreateForm}
            >
              + Add beneficiary
            </button>
          </div>

          <div className="beneficiary-table-toolbar">
            <h2>All Beneficiaries</h2>

            <div className="beneficiary-table-controls">
              <label className="beneficiary-search">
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
                  <th className="checkbox-column"></th>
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
                      <td>{item.bank_name}</td>
                      <td>{item.account_number_masked}</td>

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
                            View
                          </a>

                          <button
                            type="button"
                            title="Edit beneficiary"
                            onClick={() => openEditForm(item)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="delete-action"
                            title="Delete beneficiary"
                            onClick={() => deleteBeneficiary(item.id)}
                          >
                            Delete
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
          PaySplit demonstration environment. These are fictional payment
          destinations. No bank connection or transfers take place.
        </div>
      </section>

      {showForm && renderForm()}
      {message && renderMessage()}
    </main>
  )
}

export default BeneficiariesPage