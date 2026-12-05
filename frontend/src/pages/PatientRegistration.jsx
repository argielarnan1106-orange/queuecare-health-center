
import { useState } from 'react'
import { api } from '../api.js'

export default function PatientRegistration() {
  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()

    setError('')
    setMessage('')
    setLoading(true)

    try {
      const response = await api.post('users.php', {
        ...form,
        role: 'patient',
      })

      setMessage(response.message || 'Patient registered successfully!')

      setForm({
        full_name: '',
        username: '',
        email: '',
        password: '',
      })

    } catch (err) {
      setError(err.message || 'Unable to register patient.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="dashboard-section">
      <div className="section-heading">
        <div>
          <h3>Register New Patient</h3>
          <p>Create a patient account for the health center.</p>
        </div>
      </div>

      {message && <p className="success-message">{message}</p>}
      {error && <p className="dashboard-error">{error}</p>}

      <form className="patient-form" onSubmit={handleSubmit}>

        <div className="form-group">
          <label>Full Name</label>
          <input
            type="text"
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            placeholder="Enter patient's full name"
            required
          />
        </div>

        <div className="form-group">
          <label>Username</label>
          <input
            type="text"
            name="username"
            value={form.username}
            onChange={handleChange}
            placeholder="Create a username"
            required
          />
        </div>

        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Enter patient's email address"
            required
          />
        </div>

        <div className="form-group">
          <label>Temporary Password</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            placeholder="At least 8 characters"
            minLength="8"
            required
          />
        </div>

        <button
          type="submit"
          className="login-button"
          disabled={loading}
        >
          {loading ? 'Registering...' : 'Register Patient'}
        </button>

      </form>
    </section>
  )
}
