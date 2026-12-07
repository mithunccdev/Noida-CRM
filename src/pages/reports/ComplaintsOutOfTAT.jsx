import ReportPage from '../../components/ReportPage'
const cols = [
  { key: 'complaintNo', label: 'Complaint No' },{ key: 'customer', label: 'Customer' },{ key: 'tatDays', label: 'TAT Days' },
  { key: 'status', label: 'Status' },{ key: 'date', label: 'Date' },
]
export default function ComplaintsOutOfTAT() {
  return <ReportPage title="Complaints Out Of TAT" columns={cols} data={[]} />
}
