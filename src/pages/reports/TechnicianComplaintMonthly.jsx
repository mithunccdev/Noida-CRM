import ReportPage from '../../components/ReportPage'
const cols = [{ key: 'technician', label: 'Technician' },{ key: 'month', label: 'Month' },{ key: 'total', label: 'Total' },{ key: 'open', label: 'Open' },{ key: 'closed', label: 'Closed' }]
export default function TechnicianComplaintMonthly() { return <ReportPage title="Technician Wise Complaint Report Monthly" columns={cols} data={[]} /> }
