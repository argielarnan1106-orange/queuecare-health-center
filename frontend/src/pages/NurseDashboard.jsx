
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function NurseDashboard({ user, onLogout }) {
  const [queue, setQueue] = useState([])
  const [visits, setVisits] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [processing, setProcessing] = useState(null)

  const loadData = useCallback(async () => {
    try {
      setError('')

      const [queueData, visitData] = await Promise.all([
        api.get('queue_numbers.php'),
        api.get('visits.php'),
      ])

      setQueue(queueData.queue_numbers || [])
      setVisits(visitData.visits || [])
    } catch (err) {
      setError(err.message || 'Unable to load nurse dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()

    const interval = setInterval(loadData, 5000)

    return () => clearInterval(interval)
  }, [loadData])

  async function updateQueue(queueId, action) {
    setError('')
    setMessage('')
    setProcessing(queueId)

    try {
      const response = await api.put('queue_numbers.php', {
        id: Number(queueId),
        action,
      })

      setMessage(response.message || 'Queue updated successfully!')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to update queue.')
    } finally {
      setProcessing(null)
    }
  }

  async function startVisit(queueId) {
    setError('')
    setMessage('')
    setProcessing(queueId)

    try {
      const response = await api.post('visits.php', {
        queue_number_id: Number(queueId),
        notes: '',
      })

      setMessage(response.message || 'Patient visit started successfully!')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to start patient visit.')
    } finally {
      setProcessing(null)
    }
  }

  async function updateVisit(visitId, action) {
    setError('')
    setMessage('')
    setProcessing(visitId)

    try {
      const response = await api.put('visits.php', {
        id: Number(visitId),
        action,
      })

      setMessage(response.message || 'Visit updated successfully!')
      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to update visit.')
    } finally {
      setProcessing(null)
    }
  }

  function formatStatus(status) {
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  function getServiceClass(serviceName = '') {
    const name = serviceName.toLowerCase()

    if (name.includes('consultation')) return 'consultation'
    if (name.includes('prenatal')) return 'prenatal'
    if (name.includes('dental')) return 'dental'
    if (name.includes('laboratory')) return 'laboratory'

    return 'other'
  }

  const waitingCount = queue.filter(
    item => item.status === 'waiting'
  ).length

  const calledCount = queue.filter(
    item => item.status === 'called'
  ).length

  const completedCount = visits.filter(
    visit => visit.status === 'completed'
  ).length

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h2>QueueCare</h2>
          <p>Nurse Dashboard</p>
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
            <p>Manage your assigned patients and visits.</p>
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

        {/* SUMMARY CARDS */}
        <div className="stats-grid">
          <div className="stat-card">
            <p>Waiting Patients</p>
            <h2>{waitingCount}</h2>
          </div>

          <div className="stat-card">
            <p>Called Patients</p>
            <h2>{calledCount}</h2>
          </div>

          <div className="stat-card">
            <p>Completed Visits</p>
            <h2>{completedCount}</h2>
          </div>
        </div>

        {/* ASSIGNED QUEUE */}
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h3>My Assigned Patients</h3>
              <p>Patients assigned to your nurse account today.</p>
            </div>
          </div>

          {loading ? (
            <p>Loading patients...</p>
          ) : queue.length === 0 ? (
            <p className="empty-message">
              No patients assigned to you today.
            </p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Queue No.</th>
                    <th>Patient</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {queue.map(item => {
                    const serviceClass = getServiceClass(item.service_name)

                    return (
                      <tr key={item.id}>
                        <td>
                          <span className={`patient-queue-number service-${serviceClass}`}>
                            {item.queue_number}
                          </span>
                        </td>

                        <td>{item.patient_name}</td>

                        <td>
                          <span className={`patient-service-label service-${serviceClass}`}>
                            {item.service_name || `Service ${item.service_id}`}
                          </span>
                        </td>

                        <td>
                          <span className={`status status-${item.status}`}>
                            {formatStatus(item.status)}
                          </span>
                        </td>

                        <td>
                          <div className="assign-controls">
                            {item.status === 'waiting' && (
                              <button
                                className="assign-button"
                                disabled={processing === item.id}
                                onClick={() => updateQueue(item.id, 'call')}
                              >
                                Call
                              </button>
                            )}

                            {item.status === 'called' && (
                              <button
                                className="assign-button"
                                disabled={processing === item.id}
                                onClick={() => startVisit(item.id)}
                              >
                                Start Visit
                              </button>
                            )}

                            {item.status === 'called' && (
                              <button
                                className="skip-button"
                                disabled={processing === item.id}
                                onClick={() => updateQueue(item.id, 'skip')}
                              >
                                Skip
                              </button>
                            )}

                            {item.status === 'skipped' && (
                              <button
                                className="assign-button"
                                disabled={processing === item.id}
                                onClick={() => updateQueue(item.id, 'call')}
                              >
                                Call Again
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* VISIT HISTORY */}
        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h3>My Patient Visits</h3>
              <p>Monitor your ongoing and completed visits.</p>
            </div>
          </div>

          {visits.length === 0 ? (
            <p className="empty-message">
              No patient visits recorded today.
            </p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Service</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {visits.map(visit => {
                    const serviceClass = getServiceClass(visit.service_name)

                    return (
                      <tr key={visit.id}>
                        <td>{visit.patient_name}</td>

                        <td>
                          <span className={`patient-service-label service-${serviceClass}`}>
                            {visit.service_name}
                          </span>
                        </td>

                        <td>
                          <span className={`status status-${visit.status}`}>
                            {formatStatus(visit.status)}
                          </span>
                        </td>

                        <td>
                          {visit.status === 'in_progress' && (
                            <div className="assign-controls">
                              <button
                                className="assign-button"
                                disabled={processing === visit.id}
                                onClick={() => updateVisit(visit.id, 'complete')}
                              >
                                Complete
                              </button>

                              <button
                                className="skip-button"
                                disabled={processing === visit.id}
                                onClick={() => updateVisit(visit.id, 'cancel')}
                              >
                                Cancel
                              </button>
                            </div>
                          )}

                          {visit.status !== 'in_progress' && '-'}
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
