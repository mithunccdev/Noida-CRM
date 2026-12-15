/**
 * Role-based page permissions.
 * Each role maps to an array of allowed route paths.
 * '*' means all routes are allowed (Admin).
 * Children paths must match React Router path patterns.
 */

export const ROLE_PERMISSIONS = {
  Admin: ['*'],

  Coordinator: [
    '/',
    '/new-complaint', '/all-complaints', '/complaint/edit/:id', '/complaint/documents/:id', '/complaint/report/:id',
    '/new-sdr', '/all-sdr',
    '/state-mapping',
    '/complaint-report', '/complaints-out-of-tat', '/end-to-end-report',
    '/customer-wise-report', '/user-wise-report',
    '/technician-attendance', '/technician-complaint', '/technician-complaint-monthly',
    '/spare-parts-tracker', '/all-tracker-customer-service/:view', '/all-tracker',
    '/replacement-tracker', '/all-tracker-replacement/:view', '/all-replacement-tracker',
    '/my-inventory',
    '/change-password',
  ],

  Technician: [
    '/',
    '/new-complaint', '/all-complaints', '/complaint/edit/:id', '/complaint/documents/:id', '/complaint/report/:id',
    '/new-sdr', '/all-sdr',
    '/spare-parts-tracker', '/all-tracker-customer-service/:view',
    '/replacement-tracker', '/all-tracker-replacement/:view',
    '/my-inventory',
    '/change-password',
  ],

  'Service Center': [
    '/',
    '/new-complaint', '/all-complaints', '/complaint/edit/:id', '/complaint/documents/:id', '/complaint/report/:id',
    '/new-sdr', '/all-sdr',
    '/spare-parts-tracker', '/all-tracker-customer-service/:view',
    '/replacement-tracker', '/all-tracker-replacement/:view',
    '/service-center-mapping',
    '/my-inventory',
    '/change-password',
  ],

  'Zonal Manager': [
    '/',
    '/new-complaint', '/all-complaints', '/complaint/edit/:id', '/complaint/documents/:id', '/complaint/report/:id',
    '/complaint-report', '/complaints-out-of-tat', '/end-to-end-report',
    '/customer-wise-report', '/user-wise-report',
    '/technician-attendance', '/technician-complaint', '/technician-complaint-monthly',
    '/spare-parts-tracker', '/all-tracker-customer-service/:view', '/all-tracker',
    '/replacement-tracker', '/all-tracker-replacement/:view', '/all-replacement-tracker',
    '/inventory', '/inventory/users', '/my-inventory',
    '/assigned-state-list', '/customers-list',
    '/change-password',
  ],

  Agent: [
    '/',
    '/new-complaint', '/all-complaints', '/complaint/edit/:id', '/complaint/documents/:id', '/complaint/report/:id',
    '/my-inventory',
    '/change-password',
  ],

  Dispatch: [
    '/',
    '/all-tracker-replacement/:view',
    '/inventory', '/inventory/billing', '/my-inventory',
    '/change-password',
  ],

  Commercial: [
    '/',
    '/all-complaints', '/complaint/edit/:id',
    '/loyalty-program',
    '/inventory', '/my-inventory',
    '/change-password',
  ],

  Quotation: [
    '/',
    '/all-quotation-products', '/new-quotation', '/all-quotation-list',
    '/my-inventory',
    '/change-password',
  ],

  Dealer: [
    '/',
    '/new-complaint', '/all-complaints',
    '/my-inventory',
    '/change-password',
  ],

  Distributor: [
    '/',
    '/new-complaint', '/all-complaints', '/complaint/edit/:id', '/complaint/documents/:id', '/complaint/report/:id',
    '/dealer-shop-list',
    '/replacement-tracker', '/all-tracker-replacement/:view', '/all-replacement-tracker',
    '/spare-parts-tracker', '/all-tracker-customer-service/:view',
    '/distributor-mapping',
    '/my-inventory',
    '/change-password',
  ],

  ViewOnly: [
    '/',
    '/all-complaints', '/all-sdr',
    '/complaint-report', '/complaints-out-of-tat', '/end-to-end-report',
    '/customer-wise-report', '/user-wise-report',
    '/my-inventory',
    '/change-password',
  ],

  Customer: [
    '/',
    '/new-complaint', '/all-complaints',
    '/my-inventory',
    '/change-password',
  ],

  Vendor: [
    '/',
    '/my-inventory',
    '/change-password',
  ],
}

