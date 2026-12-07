import { useAuth } from '../context/AuthContext'
import {
  DEFAULT_ROLE_TEMPLATES,
  AdminOverviewTemplate,
  ServiceOperationsTemplate,
  TechnicianFieldTemplate,
  InventoryDispatchTemplate,
  QuotationSalesTemplate,
  CustomerVendorTemplate,
} from './dashboard/HomeTemplates'

export default function Dashboard() {
  const { user } = useAuth()
  const templateId = user?.homeTemplate || DEFAULT_ROLE_TEMPLATES[user?.userType] || 'admin_overview'

  switch (templateId) {
    case 'service_operations':
      return <ServiceOperationsTemplate user={user} />
    case 'technician_field':
      return <TechnicianFieldTemplate user={user} />
    case 'inventory_dispatch':
      return <InventoryDispatchTemplate user={user} />
    case 'quotation_sales':
      return <QuotationSalesTemplate user={user} />
    case 'customer_vendor':
      return <CustomerVendorTemplate user={user} />
    case 'admin_overview':
    default:
      return <AdminOverviewTemplate user={user} />
  }
}
