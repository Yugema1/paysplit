import { useEffect, useState, type FormEvent } from 'react'
import './KYCPage.css'
import logo from '../assets/logo-transparent.png'
import { apiRequest } from '../services/api'

type KYCStatus =
  | 'Not started'
  | 'In progress'
  | 'Pending review'
  | 'Action required'
  | 'Approved'
  | 'Rejected'
  | 'Re-verification required'

interface KYCProfile {
  id: string
  country_code: string | null
  demo_phone_reference: string | null
  identity_method: string | null
  profile_status: KYCStatus
  identity_status: KYCStatus
  liveness_status: KYCStatus
  liveness_required: boolean
  overall_status: KYCStatus
  demo_verification_reference: string | null
}

function KYCPage() {
  const [profile, setProfile] = useState<KYCProfile | null>(null)
  const [step, setStep] = useState(1)
  const [country, setCountry] = useState('NG')
  const [demoReference, setDemoReference] = useState('DEMO-USER-001')
  const [identityMethod, setIdentityMethod] = useState('BVN')

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadProfile() {
    try {
      const data = await apiRequest<KYCProfile>('/api/kyc/me')

      setProfile(data)
      setCountry(data.country_code || 'NG')
      setDemoReference(
        data.demo_phone_reference || 'DEMO-USER-001'
      )
      setIdentityMethod(data.identity_method || 'BVN')

      if (data.overall_status === 'Approved') {
        setStep(3)
      } else if (data.profile_status !== 'Approved') {
        setStep(1)
      } else if (data.identity_status !== 'Approved') {
        setStep(2)
      } else {
        setStep(data.liveness_required ? 3 : 2)
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your KYC profile.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfile()
  }, [])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      const data = await apiRequest<KYCProfile>('/api/kyc/me', {
        method: 'PATCH',
        body: JSON.stringify({
          country_code: country.toUpperCase(),
          demo_phone_reference: demoReference.trim(),
        }),
      })

      setProfile(data)
      setStep(2)
      setSuccess('Profile basics saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save profile.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function verifyIdentity() {
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      await apiRequest<KYCProfile>('/api/kyc/me', {
        method: 'PATCH',
        body: JSON.stringify({
          identity_method: identityMethod,
        }),
      })

      const data = await apiRequest<KYCProfile>(
        '/api/kyc/simulate/identity',
        { method: 'POST' }
      )

      setProfile(data)

      if (data.liveness_required) {
        setStep(3)
        setSuccess('Demo identity verification completed.')
      } else {
        setSuccess('Demo identity verification completed.')
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Identity verification could not be completed.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function verifyLiveness() {
    setError('')
    setSuccess('')
    setSubmitting(true)

    try {
      const data = await apiRequest<KYCProfile>(
        '/api/kyc/simulate/liveness',
        { method: 'POST' }
      )

      setProfile(data)
      setSuccess('Demo liveness verification completed.')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Liveness verification could not be completed.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const isNigeria = country.toUpperCase() === 'NG'
  const isComplete = profile?.overall_status === 'Approved'

  if (loading) {
    return (
      <main className="kyc-page">
        <p className="kyc-loading">Loading your verification profile...</p>
      </main>
    )
  }

  return (
    <main className="kyc-page">
      <header className="kyc-header">
        <a href="/dashboard" className="kyc-brand">
          <img src={logo} alt="PaySplit logo" />
          <span>PaySplit</span>
        </a>

        <a href="/dashboard" className="kyc-back-link">
          Back to Dashboard
        </a>
      </header>

      <section className="kyc-layout">
        <aside className="kyc-sidebar">
          <p className="kyc-eyebrow">ACCOUNT SETUP</p>
          <h1>Complete your profile</h1>
          <p className="kyc-sidebar-description">
            Complete the required stages to finish your PaySplit
            demonstration onboarding.
          </p>

          <div className="kyc-progress-line">
            {[
              { number: 1, title: 'Profile Basics', subtitle: 'Personal information' },
              { number: 2, title: 'Identity Verification', subtitle: 'Identity method' },
              { number: 3, title: 'Biometrics Liveness', subtitle: 'Liveness stage' },
            ].map((item) => {
              const completed =
                item.number === 1
                  ? profile?.profile_status === 'Approved'
                  : item.number === 2
                    ? profile?.identity_status === 'Approved'
                    : profile?.liveness_status === 'Approved'

              const current = step === item.number

              return (
                <div
                  className={`kyc-progress-step ${current ? 'current' : ''} ${completed ? 'completed' : ''}`}
                  key={item.number}
                >
                  <div className="kyc-step-number">
                    {completed ? '✓' : item.number}
                  </div>

                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.subtitle}</span>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="kyc-sidebar-note">
            <span>ⓘ</span>
            <p>
              This is a demonstration environment. Verification
              outcomes are simulated.
            </p>
          </div>
        </aside>

        <section className="kyc-content">
          <div className="kyc-content-top">
            <span>STEP {step} OF 3</span>
            <span className="kyc-status-pill">
              {isComplete ? 'Completed' : 'In progress'}
            </span>
          </div>

          {error && (
            <div className="kyc-message error" role="alert">
              {error}
            </div>
          )}

          {success && (
            <div className="kyc-message success" role="status">
              {success}
            </div>
          )}

          {isComplete ? (
            <div className="kyc-complete">
              <div className="kyc-complete-icon">✓</div>
              <p className="kyc-eyebrow">VERIFICATION COMPLETE</p>
              <h2>Your onboarding is complete!</h2>
              <p>
                All required demonstration verification stages have
                been completed successfully.
              </p>
              <a href="/dashboard" className="kyc-primary-button">
                Return to Dashboard →
              </a>
            </div>
          ) : (
            <>
              {step === 1 && (
                <div className="kyc-form-section">
                  <p className="kyc-eyebrow">PROFILE BASICS</p>
                  <h2>Let's get to know you</h2>
                  <p className="kyc-description">
                    Provide your country and a fictional reference
                    for this demonstration.
                  </p>

                  <form onSubmit={saveProfile}>
                    <label htmlFor="country">Country</label>
                    <select
                      id="country"
                      value={country}
                      onChange={(event) => {
                        setCountry(event.target.value)
                        setIdentityMethod(
                          event.target.value === 'NG' ? 'BVN' : 'Passport'
                        )
                      }}
                      required
                    >
                      <option value="NG">Nigeria</option>
                      <option value="GH">Ghana</option>
                      <option value="KE">Kenya</option>
                      <option value="ZA">South Africa</option>
                      <option value="GB">United Kingdom</option>
                      <option value="US">United States</option>
                      <option value="CA">Canada</option>
                    </select>

                    <label htmlFor="demo-reference">
                      Demo phone reference
                    </label>
                    <input
                      id="demo-reference"
                      value={demoReference}
                      onChange={(event) => setDemoReference(event.target.value)}
                      placeholder="DEMO-USER-001"
                      required
                    />

                    <p className="kyc-field-hint">
                      Use a fictional reference such as DEMO-USER-001.
                      Do not enter a real phone number.
                    </p>

                    <button
                      className="kyc-primary-button"
                      type="submit"
                      disabled={submitting}
                    >
                      {submitting ? 'Saving...' : 'Continue →'}
                    </button>
                  </form>
                </div>
              )}

              {step === 2 && (
                <div className="kyc-form-section">
                  <p className="kyc-eyebrow">IDENTITY VERIFICATION</p>
                  <h2>Choose an identity method</h2>
                  <p className="kyc-description">
                    Select the identity verification category for
                    your country. This demonstration does not collect
                    identity numbers or documents.
                  </p>

                  <div className="kyc-identity-options">
                    {(isNigeria
                      ? ['BVN', 'NIN']
                      : ['Passport']
                    ).map((method) => (
                      <button
                        type="button"
                        className={`kyc-identity-option ${identityMethod === method ? 'selected' : ''}`}
                        key={method}
                        onClick={() => setIdentityMethod(method)}
                      >
                        <span className="kyc-option-icon">
                          {method === 'Passport' ? '▤' : '▣'}
                        </span>
                        <span>
                          <strong>{method}</strong>
                          <small>
                            {method === 'BVN'
                              ? 'Bank Verification Number'
                              : method === 'NIN'
                                ? 'National Identification Number'
                                : 'Passport identity category'}
                          </small>
                        </span>
                        <span className="kyc-radio">
                          {identityMethod === method ? '●' : '○'}
                        </span>
                      </button>
                    ))}
                  </div>

                  <p className="kyc-field-hint">
                    Demo only: no real BVN, NIN, passport number,
                    or identity document should be entered.
                  </p>

                  <div className="kyc-button-row">
                    <button
                      className="kyc-secondary-button"
                      onClick={() => setStep(1)}
                    >
                      ← Previous
                    </button>

                    <button
                      className="kyc-primary-button"
                      onClick={verifyIdentity}
                      disabled={submitting || !identityMethod}
                    >
                      {submitting ? 'Verifying...' : 'Continue →'}
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="kyc-form-section">
                  <p className="kyc-eyebrow">BIOMETRICS LIVENESS</p>
                  <h2>Liveness verification</h2>
                  <p className="kyc-description">
                    This is the final verification stage when required
                    by the configured demonstration flow.
                  </p>

                  <div className="kyc-liveness-card">
                    <div className="kyc-liveness-icon">◎</div>
                    <h3>Complete liveness stage</h3>
                    <p>
                      In this demonstration, the outcome is simulated.
                      No camera, photograph, or biometric information
                      is collected.
                    </p>
                    <span className="kyc-required-label">
                      {profile?.liveness_required
                        ? 'Required stage'
                        : 'Optional stage'}
                    </span>
                  </div>

                  <div className="kyc-button-row">
                    <button
                      className="kyc-secondary-button"
                      onClick={() => setStep(2)}
                    >
                      ← Previous
                    </button>

                    <button
                      className="kyc-primary-button"
                      onClick={verifyLiveness}
                      disabled={submitting || !profile?.liveness_required}
                    >
                      {submitting ? 'Completing...' : 'Complete Verification'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <p className="kyc-disclaimer">
            PaySplit demonstration environment. No real identity
            verification or biometric processing takes place.
          </p>
        </section>
      </section>
    </main>
  )
}

export default KYCPage
