
import { useEffect, useState } from 'react'
import { api } from './api.js'

import Login from './pages/Login.jsx'
import FrontDesk from './pages/FrontDesk.jsx'
import NurseDashboard from './pages/NurseDashboard.jsx'
import PatientDashboard from './pages/PatientDashboard.jsx'
import DisplayDashboard from './pages/DisplayDashboard.jsx'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await api.get('auth.php')

        if (response.logged_in) {
          setUser(response.user)
        }
      } catch (error) {
        console.error('Session check failed:', error)
      } finally {
        setLoading(false)
      }
    }

    checkSession()
  }, [])

  async function handleLogout() {
    try {
      await api.post('auth.php', { action: 'logout' })
      setUser(null)
    } catch (error) {
      alert(error.message)
    }
  }

  if (loading) {
    return <div className="app-loading">Loading QueueCare...</div>
  }

  if (!user) {
    return <Login onLogin={setUser} />
  }

  switch (user.role) {
    case 'front_desk':
      return (
        <FrontDesk
          user={user}
          onLogout={handleLogout}
        />
      )

    case 'nurse':
      return (
        <NurseDashboard
          user={user}
          onLogout={handleLogout}
        />
      )

    case 'patient':
      return (
        <PatientDashboard
          user={user}
          onLogout={handleLogout}
        />
      )

    case 'display':
  return <DisplayDashboard onLogout={handleLogout} />

    default:
      return (
        <main className="dashboard-placeholder">
          <h1>Welcome to QueueCare!</h1>
          <p>Hello, {user.full_name}.</p>
          <p>Your role: {user.role.replace('_', ' ')}</p>
          <button onClick={handleLogout}>Logout</button>
        </main>
      )
  }
}
