import ReportPage from '../../components/ReportPage'
const cols = [{ key: 'customer', label: 'Customer' },{ key: 'mobile', label: 'Mobile' },{ key: 'total', label: 'Total Complaints' },{ key: 'open', label: 'Open' },{ key: 'closed', label: 'Closed' }]
export default function CustomerWiseReport() { return <ReportPage title="Customer Wise Complaint Report" columns={cols} data={[]} /> }
