
const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: '▦' },
  { id: 'patients', label: 'Patient Registration', icon: '♙' },
  { id: 'queue', label: 'Queue Management', icon: '☷' },
  { id: 'services', label: 'Services', icon: '✚' },
  { id: 'users', label: 'User Management', icon: '♟' },
  { id: 'reports', label: 'Reports', icon: '▥' },
]

export default function Sidebar({ activePage, onNavigate, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-logo">+</div>
        <div>
          <h2>QueueCare</h2>
          <p>Health Center System</p>
        </div>
      </div>

      <div className="sidebar-menu">
        <p className="sidebar-label">MAIN MENU</p>

        {menuItems.map(item => (
          <button
            key={item.id}
            className={`sidebar-link ${
              activePage === item.id ? 'active' : ''
            }`}
            onClick={() => onNavigate(item.id)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <div className="user-avatar">FD</div>

          <div className="sidebar-user-info">
            <strong>Front Desk</strong>
            <span>Staff Account</span>
          </div>
        </div>

        <button className="sidebar-logout" onClick={onLogout}>
          ↪ <span>Logout</span>
        </button>
      </div>
    </aside>
  )
}
