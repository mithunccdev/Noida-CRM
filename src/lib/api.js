const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

const getToken = () => localStorage.getItem('crm_token');
const getRefreshToken = () => localStorage.getItem('crm_refresh_token');

const authHeaders = (extra = {}) => ({
  'Content-Type': 'application/json',
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
  ...extra,
});

let refreshPromise = null;
async function tryRefreshToken() {
  const rt = getRefreshToken();
  if (!rt) return false;
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: rt }),
    })
      .then(async (res) => {
        if (!res.ok) return false;
        const data = await res.json();
        localStorage.setItem('crm_token', data.token);
        if (data.refreshToken) localStorage.setItem('crm_refresh_token', data.refreshToken);
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

const handleResponse = async (res, retryFn) => {
  if (res.status === 401) {
    if (retryFn && (await tryRefreshToken())) {
      const retryRes = await retryFn();
      if (retryRes.ok) return retryRes.json();
    }
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_refresh_token');
    window.location.href = '/login';
    throw new Error('Session expired. Please log in again.');
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || 'Request failed');
  }
  return res.json();
};

const apiFetch = (url, options = {}) =>
  fetch(url, { ...options, headers: authHeaders(options.headers) }).then((res) =>
    handleResponse(res, () => fetch(url, { ...options, headers: authHeaders(options.headers) }))
  );

const makeCollection = (path) => ({
  list: () =>
    fetch(`${API_URL}/${path}`, { headers: authHeaders() }).then(handleResponse),
  get: (id) =>
    fetch(`${API_URL}/${path}/${id}`, { headers: authHeaders() }).then(handleResponse),
  create: (data) =>
    fetch(`${API_URL}/${path}`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }).then(handleResponse),
  update: (id, data) =>
    fetch(`${API_URL}/${path}/${id}`, {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }).then(handleResponse),
  delete: (id) =>
    fetch(`${API_URL}/${path}/${id}`, {
      method: 'DELETE',
      headers: authHeaders(),
    }).then(handleResponse),
  bulk: (data) =>
    fetch(`${API_URL}/${path}/bulk`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(data),
    }).then(handleResponse),
});

export const api = {
  users:               makeCollection('users'),
  customers:           {
    ...makeCollection('customers'),
    getByPhone: (phone) =>
      fetch(`${API_URL}/customers/by-phone/${phone}`, { headers: authHeaders() }).then(handleResponse),
  },
  complaints:          makeCollection('complaints'),
  complaintDocuments: {
    list: (complaintId, documentType = '') =>
      apiFetch(
        `${API_URL}/complaints/${encodeURIComponent(complaintId)}/documents${
          documentType ? `?documentType=${encodeURIComponent(documentType)}` : ''
        }`
      ),
    upload: (complaintId, data) =>
      apiFetch(`${API_URL}/complaints/${encodeURIComponent(complaintId)}/documents`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    delete: (complaintId, docId) =>
      apiFetch(`${API_URL}/complaints/${encodeURIComponent(complaintId)}/documents/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
      }),
  },
  products:            makeCollection('products'),
  spareParts:          makeCollection('spare-parts'),
  sparePartProductMappings: makeCollection('spare-part-product-mappings'),
  productCategories:   makeCollection('product-categories'),
  productGroups:       makeCollection('product-groups'),
  productGroupsByCategory: (category) =>
    fetch(`${API_URL}/product-groups/by-category/${encodeURIComponent(category)}`, { headers: authHeaders() }).then(handleResponse),
  dealers:             makeCollection('dealers'),
  sdr:                 makeCollection('sdr'),
  sdrMappings:         makeCollection('sdr-mappings'),
  sparePartsTracker:   makeCollection('spare-parts-tracker'),
  replacementTracker:  makeCollection('replacement-tracker'),
  stateMapping:        makeCollection('state-mapping'),
  zones:               makeCollection('zones'),
  branches:            makeCollection('branches'),
  serviceCenterMappings: makeCollection('service-center-mappings'),
  distributorMappings: makeCollection('distributor-mappings'),
  quotations:          makeCollection('quotations'),
  plumberMeet:         makeCollection('plumber-meet'),
  inventory: {
    list: (ownerId = '') =>
      fetch(`${API_URL}/inventory${ownerId ? `?ownerId=${encodeURIComponent(ownerId)}` : ''}`, { headers: authHeaders() }).then(handleResponse),
    my: () =>
      fetch(`${API_URL}/inventory/my`, { headers: authHeaders() }).then(handleResponse),
    listPurchases: () =>
      fetch(`${API_URL}/inventory/purchases`, { headers: authHeaders() }).then(handleResponse),
    createPurchase: (data) =>
      fetch(`${API_URL}/inventory/purchases`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
      }).then(handleResponse),
    listBillings: () =>
      fetch(`${API_URL}/inventory/billings`, { headers: authHeaders() }).then(handleResponse),
    createBilling: (data) =>
      fetch(`${API_URL}/inventory/billings`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
      }).then(handleResponse),
    consume: (data) =>
      fetch(`${API_URL}/inventory/consume`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
      }).then(handleResponse),
    listMovements: () =>
      fetch(`${API_URL}/inventory/movements`, { headers: authHeaders() }).then(handleResponse),
  },
  settings: {
    getPageAccess: () =>
      fetch(`${API_URL}/settings/page-access`, { headers: authHeaders() }).then(handleResponse),
    savePageAccess: (data) =>
      fetch(`${API_URL}/settings/page-access`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
      }).then(handleResponse),
    resetPageAccess: (scope, target) =>
      fetch(`${API_URL}/settings/page-access/${encodeURIComponent(scope)}/${encodeURIComponent(target)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      }).then(handleResponse),
    getHomeTemplates: () =>
      fetch(`${API_URL}/settings/home-templates`, { headers: authHeaders() }).then(handleResponse),
    saveHomeTemplate: (data) =>
      fetch(`${API_URL}/settings/home-templates`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
      }).then(handleResponse),
    resetHomeTemplate: (scope, target) =>
      fetch(`${API_URL}/settings/home-templates/${encodeURIComponent(scope)}/${encodeURIComponent(target)}`, {
        method: 'DELETE',
        headers: authHeaders(),
      }).then(handleResponse),
  },
  pincode: { 
    getDetails: (pin) => fetch(`${API_URL}/pincode/${pin}`, { headers: authHeaders() }).then(handleResponse) 
  },
};
