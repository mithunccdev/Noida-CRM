import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { canSeeNavItem } from '../lib/permissions'

const NAV_ITEMS = [
  { label: 'Home', icon: 'home', path: '/' },
  {
    label: 'Complaints', icon: 'headset',
    children: [
      { label: 'New Complaint', path: '/new-complaint' },
      { label: 'All Complaints', path: '/all-complaints' },
      {
        label: 'Reports',
        children: [
          { label: 'Complaint Report', path: '/complaint-report' },
          { label: 'Complaints Out Of TAT', path: '/complaints-out-of-tat' },
          { label: 'END To END Complaints Report', path: '/end-to-end-report' },
          { label: 'Customer Wise Complaint Report', path: '/customer-wise-report' },
          { label: 'User wise complaint Report', path: '/user-wise-report' },
          { label: 'Technician wise Attendance Report', path: '/technician-attendance' },
          { label: 'Technician wise complaint Report', path: '/technician-complaint' },
          { label: 'Technician wise complaint Report Monthly', path: '/technician-complaint-monthly' },
        ]
      }
    ]
  },
  {
    label: 'CRM Config', icon: 'settings',
    children: [
      {
        label: 'SDR (Symptom-Defect-Repair)',
        children: [
          { label: 'New SDR', path: '/new-sdr' },
          { label: 'All SDR', path: '/all-sdr' },
          { label: 'SDR Mapping', path: '/sdr-mapping' },
        ]
      },
      {
        label: 'Products',
        children: [
          { label: 'Add Product', path: '/add-product' },
          { label: 'Product List', path: '/product-list' },
          { label: 'Add Spare Part', path: '/add-spare-part' },
          { label: 'Spare Part List', path: '/spare-part-list' },
          { label: 'Spare Part Product Mapping', path: '/spare-part-product-mapping' },
          { label: 'Product Categories', path: '/product-category-list' },
          { label: 'Product Groups', path: '/product-group-list' },
        ]
      },
      {
        label: 'Dealer Shops',
        children: [
          { label: 'Add Dealer Shop', path: '/add-dealer-shop' },
          { label: 'Dealer Shop List', path: '/dealer-shop-list' },
          { label: 'Dealer Distributor Mapping', path: '/distributor-mapping' },
        ]
      },
      {
        label: 'Users',
        children: [
          { label: 'Add User', path: '/add-user' },
          { label: 'Users List', path: '/users-list' },
        ]
      },
      {
        label: 'State Mapping',
        children: [
          { label: 'Assign State', path: '/assign-state' },
          { label: 'Assigned State List', path: '/assigned-state-list' },
          { label: 'Service Center Technicians', path: '/service-center-mapping' },
        ]
      },
      { label: 'Customer Details', path: '/customers-list' },
    ]
  },
  {
    label: 'Trackers', icon: 'tracker',
    children: [
      {
        label: 'Spare Parts Tracker',
        children: [
          { label: 'Spare Part Request', path: '/spare-parts-tracker' },
          { label: 'SP Approval', path: '/all-tracker-customer-service/1' },
          { label: 'Approved', path: '/all-tracker-customer-service/6' },
          { label: 'Update Order No', path: '/all-tracker-customer-service/2' },
          { label: 'Spare Parts Dispatch', path: '/all-tracker-customer-service/3' },
          { label: 'Hold', path: '/all-tracker-customer-service/4' },
          { label: 'Rejected', path: '/all-tracker-customer-service/5' },
          { label: 'All Spare Parts Tracker', path: '/all-tracker' },
        ]
      },
      {
        label: 'Replacement Tracker',
        children: [
          { label: 'Replacement Request', path: '/replacement-tracker' },
          { label: 'RP Approval', path: '/all-tracker-replacement/1' },
          { label: 'Approved', path: '/all-tracker-replacement/4' },
          { label: 'Update Order No', path: '/all-tracker-replacement/3' },
          { label: 'Replacement Dispatch', path: '/all-tracker-replacement/2' },
          { label: 'Hold', path: '/all-tracker-replacement/5' },
          { label: 'Rejected', path: '/all-tracker-replacement/6' },
          { label: 'All Replacement Tracker', path: '/all-replacement-tracker' },
        ]
      },
    ]
  },
  {
    label: 'Quotation', icon: 'quotation',
    children: [
      { label: 'All Quotation Products', path: '/all-quotation-products' },
      { label: 'New Quotation', path: '/new-quotation' },
      { label: 'All Quotation List', path: '/all-quotation-list' },
    ]
  },
  { label: 'Loyalty Program', icon: 'loyalty', path: '/loyalty-program' },
  {
    label: 'Inventory', icon: 'inventory',
    children: [
      { label: 'Inventory Stock', path: '/inventory' },
      { label: 'All Users Inventory', path: '/inventory/users' },
      { label: 'Purchase Entry', path: '/inventory/purchase' },
      { label: 'Billing / Move Stock', path: '/inventory/billing' },
      { label: 'My Inventory', path: '/my-inventory' },
    ]
  },
  {
    label: 'Settings', icon: 'settings',
    children: [
      { label: 'Page Access Settings', path: '/settings/page-access' },
      { label: 'Home Screen Templates', path: '/settings/home-templates' },
    ]
  },
]

