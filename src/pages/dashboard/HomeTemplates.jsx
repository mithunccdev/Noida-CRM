import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import SearchableSelect from '../../components/SearchableSelect'

export const DEFAULT_ROLE_TEMPLATES = {
  Admin: 'admin_overview',
  Coordinator: 'service_operations',
  Agent: 'service_operations',
  Technician: 'technician_field',
  'Service Center': 'service_operations',
  'Zonal Manager': 'admin_overview',
  Dispatch: 'inventory_dispatch',
  Commercial: 'inventory_dispatch',
  Quotation: 'quotation_sales',
  Dealer: 'quotation_sales',
  Distributor: 'quotation_sales',
  ViewOnly: 'admin_overview',
  Customer: 'customer_vendor',
  Vendor: 'customer_vendor',
}

export const HOME_TEMPLATES = [
  {
    id: 'admin_overview',
    name: 'Executive / Admin Overview',
    badge: 'Admin & ViewOnly',
    color: 'from-[#0a2d5e] to-[#1a5276]',
    description: 'Full Complaint, Spare Part Tracker, and Replacement Tracker KPI dashboards with date/month/year filters.',
    highlights: ['Complaint KPIs (8 cards)', 'Spare Part Tracker KPIs', 'Replacement Tracker KPIs', 'Date Range Filters'],
  },
  {
    id: 'service_operations',
    name: 'Service & Complaint Operations',
    badge: 'Coordinator & Agent',
    color: 'from-[#0d47a1] to-[#1976d2]',
    description: 'Focused on live complaint intake, open/out-of-TAT queues, and quick navigation to complaint & report workflows.',
    highlights: ['Live Complaint Counts', 'Open vs Closed Queue', 'Quick Complaint Intake', 'TAT & End-to-End Links'],
  },
  {
    id: 'technician_field',
    name: 'Technician Field Workspace',
    badge: 'Technician',
    color: 'from-[#00695c] to-[#00897b]',
    description: 'Tailored for field technicians: shows personal inventory held, recent bills, and quick complaint/tracker actions.',
    highlights: ['My Inventory Summary', 'Spares & Products Held', 'Quick Complaint Actions', 'Tracker Shortcuts'],
  },
  {
    id: 'inventory_dispatch',
    name: 'Warehouse & Dispatch Hub',
    badge: 'Dispatch & Commercial',
    color: 'from-[#5e1789] to-[#7b1fa2]',
    description: 'Live Central Warehouse stock counts, user-allocated stock, purchase & billing shortcuts, and recent transfers.',
    highlights: ['Central Stock KPIs', 'User-Held Stock Total', 'Purchase & Billing Shortcuts', 'Recent Bills'],
  },
  {
    id: 'quotation_sales',
    name: 'Quotation & Dealer Portal',
    badge: 'Quotation & Dealer',
    color: 'from-[#d84b00] to-[#f57c00]',
    description: 'Built for quotation & dealer teams: active quotation products, total quotations, and fast quotation creation.',
    highlights: ['Active Quotation Products', 'Total Quotations', 'My Stock Overview', 'New Quotation Shortcut'],
  },
  {
    id: 'customer_vendor',
    name: 'Customer & Vendor Portal',
    badge: 'Customer & Vendor',
    color: 'from-[#256d29] to-[#388e3c]',
    description: 'Streamlined portal showing personal inventory, bills received, and quick complaint or password actions.',
    highlights: ['Personal Stock Summary', 'Incoming Bills List', 'Support & Profile Links', 'Clean Self-Service UI'],
  },
]

