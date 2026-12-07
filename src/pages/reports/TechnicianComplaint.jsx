import ReportPage from '../../components/ReportPage'
const cols = [{ key: 'technician', label: 'Technician' },{ key: 'total', label: 'Total' },{ key: 'open', label: 'Open' },{ key: 'closed', label: 'Closed' },{ key: 'tatBreached', label: 'TAT Breached' }]
export default function TechnicianComplaint() { return <ReportPage title="Technician Wise Complaint Report" columns={cols} data={[]} /> }