export const USER_TYPES = Object.keys(ROLE_PERMISSIONS)

export const APP_PAGES = [
  { group: 'Dashboard', path: '/', label: 'Home Dashboard' },
  { group: 'Complaints', path: '/new-complaint', label: 'New Complaint' },
  { group: 'Complaints', path: '/all-complaints', label: 'All Complaints' },
  { group: 'Complaints', path: '/complaint/edit/:id', label: 'Edit Complaint' },
  { group: 'Complaints', path: '/complaint/documents/:id', label: 'View / Upload Documents' },
  { group: 'Complaints', path: '/complaint/report/:id', label: 'View / Print Service Report' },
  { group: 'Reports', path: '/complaint-report', label: 'Complaint Report' },
  { group: 'Reports', path: '/complaints-out-of-tat', label: 'Complaints Out Of TAT' },
  { group: 'Reports', path: '/end-to-end-report', label: 'End To End Complaints Report' },
  { group: 'Reports', path: '/customer-wise-report', label: 'Customer Wise Report' },
  { group: 'Reports', path: '/user-wise-report', label: 'User Wise Report' },
  { group: 'Reports', path: '/technician-attendance', label: 'Technician Attendance Report' },
  { group: 'Reports', path: '/technician-complaint', label: 'Technician Complaint Report' },
  { group: 'Reports', path: '/technician-complaint-monthly', label: 'Technician Monthly Report' },
  { group: 'CRM Config', path: '/new-sdr', label: 'New SDR' },
  { group: 'CRM Config', path: '/all-sdr', label: 'All SDR' },
  { group: 'CRM Config', path: '/sdr-mapping', label: 'SDR Mapping' },
  { group: 'CRM Config', path: '/add-product', label: 'Add Product' },
  { group: 'CRM Config', path: '/product-list', label: 'Product List' },
  { group: 'CRM Config', path: '/add-spare-part', label: 'Add Spare Part' },
  { group: 'CRM Config', path: '/spare-part-list', label: 'Spare Part List' },
  { group: 'CRM Config', path: '/spare-part-product-mapping', label: 'Spare Part Product Mapping' },
  { group: 'CRM Config', path: '/product-category-list', label: 'Product Categories' },
  { group: 'CRM Config', path: '/product-group-list', label: 'Product Groups' },
  { group: 'CRM Config', path: '/add-dealer-shop', label: 'Add Dealer Shop' },
  { group: 'CRM Config', path: '/dealer-shop-list', label: 'Dealer Shop List' },
  { group: 'CRM Config', path: '/distributor-mapping', label: 'Dealer Distributor Mapping' },
  { group: 'CRM Config', path: '/add-user', label: 'Add User' },
  { group: 'CRM Config', path: '/users-list', label: 'Users List' },
  { group: 'CRM Config', path: '/assign-state', label: 'Assign State' },
  { group: 'CRM Config', path: '/assigned-state-list', label: 'Assigned State List' },
  { group: 'CRM Config', path: '/service-center-mapping', label: 'Service Center Technicians' },
  { group: 'CRM Config', path: '/customers-list', label: 'Customers List' },
  { group: 'Trackers', path: '/spare-parts-tracker', label: 'Spare Part Request' },
  { group: 'Trackers', path: '/all-tracker-customer-service/:view', label: 'Spare Parts Tracker Views' },
  { group: 'Trackers', path: '/all-tracker', label: 'All Spare Parts Tracker' },
  { group: 'Trackers', path: '/replacement-tracker', label: 'Replacement Request' },
  { group: 'Trackers', path: '/all-tracker-replacement/:view', label: 'Replacement Tracker Views' },
  { group: 'Trackers', path: '/all-replacement-tracker', label: 'All Replacement Tracker' },
  { group: 'Inventory', path: '/inventory', label: 'Inventory Stock' },
  { group: 'Inventory', path: '/inventory/users', label: 'All Users Inventory' },
  { group: 'Inventory', path: '/inventory/purchase', label: 'Purchase Entry' },
  { group: 'Inventory', path: '/inventory/billing', label: 'Billing / Move Stock' },
  { group: 'Inventory', path: '/my-inventory', label: 'My Inventory' },
  { group: 'Quotation', path: '/all-quotation-products', label: 'All Quotation Products' },
  { group: 'Quotation', path: '/new-quotation', label: 'New Quotation' },
  { group: 'Quotation', path: '/all-quotation-list', label: 'All Quotation List' },
  { group: 'Loyalty', path: '/loyalty-program', label: 'Loyalty Program' },
  { group: 'Account', path: '/change-password', label: 'Change Password' },
]

