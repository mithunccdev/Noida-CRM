import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { canAccess, canEditPage } from './lib/permissions'
import Layout from './components/Layout'
import LoginPage from './pages/auth/LoginPage'
import ChangePassword from './pages/auth/ChangePassword'
import PageAccessSettings from './pages/settings/PageAccessSettings'
import HomeTemplateSettings from './pages/settings/HomeTemplateSettings'
import Dashboard from './pages/Dashboard'
import NewComplaint from './pages/complaints/NewComplaint'
import AllComplaints from './pages/complaints/AllComplaints'
import ComplaintEdit from './pages/complaints/ComplaintEdit'
import ComplaintDocuments from './pages/complaints/ComplaintDocuments'
import ServiceReport from './pages/complaints/ServiceReport'
import NewSDR from './pages/sdr/NewSDR'
import AllSDR from './pages/sdr/AllSDR'
import SDRMapping from './pages/sdr/SDRMapping'
import AddProduct from './pages/products/AddProduct'
import ProductList from './pages/products/ProductList'
import AddDealerShop from './pages/dealer/AddDealerShop'
import DealerShopList from './pages/dealer/DealerShopList'
import DealerDistributorMapping from './pages/dealer/DealerDistributorMapping'
import ProductCategoryList from './pages/products/ProductCategoryList'
import ProductGroupList from './pages/products/ProductGroupList'
import AddSparePart from './pages/products/AddSparePart'
import SparePartList from './pages/products/SparePartList'
import SparePartProductMapping from './pages/products/SparePartProductMapping'
import AddUser from './pages/users/AddUser'
import UsersList from './pages/users/UsersList'
import AssignState from './pages/statemapping/AssignState'
import AssignedStateList from './pages/statemapping/AssignedStateList'
import ServiceCenterMapping from './pages/statemapping/ServiceCenterMapping'
import ComplaintReport from './pages/reports/ComplaintReport'
import ComplaintsOutOfTAT from './pages/reports/ComplaintsOutOfTAT'
import EndToEndReport from './pages/reports/EndToEndReport'
import CustomerWiseReport from './pages/reports/CustomerWiseReport'
import UserWiseReport from './pages/reports/UserWiseReport'
import TechnicianAttendance from './pages/reports/TechnicianAttendance'
import TechnicianComplaint from './pages/reports/TechnicianComplaint'
import TechnicianComplaintMonthly from './pages/reports/TechnicianComplaintMonthly'
import SparePartsTracker from './pages/tracker/SparePartsTracker'
import TrackerCustomerService from './pages/tracker/TrackerCustomerService'
import AllSparePartsTracker from './pages/tracker/AllSparePartsTracker'
import ReplacementTracker from './pages/tracker/ReplacementTracker'
import TrackerReplacementList from './pages/tracker/TrackerReplacementList'
import AllReplacementTracker from './pages/tracker/AllReplacementTracker'
import AllQuotationProducts from './pages/quotation/AllQuotationProducts'
import NewQuotation from './pages/quotation/NewQuotation'
import AllQuotationList from './pages/quotation/AllQuotationList'
import LoyaltyProgram from './pages/LoyaltyProgram'
import InventoryStock from './pages/inventory/InventoryStock'
import PurchaseEntry from './pages/inventory/PurchaseEntry'
import BillingTransfer from './pages/inventory/BillingTransfer'
import MyInventory from './pages/inventory/MyInventory'
import AllUsersInventory from './pages/inventory/AllUsersInventory'
import CustomerList from './pages/customers/CustomerList'

// ── Protected Route Wrapper ───────────────────────────────────────────────────
function ProtectedRoute({ children }) {
  const { isAuthenticated, user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        background: '#f3f4f6', gap: '12px',
      }}>
        <div style={{
          width: '40px', height: '40px', border: '4px solid #e5e7eb',
          borderTop: '4px solid #0a2d5e', borderRadius: '50%',
          animation: 'spin 0.8s linear infinite',
        }} />
        <p style={{ color: '#6b7280', fontSize: '14px' }}>Loading...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!canAccess(user, location.pathname)) {
    return <Navigate to="/" replace />
  }

  const editable = canEditPage(user, location.pathname)

  if (!editable) {
    return (
      <>
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800 flex items-center gap-2">
          <span>🔒</span>
          <span>View-Only Access: Editing is disabled for your account on this page.</span>
        </div>
        <div className="crm-readonly-page">{children}</div>
      </>
    )
  }

  return children
}

