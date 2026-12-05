
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function Services() {
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    service_name: '',
    description: '',
    status: 'active',
  })

  const loadServices = useCallback(async () => {
    try {
      setError('')
      const response = await api.get('services.php')
      setServices(response.services || [])
    } catch (err) {
      setError(err.message || 'Unable to load services.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadServices()
  }, [loadServices])

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  function resetForm() {
    setForm({
      service_name: '',
      description: '',
      status: 'active',
    })
    setEditingId(null)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      let response

      if (editingId) {
        response = await api.put('services.php', {
          id: Number(editingId),
          ...form,
        })
      } else {
        response = await api.post('services.php', form)
      }

      setMessage(response.message || 'Service saved successfully!')
      resetForm()
      await loadServices()
    } catch (err) {
      setError(err.message || 'Unable to save service.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleEdit(service) {
    setEditingId(service.id)
    setForm({
      service_name: service.service_name,
      description: service.description || '',
      status: service.status,
    })
    setMessage('')
    setError('')
  }

  async function toggleStatus(service) {
    const newStatus = service.status === 'active' ? 'inactive' : 'active'

    setError('')
    setMessage('')

    try {
      const response = await api.put('services.php', {
        id: Number(service.id),
        service_name: service.service_name,
        description: service.description || '',
        status: newStatus,
      })

      setMessage(response.message || 'Service status updated!')
      await loadServices()
    } catch (err) {
      setError(err.message || 'Unable to update service status.')
    }
  }

  return (
    <div>
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h3>{editingId ? 'Edit Health Service' : 'Add Health Service'}</h3>
            <p>Manage the services offered by the health center.</p>
          </div>
        </div>

        {message && <p className="success-message">{message}</p>}
        {error && <p className="dashboard-error">{error}</p>}

        <form className="patient-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Service Name</label>
            <input
              type="text"
              name="service_name"
              value={form.service_name}
              onChange={handleChange}
              placeholder="Enter service name"
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Enter service description"
              rows="3"
            />
          </div>

          {editingId && (
            <div className="form-group">
              <label>Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          )}

          <div className="assign-controls">
            <button
              type="submit"
              className="login-button"
              disabled={submitting}
            >
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Update Service'
                  : 'Add Service'}
            </button>

            {editingId && (
              <button
                type="button"
                className="skip-button"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h3>Health Services</h3>
            <p>All registered health center services.</p>
          </div>

          <button className="refresh-button" onClick={loadServices}>
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading services...</p>
        ) : services.length === 0 ? (
          <p className="empty-message">No services found.</p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {services.map(service => (
                  <tr key={service.id}>
                    <td><strong>{service.service_name}</strong></td>
                    <td>{service.description || '-'}</td>
                    <td>
                      <span className={`status status-${service.status}`}>
                        {service.status.charAt(0).toUpperCase() + service.status.slice(1)}
                      </span>
                    </td>
                    <td>
                      <div className="assign-controls">
                        <button
                          className="assign-button"
                          onClick={() => handleEdit(service)}
                        >
                          Edit
                        </button>

                        <button
                          className="skip-button"
                          onClick={() => toggleStatus(service)}
                        >
                          {service.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