function StatCard({ color, icon, label, value, onClick }) {
  const colorMap = {
    navy:     { bg: 'linear-gradient(135deg, #163362 0%, #1f4785 100%)', shadow: 'rgba(22, 51, 98, 0.25)' },
    teal:     { bg: 'linear-gradient(135deg, #00695c 0%, #00897b 100%)', shadow: 'rgba(0, 105, 92, 0.25)' },
    green:    { bg: 'linear-gradient(135deg, #256d29 0%, #388e3c 100%)', shadow: 'rgba(37, 109, 41, 0.25)' },
    purple:   { bg: 'linear-gradient(135deg, #5e1789 0%, #7b1fa2 100%)', shadow: 'rgba(94, 23, 137, 0.25)' },
    blue:     { bg: 'linear-gradient(135deg, #1256a7 0%, #1976d2 100%)', shadow: 'rgba(18, 86, 167, 0.25)' },
    orange:   { bg: 'linear-gradient(135deg, #d84b00 0%, #f57c00 100%)', shadow: 'rgba(216, 75, 0, 0.25)' },
    red:      { bg: 'linear-gradient(135deg, #a31818 0%, #d32f2f 100%)', shadow: 'rgba(163, 24, 24, 0.25)' },
    darkblue: { bg: 'linear-gradient(135deg, #0b3c8a 0%, #1565c0 100%)', shadow: 'rgba(11, 60, 138, 0.25)' },
  }
  const c = colorMap[color] || colorMap.navy

  return (
    <div
      onClick={onClick}
      className="flex items-center gap-4 rounded-xl p-4 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg border border-white/15"
      style={{ background: c.bg, boxShadow: `0 6px 16px -4px ${c.shadow}` }}
    >
      <div className="w-12 h-12 rounded-xl bg-white/15 flex items-center justify-center text-white shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-white/85 text-xs font-medium leading-snug">{label}</div>
        <div className="text-white text-2xl font-bold mt-0.5 tracking-tight">{value}</div>
      </div>
    </div>
  )
}

const ListIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
    <path d="M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z"/>
  </svg>
)
const CheckIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
  </svg>
)
const DoubleCheckIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18 7l-1.41-1.41-6.34 6.34 1.41 1.41L18 7zm4.24-1.41L11.66 16.17 7.48 12l-1.41 1.41L11.66 19l12-12-1.42-1.41z"/>
  </svg>
)
const BellIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
  </svg>
)
const ClockIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
    <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/>
  </svg>
)

