export type Transaction = {
  id: string
  reference: string
  destination: string
  category: string
  date: string
  status: 'Success' | 'Pending' | 'Failed'
  amount: number
  destinationType: 'Wallet' | 'Beneficiary' | 'Salary'
}

export const TRANSACTIONS_KEY = 'paysplit-demo-transactions'

export const demoTransactions: Transaction[] = [
  {
    id: 'TXN001',
    reference: 'PAY-DEMO-20261201-001',
    destination: 'Emergency Buffer',
    category: 'Emergency',
    date: '2026-12-01T09:00:00',
    status: 'Success',
    amount: -150000,
    destinationType: 'Wallet',
  },
  {
    id: 'TXN002',
    reference: 'PAY-DEMO-20261201-002',
    destination: 'Transfer to Alex Morgan',
    category: 'Food & Drinks',
    date: '2026-12-01T09:05:00',
    status: 'Success',
    amount: -85000,
    destinationType: 'Beneficiary',
  },
  {
    id: 'TXN003',
    reference: 'PAY-DEMO-20261201-003',
    destination: 'December Savings',
    category: 'Savings',
    date: '2026-12-01T09:10:00',
    status: 'Success',
    amount: -200000,
    destinationType: 'Wallet',
  },
  {
    id: 'TXN004',
    reference: 'PAY-DEMO-20261201-004',
    destination: 'Transfer from Employer',
    category: 'Salary',
    date: '2026-12-01T08:30:00',
    status: 'Success',
    amount: 850000,
    destinationType: 'Salary',
  },
  {
    id: 'TXN005',
    reference: 'PAY-DEMO-20261201-005',
    destination: 'Transfer to Taylor James',
    category: 'Family Support',
    date: '2026-12-01T09:15:00',
    status: 'Pending',
    amount: -75000,
    destinationType: 'Beneficiary',
  },
  {
    id: 'TXN006',
    reference: 'PAY-DEMO-20261128-001',
    destination: 'Rent Wallet',
    category: 'Housing',
    date: '2026-11-28T10:00:00',
    status: 'Success',
    amount: -250000,
    destinationType: 'Wallet',
  },
  {
    id: 'TXN007',
    reference: 'PAY-DEMO-20261125-001',
    destination: 'Transfer to Jordan Lee',
    category: 'Education',
    date: '2026-11-25T11:30:00',
    status: 'Failed',
    amount: -50000,
    destinationType: 'Beneficiary',
  },
  {
    id: 'TXN008',
    reference: 'PAY-DEMO-20261120-001',
    destination: 'Transfer from Employer',
    category: 'Salary',
    date: '2026-11-20T08:00:00',
    status: 'Success',
    amount: 850000,
    destinationType: 'Salary',
  },
  {
    id: 'TXN009',
    reference: 'PAY-DEMO-20261118-001',
    destination: 'Emergency Buffer',
    category: 'Emergency',
    date: '2026-11-18T12:00:00',
    status: 'Success',
    amount: -100000,
    destinationType: 'Wallet',
  },
  {
    id: 'TXN010',
    reference: 'PAY-DEMO-20261115-001',
    destination: 'Transfer to Alex Morgan',
    category: 'Personal',
    date: '2026-11-15T14:00:00',
    status: 'Success',
    amount: -40000,
    destinationType: 'Beneficiary',
  },
  {
    id: 'TXN011',
    reference: 'PAY-DEMO-20261112-001',
    destination: 'December Savings',
    category: 'Savings',
    date: '2026-11-12T09:00:00',
    status: 'Success',
    amount: -120000,
    destinationType: 'Wallet',
  },
  {
    id: 'TXN012',
    reference: 'PAY-DEMO-20261110-001',
    destination: 'Transfer to Taylor James',
    category: 'Family Support',
    date: '2026-11-10T10:00:00',
    status: 'Success',
    amount: -60000,
    destinationType: 'Beneficiary',
  },
]

export function getTransactions(): Transaction[] {
  try {
    const saved = localStorage.getItem(TRANSACTIONS_KEY)

    if (saved) {
      return JSON.parse(saved) as Transaction[]
    }

    localStorage.setItem(
      TRANSACTIONS_KEY,
      JSON.stringify(demoTransactions),
    )

    return demoTransactions
  } catch {
    return demoTransactions
  }
}

export function formatTransactionAmount(amount: number): string {
  const absoluteAmount = Math.abs(amount).toLocaleString('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })

  return `${amount < 0 ? '-' : ''}₦${absoluteAmount}`
}

export function formatTransactionDate(date: string): string {
  return new Date(date).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}