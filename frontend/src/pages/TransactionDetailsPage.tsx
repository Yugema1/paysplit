import logo from '../assets/logo-transparent.png'
import {
  getTransactions,
  formatTransactionAmount,
  formatTransactionDate,
} from '../data/transactions'
import './TransactionDetailsPage.css'

function TransactionDetailsPage() {
  const transactionId = window.location.pathname.split('/').filter(Boolean).pop()

  const transaction = getTransactions().find(
    (item) => item.id === transactionId,
  )

  if (!transaction) {
    return (
      <main className="transaction-details-page">
        <div className="transaction-not-found">
          <h1>Transaction not found</h1>
          <p>This demonstration transaction could not be found.</p>
          <a href="/transactions">Return to Transactions</a>
        </div>
      </main>
    )
  }

  // Keep a safely narrowed reference for use inside the export function.
  const selectedTransaction = transaction

  function exportDetails() {
    const details = [
      ['Transaction Details', ''],
      ['Amount', formatTransactionAmount(selectedTransaction.amount)],
      ['Status', selectedTransaction.status],
      ['Recipient / Destination', selectedTransaction.destination],
      ['Destination Type', selectedTransaction.destinationType],
      ['Category', selectedTransaction.category],
      ['Timestamp', formatTransactionDate(selectedTransaction.date)],
      ['Settlement Reference', selectedTransaction.settlementReference],
      ['Notice', 'Fictional demonstration record. No real settlement occurred.'],
    ]

    const csv = details
      .map((row) => row.map((value) => `"${value}"`).join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `${selectedTransaction.id}-demo-details.csv`
    link.click()

    URL.revokeObjectURL(url)
  }

  return (
    <main className="transaction-details-page">
      <header className="transaction-details-header">
        <a href="/transactions" className="transaction-details-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>Paysplit</span>
        </a>

        <a href="/transactions" className="transaction-close-button" aria-label="Close">
          ×
        </a>
      </header>

      <section className="transaction-details-card">
        <div className="transaction-details-title">
          <h1>Transaction Details</h1>
        </div>

        <div className="transaction-details-summary">
          <p>Total Disbursed Amount</p>
          <h2>{formatTransactionAmount(Math.abs(transaction.amount))}</h2>

          <span className={`transaction-details-status ${transaction.status.toLowerCase()}`}>
            {transaction.status}
          </span>
        </div>

        <div className="transaction-details-information">
          <div>
            <span>Recipient / Destination</span>
            <strong>{transaction.destination}</strong>
          </div>

          <div>
            <span>Destination Type</span>
            <strong>{transaction.destinationType}</strong>
          </div>

          <div>
            <span>Category</span>
            <strong>{transaction.category}</strong>
          </div>

          <div>
            <span>Timestamp</span>
            <strong>{formatTransactionDate(transaction.date)}</strong>
          </div>

          <div>
            <span>Settlement Reference</span>
            <strong>Ref: {transaction.settlementReference}</strong>
          </div>
        </div>

        <div className="transaction-details-footer">
          <button onClick={exportDetails}>
            ⇧ Export
          </button>
        </div>
      </section>

      <p className="transaction-details-disclaimer">
        Demonstration record only. This status and reference are sample data,
        not confirmation of a real payment or settlement.
      </p>
    </main>
  )
}

export default TransactionDetailsPage
