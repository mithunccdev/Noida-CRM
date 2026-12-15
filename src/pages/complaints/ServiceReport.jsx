import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { useProductData } from '../../hooks/useProductData'

export default function ServiceReport() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { allProducts, allSpareParts } = useProductData()
  const [complaint, setComplaint] = useState(null)
  const [consumedMovements, setConsumedMovements] = useState([])
  const [spareTrackerRows, setSpareTrackerRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      api.complaints.get(id),
      api.inventory.listMovements().catch(() => []),
      api.sparePartsTracker.list().catch(() => []),
    ])
      .then(([data, movements, spTrackers]) => {
        setComplaint(data)
        const cmpNo = (data?.complaintNo || '').trim().toLowerCase()
        if (cmpNo) {
          setConsumedMovements(
            (movements || []).filter(
              m => m.itemType === 'SparePart' && (m.complaintNo || '').trim().toLowerCase() === cmpNo
            )
          )
          const trackerItems = []
          ;(spTrackers || [])
            .filter(t => (t.complaintNo || '').trim().toLowerCase() === cmpNo && t.status !== 'Rejected')
            .forEach(t => {
              ;(t.rows || []).forEach(r => {
                if (r.sparePart || r.sparePartName || r.sparePartCode) {
                  trackerItems.push({ ...r, requestNo: t.requestNo || t.complaintNo, status: t.status })
                }
              })
            })
          setSpareTrackerRows(trackerItems)
        }
      })
      .catch(err => setError(err.message || 'Failed to load service report'))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return <div className="p-8 text-center text-gray-500">Loading service report...</div>
  if (error || !complaint) {
    return (
      <div className="p-8 text-center text-red-600">
        {error || 'Complaint not found'}
        <div className="mt-4">
          <button onClick={() => navigate(-1)} className="px-4 py-2 border rounded text-sm text-gray-700 bg-white">
            Back
          </button>
        </div>
      </div>
    )
  }

  const fullAddress = [
    complaint.address,
    complaint.landmark,
    complaint.city,
    complaint.district,
    complaint.state,
    complaint.pin,
  ].filter(Boolean).join(', ')

  const lastLogDate = Array.isArray(complaint.logs) && complaint.logs.length > 0
    ? complaint.logs[complaint.logs.length - 1].date
    : complaint.updatedAt

  const formatDateTime = (d) => {
    if (!d) return '-'
    const dt = new Date(d)
    return isNaN(dt.getTime()) ? String(d) : dt.toLocaleString()
  }

  // Determine product serviced / spare / replacement rows
  const spareRows = Array.isArray(complaint.closedSpareParts) ? complaint.closedSpareParts : []
  const replacementRows = Array.isArray(complaint.closedReplacements) ? complaint.closedReplacements : []
  const productRows = Array.isArray(complaint.closedProducts) ? complaint.closedProducts : []

  const hasSpares = spareRows.length > 0
  const hasReplacements = replacementRows.length > 0
  const hasClosedProducts = productRows.length > 0

  const totalClosedSpareQty = spareRows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0)
  const closedSpareNameSet = new Set(spareRows.map(r => (r.sparePart || '').trim().toLowerCase()).filter(Boolean))
  const extraConsumedMovements = consumedMovements.filter(
    m => !closedSpareNameSet.has((m.itemName || '').trim().toLowerCase())
  )
  const totalExtraConsumedQty = extraConsumedMovements.reduce((sum, m) => sum + (Number(m.quantity) || 0), 0)
  const totalTrackerSpareQty = spareTrackerRows.reduce((sum, r) => sum + (Number(r.quantity) || 0), 0)

  const spareCharge = Number(complaint.spareCharge) || 0
  const serviceCharge = Number(complaint.serviceCharge) || 0
  const totalCharge = Number(complaint.totalCharge) || (spareCharge + serviceCharge)

  const resolveProduct = (modelOrName, explicitName) => {
    const prod = allProducts.find(p => p.modelNo === modelOrName || p.productName === modelOrName)
    return {
      sku: prod?.modelNo || modelOrName || '-',
      name: explicitName || prod?.productName || '-',
    }
  }

  const resolveSpare = (spareName, explicitCode) => {
    const sp = allSpareParts.find(s => s.sparePartCode === explicitCode || s.sparePartName === spareName)
    return {
      code: explicitCode || sp?.sparePartCode || '-',
      name: spareName || sp?.sparePartName || '-',
    }
  }

  const mainProduct = resolveProduct(complaint.productModel, complaint.productName)

  return (
    <div className="space-y-4">
      {/* Action Bar (hidden when printing) */}
      <div className="flex items-center justify-between bg-white rounded-lg shadow-sm border border-gray-200 px-5 py-3 print:hidden">
        <div>
          <h1 className="text-base font-semibold text-blue-900">
            Service Report — {complaint.complaintNo || complaint._id}
          </h1>
          <p className="text-xs text-gray-500">Preview and print the official service jobsheet</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/complaint/edit/${complaint._id}`)}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50"
          >
            Edit Complaint
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm text-gray-700 hover:bg-gray-50"
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            style={{ background: '#0a2d5e' }}
            className="px-4 py-1.5 rounded text-sm font-medium text-white hover:opacity-90 flex items-center gap-1.5"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z"/>
            </svg>
            Print Service Report
          </button>
        </div>
      </div>

      {/* Printable Jobsheet */}
      <div className="bg-white mx-auto max-w-[900px] border border-sky-300 shadow-sm p-6 text-[12px] text-gray-900 print:shadow-none print:max-w-none print:p-4">
        {/* Header */}
        <div className="flex items-center justify-between border border-sky-300 px-5 py-3 mb-2">
          <div className="w-1/3" />
          <div className="w-1/3 text-center font-bold text-base tracking-wide text-gray-900">
            SERVICE JOBSHEET
          </div>
          <div className="w-1/3 text-right">
            <div className="font-extrabold text-xl tracking-[0.18em] text-[#0a2d5e] leading-none">KEROVIT</div>
            <div className="text-[10px] text-gray-500 mt-0.5">Bathrooms you desire</div>
          </div>
        </div>

        {/* Complaint & Product Details Grid */}
        <div className="border border-sky-300 p-3 mb-2 grid grid-cols-2 gap-6">
          <div className="space-y-1.5">
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Call ID / Complaint No</span>
              <span className="col-span-2">{complaint.complaintNo || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Customer Name</span>
              <span className="col-span-2">{complaint.name || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Address</span>
              <span className="col-span-2 break-words">{fullAddress || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Email</span>
              <span className="col-span-2">{complaint.email || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Phone (M)</span>
              <span className="col-span-2">{complaint.registeredNumber || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Alt Number</span>
              <span className="col-span-2">{complaint.alternateNumber || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Dealer Shop</span>
              <span className="col-span-2">{complaint.dealerShop || '-'}</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Registration Date</span>
              <span className="col-span-2">{formatDateTime(complaint.createdAt)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Product Category</span>
              <span className="col-span-2">{complaint.productCategory || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Product Group</span>
              <span className="col-span-2">{complaint.productGroup || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Model No / SKU</span>
              <span className="col-span-2">{mainProduct.sku}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Product Name</span>
              <span className="col-span-2">{mainProduct.name}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Service Type</span>
              <span className="col-span-2">{complaint.serviceType || '-'}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Last Action Date/Time</span>
              <span className="col-span-2">{formatDateTime(lastLogDate)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="font-semibold">Status</span>
              <span className="col-span-2 font-semibold">
                {complaint.status || '-'}
                {complaint.closureType ? ` (${complaint.closureType})` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Warranty, Service Resolution & Signatures */}
        <div className="border border-sky-300 p-3 mb-2 space-y-2">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-1">
              <div className="grid grid-cols-3 gap-2">
                <span className="font-semibold">Invoice / Warranty</span>
                <span className="col-span-2">
                  {complaint.invoiceAvailable || 'Not Available'}
                  {complaint.invoiceNumber ? ` (Inv: ${complaint.invoiceNumber})` : ''}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="font-semibold">Purchase Date</span>
                <span className="col-span-2">{complaint.purchaseDate || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="font-semibold">Symptoms</span>
                <span className="col-span-2">{complaint.symptoms || '-'}</span>
              </div>
            </div>
            <div className="space-y-1">
              <div className="grid grid-cols-3 gap-2">
                <span className="font-semibold">Defect</span>
                <span className="col-span-2">{complaint.defect || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="font-semibold">Repair</span>
                <span className="col-span-2">{complaint.repair || '-'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <span className="font-semibold">Remarks</span>
                <span className="col-span-2">{complaint.remarks || '-'}</span>
              </div>
            </div>
          </div>

          <div className="text-[11px] pt-1 space-y-0.5">
            <div className="text-red-600 font-medium">* TO CLAIM WARRANTY PURCHASE PROOF TO BE SHOWN TO KEROVIT AUTHORIZED PERSON.</div>
            <div className="text-red-600 font-medium">* WARRANTY CLAIM IS SUBJECT TO WARRANTY POLICY.</div>
          </div>

          <div className="flex items-end justify-between pt-8 pb-1">
            <div>
              <div className="font-medium">{complaint.technicianName || complaint.serviceCenterName || '-'}</div>
              <div className="font-bold">(Served By)</div>
            </div>
            <div className="text-right">
              <div className="border-t border-gray-400 w-40 mb-1" />
              <div className="font-bold">CUSTOMER SIGNATURE</div>
            </div>
          </div>
        </div>

        {/* Service Center / Technician Info */}
        <div className="border border-sky-300 p-3 mb-3 space-y-1">
          <div className="font-bold uppercase">{complaint.serviceCenterName || complaint.technicianName || 'AUTHORIZED SERVICE CENTER'}</div>
          <div>{complaint.dealerAddress || complaint.state || ''}</div>
          <div><span className="font-bold">Customer Care Number:</span> 18005707800</div>
        </div>

        {/* Product Serviced / Spares / Replacement Details */}
        <div className="mb-3">
          <div className="text-center font-bold underline mb-1">
            {hasSpares ? 'Spares Replacement & Product Serviced' : hasReplacements ? 'Product Replacement Details' : 'Product Serviced Details'}
          </div>
          {hasSpares ? (
            <table className="w-full border-collapse border border-sky-300 text-left">
              <thead>
                <tr className="bg-sky-50">
                  <th className="border border-sky-300 px-2 py-1">#</th>
                  <th className="border border-sky-300 px-2 py-1">Category</th>
                  <th className="border border-sky-300 px-2 py-1">Product Group</th>
                  <th className="border border-sky-300 px-2 py-1">Model No / SKU</th>
                  <th className="border border-sky-300 px-2 py-1">Product Name</th>
                  <th className="border border-sky-300 px-2 py-1">Spare SKU / Code</th>
                  <th className="border border-sky-300 px-2 py-1">Spare Part Name</th>
                  <th className="border border-sky-300 px-2 py-1">Billing Type</th>
                  <th className="border border-sky-300 px-2 py-1">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {spareRows.map((r, idx) => {
                  const pInfo = resolveProduct(r.productModel, r.productName)
                  const sInfo = resolveSpare(r.sparePart, r.sparePartCode)
                  return (
                    <tr key={idx}>
                      <td className="border border-sky-300 px-2 py-1">{idx + 1}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.productCategory || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.productGroup || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.sku}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.name}</td>
                      <td className="border border-sky-300 px-2 py-1">{sInfo.code}</td>
                      <td className="border border-sky-300 px-2 py-1">{sInfo.name}</td>
                      <td className="border border-sky-300 px-2 py-1">{complaint.chargeType || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.quantity || 0}</td>
                    </tr>
                  )
                })}
                <tr className="bg-sky-50 font-bold">
                  <td colSpan={8} className="border border-sky-300 px-2 py-1 text-right">
                    Total Spares Consumed ({spareRows.length} {spareRows.length === 1 ? 'item' : 'items'})
                  </td>
                  <td className="border border-sky-300 px-2 py-1">{totalClosedSpareQty}</td>
                </tr>
              </tbody>
            </table>
          ) : hasReplacements ? (
            <table className="w-full border-collapse border border-sky-300 text-left">
              <thead>
                <tr className="bg-sky-50">
                  <th className="border border-sky-300 px-2 py-1">#</th>
                  <th className="border border-sky-300 px-2 py-1">Category</th>
                  <th className="border border-sky-300 px-2 py-1">Product Group</th>
                  <th className="border border-sky-300 px-2 py-1">Model No / SKU</th>
                  <th className="border border-sky-300 px-2 py-1">Product Name</th>
                  <th className="border border-sky-300 px-2 py-1">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {replacementRows.map((r, idx) => {
                  const pInfo = resolveProduct(r.productModel, r.productName)
                  return (
                    <tr key={idx}>
                      <td className="border border-sky-300 px-2 py-1">{idx + 1}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.productCategory || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.productGroup || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.sku}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.name}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.quantity || 1}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : hasClosedProducts ? (
            <table className="w-full border-collapse border border-sky-300 text-left">
              <thead>
                <tr className="bg-sky-50">
                  <th className="border border-sky-300 px-2 py-1">#</th>
                  <th className="border border-sky-300 px-2 py-1">Category</th>
                  <th className="border border-sky-300 px-2 py-1">Product Group</th>
                  <th className="border border-sky-300 px-2 py-1">Model No / SKU</th>
                  <th className="border border-sky-300 px-2 py-1">Product Name</th>
                </tr>
              </thead>
              <tbody>
                {productRows.map((r, idx) => {
                  const pInfo = resolveProduct(r.productModel, r.productName)
                  return (
                    <tr key={idx}>
                      <td className="border border-sky-300 px-2 py-1">{idx + 1}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.productCategory || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.productGroup || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.sku}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.name}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full border-collapse border border-sky-300 text-left">
              <thead>
                <tr className="bg-sky-50">
                  <th className="border border-sky-300 px-2 py-1">Category</th>
                  <th className="border border-sky-300 px-2 py-1">Product Group</th>
                  <th className="border border-sky-300 px-2 py-1">Model No / SKU</th>
                  <th className="border border-sky-300 px-2 py-1">Product Name</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-sky-300 px-2 py-1">{complaint.productCategory || '-'}</td>
                  <td className="border border-sky-300 px-2 py-1">{complaint.productGroup || '-'}</td>
                  <td className="border border-sky-300 px-2 py-1">{mainProduct.sku}</td>
                  <td className="border border-sky-300 px-2 py-1">{mainProduct.name}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        {/* Additional Technician Inventory Spares Consumed (if any) */}
        {extraConsumedMovements.length > 0 && (
          <div className="mb-3">
            <div className="text-center font-bold underline mb-1">Technician Inventory Spares Consumed</div>
            <table className="w-full border-collapse border border-sky-300 text-left">
              <thead>
                <tr className="bg-sky-50">
                  <th className="border border-sky-300 px-2 py-1">#</th>
                  <th className="border border-sky-300 px-2 py-1">Spare SKU / Code</th>
                  <th className="border border-sky-300 px-2 py-1">Spare Part Name</th>
                  <th className="border border-sky-300 px-2 py-1">Technician</th>
                  <th className="border border-sky-300 px-2 py-1">Condition / Reason</th>
                  <th className="border border-sky-300 px-2 py-1">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {extraConsumedMovements.map((m, idx) => (
                  <tr key={m._id || idx}>
                    <td className="border border-sky-300 px-2 py-1">{idx + 1}</td>
                    <td className="border border-sky-300 px-2 py-1">{m.itemCode || '-'}</td>
                    <td className="border border-sky-300 px-2 py-1">{m.itemName || '-'}</td>
                    <td className="border border-sky-300 px-2 py-1">{m.ownerName || '-'}</td>
                    <td className="border border-sky-300 px-2 py-1">{m.reason || `${m.fromCondition} → ${m.toCondition}`}</td>
                    <td className="border border-sky-300 px-2 py-1">{m.quantity || 0}</td>
                  </tr>
                ))}
                <tr className="bg-sky-50 font-bold">
                  <td colSpan={5} className="border border-sky-300 px-2 py-1 text-right">
                    Total Inventory Spares Consumed ({extraConsumedMovements.length} {extraConsumedMovements.length === 1 ? 'item' : 'items'})
                  </td>
                  <td className="border border-sky-300 px-2 py-1">{totalExtraConsumedQty}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Spare Part Requests Linked to Complaint (if not already in closedSpareParts) */}
        {!hasSpares && spareTrackerRows.length > 0 && (
          <div className="mb-3">
            <div className="text-center font-bold underline mb-1">Spare Parts Requested Against Complaint</div>
            <table className="w-full border-collapse border border-sky-300 text-left">
              <thead>
                <tr className="bg-sky-50">
                  <th className="border border-sky-300 px-2 py-1">#</th>
                  <th className="border border-sky-300 px-2 py-1">Request No</th>
                  <th className="border border-sky-300 px-2 py-1">Model No / SKU</th>
                  <th className="border border-sky-300 px-2 py-1">Product Name</th>
                  <th className="border border-sky-300 px-2 py-1">Spare SKU / Code</th>
                  <th className="border border-sky-300 px-2 py-1">Spare Part Name</th>
                  <th className="border border-sky-300 px-2 py-1">Spare Type</th>
                  <th className="border border-sky-300 px-2 py-1">Status</th>
                  <th className="border border-sky-300 px-2 py-1">Quantity</th>
                </tr>
              </thead>
              <tbody>
                {spareTrackerRows.map((r, idx) => {
                  const pInfo = resolveProduct(r.productModelNo || r.product, r.productName)
                  const sInfo = resolveSpare(r.sparePartName || r.sparePart, r.sparePartCode)
                  return (
                    <tr key={idx}>
                      <td className="border border-sky-300 px-2 py-1">{idx + 1}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.requestNo || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.sku}</td>
                      <td className="border border-sky-300 px-2 py-1">{pInfo.name}</td>
                      <td className="border border-sky-300 px-2 py-1">{sInfo.code}</td>
                      <td className="border border-sky-300 px-2 py-1">{sInfo.name}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.spareType || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.status || '-'}</td>
                      <td className="border border-sky-300 px-2 py-1">{r.quantity || 0}</td>
                    </tr>
                  )
                })}
                <tr className="bg-sky-50 font-bold">
                  <td colSpan={8} className="border border-sky-300 px-2 py-1 text-right">
                    Total Requested Quantity ({spareTrackerRows.length} {spareTrackerRows.length === 1 ? 'item' : 'items'})
                  </td>
                  <td className="border border-sky-300 px-2 py-1">{totalTrackerSpareQty}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Payment / Service Charges Collected */}
        <div className="mb-3">
          <div className="text-center font-bold underline mb-1">Service &amp; Payment Charges Collected</div>
          <table className="w-full border-collapse border border-sky-300 text-left">
            <thead>
              <tr className="bg-sky-50">
                <th className="border border-sky-300 px-2 py-1">Billing Type</th>
                <th className="border border-sky-300 px-2 py-1">Spare Charge (Rs.)</th>
                <th className="border border-sky-300 px-2 py-1">Service Charge (Rs.)</th>
                <th className="border border-sky-300 px-2 py-1">Total Payment Collected (Rs.)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-sky-300 px-2 py-1 font-medium">{complaint.chargeType || 'N/A'}</td>
                <td className="border border-sky-300 px-2 py-1">{spareCharge.toFixed(2)}</td>
                <td className="border border-sky-300 px-2 py-1">{serviceCharge.toFixed(2)}</td>
                <td className="border border-sky-300 px-2 py-1 font-bold">{totalCharge.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer Terms */}
        <div className="border border-sky-300 p-3 text-[11px] space-y-0.5">
          <div className="font-bold border-b border-sky-200 pb-1 mb-1">PLEASE READ TERMS AND CONDITION BEFORE SIGNING</div>
          <div className="font-bold">Kajaria Bathware Pvt. Ltd.</div>
          <div>J-1/B-1, Extn Mohan Co Operative Mathura Road New Delhi, Delhi</div>
        </div>
      </div>
    </div>
  )
}
