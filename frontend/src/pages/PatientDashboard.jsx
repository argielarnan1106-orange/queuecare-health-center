
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function PatientDashboard({ user, onLogout }) {
  const [services, setServices] = useState([])
  const [queue, setQueue] = useState([])
  const [visits, setVisits] = useState([])

  const [serviceId, setServiceId] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    try {
      setError('')

      const [serviceData, queueData, visitData] = await Promise.all([
        api.get('services.php'),
        api.get('queue_numbers.php'),
        api.get('visits.php'),
      ])

      setServices(
        (serviceData.services || []).filter(
          service => service.status === 'active'
        )
      )

      setQueue(queueData.queue_numbers || [])
      setVisits(visitData.visits || [])
    } catch (err) {
      setError(err.message || 'Unable to load your dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()

    const interval = setInterval(loadData, 5000)

    return () => clearInterval(interval)
  }, [loadData])

  function getServiceName(serviceId) {
    const service = services.find(
      item => Number(item.id) === Number(serviceId)
    )

    return service?.service_name || `Service ${serviceId}`
  }

  function getServiceClass(serviceName = '') {
    const name = serviceName.toLowerCase()

    if (name.includes('consultation')) return 'consultation'
    if (name.includes('prenatal')) return 'prenatal'
    if (name.includes('dental')) return 'dental'
    if (name.includes('laboratory')) return 'laboratory'

    return 'other'
  }

  async function handleGetQueue(e) {
    e.preventDefault()

    setError('')
    setMessage('')

    if (!serviceId) {
      setError('Please select a health service.')
      return
    }

    setSubmitting(true)

    try {
      const response = await api.post('queue_numbers.php', {
        service_id: Number(serviceId),
      })

      setMessage(
        response.message ||
        `Queue number ${response.queue_number || ''} issued successfully!`
      )

      setServiceId('')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to get your queue number.')
    } finally {
      setSubmitting(false)
    }
  }

  function formatStatus(status) {
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h2>QueueCare</h2>
          <p>Patient Portal</p>
        </div>

        <div className="header-user">
          <span>{user.full_name}</span>
          <button onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="dashboard-content">
        <div className="page-heading">
          <div>
            <h1>Welcome, {user.full_name}!</h1>
            <p>Get your queue number and monitor your health center visit.</p>
          </div>

          <button className="refresh-button" onClick={loadData}>
            Refresh
          </button>
        </div>

        {message && (
          <p className="success-message">{message}</p>
        )}

        {error && (
          <p className="dashboard-error">{error}</p>
        )}

        {/* GET QUEUE NUMBER */}
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h3>Get a Queue Number</h3>
              <p>Select the health service you need.</p>
            </div>
          </div>

          <form className="patient-form" onSubmit={handleGetQueue}>
            <div className="form-group">
              <label>Select Health Service</label>

              <select
                value={serviceId}
                onChange={e => setServiceId(e.target.value)}
                required
              >
                <option value="">Choose a service</option>

                {services.map(service => (
                  <option key={service.id} value={service.id}>
                    {service.service_name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="login-button"
              disabled={submitting || loading}
            >
              {submitting ? 'Getting Queue Number...' : 'Get Queue Number'}
            </button>
          </form>
        </section>

        {/* MY QUEUE */}
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h3>My Queue Status</h3>
              <p>Your queue numbers issued today.</p>
            </div>
          </div>

          {loading ? (
            <p>Loading queue information...</p>
          ) : queue.length === 0 ? (
            <p className="empty-message">
              You don't have a queue number today.
            </p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Queue No.</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Issued At</th>
                  </tr>
                </thead>

                <tbody>
                  {queue.map(item => {
                    const serviceName = getServiceName(item.service_id)
                    const serviceClass = getServiceClass(serviceName)

                    return (
                      <tr key={item.id}>
                        <td>
                          <span className={`patient-queue-number service-${serviceClass}`}>
                            {item.queue_number}
                          </span>
                        </td>

                        <td>
                          <span className={`patient-service-label service-${serviceClass}`}>
                            {serviceName}
                          </span>
                        </td>

                        <td>
                          <span className={`status status-${item.status}`}>
                            {formatStatus(item.status)}
                          </span>
                        </td>

                        <td>{item.issued_at}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* MY VISIT HISTORY */}
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h3>My Visit History</h3>
              <p>Your recorded health center visits.</p>
            </div>
          </div>

          {loading ? (
            <p>Loading visit history...</p>
          ) : visits.length === 0 ? (
            <p className="empty-message">
              You don't have any recorded visits yet.
            </p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Visit Date</th>
                    <th>Service</th>
                    <th>Nurse</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {visits.map(visit => {
                    const serviceClass = getServiceClass(visit.service_name)

                    return (
                      <tr key={visit.id}>
                        <td>{visit.visit_date}</td>

                        <td>
                          <span className={`patient-service-label service-${serviceClass}`}>
                            {visit.service_name}
                          </span>
                        </td>

                        <td>{visit.nurse_name}</td>

                        <td>
                          <span className={`status status-${visit.status}`}>
                            {formatStatus(visit.status)}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
