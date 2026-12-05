
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'

export default function DisplayDashboard({ onLogout }) {
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadQueue = useCallback(async () => {
    try {
      setError('')
      const response = await api.get('queue_numbers.php')
      setQueue(response.queue_numbers || [])
    } catch (err) {
      setError(err.message || 'Unable to load the queue.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadQueue()
    const interval = setInterval(loadQueue, 5000)
    return () => clearInterval(interval)
  }, [loadQueue])

  const calledQueue = queue.filter(item => item.status === 'called')
  const waitingQueue = queue.filter(item => item.status === 'waiting')

  function getServiceClass(serviceName = '') {
    const name = serviceName.toLowerCase()

    if (name.includes('consultation')) return 'consultation'
    if (name.includes('prenatal')) return 'prenatal'
    if (name.includes('dental')) return 'dental'
    if (name.includes('laboratory')) return 'laboratory'

    return 'other'
  }

  return (
    <main className="display-page">
      <header className="display-header">
        <div>
          <h1>+ QueueCare</h1>
          <p>STA. LUMINA RURAL HEALTH UNIT</p>
        </div>

        <div className="display-header-actions">
          <div className="display-live">
            <span></span> LIVE QUEUE
          </div>

          <button className="display-logout" onClick={onLogout}>
            ↪ Logout
          </button>
        </div>
      </header>

      <section className="display-welcome">
        <h2>Patient Queue Display</h2>
        <p>Please wait for your queue number to be called.</p>
      </section>

      {error && <div className="dashboard-error">{error}</div>}

      {loading ? (
        <p className="display-loading">Loading queue...</p>
      ) : (
        <>
          <section className="display-called">
            <h2>CURRENTLY SERVING</h2>

            {calledQueue.length === 0 ? (
              <div className="display-empty">
                No queue number is currently being called.
              </div>
            ) : (
              <div className="display-called-grid">
                {calledQueue.map(item => (
                  <article
                    className={`display-called-card service-${getServiceClass(item.service_name)}`}
                    key={item.id}
                  >
                    <p>
                      {item.service_name || `Service ${item.service_id}`}
                    </p>
                    <strong>{item.queue_number}</strong>
                    <span>NOW SERVING</span>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="display-waiting">
            <h2>WAITING QUEUE</h2>

            {waitingQueue.length === 0 ? (
              <div className="display-empty">
                No patients are currently waiting.
              </div>
            ) : (
              <div className="display-waiting-grid">
                {waitingQueue.map(item => (
                  <article
                    className={`display-waiting-card service-${getServiceClass(item.service_name)}`}
                    key={item.id}
                  >
                    <strong>{item.queue_number}</strong>
                    <span>
                      {item.service_name || `Service ${item.service_id}`}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <footer className="display-footer">
        <p>Thank you for choosing Sta. Lumina Rural Health Unit.</p>
        <span>QueueCare • Automatic updates every 5 seconds</span>
      </footer>
    </main>
  )
}
