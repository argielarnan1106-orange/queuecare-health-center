
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [form, setForm] = useState({
    full_name: '',
    username: '',
    email: '',
    password: '',
    role: 'nurse',
  })

  const loadUsers = useCallback(async () => {
    try {
      setError('')

      const response = await api.get('users.php')
      setUsers(response.users || [])
    } catch (err) {
      setError(err.message || 'Unable to load user accounts.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadUsers()
  }, [loadUsers])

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
    setSubmitting(true)

    try {
      const response = await api.post('users.php', form)

      setMessage(response.message || 'Employee account created successfully!')

      setForm({
        full_name: '',
        username: '',
        email: '',
        password: '',
        role: 'nurse',
      })

      await loadUsers()
    } catch (err) {
      setError(err.message || 'Unable to create account.')
    } finally {
      setSubmitting(false)
    }
  }

  function formatRole(role) {
    return role.replace('_', ' ').replace(/\b\w/g, char =>
      char.toUpperCase()
    )
  }

  return (
    <>
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h3>Create Employee Account</h3>
            <p>Register new nurses and Front Desk staff members.</p>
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
              placeholder="Enter employee's full name"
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
              placeholder="Create username"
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
              placeholder="Enter employee's email address"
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

          <div className="form-group">
            <label>Employee Role</label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              required
            >
              <option value="nurse">Nurse</option>
              <option value="front_desk">Front Desk Staff</option>
            </select>
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={submitting}
          >
            {submitting ? 'Creating Account...' : 'Create Employee Account'}
          </button>
        </form>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h3>Registered Accounts</h3>
            <p>View all registered patients and employees.</p>
          </div>

          <button className="refresh-button" onClick={loadUsers}>
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading accounts...</p>
        ) : users.length === 0 ? (
          <p className="empty-message">No accounts found.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Full Name</th>
                  <th>Username</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {users.map(user => (
                  <tr key={user.id}>
                    <td><strong>{user.full_name}</strong></td>
                    <td>{user.username}</td>
                    <td>{user.email || '-'}</td>
                    <td>{formatRole(user.role)}</td>
                    <td>
                      <span className={`status status-${Number(user.is_active) === 1 ? 'active' : 'inactive'}`}>
                        {Number(user.is_active) === 1 ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