function WelcomeBanner({ user, subtitle, colorClass = 'from-[#082348] to-[#12458a]' }) {
  return (
    <div className={`rounded-2xl bg-gradient-to-r ${colorClass} text-white p-6 shadow-md flex flex-wrap items-center justify-between gap-4`}>
      <div>
        <div className="text-xs uppercase tracking-wider text-white/75 font-semibold">
          {user?.userType || 'User'} Workspace
        </div>
        <h1 className="text-2xl font-bold mt-1">Welcome, {user?.name || user?.username || 'User'}</h1>
        <p className="text-sm text-white/80 mt-1">{subtitle}</p>
      </div>
      <div className="px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-xs font-semibold">
        {user?.username}
      </div>
    </div>
  )
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function matchesDashboardDateFilter(item, { year, month, dateFrom, dateTo }) {
  if (!year && !month && !dateFrom && !dateTo) return true
  const raw = item?.createdAt || item?.updatedAt
  if (!raw) return false
  const dt = new Date(raw)
  if (Number.isNaN(dt.getTime())) return false

  if (year && dt.getFullYear() !== Number(year)) return false
  if (month) {
    const mIdx = MONTHS.indexOf(month)
    if (mIdx !== -1 && dt.getMonth() !== mIdx) return false
  }
  if (dateFrom) {
    const from = new Date(`${dateFrom}T00:00:00`)
    if (dt < from) return false
  }
  if (dateTo) {
    const to = new Date(`${dateTo}T23:59:59.999`)
    if (dt > to) return false
  }
  return true
}

/* 1. Executive / Admin Overview */
export function AdminOverviewTemplate() {
  const navigate = useNavigate()
  const [year, setYear] = useState('')
  const [month, setMonth] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [complaints, setComplaints] = useState([])
  const [spareTrackers, setSpareTrackers] = useState([])
  const [replacementTrackers, setReplacementTrackers] = useState([])

  useEffect(() => {
    Promise.all([
      api.complaints.list().catch(() => []),
      api.sparePartsTracker.list().catch(() => []),
      api.replacementTracker.list().catch(() => []),
    ]).then(([c, s, r]) => {
      setComplaints(c)
      setSpareTrackers(s)
      setReplacementTrackers(r)
    })
  }, [])

  const filterCfg = { year, month, dateFrom, dateTo }
  const filteredComplaints = complaints.filter(c => matchesDashboardDateFilter(c, filterCfg))
  const filteredSpares = spareTrackers.filter(s => matchesDashboardDateFilter(s, filterCfg))
  const filteredReplacements = replacementTrackers.filter(r => matchesDashboardDateFilter(r, filterCfg))

  const nowMs = Date.now()
  const tatLimitMs = 48 * 60 * 60 * 1000

  const complaintStats = [
    { color: 'navy',     icon: <ListIcon />,        label: 'Total Complaints',     value: filteredComplaints.length, path: '/all-complaints' },
    { color: 'teal',     icon: <CheckIcon />,       label: 'Active Complaints',    value: filteredComplaints.filter(c => c.status !== 'Closed' && c.status !== 'Cancelled').length, path: '/all-complaints' },
    { color: 'green',    icon: <DoubleCheckIcon />, label: 'Visited Complaints',   value: filteredComplaints.filter(c => c.status === 'Visited').length, path: '/all-complaints' },
    { color: 'purple',   icon: <DoubleCheckIcon />, label: 'Open for Spare Parts', value: filteredComplaints.filter(c => c.status === 'Open(Spare Parts)').length, path: '/all-complaints' },
    { color: 'blue',     icon: <DoubleCheckIcon />, label: 'Open for Replacement', value: filteredComplaints.filter(c => c.status === 'Open(Replacement)').length, path: '/all-complaints' },
    { color: 'orange',   icon: <CheckIcon />,       label: 'Closed Complaints',    value: filteredComplaints.filter(c => c.status === 'Closed').length, path: '/all-complaints' },
    { color: 'red',      icon: <BellIcon />,        label: 'Not Assigned',         value: filteredComplaints.filter(c => c.status === 'Not assigned' || !c.technicianName).length, path: '/all-complaints' },
    { color: 'darkblue', icon: <ClockIcon />,       label: 'Out Of TAT',           value: filteredComplaints.filter(c => c.status !== 'Closed' && c.status !== 'Cancelled' && c.createdAt && (nowMs - new Date(c.createdAt).getTime()) > tatLimitMs).length, path: '/complaints-out-of-tat' },
  ]

  const spareStats = [
    { color: 'green',  icon: <ListIcon />,        label: 'Total Spare Part Tracker',        value: filteredSpares.length, path: '/spare-parts-tracker' },
    { color: 'purple', icon: <CheckIcon />,       label: 'Total Approved',                  value: filteredSpares.filter(s => s.status === 'Approved').length, path: '/all-tracker-customer-service/6' },
    { color: 'green',  icon: <CheckIcon />,       label: 'Total Rejected',                  value: filteredSpares.filter(s => s.status === 'Rejected').length, path: '/spare-parts-tracker' },
    { color: 'orange', icon: <DoubleCheckIcon />, label: 'Spare Part Pending for Approval', value: filteredSpares.filter(s => !s.status || s.status === 'Pending').length, path: '/spare-parts-tracker' },
    { color: 'teal',   icon: <CheckIcon />,       label: 'Total Spare Part Dispatched',     value: filteredSpares.filter(s => s.status === 'Dispatched').length, path: '/spare-parts-tracker' },
  ]

  const replacementStats = [
    { color: 'green',  icon: <ListIcon />,        label: 'Total Replacement Tracker',        value: filteredReplacements.length, path: '/replacement-tracker' },
    { color: 'purple', icon: <CheckIcon />,       label: 'Total Approved',                   value: filteredReplacements.filter(r => r.status === 'Approved').length, path: '/all-tracker-replacement/4' },
    { color: 'green',  icon: <CheckIcon />,       label: 'Total Rejected',                   value: filteredReplacements.filter(r => r.status === 'Rejected').length, path: '/replacement-tracker' },
    { color: 'orange', icon: <DoubleCheckIcon />, label: 'Replacement Pending for Approval', value: filteredReplacements.filter(r => !r.status || r.status === 'Pending').length, path: '/replacement-tracker' },
    { color: 'teal',   icon: <CheckIcon />,       label: 'Total Replacement Dispatched',     value: filteredReplacements.filter(r => r.status === 'Dispatched').length, path: '/replacement-tracker' },
  ]

  return (
    <div className="space-y-6">
      {/* Single Top Filter Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap items-end gap-4">
        <div>
          <label className="text-xs text-slate-500 font-medium block mb-1">Year</label>
          <SearchableSelect
            value={year}
            onChange={e => setYear(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-700 text-sm min-w-40"
          >
            <option value="">All Years</option>
            {[2025, 2026, 2027].map(y => <option key={y} value={String(y)}>{y}</option>)}
          </SearchableSelect>
        </div>
        <div>
          <label className="text-xs text-slate-500 font-medium block mb-1">Month</label>
          <SearchableSelect
            value={month}
            onChange={e => setMonth(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 bg-white text-gray-700 text-sm min-w-44"
          >
            <option value="">Select Month</option>
            {MONTHS.map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </SearchableSelect>
        </div>
        <div>
          <label className="text-xs text-slate-500 font-medium block mb-1">Date Range</label>
          <div className="flex items-center gap-2">
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white" />
            <span className="text-gray-400 text-sm">to</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white" />
          </div>
        </div>
        {(year || month || dateFrom || dateTo) && (
          <button
            type="button"
            onClick={() => { setYear(''); setMonth(''); setDateFrom(''); setDateTo('') }}
            className="px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Merged Container with 3 Separate Tracker Sections */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-5 space-y-6">
        <section>
          <h2 className="text-lg font-semibold text-slate-800 mb-3">
            Complaint Dashboard
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {complaintStats.map(s => (
              <StatCard key={s.label} {...s} onClick={() => navigate(s.path)} />
            ))}
          </div>
        </section>

        <hr className="border-slate-100" />

        <section>
          <h2 className="text-lg font-semibold text-slate-800 mb-3">
            Spare Part Tracker Dashboard
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {spareStats.map(s => (
              <StatCard key={s.label} {...s} onClick={() => navigate(s.path)} />
            ))}
          </div>
        </section>

        <hr className="border-slate-100" />

        <section>
          <h2 className="text-lg font-semibold text-slate-800 mb-3">
            Replacement Tracker Dashboard
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {replacementStats.map(s => (
              <StatCard key={s.label} {...s} onClick={() => navigate(s.path)} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

/* 2. Service & Complaint Operations */
export function ServiceOperationsTemplate({ user }) {
  const navigate = useNavigate()
  const [complaints, setComplaints] = useState([])

  useEffect(() => {
    api.complaints.list().then(setComplaints).catch(() => setComplaints([]))
  }, [])

  const openCount = complaints.filter(c => c.status === 'Open').length
  const closedCount = complaints.filter(c => c.status === 'Closed').length
  const unassigned = complaints.filter(c => !c.technicianName).length

  return (
    <div className="space-y-6">
      <WelcomeBanner
        user={user}
        subtitle="Manage incoming service requests, assign technicians, and monitor complaint SLAs."
        colorClass="from-[#0d47a1] to-[#1976d2]"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard color="navy" icon={<ListIcon />} label="Total Complaints" value={complaints.length} onClick={() => navigate('/all-complaints')} />
        <StatCard color="teal" icon={<ClockIcon />} label="Open Queue" value={openCount} onClick={() => navigate('/all-complaints')} />
        <StatCard color="red" icon={<BellIcon />} label="Unassigned" value={unassigned} onClick={() => navigate('/all-complaints')} />
        <StatCard color="green" icon={<CheckIcon />} label="Closed Complaints" value={closedCount} onClick={() => navigate('/all-complaints')} />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Quick Service Actions</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/new-complaint')} style={{ background: '#0a2d5e' }} className="px-4 py-2 text-white text-sm font-medium rounded-lg">+ New Complaint</button>
          <button onClick={() => navigate('/all-complaints')} className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100">All Complaints</button>
          <button onClick={() => navigate('/complaints-out-of-tat')} className="px-4 py-2 bg-amber-50 text-amber-800 text-sm font-medium rounded-lg hover:bg-amber-100">Out of TAT Report</button>
          <button onClick={() => navigate('/end-to-end-report')} className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200">End-to-End Report</button>
        </div>
      </div>
    </div>
  )
}

/* 3. Technician Field Workspace */
export function TechnicianFieldTemplate({ user }) {
  const navigate = useNavigate()
  const [myData, setMyData] = useState({ stock: [], bills: [] })

  useEffect(() => {
    api.inventory.my().then(setMyData).catch(() => {})
  }, [])

  const prodQty = myData.stock.filter(s => s.itemType === 'Product').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
  const spareQty = myData.stock.filter(s => s.itemType === 'SparePart').reduce((a, b) => a + (Number(b.quantity) || 0), 0)

  return (
    <div className="space-y-6">
      <WelcomeBanner
        user={user}
        subtitle="Track your field complaints, spare parts requests, and personal stock on hand."
        colorClass="from-[#00695c] to-[#00897b]"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard color="teal" icon={<ListIcon />} label="My Stock SKUs" value={myData.stock.length} onClick={() => navigate('/my-inventory')} />
        <StatCard color="blue" icon={<CheckIcon />} label="Products Held" value={prodQty} onClick={() => navigate('/my-inventory')} />
        <StatCard color="purple" icon={<DoubleCheckIcon />} label="Spare Parts Held" value={spareQty} onClick={() => navigate('/my-inventory')} />
        <StatCard color="green" icon={<ListIcon />} label="Bills Received" value={myData.bills.length} onClick={() => navigate('/my-inventory')} />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Field Shortcuts</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/my-inventory')} style={{ background: '#00695c' }} className="px-4 py-2 text-white text-sm font-medium rounded-lg">Open My Inventory</button>
          <button onClick={() => navigate('/all-complaints')} className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200">View Complaints</button>
          <button onClick={() => navigate('/spare-parts-tracker')} className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100">Spare Part Request</button>
          <button onClick={() => navigate('/replacement-tracker')} className="px-4 py-2 bg-purple-50 text-purple-700 text-sm font-medium rounded-lg hover:bg-purple-100">Replacement Request</button>
        </div>
      </div>
    </div>
  )
}

/* 4. Warehouse & Dispatch Hub */
export function InventoryDispatchTemplate({ user }) {
  const navigate = useNavigate()
  const [stock, setStock] = useState([])
  const [bills, setBills] = useState([])

  useEffect(() => {
    Promise.all([
      api.inventory.list().catch(() => []),
      api.inventory.listBillings().catch(() => []),
    ]).then(([s, b]) => {
      setStock(s)
      setBills(b)
    })
  }, [])

  const centralQty = stock.filter(s => s.ownerId === 'CENTRAL').reduce((a, b) => a + (Number(b.quantity) || 0), 0)
  const userQty = stock.filter(s => s.ownerId !== 'CENTRAL').reduce((a, b) => a + (Number(b.quantity) || 0), 0)

  return (
    <div className="space-y-6">
      <WelcomeBanner
        user={user}
        subtitle="Monitor Central Warehouse stock, record purchases, and bill inventory to field teams & dealers."
        colorClass="from-[#5e1789] to-[#7b1fa2]"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard color="purple" icon={<ListIcon />} label="Central Stock Qty" value={centralQty} onClick={() => navigate('/inventory')} />
        <StatCard color="blue" icon={<CheckIcon />} label="User-Allocated Qty" value={userQty} onClick={() => navigate('/inventory')} />
        <StatCard color="green" icon={<DoubleCheckIcon />} label="Total Bills Issued" value={bills.length} onClick={() => navigate('/inventory/billing')} />
        <StatCard color="teal" icon={<ListIcon />} label="My Inventory" value={stock.filter(s => s.ownerId === user?.id).length} onClick={() => navigate('/my-inventory')} />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Warehouse &amp; Billing Actions</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/inventory')} style={{ background: '#0a2d5e' }} className="px-4 py-2 text-white text-sm font-medium rounded-lg">Inventory Stock</button>
          <button onClick={() => navigate('/inventory/purchase')} className="px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700">+ Purchase Entry</button>
          <button onClick={() => navigate('/inventory/billing')} className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700">+ Bill / Move Stock</button>
        </div>
      </div>
    </div>
  )
}

/* 5. Quotation & Dealer Portal */
export function QuotationSalesTemplate({ user }) {
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [quotations, setQuotations] = useState([])

  useEffect(() => {
    Promise.all([
      api.products.list().catch(() => []),
      api.quotations.list().catch(() => []),
    ]).then(([p, q]) => {
      setProducts(p)
      setQuotations(q)
    })
  }, [])

  const activeQuoteProds = products.filter(p => p.quotationActive).length

  return (
    <div className="space-y-6">
      <WelcomeBanner
        user={user}
        subtitle="Create customer quotations, browse active quotation products, and track your stock."
        colorClass="from-[#d84b00] to-[#f57c00]"
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard color="orange" icon={<ListIcon />} label="Active Quotation Products" value={activeQuoteProds} onClick={() => navigate('/all-quotation-products')} />
        <StatCard color="navy" icon={<CheckIcon />} label="Total Quotations" value={quotations.length} onClick={() => navigate('/all-quotation-list')} />
        <StatCard color="green" icon={<DoubleCheckIcon />} label="My Inventory" value="View" onClick={() => navigate('/my-inventory')} />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Quotation &amp; Dealer Actions</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/new-quotation')} style={{ background: '#d84b00' }} className="px-4 py-2 text-white text-sm font-medium rounded-lg">+ New Quotation</button>
          <button onClick={() => navigate('/all-quotation-products')} className="px-4 py-2 bg-amber-50 text-amber-800 text-sm font-medium rounded-lg hover:bg-amber-100">Quotation Products</button>
          <button onClick={() => navigate('/all-quotation-list')} className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200">All Quotations</button>
          <button onClick={() => navigate('/my-inventory')} className="px-4 py-2 bg-emerald-50 text-emerald-700 text-sm font-medium rounded-lg hover:bg-emerald-100">My Inventory</button>
        </div>
      </div>
    </div>
  )
}

/* 6. Customer & Vendor Portal */
export function CustomerVendorTemplate({ user }) {
  const navigate = useNavigate()
  const [myData, setMyData] = useState({ stock: [], bills: [] })

  useEffect(() => {
    api.inventory.my().then(setMyData).catch(() => {})
  }, [])

  const totalQty = myData.stock.reduce((a, b) => a + (Number(b.quantity) || 0), 0)

  return (
    <div className="space-y-6">
      <WelcomeBanner
        user={user}
        subtitle="View your allocated products & spare parts, incoming bills, and account tools."
        colorClass="from-[#256d29] to-[#388e3c]"
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard color="green" icon={<ListIcon />} label="My Stock SKUs" value={myData.stock.length} onClick={() => navigate('/my-inventory')} />
        <StatCard color="teal" icon={<CheckIcon />} label="Total Units Held" value={totalQty} onClick={() => navigate('/my-inventory')} />
        <StatCard color="blue" icon={<DoubleCheckIcon />} label="Bills Received" value={myData.bills.length} onClick={() => navigate('/my-inventory')} />
      </div>
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-800 mb-3">Quick Links</h3>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => navigate('/my-inventory')} style={{ background: '#256d29' }} className="px-4 py-2 text-white text-sm font-medium rounded-lg">View My Inventory</button>
          {user?.userType === 'Customer' && (
            <button onClick={() => navigate('/new-complaint')} className="px-4 py-2 bg-blue-50 text-blue-700 text-sm font-medium rounded-lg hover:bg-blue-100">Raise a Complaint</button>
          )}
          <button onClick={() => navigate('/change-password')} className="px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200">Change Password</button>
        </div>
      </div>
    </div>
  )
}
