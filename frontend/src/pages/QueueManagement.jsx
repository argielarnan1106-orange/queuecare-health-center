
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function QueueManagement() {
  const [queue, setQueue] = useState([])
  const [patients, setPatients] = useState([])
  const [services, setServices] = useState([])
  const [nurses, setNurses] = useState([])

  const [form, setForm] = useState({
    patient_id: '',
    service_id: '',
  })

  const [nurseSelections, setNurseSelections] = useState({})

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [assigning, setAssigning] = useState(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    try {
      setError('')

      const [queueData, userData, serviceData] = await Promise.all([
        api.get('queue_numbers.php'),
        api.get('users.php'),
        api.get('services.php'),
      ])

      setQueue(queueData.queue_numbers || [])
      setPatients(userData.patients || [])
      setNurses(userData.nurses || [])

      setServices(
        (serviceData.services || []).filter(
          service => service.status === 'active'
        )
      )
    } catch (err) {
      setError(err.message || 'Unable to load queue information.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()

    const interval = setInterval(loadData, 5000)

    return () => clearInterval(interval)
  }, [loadData])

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

    if (!form.patient_id || !form.service_id) {
      setError('Please select a patient and service.')
      return
    }

    setSubmitting(true)

    try {
      const response = await api.post('queue_numbers.php', {
        patient_id: Number(form.patient_id),
        service_id: Number(form.service_id),
      })

      setMessage(response.message || 'Queue number issued successfully!')

      setForm({
        patient_id: '',
        service_id: '',
      })

      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to issue queue number.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAssign(queueId) {
    const nurseId = nurseSelections[queueId]

    setError('')
    setMessage('')

    if (!nurseId) {
      setError('Please select a nurse before assigning.')
      return
    }

    setAssigning(queueId)

    try {
      const response = await api.put('queue_numbers.php', {
        id: Number(queueId),
        action: 'assign',
        assigned_nurse_id: Number(nurseId),
      })

      setMessage(response.message || 'Nurse assigned successfully!')

      setNurseSelections(previous => ({
        ...previous,
        [queueId]: '',
      }))

      await loadData()
    } catch (err) {
      setError(err.message || 'Unable to assign nurse.')
    } finally {
      setAssigning(null)
    }
  }

  function formatStatus(status) {
    return status.charAt(0).toUpperCase() + status.slice(1)
  }

  function getNurseName(nurseId) {
    const nurse = nurses.find(
      item => Number(item.id) === Number(nurseId)
    )

    return nurse ? nurse.full_name : 'Not assigned'
  }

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

  return (
    <div>
      {/* ISSUE QUEUE FORM */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h3>Issue Queue Number</h3>
            <p>Select a registered patient and health service.</p>
          </div>
        </div>

        {message && (
          <p className="success-message">{message}</p>
        )}

        {error && (
          <p className="dashboard-error">{error}</p>
        )}

        <form className="patient-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Select Patient</label>

            <select
              name="patient_id"
              value={form.patient_id}
              onChange={handleChange}
              required
            >
              <option value="">Choose a patient</option>

              {patients.map(patient => (
                <option key={patient.id} value={patient.id}>
                  {patient.full_name} ({patient.username})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Select Health Service</label>

            <select
              name="service_id"
              value={form.service_id}
              onChange={handleChange}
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
            {submitting ? 'Issuing...' : 'Issue Queue Number'}
          </button>
        </form>
      </section>

      {/* TODAY'S QUEUE TABLE */}
      <section className="dashboard-section">
        <div className="section-heading">
          <div>
            <h3>Today's Patient Queue</h3>
            <p>Monitor and assign nurses to today's queue numbers.</p>
          </div>

          <button className="refresh-button" onClick={loadData}>
            Refresh
          </button>
        </div>

        {loading ? (
          <p>Loading queue...</p>
        ) : queue.length === 0 ? (
          <p className="empty-message">
            No queue numbers issued today.
          </p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Queue No.</th>
                  <th>Patient</th>
                  <th>Service</th>
                  <th>Assigned Nurse</th>
                  <th>Status</th>
                  <th>Action</th>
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

                      <td>{item.patient_name}</td>

                      <td>
                        <span className={`patient-service-label service-${serviceClass}`}>
                          {serviceName}
                        </span>
                      </td>

                      <td>
                        {getNurseName(item.assigned_nurse_id)}
                      </td>

                      <td>
                        <span className={`status status-${item.status}`}>
                          {formatStatus(item.status)}
                        </span>
                      </td>

                      <td>
                        {item.status === 'waiting' ? (
                          <div className="assign-controls">
                            <select
                              value={nurseSelections[item.id] || ''}
                              onChange={e =>
                                setNurseSelections(previous => ({
                                  ...previous,
                                  [item.id]: e.target.value,
                                }))
                              }
                            >
                              <option value="">Select Nurse</option>

                              {nurses.map(nurse => (
                                <option key={nurse.id} value={nurse.id}>
                                  {nurse.full_name}
                                </option>
                              ))}
                            </select>

                            <button
                              className="assign-button"
                              onClick={() => handleAssign(item.id)}
                              disabled={assigning === item.id}
                            >
                              {assigning === item.id
                                ? 'Assigning...'
                                : 'Assign Nurse'}
                            </button>
                          </div>
                        ) : (
                          <span>-</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
