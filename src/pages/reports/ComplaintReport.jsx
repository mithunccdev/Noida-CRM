import ReportPage from '../../components/ReportPage'
const cols = [
  { key: 'complaintNo', label: 'Complaint No' },{ key: 'customer', label: 'Customer' },{ key: 'product', label: 'Product' },
  { key: 'serviceType', label: 'Service Type' },{ key: 'technician', label: 'Technician' },{ key: 'status', label: 'Status' },{ key: 'date', label: 'Date' },
]
export default function ComplaintReport() {
  return <ReportPage title="Complaint Report" columns={cols} data={[]} />
}
