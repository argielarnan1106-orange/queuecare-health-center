
import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Sidebar from '../components/Sidebar.jsx'
import PatientRegistration from './PatientRegistration.jsx'
import QueueManagement from './QueueManagement.jsx'
import Services from './Services.jsx'
import UserManagement from './UserManagement.jsx'

export default function FrontDesk({ user, onLogout }) {
  const [activePage, setActivePage] = useState('dashboard')

  const [queue, setQueue] = useState([])
  const [services, setServices] = useState([])
  const [report, setReport] = useState({
    patients_served: 0,
    average_waiting_time_minutes: 0,
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    try {
      setError('')

      const [queueData, serviceData, reportData] = await Promise.all([
        api.get('queue_numbers.php'),
        api.get('services.php'),
        api.get('reports.php'),
      ])

      setQueue(queueData.queue_numbers || [])
      setServices(serviceData.services || [])
      setReport(reportData)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()

    const interval = setInterval(loadDashboard, 5000)

    return () => clearInterval(interval)
  }, [loadDashboard])

  const waiting = queue.filter(q => q.status === 'waiting').length
  const called = queue.filter(q => q.status === 'called').length
  const skipped = queue.filter(q => q.status === 'skipped').length

  const formatStatus = status =>
    status.charAt(0).toUpperCase() + status.slice(1)

  function renderDashboard() {
    return (
      <>
        <div className="page-heading">
          <div>
            <h2>Front Desk Dashboard</h2>
            <p>Monitor and manage today's patient queue.</p>
          </div>

          <button className="refresh-button" onClick={loadDashboard}>
            Refresh
          </button>
        </div>

        {error && <p className="dashboard-error">{error}</p>}

        <section className="stats-grid">
          <div className="stat-card">
            <span>Total Patients</span>
            <h2>{queue.length}</h2>
          </div>

          <div className="stat-card">
            <span>Waiting</span>
            <h2>{waiting}</h2>
          </div>

          <div className="stat-card">
            <span>Called</span>
            <h2>{called}</h2>
          </div>

          <div className="stat-card">
            <span>Skipped</span>
            <h2>{skipped}</h2>
          </div>

          <div className="stat-card">
            <span>Patients Served</span>
            <h2>{report.patients_served}</h2>
          </div>

          <div className="stat-card">
            <span>Average Waiting</span>
            <h2>{report.average_waiting_time_minutes} min</h2>
          </div>
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <h3>Today's Queue</h3>
            <span>{queue.length} records</span>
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
                  </tr>
                </thead>

                <tbody>
                  {queue.map(item => (
                    <tr key={item.id}>
                      <td className="queue-number">
                        {item.queue_number}
                      </td>
                      <td>{item.patient_name}</td>
                      <td>
                        {item.service_name || `Service ${item.service_id}`}
                      </td>
                      <td>{item.nurse_name || 'Not assigned'}</td>
                      <td>
                        <span className={`status status-${item.status}`}>
                          {formatStatus(item.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-heading">
            <h3>Available Services</h3>
            <span>
              {services.filter(s => s.status === 'active').length} active
            </span>
          </div>

          <div className="service-grid">
            {services
              .filter(service => service.status === 'active')
              .map(service => (
                <div className="service-card" key={service.id}>
                  <h4>{service.service_name}</h4>
                  <p>{service.description || 'Health center service'}</p>
                  <span>Active</span>
                </div>
              ))}
          </div>
        </section>
      </>
    )
  }

  function renderPage() {
    switch (activePage) {
      case 'dashboard':
        return renderDashboard()

      case 'patients':
        return <PatientRegistration />

      case 'queue':
        return <QueueManagement />

      case 'services':
        return <Services />

      case 'users':
        return <UserManagement />

      case 'reports':
        return (
          <section className="dashboard-section">
            <h2>Daily Reports</h2>
            <p>Today's patient statistics.</p>

            <div className="stats-grid">
              <div className="stat-card">
                <span>Patients Served</span>
                <h2>{report.patients_served}</h2>
              </div>

              <div className="stat-card">
                <span>Average Waiting Time</span>
                <h2>{report.average_waiting_time_minutes} min</h2>
              </div>
            </div>
          </section>
        )

      default:
        return null
    }
  }

  const pageTitles = {
    dashboard: 'Dashboard',
    patients: 'Patient Registration',
    queue: 'Queue Management',
    services: 'Services',
    users: 'User Management',
    reports: 'Reports',
  }

  return (
    <div className="dashboard-layout">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={onLogout}
      />

      <div className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <h1>QueueCare</h1>
            <p>Health Center Patient Queue</p>
          </div>

          <div className="header-user">
            <span>{user.full_name}</span>
            <button onClick={onLogout}>Logout</button>
          </div>
        </header>

        <main className="dashboard-content">
          <div className="page-heading">
            <div>
              <h2>{pageTitles[activePage]}</h2>
              <p>Welcome back, {user.full_name}.</p>
            </div>
          </div>

          {renderPage()}
        </main>
      </div>
    </div>
  )
}
