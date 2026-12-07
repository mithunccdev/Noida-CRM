import { useState, useEffect } from 'react'

export default function TrackerActionModal({ modal, onClose, onConfirm, saving }) {
  const [remarks, setRemarks] = useState('')
  const [orderNo, setOrderNo] = useState('')
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [dispatchInvoice, setDispatchInvoice] = useState('')
  const [dispatchDate, setDispatchDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [dispatchRemarks, setDispatchRemarks] = useState('')

  useEffect(() => {
    if (!modal) return
    setRemarks(modal.doc?.csRemarks || '')
    setOrderNo(modal.doc?.orderNo || '')
    setOrderDate(modal.doc?.orderDate || new Date().toISOString().slice(0, 10))
    setDispatchInvoice(modal.doc?.dispatchInvoice || '')
    setDispatchDate(modal.doc?.dispatchDate || new Date().toISOString().slice(0, 10))
    setDispatchRemarks(modal.doc?.dispatchRemarks || '')
  }, [modal])

  if (!modal) return null

  const { mode, doc } = modal
  const titles = {
    approve: 'Approve Request',
    hold: 'Put Request On Hold',
    reject: 'Reject Request',
    order: 'Update Order Number',
    dispatch: 'Mark as Dispatched',
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (mode === 'approve') {
      onConfirm({
        status: 'Approved',
        csApproval: 'Approved',
        csRemarks: remarks,
        csReceived: doc.csReceived || new Date().toISOString(),
      })
    } else if (mode === 'hold') {
      onConfirm({
        status: 'Hold',
        csApproval: 'Hold',
        csRemarks: remarks,
        csReceived: doc.csReceived || new Date().toISOString(),
      })
    } else if (mode === 'reject') {
      onConfirm({
        status: 'Rejected',
        csApproval: 'Rejected',
        csRemarks: remarks,
        csReceived: doc.csReceived || new Date().toISOString(),
      })
    } else if (mode === 'order') {
      if (!orderNo.trim()) {
        alert('Please enter an Order No.')
        return
      }
      onConfirm({
        status: 'Order Updated',
        orderNo: orderNo.trim(),
        orderDate,
      })
    } else if (mode === 'dispatch') {
      if (!dispatchInvoice.trim()) {
        alert('Please enter Dispatch Invoice / Docket No.')
        return
      }
      onConfirm({
        status: 'Dispatched',
        dispatchInvoice: dispatchInvoice.trim(),
        dispatchDate,
        dispatchRemarks,
      })
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-5">
        <div className="flex items-center justify-between border-b pb-3 mb-4">
          <h3 className="text-base font-semibold text-gray-800">{titles[mode]}</h3>
          <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600 text-lg">&times;</button>
        </div>

        <div className="text-xs text-gray-600 bg-gray-50 rounded p-3 mb-4 space-y-1">
          <div><span className="font-semibold">Complaint No:</span> {doc.complaintNo || '-'}</div>
          <div><span className="font-semibold">Customer:</span> {doc.customerName || '-'}</div>
          <div><span className="font-semibold">Dealer:</span> {doc.dealer || '-'}</div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === 'approve' || mode === 'hold' || mode === 'reject') && (
            <div>
              <label className="block text-sm text-gray-600 mb-1">
                Approval / Review Remarks {mode === 'reject' || mode === 'hold' ? '(Recommended)' : '(Optional)'}
              </label>
              <textarea
                rows={3}
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                placeholder="Enter remarks..."
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {mode === 'order' && (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Order Number <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={orderNo}
                  onChange={e => setOrderNo(e.target.value)}
                  placeholder="Enter Order No"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Order Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  required
                  value={orderDate}
                  onChange={e => setOrderDate(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </>
          )}

          {mode === 'dispatch' && (
            <>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Dispatch Invoice / Docket No <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={dispatchInvoice}
                  onChange={e => setDispatchInvoice(e.target.value)}
                  placeholder="Enter Invoice / Docket No"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Dispatch Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  required
                  value={dispatchDate}
                  onChange={e => setDispatchDate(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Dispatch Remarks</label>
                <textarea
                  rows={2}
                  value={dispatchRemarks}
                  onChange={e => setDispatchRemarks(e.target.value)}
                  placeholder="Courier / tracking / remarks..."
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-1.5 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-4 py-1.5 rounded text-sm text-white font-medium disabled:opacity-50 ${
                mode === 'reject' ? 'bg-red-600 hover:bg-red-700' :
                mode === 'hold' ? 'bg-amber-600 hover:bg-amber-700' :
                'bg-blue-700 hover:bg-blue-800'
              }`}
            >
              {saving ? 'Saving...' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
