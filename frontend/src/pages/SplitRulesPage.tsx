import { useEffect, useMemo, useState, type FormEvent } from 'react'
import './SplitRulesPage.css'
import logo from '../assets/logo-transparent.png'

type Wallet = {
  id: string
  name: string
  category: string
  target: number | null
  description: string
  balance: number
}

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

const RULES_STORAGE_KEY = 'paysplit-demo-split-rules'
const WALLETS_STORAGE_KEY = 'paysplit-demo-wallets'
const BENEFICIARIES_STORAGE_KEY = 'paysplit-demo-beneficiaries'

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

  // Load saved demo data and migrate older rule formats.
  useEffect(() => {
    try {
      const savedRules = localStorage.getItem(RULES_STORAGE_KEY)
      const savedWallets = localStorage.getItem(WALLETS_STORAGE_KEY)
      const savedBeneficiaries = localStorage.getItem(
        BENEFICIARIES_STORAGE_KEY,
      )

      const loadedWallets = savedWallets
        ? (JSON.parse(savedWallets) as Wallet[])
        : []

      const loadedBeneficiaries = savedBeneficiaries
        ? (JSON.parse(savedBeneficiaries) as Beneficiary[])
        : []

      setWallets(loadedWallets)
      setBeneficiaries(loadedBeneficiaries)

      if (savedRules) {
        const oldRules = JSON.parse(savedRules) as Record<string, unknown>[]

        const migratedRules: SplitRule[] = oldRules.map((oldRule) => {
          const type = oldRule.destinationType as DestinationType
          const id = String(oldRule.destinationId ?? '')

          const wallet = loadedWallets.find((item) => item.id === id)
          const beneficiary = loadedBeneficiaries.find(
            (item) => item.id === id,
          )

          const methodValue =
            oldRule.method ?? oldRule.allocationMethod

          const allocationValue =
            oldRule.value ?? oldRule.allocationValue

          return {
            id: String(oldRule.id),
            name: String(oldRule.name ?? ''),
            destinationType: type,
            destinationId: id,
            destinationName:
              String(oldRule.destinationName ?? '') ||
              wallet?.name ||
              beneficiary?.name ||
              'Unknown destination',
            destinationCategory:
              String(oldRule.destinationCategory ?? '') ||
              wallet?.category ||
              beneficiary?.category ||
              '',
            method: methodValue as AllocationMethod,
            value: Number(allocationValue),
            priority: Number(oldRule.priority ?? 1),
            status: oldRule.status as RuleStatus,
            createdAt: String(oldRule.createdAt ?? new Date().toISOString()),
            updatedAt: String(oldRule.updatedAt ?? new Date().toISOString()),
          }
        })

        setRules(migratedRules)

        // Save the standardised format so every page reads the same data.
        localStorage.setItem(
          RULES_STORAGE_KEY,
          JSON.stringify(migratedRules),
        )
      }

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
            ? loadedWallets.some((item) => item.id === requestedId)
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
    } catch {
      setMessage('Could not load your saved demo data.')
    } finally {
      setLoading(false)
    }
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

  function persistRules(updatedRules: SplitRule[]) {
    localStorage.setItem(
      RULES_STORAGE_KEY,
      JSON.stringify(updatedRules),
    )

    setRules(updatedRules)
  }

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

  function saveRule(status: RuleStatus) {
    // Validate again before saving.
    if (!validateRule()) {
      setShowReview(false)
      return
    }

    if (!selectedDestination) {
      setMessage('Please select a valid destination.')
      return
    }

    const now = new Date().toISOString()

    const existingRule = rules.find(
      (rule) => rule.id === editingId,
    )

    const newRule: SplitRule = {
      id: editingId ?? crypto.randomUUID(),
      name: ruleName.trim(),
      destinationType,
      destinationId,
      destinationName: selectedDestination.name,
      destinationCategory: selectedDestination.category,
      method,
      value: Number(value),
      priority: Number(priority),
      status,
      createdAt: existingRule?.createdAt ?? now,
      updatedAt: now,
    }

    try {
      const updatedRules = editingId
        ? rules.map((rule) =>
            rule.id === editingId ? newRule : rule,
          )
        : [...rules, newRule]

      persistRules(updatedRules)
      resetForm()

      setMessage(
        status === 'Active'
          ? 'Demo split rule activated successfully.'
          : status === 'Draft'
            ? 'Split rule saved as a draft.'
            : 'Split rule updated successfully.',
      )
    } catch {
      setMessage('Could not save this split rule. Please try again.')
    }
  }

  function changeRuleStatus(rule: SplitRule, status: RuleStatus) {
    const updatedRules = rules.map((item) =>
      item.id === rule.id
        ? { ...item, status, updatedAt: new Date().toISOString() }
        : item,
    )

    try {
      persistRules(updatedRules)
      setMessage(`Rule ${status.toLowerCase()} successfully.`)
    } catch {
      setMessage('Could not update this rule.')
    }
  }

  function deleteRule(ruleId: string) {
    const confirmed = window.confirm(
      'Delete this demo split rule? This action cannot be undone.',
    )

    if (!confirmed) return

    try {
      const updatedRules = rules.filter(
        (rule) => rule.id !== ruleId,
      )

      persistRules(updatedRules)
      setMessage('Demo split rule deleted.')
    } catch {
      setMessage('Could not delete this rule.')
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
          >
            + Create Split Rule
          </button>
        </div>

        <div className="split-demo-notice">
          <strong>Demo mode:</strong> These rules are saved only in this
          browser. Activating a rule does not transfer money or execute
          payments.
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
                          <button onClick={() => openEditForm(rule)}>
                            Edit
                          </button>

                          {rule.status === 'Active' ? (
                            <button
                              onClick={() =>
                                changeRuleStatus(rule, 'Paused')
                              }
                            >
                              Pause
                            </button>
                          ) : (
                            <button
                              onClick={() =>
                                changeRuleStatus(rule, 'Active')
                              }
                            >
                              Activate
                            </button>
                          )}

                          <button
                            className="delete"
                            onClick={() => deleteRule(rule.id)}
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
                      maxLength={60}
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

                  {destinations.length === 0 && (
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
                    >
                      Cancel
                    </button>

                    <button
                      type="submit"
                      className="split-save-button"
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
                  >
                    Back to Edit
                  </button>

                  <button
                    type="button"
                    className="split-draft-button"
                    onClick={() => saveRule('Draft')}
                  >
                    Save as Draft
                  </button>

                  <button
                    type="button"
                    className="split-save-button"
                    onClick={() => saveRule('Active')}
                  >
                    Confirm & Activate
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