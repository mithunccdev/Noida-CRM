import SearchableSelect from '../../components/SearchableSelect'
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'

export default function LoginPage() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [contactNo, setContactNo] = useState('')
  const [userType, setUserType] = useState('Customer')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (mode === 'register') {
      if (!name.trim() || !username.trim() || !password.trim()) {
        setError('Please enter your name, username, and password.')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      setLoading(true)
      try {
        await register({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          contactNo: contactNo.trim(),
          userType,
          password,
        })
        navigate(from, { replace: true })
      } catch (err) {
        setError(err.message || 'Registration failed. Please try again.')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.')
      return
    }
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err.message || 'Login failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a2d5e 0%, #0d3b7a 40%, #1a5276 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Segoe UI', sans-serif",
      padding: '20px',
    }}>
      {/* Background pattern */}
      <div style={{
        position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none',
      }}>
        {[...Array(6)].map((_, i) => (
          <div key={i} style={{
            position: 'absolute',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.03)',
            width: `${200 + i * 80}px`,
            height: `${200 + i * 80}px`,
            top: `${10 + i * 15}%`,
            left: `${5 + i * 14}%`,
          }} />
        ))}
      </div>

      <div style={{
        width: '100%',
        maxWidth: '440px',
        position: 'relative',
        zIndex: 1,
      }}>
        {/* Logo / Brand */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{
            width: '72px', height: '72px',
            borderRadius: '20px',
            background: 'rgba(255,255,255,0.15)',
            backdropFilter: 'blur(10px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px',
            boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.2)',
          }}>
            <svg width="38" height="38" viewBox="0 0 24 24" fill="white">
              <path d="M12 1C6.48 1 2 5.48 2 11v4c0 1.1.9 2 2 2h1c1.1 0 2-.9 2-2v-3c0-1.1-.9-2-2-2H4v-1c0-4.42 3.58-8 8-8s8 3.58 8 8v1h-1c-1.1 0-2 .9-2 2v3c0 1.1.9 2 2 2h1c1.1 0 2-.9 2-2v-4c0-5.52-4.48-10-10-10z"/>
            </svg>
          </div>
          <h1 style={{ color: 'white', fontSize: '28px', fontWeight: '700', margin: '0 0 4px', letterSpacing: '3px' }}>
            KEROVIT
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '13px', margin: 0 }}>
            CRM Portal — Bathrooms you desire
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: 'white',
          borderRadius: '20px',
          padding: '32px 36px 36px',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}>
          {/* Mode Toggle */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '6px',
            background: '#f3f4f6',
            padding: '4px',
            borderRadius: '10px',
            marginBottom: '22px',
          }}>
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                background: mode === 'login' ? 'white' : 'transparent',
                color: mode === 'login' ? '#0a2d5e' : '#6b7280',
                boxShadow: mode === 'login' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              style={{
                padding: '9px 12px',
                borderRadius: '8px',
                border: 'none',
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
                background: mode === 'register' ? 'white' : 'transparent',
                color: mode === 'register' ? '#0a2d5e' : '#6b7280',
                boxShadow: mode === 'register' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              Create Account
            </button>
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: '600', color: '#1a2744', margin: '0 0 6px' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p style={{ color: '#6b7280', fontSize: '14px', margin: '0 0 24px' }}>
            {mode === 'login'
              ? 'Sign in to your account to continue'
              : 'Register a new user account to access Kerovit CRM'}
          </p>

          {/* Error */}
          {error && (
            <div style={{
              background: '#fef2f2',
              border: '1px solid #fecaca',
              borderRadius: '10px',
              padding: '12px 16px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              color: '#dc2626',
              fontSize: '14px',
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style={{ flexShrink: 0 }}>
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <>
                <div style={{ marginBottom: '14px' }}>
                  <label style={{
                    display: 'block', fontSize: '13px', fontWeight: '600',
                    color: '#374151', marginBottom: '6px',
                  }}>
                    Full Name
                  </label>
                  <input
                    id="register-name"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                    style={{
                      width: '100%', padding: '11px 14px',
                      border: '1.5px solid #e5e7eb', borderRadius: '10px',
                      fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                      color: '#111827', background: '#f9fafb',
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                  <div>
                    <label style={{
                      display: 'block', fontSize: '13px', fontWeight: '600',
                      color: '#374151', marginBottom: '6px',
                    }}>
                      Account Type
                    </label>
                    <SearchableSelect
                      id="register-role"
                      value={userType}
                      onChange={e => setUserType(e.target.value)}
                      style={{
                        width: '100%', padding: '11px 12px',
                        border: '1.5px solid #e5e7eb', borderRadius: '10px',
                        fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                        color: '#111827', background: '#f9fafb',
                      }}
                    >
                      <option value="Customer">Customer</option>
                      <option value="Dealer">Dealer</option>
                    </SearchableSelect>
                  </div>
                  <div>
                    <label style={{
                      display: 'block', fontSize: '13px', fontWeight: '600',
                      color: '#374151', marginBottom: '6px',
                    }}>
                      Mobile No
                    </label>
                    <input
                      id="register-phone"
                      type="text"
                      value={contactNo}
                      onChange={e => setContactNo(e.target.value)}
                      placeholder="Optional"
                      style={{
                        width: '100%', padding: '11px 14px',
                        border: '1.5px solid #e5e7eb', borderRadius: '10px',
                        fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                        color: '#111827', background: '#f9fafb',
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{
                    display: 'block', fontSize: '13px', fontWeight: '600',
                    color: '#374151', marginBottom: '6px',
                  }}>
                    Email
                  </label>
                  <input
                    id="register-email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Optional"
                    style={{
                      width: '100%', padding: '11px 14px',
                      border: '1.5px solid #e5e7eb', borderRadius: '10px',
                      fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                      color: '#111827', background: '#f9fafb',
                    }}
                  />
                </div>
              </>
            )}

            {/* Username */}
            <div style={{ marginBottom: '18px' }}>
              <label style={{
                display: 'block', fontSize: '13px', fontWeight: '600',
                color: '#374151', marginBottom: '8px',
              }}>
                Username
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute', left: '14px', top: '50%',
                  transform: 'translateY(-50%)', color: '#9ca3af',
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                  </svg>
                </div>
                <input
                  id="login-username"
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  autoComplete="username"
                  autoFocus
                  style={{
                    width: '100%',
                    padding: '12px 14px 12px 44px',
                    border: '1.5px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box',
                    color: '#111827',
                    background: '#f9fafb',
                  }}
                  onFocus={e => e.target.style.borderColor = '#0a2d5e'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                />
              </div>
            </div>

            {/* Password */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block', fontSize: '13px', fontWeight: '600',
                color: '#374151', marginBottom: '8px',
              }}>
                Password
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute', left: '14px', top: '50%',
                  transform: 'translateY(-50%)', color: '#9ca3af',
                }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                  </svg>
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  style={{
                    width: '100%',
                    padding: '12px 44px 12px 44px',
                    border: '1.5px solid #e5e7eb',
                    borderRadius: '10px',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box',
                    color: '#111827',
                    background: '#f9fafb',
                  }}
                  onFocus={e => e.target.style.borderColor = '#0a2d5e'}
                  onBlur={e => e.target.style.borderColor = '#e5e7eb'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  style={{
                    position: 'absolute', right: '14px', top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#9ca3af', padding: '2px',
                  }}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>
                    </svg>
                  ) : (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password (Register only) */}
            {mode === 'register' && (
              <div style={{ marginBottom: '20px' }}>
                <label style={{
                  display: 'block', fontSize: '13px', fontWeight: '600',
                  color: '#374151', marginBottom: '8px',
                }}>
                  Confirm Password
                </label>
                <input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  style={{
                    width: '100%', padding: '12px 14px',
                    border: '1.5px solid #e5e7eb', borderRadius: '10px',
                    fontSize: '14px', outline: 'none', boxSizing: 'border-box',
                    color: '#111827', background: '#f9fafb',
                  }}
                />
              </div>
            )}

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '14px',
                background: loading ? '#6b7280' : 'linear-gradient(135deg, #0a2d5e, #1a5276)',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '15px',
                fontWeight: '600',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                transition: 'transform 0.1s, box-shadow 0.2s',
                boxShadow: loading ? 'none' : '0 4px 15px rgba(10,45,94,0.4)',
                letterSpacing: '0.5px',
              }}
              onMouseEnter={e => { if (!loading) e.target.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.target.style.transform = 'translateY(0)' }}
            >
              {loading ? (
                <>
                  <svg style={{ animation: 'spin 1s linear infinite' }} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                  </svg>
                  {mode === 'login' ? 'Signing in...' : 'Creating account...'}
                </>
              ) : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/>
                  </svg>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '12px', marginTop: '24px' }}>
          © {new Date().getFullYear()} Kerovit CRM · Secure Login
        </p>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  )
}
