import PageTable from '../components/PageTable'
const cols = [{ key: 'member', label: 'Member Name' },{ key: 'mobile', label: 'Mobile' },{ key: 'points', label: 'Points' },{ key: 'tier', label: 'Tier' },{ key: 'joinDate', label: 'Join Date' }]
export default function LoyaltyProgram() {
  return (
    <div>
      <h1 className="text-lg text-blue-800 font-semibold mb-4">Loyalty Program</h1>
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[{ label: 'Total Members', value: 0, bg: '#1565C0' },{ label: 'Active Members', value: 0, bg: '#2E7D32' },{ label: 'Total Points Issued', value: 0, bg: '#6A1B9A' }].map(s => (
          <div key={s.label} className="rounded p-4 text-white" style={{ background: s.bg }}>
            <div className="text-sm opacity-80">{s.label}</div>
            <div className="text-3xl font-bold">{s.value}</div>
          </div>
        ))}
      </div>
      <PageTable title="Loyalty Program Members" columns={cols} data={[]} />
    </div>
  )
}
