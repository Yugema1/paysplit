import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './SplitRulesPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest } from '../services/api'

type Wallet = {
  id: string
  name: string
  category: string
  target: number | null
  description: string | null
  balance: number
}

type Beneficiary = {
  id: string
  name: string
  category: string
  bank_name: string
  account_name: string
  account_number_masked: string
  narration: string | null
}

type DestinationType = 'Wallet' | 'Beneficiary'
type AllocationMethod = 'Fixed amount' | 'Percentage'
type RuleStatus = 'Active' | 'Paused' | 'Draft'

type SplitRule = {
  id: string
  name: string
  destinationType: DestinationType
  destinationId: string
  destinationName: string
  destinationCategory: string
  method: AllocationMethod
  value: number
  priority: number
  status: RuleStatus
  createdAt: string
  updatedAt: string
}

type ApiSplitRule = {
  id: string
  name: string
  wallet_id: string | null
  beneficiary_id: string | null
  method: AllocationMethod
  value: number | string
  priority: number
  status: RuleStatus
  created_at: string
  updated_at: string
}

function formatCurrency(amount: number) {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function SplitRulesPage() {
  const [rules, setRules] = useState<SplitRule[]>([])
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [filter, setFilter] = useState<'All' | RuleStatus>('All')
  const [showForm, setShowForm] = useState(false)
  const [showReview, setShowReview] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const [ruleName, setRuleName] = useState('')
  const [destinationType, setDestinationType] =
    useState<DestinationType>('Wallet')
  const [destinationId, setDestinationId] = useState('')
  const [method, setMethod] =
    useState<AllocationMethod>('Fixed amount')
  const [value, setValue] = useState('')
  const [priority, setPriority] = useState('1')

  // Convert the backend response into the format used by this page.

  // Load authenticated account data from the backend.
  async function loadPageData() {
    setLoading(true)

    try {
      const [loadedWallets, loadedBeneficiaries] =
        await Promise.all([
          apiRequest<Wallet[]>('/api/wallets'),
          apiRequest<Beneficiary[]>('/api/beneficiaries'),
        ])

      setWallets(loadedWallets)
      setBeneficiaries(loadedBeneficiaries)

      // Load rules after destinations are available.
      const loadedRules = await apiRequest<ApiSplitRule[]>(
        '/api/split-rules',
      )

      const mappedRules = loadedRules.map((rule) => {
        const isWallet = Boolean(rule.wallet_id)
        const destinationId = (
          rule.wallet_id || rule.beneficiary_id
        ) as string

        const wallet = loadedWallets.find(
          (item) => item.id === destinationId,
        )

        const beneficiary = loadedBeneficiaries.find(
          (item) => item.id === destinationId,
        )

        return {
          id: rule.id,
          name: rule.name,
          destinationType: isWallet
            ? 'Wallet'
            : 'Beneficiary',
          destinationId,
          destinationName:
            wallet?.name ||
            beneficiary?.name ||
            'Unknown destination',
          destinationCategory:
            wallet?.category ||
            beneficiary?.category ||
            '',
          method: rule.method,
          value: Number(rule.value),
          priority: rule.priority,
          status: rule.status,
          createdAt: rule.created_at,
          updatedAt: rule.updated_at,
        } as SplitRule
      })

      setRules(mappedRules)

      // Read destination details from the URL.
      const params = new URLSearchParams(window.location.search)
      const requestedType = params.get('destinationType')
      const requestedId = params.get('destinationId')

      if (
        (requestedType === 'Wallet' ||
          requestedType === 'Beneficiary') &&
        requestedId
      ) {
        const destinationExists =
          requestedType === 'Wallet'
            ? loadedWallets.some(
                (item) => item.id === requestedId,
              )
            : loadedBeneficiaries.some(
                (item) => item.id === requestedId,
              )

        if (destinationExists) {
          setDestinationType(requestedType)
          setDestinationId(requestedId)
          setShowForm(true)
        } else {
          setMessage(
            'The selected destination could not be found. Please choose an available destination.',
          )
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not load your account data.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPageData()
  }, [])

  const destinations = useMemo(() => {
    if (destinationType === 'Wallet') {
      return wallets.map((wallet) => ({
        id: wallet.id,
        name: wallet.name,
        category: wallet.category,
      }))
    }

    return beneficiaries.map((beneficiary) => ({
      id: beneficiary.id,
      name: beneficiary.name,
      category: beneficiary.category,
    }))
  }, [destinationType, wallets, beneficiaries])

  const selectedDestination = destinations.find(
    (destination) => destination.id === destinationId,
  )

  const filteredRules = [...rules]
    .filter((rule) => filter === 'All' || rule.status === filter)
    .sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority
      }

      return (
        new Date(a.createdAt).getTime() -
        new Date(b.createdAt).getTime()
      )
    })

  const activeCount = rules.filter(
    (rule) => rule.status === 'Active',
  ).length

  const pausedCount = rules.filter(
    (rule) => rule.status === 'Paused',
  ).length

  const draftCount = rules.filter(
    (rule) => rule.status === 'Draft',
  ).length

  function resetForm() {
    setRuleName('')
    setDestinationType('Wallet')
    setDestinationId('')
    setMethod('Fixed amount')
    setValue('')
    setPriority('1')
    setEditingId(null)
    setShowForm(false)
    setShowReview(false)
  }

  function openCreateForm() {
    resetForm()
    setMessage('')
    setShowForm(true)
  }

  function openEditForm(rule: SplitRule) {
    setRuleName(rule.name)
    setDestinationType(rule.destinationType)
    setDestinationId(rule.destinationId)
    setMethod(rule.method)
    setValue(String(rule.value))
    setPriority(String(rule.priority))
    setEditingId(rule.id)
    setShowReview(false)
    setShowForm(true)
    setMessage('')
  }

  function validateRule() {
    if (!ruleName.trim()) {
      setMessage('Please enter a name for this split rule.')
      return false
    }

    if (!destinationId || !selectedDestination) {
      setMessage('Please select a saved destination.')
      return false
    }

    const numericValue = Number(value)

    if (!Number.isFinite(numericValue) || numericValue <= 0) {
      setMessage('Enter a valid allocation value greater than zero.')
      return false
    }

    if (method === 'Percentage' && numericValue > 100) {
      setMessage('A percentage allocation cannot exceed 100%.')
      return false
    }

    const selectedPriority = Number(priority)

    if (
      !Number.isInteger(selectedPriority) ||
      selectedPriority < 1 ||
      selectedPriority > 10
    ) {
      setMessage('Priority must be a whole number between 1 and 10.')
      return false
    }

    const duplicate = rules.find(
      (rule) =>
        rule.destinationType === destinationType &&
        rule.destinationId === destinationId &&
        rule.id !== editingId,
    )

    if (duplicate) {
      setMessage(
        'This destination already has a split rule. Edit its existing rule instead.',
      )
      return false
    }

    return true
  }

  function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')

    if (!validateRule()) return

    setShowReview(true)
  }

  async function saveRule(status: RuleStatus) {
    if (!validateRule()) {
      setShowReview(false)
      return
    }

    if (!selectedDestination) {
      setMessage('Please select a valid destination.')
      return
    }

    setSaving(true)
    setMessage('')

    try {
      if (editingId) {
        // The current backend update schema does not support
        // changing the destination of an existing rule.
        await apiRequest<ApiSplitRule>(
          `/api/split-rules/${editingId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              name: ruleName.trim(),
              method,
              value: Number(value),
              priority: Number(priority),
              status,
            }),
          },
        )
      } else {
        await apiRequest<ApiSplitRule>(
          '/api/split-rules',
          {
            method: 'POST',
            body: JSON.stringify({
              name: ruleName.trim(),
              wallet_id:
                destinationType === 'Wallet'
                  ? destinationId
                  : null,
              beneficiary_id:
                destinationType === 'Beneficiary'
                  ? destinationId
                  : null,
              method,
              value: Number(value),
              priority: Number(priority),
              status,
            }),
          },
        )
      }

      resetForm()
      await loadPageData()

      setMessage(
        status === 'Active'
          ? 'Demo split rule activated successfully.'
          : status === 'Draft'
            ? 'Split rule saved as a draft.'
            : 'Split rule updated successfully.',
      )
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not save this split rule.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function changeRuleStatus(
    rule: SplitRule,
    status: RuleStatus,
  ) {
    setSaving(true)
    setMessage('')

    try {
      await apiRequest<ApiSplitRule>(
        `/api/split-rules/${rule.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
      )

      await loadPageData()
      setMessage(`Rule ${status.toLowerCase()} successfully.`)
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not update this rule.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteRule(ruleId: string) {
    const confirmed = window.confirm(
      'Delete this demo split rule? This action cannot be undone.',
    )

    if (!confirmed) return

    setSaving(true)
    setMessage('')

    try {
      await apiRequest<void>(
        `/api/split-rules/${ruleId}`,
        { method: 'DELETE' },
      )

      await loadPageData()
      setMessage('Demo split rule deleted.')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not delete this rule.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <main className="split-rules-page">
        <p className="split-loading">Loading split rules...</p>
      </main>
    )
  }

  return (
    <main className="split-rules-page">
      <header className="split-header">
        <a href="/dashboard" className="split-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>PaySplit</span>
        </a>

        <nav className="split-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/wallets">Wallets</a>
          <a href="/beneficiaries">Beneficiaries</a>
          <a href="/split-rules" className="active">
            Split Rules
          </a>
        </nav>

        <a href="/dashboard" className="split-back-link">
          ← Dashboard
        </a>
      </header>

      <section className="split-content">
        <div className="split-page-heading">
          <div>
            <p className="split-eyebrow">SALARY AUTOMATION</p>
            <h1>Split Rules</h1>
            <p>
              Decide how your demo salary allocation should be organised
              across your saved destinations.
            </p>
          </div>

          <button
            className="split-create-button"
            onClick={openCreateForm}
            disabled={saving}
          >
            + Create Split Rule
          </button>
        </div>

        <div className="split-demo-notice">
          <strong>Demo mode:</strong> These rules are saved to your
          authenticated account. Activating a rule does not transfer
          money or execute payments.
        </div>

        <section className="split-overview">
          <article className="split-overview-card">
            <span>Total Rules</span>
            <strong>{rules.length}</strong>
          </article>

          <article className="split-overview-card">
            <span>Active Rules</span>
            <strong>{activeCount}</strong>
          </article>

          <article className="split-overview-card">
            <span>Paused Rules</span>
            <strong>{pausedCount}</strong>
          </article>

          <article className="split-overview-card">
            <span>Draft Rules</span>
            <strong>{draftCount}</strong>
          </article>
        </section>

        <section className="split-list-section">
          <div className="split-list-heading">
            <div>
              <h2>Your Allocation Rules</h2>
              <p>
                Rules are ordered by priority. Priority 1 is processed
                before priority 10 in the demo configuration.
              </p>
            </div>
          </div>

          <div className="split-filter-bar">
            {(['All', 'Active', 'Paused', 'Draft'] as const).map(
              (item) => (
                <button
                  key={item}
                  className={filter === item ? 'selected' : ''}
                  onClick={() => setFilter(item)}
                >
                  {item}
                  {item === 'All' && <span>{rules.length}</span>}
                </button>
              ),
            )}
          </div>

          {filteredRules.length === 0 ? (
            <div className="split-empty-state">
              <div className="split-empty-icon">⇄</div>

              <h3>
                {filter === 'All'
                  ? 'No split rules created yet'
                  : `No ${filter.toLowerCase()} rules`}
              </h3>

              <p>
                Create a rule to define how a saved wallet or beneficiary
                should receive a simulated allocation.
              </p>

              {filter === 'All' && (
                <button onClick={openCreateForm}>
                  Create Your First Rule
                </button>
              )}
            </div>
          ) : (
            <div className="split-table-wrapper">
              <table className="split-table">
                <thead>
                  <tr>
                    <th>RULE</th>
                    <th>DESTINATION</th>
                    <th>ALLOCATION</th>
                    <th>PRIORITY</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRules.map((rule) => (
                    <tr key={rule.id}>
                      <td>
                        <div className="split-rule-name">
                          <strong>{rule.name}</strong>
                          <small>{rule.destinationType} rule</small>
                        </div>
                      </td>

                      <td>
                        <div className="split-destination">
                          <strong>{rule.destinationName}</strong>
                          <small>
                            {rule.destinationCategory} ·{' '}
                            {rule.destinationType}
                          </small>
                        </div>
                      </td>

                      <td>
                        <strong className="split-allocation-value">
                          {rule.method === 'Percentage'
                            ? `${rule.value}%`
                            : formatCurrency(rule.value)}
                        </strong>

                        <small className="split-allocation-method">
                          {rule.method}
                        </small>
                      </td>

                      <td>
                        <span className="split-priority">
                          {rule.priority}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`split-status ${rule.status.toLowerCase()}`}
                        >
                          {rule.status}
                        </span>
                      </td>

                      <td>
                        <div className="split-row-actions">
                          <button
                            onClick={() => openEditForm(rule)}
                            disabled={saving}
                          >
                            Edit
                          </button>

                          {rule.status === 'Active' ? (
                            <button
                              onClick={() =>
                                changeRuleStatus(rule, 'Paused')
                              }
                              disabled={saving}
                            >
                              Pause
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                changeRuleStatus(rule, 'Active')
                              }
                              disabled={saving}
                            >
                              Activate
                            </button>
                          )}

                          <button
                            className="delete"
                            onClick={() => deleteRule(rule.id)}
                            disabled={saving}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="split-information">
          <h3>How rule priority works</h3>
          <p>
            Priority 1 has the highest priority, while priority 10 has
            the lowest. If two rules share the same priority, the rule
            created first appears first. This is a display and
            configuration rule only; no payment is processed.
          </p>
        </div>
      </section>

      {showForm && (
        <div
          className="split-modal-overlay"
          onClick={resetForm}
        >
          <section
            className="split-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="split-form-title"
            onClick={(event) => event.stopPropagation()}
          >
            {!showReview ? (
              <>
                <div className="split-modal-heading">
                  <div>
                    <p>RULE CONFIGURATION</p>
                    <h2 id="split-form-title">
                      {editingId ? 'Edit Split Rule' : 'Create Split Rule'}
                    </h2>
                    <span>
                      Configure a destination and its allocation.
                    </span>
                  </div>

                  <button
                    className="split-modal-close"
                    onClick={resetForm}
                    aria-label="Close form"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={continueToReview}>
                  <div className="split-form-field">
                    <label htmlFor="rule-name">Rule Name *</label>

                    <input
                      id="rule-name"
                      value={ruleName}
                      onChange={(event) =>
                        setRuleName(event.target.value)
                      }
                      placeholder="e.g. Monthly Savings"
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="split-form-row">
                    <div className="split-form-field">
                      <label htmlFor="destination-type">
                        Destination Type *
                      </label>

                      <select
                        id="destination-type"
                        value={destinationType}
                        disabled={Boolean(editingId)}
                        onChange={(event) => {
                          setDestinationType(
                            event.target.value as DestinationType,
                          )
                          setDestinationId('')
                        }}
                      >
                        <option value="Wallet">Wallet</option>
                        <option value="Beneficiary">Beneficiary</option>
                      </select>
                    </div>

                    <div className="split-form-field">
                      <label htmlFor="rule-destination">
                        Destination *
                      </label>

                      <select
                        id="rule-destination"
                        value={destinationId}
                        disabled={Boolean(editingId)}
                        onChange={(event) =>
                          setDestinationId(event.target.value)
                        }
                        required
                      >
                        <option value="">Select destination</option>

                        {destinations.map((destination) => (
                          <option
                            key={destination.id}
                            value={destination.id}
                          >
                            {destination.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {editingId && (
                    <p className="split-field-hint">
                      The destination cannot be changed when editing an
                      existing rule.
                    </p>
                  )}

                  {destinations.length === 0 && !editingId && (
                    <p className="split-field-hint">
                      You have no saved {destinationType.toLowerCase()}s.
                      Create one on the{' '}
                      <a
                        href={
                          destinationType === 'Wallet'
                            ? '/wallets'
                            : '/beneficiaries'
                        }
                      >
                        {destinationType === 'Wallet'
                          ? 'Wallets'
                          : 'Beneficiaries'}{' '}
                        page
                      </a>{' '}
                      first.
                    </p>
                  )}

                  <div className="split-form-row">
                    <div className="split-form-field">
                      <label htmlFor="allocation-method">
                        Allocation Method *
                      </label>

                      <select
                        id="allocation-method"
                        value={method}
                        onChange={(event) =>
                          setMethod(
                            event.target.value as AllocationMethod,
                          )
                        }
                      >
                        <option value="Fixed amount">
                          Fixed amount
                        </option>
                        <option value="Percentage">
                          Percentage
                        </option>
                      </select>
                    </div>

                    <div className="split-form-field">
                      <label htmlFor="allocation-value">
                        {method === 'Percentage'
                          ? 'Percentage *'
                          : 'Amount (₦) *'}
                      </label>

                      <input
                        id="allocation-value"
                        type="number"
                        min="0.01"
                        max={method === 'Percentage' ? 100 : undefined}
                        step="0.01"
                        value={value}
                        onChange={(event) =>
                          setValue(event.target.value)
                        }
                        placeholder={
                          method === 'Percentage'
                            ? 'e.g. 10'
                            : 'e.g. 5000'
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="split-form-field">
                    <label htmlFor="rule-priority">Priority *</label>

                    <select
                      id="rule-priority"
                      value={priority}
                      onChange={(event) =>
                        setPriority(event.target.value)
                      }
                    >
                      {Array.from({ length: 10 }, (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          {index + 1}
                          {index === 0
                            ? ' — Highest'
                            : index === 9
                              ? ' — Lowest'
                              : ''}
                        </option>
                      ))}
                    </select>

                    <small className="split-field-hint">
                      Lower numbers have higher priority.
                    </small>
                  </div>

                  <div className="split-form-note">
                    This configuration is for demonstration only. It
                    does not initiate a payment or move money.
                  </div>

                  <div className="split-modal-actions">
                    <button
                      type="button"
                      className="split-cancel-button"
                      onClick={resetForm}
                      disabled={saving}
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="split-save-button"
                      disabled={saving}
                    >
                      Review Rule
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div className="split-modal-heading">
                  <div>
                    <p>FINAL REVIEW</p>
                    <h2>Review Split Rule</h2>
                    <span>
                      Confirm that the configuration is correct.
                    </span>
                  </div>

                  <button
                    className="split-modal-close"
                    onClick={resetForm}
                    aria-label="Close review"
                  >
                    ×
                  </button>
                </div>

                <div className="split-review-card">
                  <div>
                    <span>Rule Name</span>
                    <strong>{ruleName}</strong>
                  </div>

                  <div>
                    <span>Destination</span>
                    <strong>
                      {selectedDestination?.name ?? 'Not selected'}
                    </strong>
                    <small>
                      {destinationType} · {selectedDestination?.category}
                    </small>
                  </div>

                  <div>
                    <span>Allocation Method</span>
                    <strong>{method}</strong>
                  </div>

                  <div>
                    <span>Allocation Value</span>
                    <strong>
                      {method === 'Percentage'
                        ? `${value}%`
                        : formatCurrency(Number(value))}
                    </strong>
                  </div>

                  <div>
                    <span>Priority</span>
                    <strong>{priority}</strong>
                  </div>
                </div>

                <div className="split-review-warning">
                  Activating this rule only changes its demo status to
                  Active. No real payment or transfer will take place.
                </div>

                <div className="split-modal-actions split-review-actions">
                  <button
                    type="button"
                    className="split-cancel-button"
                    onClick={() => setShowReview(false)}
                    disabled={saving}
                  >
                    Back to Edit
                  </button>

                  <button
                    type="button"
                    className="split-draft-button"
                    onClick={() => saveRule('Draft')}
                    disabled={saving}
                  >
                    Save as Draft
                  </button>

                  <button
                    type="button"
                    className="split-save-button"
                    onClick={() => saveRule('Active')}
                    disabled={saving}
                  >
                    {saving ? 'Saving...' : 'Confirm & Activate'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {message && (
        <div className="split-toast" role="status">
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

export default SplitRulesPage