import ReportPage from '../../components/ReportPage'
const cols = [{ key: 'technician', label: 'Technician' },{ key: 'date', label: 'Date' },{ key: 'checkIn', label: 'Check In' },{ key: 'checkOut', label: 'Check Out' },{ key: 'status', label: 'Status' }]
export default function TechnicianAttendance() { return <ReportPage title="Technician Wise Attendance Report" columns={cols} data={[]} /> }