function matchesPattern(pattern, pathname) {
  const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, '[\\w-]+') + '$')
  return regex.test(pathname)
}

export function buildDefaultPageMap(userType) {
  const allowed = ROLE_PERMISSIONS[userType] || []
  const isAll = allowed.includes('*')
  const isViewOnlyRole = userType === 'ViewOnly'
  const map = {}
  for (const page of APP_PAGES) {
    const canView = isAll || allowed.some(p => matchesPattern(p, page.path))
    const canEdit = canView && (!isViewOnlyRole || page.path === '/change-password')
    map[page.path] = { view: canView, edit: canEdit }
  }
  return map
}

function getUserTypeAndPerms(userOrType) {
  if (typeof userOrType === 'string') {
    return { userType: userOrType, pagePermissions: null }
  }
  return {
    userType: userOrType?.userType || 'ViewOnly',
    pagePermissions: userOrType?.pagePermissions || null,
  }
}

function findCustomPerm(pagePermissions, pathname) {
  if (!pagePermissions) return null
  if (pagePermissions[pathname]) return pagePermissions[pathname]
  for (const [pattern, perm] of Object.entries(pagePermissions)) {
    if (matchesPattern(pattern, pathname)) return perm
  }
  return null
}

/**
 * Check if a user/role can view a given path.
 */
export function canAccess(userOrType, pathname) {
  const { userType, pagePermissions } = getUserTypeAndPerms(userOrType)
  if (userType === 'Admin') return true

  const custom = findCustomPerm(pagePermissions, pathname)
  if (custom !== null) {
    return !!custom.view
  }

  const allowed = ROLE_PERMISSIONS[userType] || []
  if (allowed.includes('*')) return true
  return allowed.some(pattern => matchesPattern(pattern, pathname))
}

/**
 * Check if a user/role can edit on a given path.
 */
export function canEditPage(userOrType, pathname) {
  const { userType, pagePermissions } = getUserTypeAndPerms(userOrType)
  if (userType === 'Admin') return true

  const custom = findCustomPerm(pagePermissions, pathname)
  if (custom !== null) {
    return !!(custom.view && custom.edit)
  }

  if (userType === 'ViewOnly' && pathname !== '/change-password') return false
  return canAccess(userOrType, pathname)
}

/**
 * For the sidebar: which top-level nav groups / leaf paths are visible.
 * Returns true if ANY child path (or the path itself) is accessible.
 */
export function canSeeNavItem(userOrType, item) {
  if (!item) return false
  const { userType } = getUserTypeAndPerms(userOrType)
  if (userType === 'Admin') return true
  if (item.path) return canAccess(userOrType, item.path)
  if (item.children) return item.children.some(child => canSeeNavItem(userOrType, child))
  return false
}