// ── App Inner (consumes auth context) ────────────────────────────────────────
function AppInner() {
  const { user, logout } = useAuth()

  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />

      {/* Protected */}
      <Route path="/*" element={
        <ProtectedRoute>
          <Layout user={user} onLogout={logout}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/new-complaint" element={<NewComplaint />} />
              <Route path="/all-complaints" element={<AllComplaints />} />
              <Route path="/complaint/edit/:id" element={<ComplaintEdit />} />
              <Route path="/complaint/documents/:id" element={<ComplaintDocuments />} />
              <Route path="/complaint/report/:id" element={<ServiceReport />} />
              <Route path="/new-sdr" element={<NewSDR />} />
              <Route path="/all-sdr" element={<AllSDR />} />
              <Route path="/sdr-mapping" element={<SDRMapping />} />
              <Route path="/add-product" element={<AddProduct />} />
              <Route path="/product-list" element={<ProductList />} />
              <Route path="/product-category-list" element={<ProductCategoryList />} />
              <Route path="/product-group-list" element={<ProductGroupList />} />
              <Route path="/add-spare-part" element={<AddSparePart />} />
              <Route path="/spare-part-list" element={<SparePartList />} />
              <Route path="/spare-part-product-mapping" element={<SparePartProductMapping />} />
              <Route path="/add-dealer-shop" element={<AddDealerShop />} />
              <Route path="/dealer-shop-list" element={<DealerShopList />} />
              <Route path="/distributor-mapping" element={<DealerDistributorMapping />} />
              <Route path="/add-user" element={<AddUser />} />
              <Route path="/users-list" element={<UsersList />} />
              <Route path="/assign-state" element={<AssignState />} />
              <Route path="/assigned-state-list" element={<AssignedStateList />} />
              <Route path="/service-center-mapping" element={<ServiceCenterMapping />} />
              <Route path="/complaint-report" element={<ComplaintReport />} />
              <Route path="/complaints-out-of-tat" element={<ComplaintsOutOfTAT />} />
              <Route path="/end-to-end-report" element={<EndToEndReport />} />
              <Route path="/customer-wise-report" element={<CustomerWiseReport />} />
              <Route path="/user-wise-report" element={<UserWiseReport />} />
              <Route path="/technician-attendance" element={<TechnicianAttendance />} />
              <Route path="/technician-complaint" element={<TechnicianComplaint />} />
              <Route path="/technician-complaint-monthly" element={<TechnicianComplaintMonthly />} />
              <Route path="/spare-parts-tracker" element={<SparePartsTracker />} />
              <Route path="/all-tracker-customer-service/:view" element={<TrackerCustomerService />} />
              <Route path="/all-tracker" element={<AllSparePartsTracker />} />
              <Route path="/replacement-tracker" element={<ReplacementTracker />} />
              <Route path="/all-tracker-replacement/:view" element={<TrackerReplacementList />} />
              <Route path="/all-replacement-tracker" element={<AllReplacementTracker />} />
              <Route path="/all-quotation-products" element={<AllQuotationProducts />} />
              <Route path="/new-quotation" element={<NewQuotation />} />
              <Route path="/all-quotation-list" element={<AllQuotationList />} />
              <Route path="/loyalty-program" element={<LoyaltyProgram />} />
              <Route path="/inventory" element={<InventoryStock />} />
              <Route path="/inventory/purchase" element={<PurchaseEntry />} />
              <Route path="/inventory/billing" element={<BillingTransfer />} />
              <Route path="/inventory/users" element={<AllUsersInventory />} />
              <Route path="/my-inventory" element={<MyInventory />} />
              <Route path="/customers-list" element={<CustomerList />} />
              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/settings/page-access" element={<PageAccessSettings />} />
              <Route path="/settings/home-templates" element={<HomeTemplateSettings />} />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </Layout>
        </ProtectedRoute>
      } />
    </Routes>
  )
}

// ── Root App ──────────────────────────────────────────────────────────────────
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppInner />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
