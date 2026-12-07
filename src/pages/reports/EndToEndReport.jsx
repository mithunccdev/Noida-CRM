import ReportPage from '../../components/ReportPage'
const cols = [{ key: 'complaintNo', label: 'Complaint No' },{ key: 'customer', label: 'Customer' },{ key: 'startDate', label: 'Start Date' },{ key: 'endDate', label: 'End Date' },{ key: 'days', label: 'Total Days' },{ key: 'status', label: 'Status' }]
export default function EndToEndReport() { return <ReportPage title="END To END Complaints Report" columns={cols} data={[]} /> }
