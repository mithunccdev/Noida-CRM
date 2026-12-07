import ReportPage from '../../components/ReportPage'
const cols = [{ key: 'user', label: 'User' },{ key: 'role', label: 'Role' },{ key: 'total', label: 'Total Complaints' },{ key: 'open', label: 'Open' },{ key: 'closed', label: 'Closed' }]
export default function UserWiseReport() { return <ReportPage title="User Wise Complaint Report" columns={cols} data={[]} /> }
