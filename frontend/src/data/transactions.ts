export type Transaction = {
  id: string
  reference: string
  destination: string
  destinationId?: string
  destinationType: 'Wallet' | 'Beneficiary' | 'Salary'
  category: string
  date: string
  status: 'Successful' | 'Pending' | 'Failed'
  amount: number
  timestamp: string
  settlementReference: string
}

type DestinationRecord = {
  id: string
  name: string
}

const STORAGE_KEY = 'paysplit-demo-transactions'
const WALLET_STORAGE_KEY = 'paysplit-demo-wallets'
const BENEFICIARY_STORAGE_KEY = 'paysplit-demo-beneficiaries'

const sampleTransactions: Transaction[] = [
  {
    id: 'TXN001',
    reference: 'PS-TXN-2026-001',
    destination: 'Emergency Fund',
    destinationType: 'Wallet',
    category: 'Savings',
    date: '2026-12-10',
    status: 'Successful',
    amount: 50000,
    timestamp: '2026-12-10T09:30:00',
    settlementReference: 'DEMO-SET-001',
  },
  {
    id: 'TXN002',
    reference: 'PS-TXN-2026-002',
    destination: 'Alex Morgan (Demo)',
    destinationType: 'Beneficiary',
    category: 'Family',
    date: '2026-12-09',
    status: 'Successful',
    amount: 25000,
    timestamp: '2026-12-09T14:15:00',
    settlementReference: 'DEMO-SET-002',
  },
  {
    id: 'TXN003',
    reference: 'PS-TXN-2026-003',
    destination: 'Rent Wallet',
    destinationType: 'Wallet',
    category: 'Rent',
    date: '2026-12-08',
    status: 'Pending',
    amount: 75000,
    timestamp: '2026-12-08T11:45:00',
    settlementReference: 'DEMO-SET-003',
  },
  {
    id: 'TXN004',
    reference: 'PS-TXN-2026-004',
    destination: 'Taylor James (Demo)',
    destinationType: 'Beneficiary',
    category: 'Education',
    date: '2026-12-07',
    status: 'Failed',
    amount: 15000,
    timestamp: '2026-12-07T16:20:00',
    settlementReference: 'DEMO-SET-004',
  },
  {
    id: 'TXN005',
    reference: 'PS-TXN-2026-005',
    destination: 'Food & Drinks Wallet',
    destinationType: 'Wallet',
    category: 'Food & Drinks',
    date: '2026-12-06',
    status: 'Successful',
    amount: 12000,
    timestamp: '2026-12-06T08:10:00',
    settlementReference: 'DEMO-SET-005',
  },
]

function getDestinations(
  storageKey: string,
): DestinationRecord[] {
  try {
    const saved = localStorage.getItem(storageKey)

    if (!saved) return []

    const parsed = JSON.parse(saved)

    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is DestinationRecord =>
            typeof item.id === 'string' &&
            typeof item.name === 'string',
        )
      : []
  } catch {
    return []
  }
}

function connectDestinations(
  transactions: Transaction[],
): Transaction[] {
  const wallets = getDestinations(WALLET_STORAGE_KEY)
  const beneficiaries = getDestinations(BENEFICIARY_STORAGE_KEY)

  return transactions.map((transaction) => {
    if (transaction.destinationId) {
      return transaction
    }

    const destinations =
      transaction.destinationType === 'Wallet'
        ? wallets
        : transaction.destinationType === 'Beneficiary'
          ? beneficiaries
          : []

    const matchingDestination = destinations.find(
      (item) => item.name === transaction.destination,
    )

    return matchingDestination
      ? {
          ...transaction,
          destinationId: matchingDestination.id,
        }
      : transaction
  })
}

export function getTransactions(): Transaction[] {
  try {
    const savedTransactions = localStorage.getItem(STORAGE_KEY)

    const transactions: Transaction[] = savedTransactions
      ? JSON.parse(savedTransactions)
      : sampleTransactions

    if (!Array.isArray(transactions)) {
      throw new Error('Invalid transaction data.')
    }

    const connectedTransactions = connectDestinations(transactions)

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(connectedTransactions),
    )

    return connectedTransactions
  } catch (error) {
    console.error(
      'Could not load demonstration transactions:',
      error,
    )

    return sampleTransactions
  }
}

export function saveTransaction(
  transaction: Transaction,
): Transaction[] {
  const transactions = getTransactions()

  const updatedTransactions = [
    transaction,
    ...transactions.filter(
      (item) => item.id !== transaction.id,
    ),
  ]

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(updatedTransactions),
  )

  return updatedTransactions
}

export function formatTransactionAmount(
  amount: number,
): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatTransactionDate(
  date: string,
): string {
  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return date
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(parsedDate)
}