import { useEffect, useState, type ReactNode } from 'react'
import './App.css'

import Navbar from './components/Navbar'
import HeroSection from './components/HeroSection'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import DashboardPage from './pages/DashboardPage'
import WalletsPage from './pages/WalletsPage'
import WalletDetailsPage from './pages/WalletDetailsPage'
import BeneficiariesPage from './pages/BeneficiariesPage'
import SplitRulesPage from './pages/SplitRulesPage'
import TransactionsPage from './pages/TransactionsPage'
import TransactionDetailsPage from './pages/TransactionDetailsPage'
import KYCPage from './pages/KYCPage'
import SalaryAccountPage from './pages/SalaryAccountPage'
import ProfilePage from './pages/ProfilePage'
import AnalyticsPage from './pages/AnalyticsPage'

import {
  apiRequest,
  clearAccessToken,
  getAccessToken,
} from './services/api'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const [authorized, setAuthorized] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    async function verifySession() {
      if (!getAccessToken()) {
        window.location.replace('/login')
        return
      }

      try {
        await apiRequest('/api/auth/me')
        setAuthorized(true)
      } catch {
        clearAccessToken()
        window.location.replace('/login')
      } finally {
        setChecking(false)
      }
    }

    verifySession()
  }, [])

  if (checking) {
    return (
      <p style={{ textAlign: 'center', padding: '40px' }}>
        Verifying your session...
      </p>
    )
  }

  return authorized ? <>{children}</> : null
}

function App() {
  const path = window.location.pathname

  if (path === '/login') return <LoginPage />
  if (path === '/register') return <RegisterPage />

  if (path === '/kyc') {
    return (
      <ProtectedRoute>
        <KYCPage />
      </ProtectedRoute>
    )
  }

  if (path === '/salary-account') {
    return (
      <ProtectedRoute>
        <SalaryAccountPage />
      </ProtectedRoute>
    )
  }

  if (path === '/profile') {
    return (
      <ProtectedRoute>
        <ProfilePage />
      </ProtectedRoute>
    )
  }

  if (path === '/analytics') {
    return (
      <ProtectedRoute>
        <AnalyticsPage />
      </ProtectedRoute>
    )
  }

  let page: ReactNode = null

  if (/^\/transactions\/[^/]+\/?$/.test(path)) {
    page = <TransactionDetailsPage />
  } else if (path === '/transactions') {
    page = <TransactionsPage />
  } else if (/^\/wallets\/[^/]+\/?$/.test(path)) {
    page = <WalletDetailsPage />
  } else if (/^\/beneficiaries\/[^/]+\/?$/.test(path)) {
    page = <BeneficiariesPage />
  } else if (path === '/beneficiaries') {
    page = <BeneficiariesPage />
  } else if (path === '/split-rules') {
    page = <SplitRulesPage />
  } else if (path === '/wallets') {
    page = <WalletsPage />
  } else if (path === '/dashboard') {
    page = <DashboardPage />
  }

  if (page) {
    return <ProtectedRoute>{page}</ProtectedRoute>
  }

  return (
    <main className="landing-page">
      <Navbar />
      <HeroSection />
    </main>
  )
}

export default App