function NavIcon({ type }) {
  const icons = {
    home: <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>,
    headset: <path d="M12 1C6.48 1 2 5.48 2 11v4c0 1.1.9 2 2 2h1c1.1 0 2-.9 2-2v-3c0-1.1-.9-2-2-2H4v-1c0-4.42 3.58-8 8-8s8 3.58 8 8v1h-1c-1.1 0-2 .9-2 2v3c0 1.1.9 2 2 2h1c1.1 0 2-.9 2-2v-4c0-5.52-4.48-10-10-10z"/>,
    box: <path d="M20 7H4c-1.1 0-2 .9-2 2v9c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V9c0-1.1-.9-2-2-2zm-8 9c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zM4 4h16v2H4z"/>,
    store: <path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z"/>,
    person: <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>,
    location: <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>,
    settings: <path d="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.5.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.12.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.04.24.25.42.5.42h4c.25 0 .46-.18.5-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z"/>,
    tracker: <path d="M19 3h-4.18C14.4 1.84 13.3 1 12 1c-1.3 0-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm-2 14l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z"/>,
    quotation: <path d="M14 2H6c-1.1 0-2 .9-2 2v16c0 1.1.89 2 2 2h12c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>,
    loyalty: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>,
    inventory: <path d="M20 6h-2.18c.07-.44.18-.88.18-1.3C18 3.12 16.88 2 15.5 2c-.92 0-1.76.5-2.24 1.24l-.76 1.01-.76-1.01C11.26 2.5 10.42 2 9.5 2 8.12 2 7 3.12 7 4.7c0 .42.1.86.18 1.3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z"/>,
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
      {icons[type] || icons.home}
    </svg>
  )
}

