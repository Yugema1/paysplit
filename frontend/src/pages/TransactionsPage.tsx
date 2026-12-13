import { useMemo, useState } from 'react'
import logo from '../assets/logo-transparent.png'
import {
  getTransactions,
  formatTransactionAmount,
  formatTransactionDate,
  type Transaction,
} from '../data/transactions'
import './TransactionsPage.css'

type Filter = 'All' | 'Wallet' | 'Beneficiary'

function TransactionsPage() {
  const [transactions] = useState<Transaction[]>(getTransactions)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const [page, setPage] = useState(1)

  const pageSize = 10

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const matchesSearch = [
        transaction.reference,
        transaction.destination,
        transaction.category,
        transaction.status,
      ].some((value) =>
        value.toLowerCase().includes(search.toLowerCase()),
      )

      const matchesFilter =
        filter === 'All' ||
        transaction.destinationType === filter

      return matchesSearch && matchesFilter
    })
  }, [transactions, search, filter])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / pageSize),
  )

  const currentPage = Math.min(page, totalPages)

  const visibleTransactions = filteredTransactions.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  )

  function exportCSV() {
    const headers = [
      'Reference',
      'Destination',
      'Category',
      'Date',
      'Status',
      'Amount',
      'Destination Type',
    ]

    const rows = filteredTransactions.map((transaction) => [
      transaction.reference,
      transaction.destination,
      transaction.category,
      formatTransactionDate(transaction.date),
      transaction.status,
      transaction.amount,
      transaction.destinationType,
    ])

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(','),
      )
      .join('\n')

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'paysplit-demo-transactions.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  return (
    <main className="transactions-page">
      <header className="transactions-header">
        <a href="/" className="transactions-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>Paysplit</span>
        </a>

        <nav className="transactions-nav">
          <a href="/dashboard">Dashboard</a>
          <a href="/transactions" className="active">Transactions</a>
          <a href="/wallets">Destination</a>
          <a href="/split-rules">Split Rules</a>
        </nav>

        <div className="transactions-header-actions">
          <button aria-label="Search" onClick={() => document.getElementById('transaction-search')?.focus()}>
            ⌕
          </button>
          <span className="transactions-profile">
            <span className="transactions-avatar">P</span>
            Paul
          </span>
        </div>
      </header>

      <section className="transactions-content">
        <div className="transactions-title-row">
          <div>
            <h1>Transactions</h1>
            <div className="transactions-breadcrumb">
              <a href="/dashboard">Dashboard</a>
              <span>/</span>
              <span>Transactions</span>
            </div>
          </div>

          <button
            className="transactions-export-button"
            onClick={exportCSV}
          >
            ⇧ Export Statement CSV
          </button>
        </div>

        <section className="transactions-panel">
          <div className="transactions-panel-toolbar">
            <h2>Transaction &amp; Splits History</h2>

            <div className="transactions-controls">
              <label className="transactions-search">
                <span>⌕</span>
                <input
                  id="transaction-search"
                  type="search"
                  placeholder="Search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setPage(1)
                  }}
                />
              </label>

              <div className="transactions-filters">
                {(['All', 'Wallet', 'Beneficiary'] as Filter[]).map(
                  (item) => (
                    <button
                      key={item}
                      className={filter === item ? 'selected' : ''}
                      onClick={() => {
                        setFilter(item)
                        setPage(1)
                      }}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>
            </div>
          </div>

          <div className="transactions-table-scroll">
            <table className="transactions-table">
              <thead>
                <tr>
                  <th className="transaction-checkbox-column">
                    <input
                      type="checkbox"
                      aria-label="Select all transactions"
                      disabled
                    />
                  </th>
                  <th>Reference</th>
                  <th>Destination</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Amount</th>
                  <th></th>
                </tr>
              </thead>

              <tbody>
                {visibleTransactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    onClick={() =>
                      window.location.href = `/transactions/${transaction.id}`
                    }
                  >
                    <td>
                      <input
                        type="checkbox"
                        aria-label={`Select ${transaction.reference}`}
                        onClick={(event) => event.stopPropagation()}
                        disabled
                      />
                    </td>

                    <td className="transaction-reference">
                      {transaction.reference}
                    </td>

                    <td>
                      <span className={`transaction-type-icon ${transaction.destinationType.toLowerCase()}`}>
                        {transaction.destinationType === 'Wallet'
                          ? '▱'
                          : transaction.destinationType === 'Salary'
                            ? '↙'
                            : '↗'}
                      </span>
                      {transaction.destination}
                    </td>

                    <td>
                      <span className="transaction-category">
                        {transaction.category}
                      </span>
                    </td>

                    <td>{formatTransactionDate(transaction.date)}</td>

                    <td>
                      <span className={`transaction-status ${transaction.status.toLowerCase()}`}>
                        {transaction.status}
                      </span>
                    </td>

                    <td className={`transaction-amount ${transaction.amount < 0 ? 'debit' : 'credit'}`}>
                      {formatTransactionAmount(transaction.amount)}
                    </td>

                    <td className="transaction-open-arrow">›</td>
                  </tr>
                ))}

                {visibleTransactions.length === 0 && (
                  <tr>
                    <td colSpan={8} className="transactions-empty">
                      No transactions match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="transactions-table-footer">
            <span>
              Showing {visibleTransactions.length} of {filteredTransactions.length} activity entries
            </span>

            <div className="transactions-pagination">
              <button
                disabled={currentPage === 1}
                onClick={() => setPage(currentPage - 1)}
                aria-label="Previous page"
              >
                ‹
              </button>

              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .map((number) => (
                  <button
                    key={number}
                    className={currentPage === number ? 'current' : ''}
                    onClick={() => setPage(number)}
                  >
                    {number}
                  </button>
                ))}

              <button
                disabled={currentPage === totalPages}
                onClick={() => setPage(currentPage + 1)}
                aria-label="Next page"
              >
                ›
              </button>
            </div>
          </div>
        </section>

        <p className="transactions-demo-note">
          PaySplit demonstration history. All transaction records are fictional
          sample data. No real payments or settlements have been processed.
        </p>
      </section>
    </main>
  )
}

export default TransactionsPage