export default function Layout({ user, children, onLogout }) {
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== 'undefined' ? window.innerWidth >= 768 : true)
  const [expandedItems, setExpandedItems] = useState({})
  const navigate = useNavigate()
  const location = useLocation()

  const userType = user?.userType || 'ViewOnly'
  const displayName = user?.name || user?.username || 'User'
  const displayEmail = user?.email || user?.username || ''
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('') || 'U'

  const toggleItem = (label) => {
    setExpandedItems(prev => ({ ...prev, [label]: !prev[label] }))
  }

  const isActive = (path) => location.pathname === path

  const renderNavItem = (item, level = 0) => {
    const isVisible = canSeeNavItem(user, item)
    if (!isVisible) return null

    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedItems[item.label]
    const paddingLeft = level === 0 ? 'px-4' : level === 1 ? 'px-8' : 'px-12'

    if (hasChildren) {
      return (
        <div key={item.label}>
          <button
            onClick={() => toggleItem(item.label)}
            className={`w-full flex items-center justify-between ${paddingLeft} py-2.5 text-white/80 hover:text-white hover:bg-white/10 transition-colors text-[13.5px]`}
          >
            <div className="flex items-center gap-3">
              {level === 0 && <NavIcon type={item.icon} />}
              <span className="truncate">{item.label}</span>
            </div>
            <svg
              width="16" height="16" viewBox="0 0 24 24" fill="currentColor"
              className={`shrink-0 opacity-70 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
            >
              <path d="M12 15.41L6.71 10.12l1.42-1.41L12 12.59l3.88-3.88 1.41 1.41z"/>
            </svg>
          </button>
          {isExpanded && (
            <div className="bg-black/20 border-l border-white/10 ml-3">
              {item.children.map(child => renderNavItem(child, level + 1))}
            </div>
          )}
        </div>
      )
    }

    return (
      <button
        key={item.path}
        onClick={() => {
          navigate(item.path)
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setSidebarOpen(false)
          }
        }}
        className={`w-full flex items-center gap-3 ${paddingLeft} py-2.5 text-[13.5px] transition-colors text-left ${
          isActive(item.path)
            ? 'text-white bg-white/15 font-medium border-l-3 border-sky-400'
            : 'text-white/75 hover:text-white hover:bg-white/10'
        }`}
      >
        {isActive(item.path) && level > 0 && <span className="text-sky-300 font-bold">›</span>}
        {level === 0 && <NavIcon type={item.icon} />}
        <span className="truncate">{item.label}</span>
      </button>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f3f5f9] print:h-auto print:overflow-visible print:bg-white">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-30 md:hidden print:hidden"
        />
      )}
      {/* Sidebar */}
      <aside
        className={`sidebar-scroll fixed md:static inset-y-0 left-0 z-40 flex flex-col overflow-y-auto transition-all duration-300 shadow-xl print:hidden pt-[max(env(safe-area-inset-top,0px),36px)] pb-[max(env(safe-area-inset-bottom,0px),16px)] pl-[env(safe-area-inset-left,0px)] md:pt-0 md:pb-0 md:pl-0 ${
          sidebarOpen ? 'w-[82vw] max-w-[288px] md:w-72 md:min-w-[288px] translate-x-0' : 'w-0 -translate-x-full md:translate-x-0'
        }`}
        style={{
          background: 'linear-gradient(180deg, #082348 0%, #0b2f61 60%, #0f3a75 100%)',
          overflowX: 'hidden',
        }}
      >
        {/* User profile */}
        <div className="p-4 border-b border-white/10 bg-black/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 text-white font-semibold text-sm flex items-center justify-center shrink-0 shadow-inner">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-white font-semibold text-sm truncate">{displayName}</div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-400/20 text-sky-200 border border-sky-300/20">
                  {userType}
                </span>
                <span className="text-white/50 text-xs truncate">{displayEmail}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/10 shrink-0"
            aria-label="Close menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2">
          {NAV_ITEMS.map((item) => renderNavItem(item))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Top header */}
        <header
          className="flex items-center justify-between gap-2 px-3 sm:px-5 pt-[max(env(safe-area-inset-top,0px),36px)] pb-3.5 md:pt-3 md:pb-3 shadow-sm border-b border-white/10 shrink-0 print:hidden"
          style={{ background: 'linear-gradient(90deg, #082348 0%, #0d3670 100%)' }}
        >
          <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-white/90 hover:text-white p-2 md:p-1.5 hover:bg-white/10 rounded-lg transition-colors shrink-0"
              title="Toggle Sidebar"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z"/>
              </svg>
            </button>
            <div className="min-w-0">
              <div className="text-white font-bold text-base sm:text-lg tracking-[0.16em] sm:tracking-[0.2em] leading-none truncate">KEROVIT</div>
              <div className="text-sky-200/70 text-[11px] mt-0.5 hidden sm:block truncate">Bathrooms you desire · CRM Portal</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="text-right hidden md:block mr-1">
              <div className="text-white font-medium text-sm leading-tight">{displayName}</div>
              <div className="text-sky-200/70 text-[11px]">{user?.userType || 'User'}</div>
            </div>
            <button
              onClick={() => navigate('/change-password')}
              title="Change Password"
              className="flex items-center gap-1.5 text-white/90 hover:text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
              </svg>
              <span className="hidden lg:inline">Password</span>
            </button>
            <button
              onClick={onLogout}
              title="Sign Out"
              className="flex items-center gap-1.5 text-white/90 hover:text-white bg-white/10 hover:bg-red-500/80 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
              </svg>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 sm:p-5 md:p-6 bg-[#f3f5f9] print:p-0 print:overflow-visible print:bg-white">
          <div className="max-w-[1600px] mx-auto min-w-0">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
