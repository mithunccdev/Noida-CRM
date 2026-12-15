import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, dbMode, initDb } from './db.js';
import { cacheGet, cacheSet, cacheDel, checkRateLimit, getRedisStatus } from './redisClient.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;
const IS_PROD = process.env.NODE_ENV === 'production';
const rawJwtSecret = process.env.JWT_SECRET || '';
const rawRefreshSecret = process.env.JWT_REFRESH_SECRET || '';
const isWeakOrPlaceholder = (s) => !s || s.length < 32 || s.includes('replace_with');

if (IS_PROD && (isWeakOrPlaceholder(rawJwtSecret) || isWeakOrPlaceholder(rawRefreshSecret))) {
  console.warn('⚠️  WARNING: JWT_SECRET / JWT_REFRESH_SECRET is missing, <32 chars, or using placeholder. Please set strong 64-char secrets in Coolify Environment Variables.');
}

const derivedFallback = crypto
  .createHash('sha256')
  .update(process.env.DATABASE_URL || 'crmvcare_local_dev_secret')
  .digest('hex');

const JWT_SECRET = !isWeakOrPlaceholder(rawJwtSecret)
  ? rawJwtSecret
  : (IS_PROD ? derivedFallback : (rawJwtSecret || 'crmvcare_dev_secret_key_local_only'));
const JWT_REFRESH_SECRET = !isWeakOrPlaceholder(rawRefreshSecret)
  ? rawRefreshSecret
  : (IS_PROD ? crypto.createHash('sha256').update(`${derivedFallback}_refresh`).digest('hex') : `${JWT_SECRET}_refresh`);
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

const CAPACITOR_ORIGINS = ['https://localhost', 'http://localhost', 'capacitor://localhost'];
const allowedOrigins = Array.from(new Set([
  ...CAPACITOR_ORIGINS,
  ...(process.env.CORS_ORIGINS || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean),
]));

app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || !(process.env.CORS_ORIGINS || '').trim() || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: Origin not allowed'));
  },
  credentials: true,
}));
app.use(express.json({ limit: '15mb' }));

// ── Pincode Cache and Route (must be before verifyToken) ───────────
let pinCodeCache = null;

const toTitleCase = (str) => {
  if (!str) return '';
  return str.split(' ')
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
};

app.get('/api/pincode/:pin', async (req, res) => {
  try {
    const pin = req.params.pin.trim();
    if (!pinCodeCache) {
      console.log('🔄 Fetching Pincode CSV...');
      const response = await fetch('https://docs.google.com/spreadsheets/d/e/2PACX-1vS_HgeTih24nmxRJ4zfluAHDBF7m58hk29N5hagVzxuDtcsjn0NAOA_DL9w-OXPJpjJ0nQls4qT2_GP/pub?gid=1220607757&single=true&output=csv');
      const text = await response.text();
      const lines = text.split(/\r?\n/);
      const cache = {};

      for (let i = 1; i < lines.length; i++) {
        // CSV columns: PINCODE,STATECODE,STATE,DISTRICTCODE,DISTRICT,CITY CODE,CITY,LADMARK CODE,LANDMARK,Concat
        const parts = lines[i].split(',');
        if (parts.length < 9) continue;
        const p = parts[0].replace(/['"\uFEFF]/g, '').trim();
        if (!p) continue;

        if (!cache[p]) {
          cache[p] = {
            state: toTitleCase((parts[2] || '').replace(/['"]/g, '').trim()),
            district: toTitleCase((parts[4] || '').replace(/['"]/g, '').trim()),
            city: toTitleCase((parts[6] || '').replace(/['"]/g, '').trim()),
            landmarks: new Set()
          };
        }

        const landmark = toTitleCase((parts[8] || '').replace(/['"]/g, '').trim());
        if (landmark) cache[p].landmarks.add(landmark);
      }
      pinCodeCache = cache;
      console.log('✅ Pincode CSV data cached successfully.');
    }

    const data = pinCodeCache[pin];
    if (!data) return res.status(404).json({ message: 'Pincode not found' });

    res.json({
      state: data.state,
      district: data.district,
      city: data.city,
      landmarks: Array.from(data.landmarks).sort()
    });
  } catch (err) {
    console.error('Pincode fetch error:', err.message);
    res.status(500).json({ message: 'Failed to fetch pincode data' });
  }
});

// ── Local Collections ─────────────────────────────────────────────────────────
const User = db.collection('users', {
  uniqueFields: ['username'],
  requiredFields: ['userType'],
  defaults: { status: 'Active' },
  beforeCreate: async (doc) => {
    if (doc.password) {
      doc.password = await bcrypt.hash(doc.password, 10);
    }
    delete doc.confirmPassword;
    return doc;
  },
});

const Complaint = db.collection('complaints', {
  uniqueFields: ['complaintNo'],
  defaults: { status: 'Open' },
});

const Product = db.collection('products', {
  uniqueFields: ['modelNo'],
  requiredFields: ['productName', 'modelNo'],
  defaults: { status: 'Active' },
});

const normalizeYesNoFlag = (val) => {
  const v = String(val || '').trim().toLowerCase();
  if (v === 'y' || v === 'yes' || v === 'true' || v === '1') return 'Yes';
  if (v === 'n' || v === 'no' || v === 'false' || v === '0') return 'No';
  return val;
};

const SparePart = db.collection('spareparts', {
  uniqueFields: ['sparePartCode'],
  requiredFields: ['sparePartName', 'sparePartCode'],
  defaults: { status: 'Active' },
  beforeCreate: async (doc) => {
    for (const key of ['serialised', 'returnable', 'repairable']) {
      if (doc[key] !== undefined && doc[key] !== '') {
        doc[key] = normalizeYesNoFlag(doc[key]);
      }
    }
    return doc;
  },
});

const ProductCategory = db.collection('productcategories', {
  uniqueFields: ['name'],
  requiredFields: ['name'],
  defaults: { status: 'Active' },
});

const ProductGroup = db.collection('productgroups', {
  compositeUnique: [['name', 'category']],
  requiredFields: ['name', 'category'],
  defaults: { status: 'Active' },
});

const Dealer = db.collection('dealers', {
  uniqueFields: ['shopName'],
  requiredFields: ['shopName'],
  defaults: { status: 'Active' },
});

const SDR = db.collection('sdrs', {
  compositeUnique: [['productCategory', 'productGroup', 'productModel', 'sdrType', 'sdrValue']],
  defaults: { status: 'Active' },
});

const SparePartsTracker = db.collection('sparepartstrackers', {
  defaults: { status: 'Pending' },
});

const ReplacementTracker = db.collection('replacementtrackers', {
  defaults: { status: 'Pending' },
});

const StateMapping = db.collection('statemappings', {
  uniqueFields: ['state'],
  requiredFields: ['state'],
});

const Customer = db.collection('customers', {
  uniqueFields: ['customerCode', 'registeredNumber'],
});

const Counter = db.collection('counters', {
  uniqueFields: ['name'],
  requiredFields: ['name'],
  defaults: { value: 0 },
});

const Quotation = db.collection('quotations', {
  defaults: { status: 'Draft' },
});

const PlumberMeet = db.collection('plumbermeets', {
  defaults: { status: 'Pending' },
});

const InventoryStock = db.collection('inventorystock', {
  requiredFields: ['ownerId', 'itemType', 'itemId'],
  defaults: { ownerType: 'central', quantity: 0, lastUnitPrice: 0 },
});

const Purchase = db.collection('purchases', {
  uniqueFields: ['purchaseNo'],
});

const Billing = db.collection('billings', {
  uniqueFields: ['billNo'],
});

const PagePermission = db.collection('pagepermissions', {
  compositeUnique: [['scope', 'target']],
  requiredFields: ['scope', 'target'],
});

const SparePartProductMapping = db.collection('sparepartproductmappings', {
  defaults: { status: 'Active' },
});

const SDRMapping = db.collection('sdrmappings', {
  defaults: { status: 'Active' },
});

const HomeTemplate = db.collection('hometemplates', {
  compositeUnique: [['scope', 'target']],
  requiredFields: ['scope', 'target', 'templateId'],
});

const Zone = db.collection('zones', {
  uniqueFields: ['name'],
  requiredFields: ['name'],
  defaults: { status: 'Active' },
});

const Branch = db.collection('branches', {
  uniqueFields: ['name'],
  requiredFields: ['name', 'zoneId'],
  defaults: { states: [], status: 'Active' },
});

const ServiceCenterMapping = db.collection('servicecentermappings', {
  uniqueFields: ['serviceCenterId'],
  requiredFields: ['serviceCenterId'],
  defaults: { technicians: [] },
});

const ComplaintDocument = db.collection('complaintdocuments', {
  requiredFields: ['complaintId', 'complaintNo', 'documentType', 'fileData'],
});

const DistributorMapping = db.collection('distributormappings', {
  uniqueFields: ['distributorId'],
  requiredFields: ['distributorId'],
  defaults: { dealers: [] },
});

async function getDistributorDealerSet(user) {
  const mappings = await DistributorMapping.find({});
  const uId = user?.id || '';
  const uName = (user?.name || '').trim().toLowerCase();
  const uUsername = (user?.username || '').trim().toLowerCase();
  const dealerSet = new Set();
  for (const m of mappings) {
    const mName = (m.distributorName || '').trim().toLowerCase();
    const mUser = (m.distributorUsername || '').trim().toLowerCase();
    if (m.distributorId === uId || (uName && mName === uName) || (uUsername && mUser === uUsername)) {
      for (const d of (m.dealers || [])) {
        if (d) dealerSet.add(String(d).trim().toLowerCase());
      }
    }
  }
  return dealerSet;
}

const DEFAULT_ROLE_TEMPLATES = {
  Admin: 'admin_overview',
  Coordinator: 'service_operations',
  Agent: 'service_operations',
  Technician: 'technician_field',
  'Service Center': 'service_operations',
  'Zonal Manager': 'admin_overview',
  Distributor: 'quotation_sales',
  Dispatch: 'inventory_dispatch',
  Commercial: 'inventory_dispatch',
  Quotation: 'quotation_sales',
  Dealer: 'quotation_sales',
  ViewOnly: 'admin_overview',
  Customer: 'customer_vendor',
  Vendor: 'customer_vendor',
};

async function getResolvedHomeTemplate(user) {
  if (!user) return 'admin_overview';
  const userDoc = await HomeTemplate.findOne({ scope: 'user', target: user._id });
  if (userDoc?.templateId) return userDoc.templateId;
  const roleDoc = await HomeTemplate.findOne({ scope: 'role', target: user.userType });
  if (roleDoc?.templateId) return roleDoc.templateId;
  return DEFAULT_ROLE_TEMPLATES[user.userType] || 'admin_overview';
}

async function getResolvedPagePermissions(user) {
  if (!user || user.userType === 'Admin') return null;
  const roleDoc = await PagePermission.findOne({ scope: 'role', target: user.userType });
  const userDoc = await PagePermission.findOne({ scope: 'user', target: user._id });
  if (!roleDoc && !userDoc) return null;
  return {
    ...(roleDoc?.pages || {}),
    ...(userDoc?.pages || {}),
  };
}

async function getNextSequence(name) {
  const counter = await Counter.findOneAndUpdate(
    { name }, { $inc: { value: 1 } }, { new: true, upsert: true }
  );
  return counter.value.toString().padStart(10, '0');
}

async function getZonalScope(userId) {
  const zmUser = await User.findById(userId);
  const allocZones = Array.isArray(zmUser?.allocatedZones) ? zmUser.allocatedZones : [];
  const allocStates = Array.isArray(zmUser?.allocatedStates) ? zmUser.allocatedStates : [];

  const [zones, branches, mappings, allUsers] = await Promise.all([
    Zone.find({}),
    Branch.find({}),
    StateMapping.find({}),
    User.find({}, { exclude: ['password'] }),
  ]);

  const zoneNames = new Set(allocZones.map(z => String(z).trim().toLowerCase()).filter(Boolean));
  const zoneIds = new Set();
  for (const z of zones) {
    if (zoneNames.has((z.name || '').trim().toLowerCase()) || allocZones.includes(z._id)) {
      zoneIds.add(z._id);
      zoneNames.add((z.name || '').trim().toLowerCase());
    }
  }

  const branchIds = new Set();
  const states = new Set(allocStates.map(s => String(s).trim().toLowerCase()).filter(Boolean));
  for (const b of branches) {
    const bZone = (b.zoneName || '').trim().toLowerCase();
    if (zoneIds.has(b.zoneId) || (bZone && zoneNames.has(bZone))) {
      branchIds.add(b._id);
      for (const st of (b.states || [])) {
        if (st) states.add(st.trim().toLowerCase());
      }
    }
  }

  for (const m of mappings) {
    const mZone = (m.zoneName || '').trim().toLowerCase();
    if (zoneIds.has(m.zoneId) || branchIds.has(m.branchId) || (mZone && zoneNames.has(mZone))) {
      if (m.state) states.add(m.state.trim().toLowerCase());
    }
  }

  const userIds = new Set([userId]);
  for (const u of allUsers) {
    if (u.userType === 'Admin') continue;
    const uState = (u.state || '').trim().toLowerCase();
    const uStates = (u.allocatedStates || []).map(s => String(s).trim().toLowerCase());
    const uZones = (u.allocatedZones || []).map(z => String(z).trim().toLowerCase());
    if (
      (uState && states.has(uState)) ||
      uStates.some(s => states.has(s)) ||
      uZones.some(z => zoneNames.has(z))
    ) {
      userIds.add(u._id);
    }
  }

  return { zoneIds, zoneNames, branchIds, states, userIds };
}

// ── Seed Admin User ───────────────────────────────────────────────────────────
async function seedAdminUser() {
  try {
    const exists = await User.findOne({ username: 'Admin' });
    if (!exists) {
      await User.create({
        username: 'Admin',
        password: 'Admin@123#',
        name: 'Administrator',
        userType: 'Admin',
        status: 'Active',
        designation: 'Administrator',
        employeeId: 'ADMIN001',
      });
      console.log('✅ Admin user seeded in local DB: username=Admin');
    } else {
      console.log('ℹ️  Admin user already exists in local DB');
    }
  } catch (err) {
    console.error('❌ Failed to seed admin user:', err.message);
  }
}

await initDb();
await seedAdminUser();
console.log(`✅ Connected to ${dbMode === 'postgres' ? 'PostgreSQL' : 'local JSON'} database (instance=${os.hostname()})`);

async function buildUserPayload(user) {
  const pagePermissions = await getResolvedPagePermissions(user);
  const homeTemplate = await getResolvedHomeTemplate(user);
  return {
    id: user._id,
    username: user.username,
    name: user.name,
    userType: user.userType,
    status: user.status,
    email: user.email,
    allocatedZones: user.allocatedZones || [],
    allocatedStates: user.allocatedStates || [],
    pagePermissions,
    homeTemplate,
  };
}

async function issueAuthTokens(user) {
  const jti = crypto.randomBytes(16).toString('hex');
  const claims = {
    jti,
    id: user._id,
    username: user.username,
    name: user.name,
    userType: user.userType,
    status: user.status,
    email: user.email,
  };
  const token = jwt.sign(claims, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const refreshToken = jwt.sign({ jti, id: user._id }, JWT_REFRESH_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });
  await cacheSet(`refresh:${jti}`, { userId: user._id }, 7 * 24 * 60 * 60);
  return { token, refreshToken };
}

// ── JWT Middleware ────────────────────────────────────────────────────────────
async function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided. Please log in.' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.jti) {
      const revoked = await cacheGet(`blacklist:${decoded.jti}`);
      if (revoked) {
        return res.status(401).json({ message: 'Session has been logged out. Please log in again.' });
      }
    }
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session. Please log in again.' });
  }
}

// ── Auth Routes (public - no token required) ──────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const cleanUsername = (username || '').trim();
    if (!cleanUsername || !password)
      return res.status(400).json({ message: 'Username and password are required.' });

    const failKey = `login_fail:${cleanUsername.toLowerCase()}:${req.ip}`;
    const failCount = await cacheGet(failKey);
    if (failCount && Number(failCount) >= 15) {
      return res.status(429).json({ message: 'Too many failed login attempts. Please wait 15 minutes and try again.' });
    }

    const user = await User.findOne({ username: cleanUsername });
    if (!user) {
      await checkRateLimit(failKey, 15, 900);
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    if (user.status !== 'Active')
      return res.status(403).json({ message: 'Your account is inactive. Contact Admin.' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await checkRateLimit(failKey, 15, 900);
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    await cacheDel(failKey);
    const payload = await buildUserPayload(user);
    const { token, refreshToken } = await issueAuthTokens(user);
    await cacheSet(`user_me:${user._id}`, payload, 60);
    res.json({ token, refreshToken, user: payload });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/auth/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(401).json({ message: 'Refresh token required.' });

    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    if (getRedisStatus() === 'connected' && decoded.jti) {
      const stored = await cacheGet(`refresh:${decoded.jti}`);
      if (!stored) return res.status(401).json({ message: 'Refresh token revoked or expired.' });
      await cacheDel(`refresh:${decoded.jti}`);
    }

    const user = await User.findById(decoded.id, { exclude: ['password'] });
    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'User inactive or not found.' });
    }

    const payload = await buildUserPayload(user);
    const tokens = await issueAuthTokens(user);
    await cacheSet(`user_me:${user._id}`, payload, 60);
    res.json({ ...tokens, user: payload });
  } catch {
    res.status(401).json({ message: 'Invalid or expired refresh token.' });
  }
});

app.post('/api/auth/logout', verifyToken, async (req, res) => {
  try {
    if (req.user?.jti) {
      await cacheSet(`blacklist:${req.user.jti}`, true, 24 * 60 * 60);
      await cacheDel(`refresh:${req.user.jti}`);
    }
    if (req.user?.id) {
      await cacheDel(`user_me:${req.user.id}`);
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, username, password, email, contactNo, userType } = req.body;
    const cleanUsername = (username || '').trim();
    const cleanName = (name || '').trim();

    if (!cleanName || !cleanUsername || !password) {
      return res.status(400).json({ message: 'Name, username, and password are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }

    const allowedSelfRoles = ['Customer', 'Dealer'];
    const assignedRole = allowedSelfRoles.includes(userType) ? userType : 'Customer';

    const existing = await User.findOne({ username: cleanUsername });
    if (existing) {
      return res.status(409).json({ message: 'Username already exists. Please choose another.' });
    }

    const user = await User.create({
      name: cleanName,
      username: cleanUsername,
      password,
      email: email || '',
      contactNo: contactNo || '',
      userType: assignedRole,
      status: 'Active',
      createdBy: 'Self-Registration',
    });

    const payload = await buildUserPayload(user);
    const { token, refreshToken } = await issueAuthTokens(user);
    res.status(201).json({ token, refreshToken, user: payload });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

app.post('/api/auth/change-password', verifyToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required.' });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters.' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Current password is incorrect.' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.findByIdAndUpdate(user._id, { password: hashedPassword });
    res.json({ success: true, message: 'Password updated successfully.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/auth/me', verifyToken, async (req, res) => {
  try {
    const cached = await cacheGet(`user_me:${req.user.id}`);
    if (cached) return res.json(cached);

    const user = await User.findById(req.user.id, { exclude: ['password'] });
    if (!user) return res.status(404).json({ message: 'User not found' });
    const payload = await buildUserPayload(user);
    await cacheSet(`user_me:${req.user.id}`, payload, 60);
    res.json(payload);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Health check (public)
app.get('/api/health', (req, res) =>
  res.json({
    status: 'ok',
    db: dbMode,
    redis: getRedisStatus(),
    instance: os.hostname(),
  })
);

// ── Apply auth middleware to all remaining /api/* routes ──────────────────────
app.use('/api', verifyToken);

// ── Admin-only DELETE guard across all /api/* resources ──────────────────────
app.use('/api', (req, res, next) => {
  if (req.method === 'DELETE' && req.user?.userType !== 'Admin') {
    return res.status(403).json({ message: 'Only Admin can delete records.' });
  }
  next();
});

// ── Generic CRUD factory ──────────────────────────────────────────────────────
const makeCRUD = (router, path, Model) => {
  router.get(path, async (req, res) => {
    try { res.json(await Model.find({}, { sort: { createdAt: -1 } })); }
    catch (e) { res.status(500).json({ message: e.message }); }
  });
  router.post(path, async (req, res) => {
    try { res.status(201).json(await Model.create(req.body)); }
    catch (e) { res.status(400).json({ message: e.message }); }
  });
  router.put(`${path}/:id`, async (req, res) => {
    try { res.json(await Model.findByIdAndUpdate(req.params.id, req.body, { new: true })); }
    catch (e) { res.status(400).json({ message: e.message }); }
  });
  router.delete(`${path}/:id`, async (req, res) => {
    try { await Model.findByIdAndDelete(req.params.id); res.json({ success: true }); }
    catch (e) { res.status(500).json({ message: e.message }); }
  });
  router.post(`${path}/bulk`, async (req, res) => {
    try {
      const data = req.body;
      if (!Array.isArray(data)) throw new Error('Data must be an array');
      const result = await Model.insertMany(data);
      res.status(201).json({ success: true, count: result.length });
    } catch (e) { res.status(400).json({ message: e.message }); }
  });
};

// ── Register all routes ───────────────────────────────────────────────────────
// Custom user routes with password-aware update
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find({}, { sort: { createdAt: -1 }, exclude: ['password'] });
    if (req.user?.userType === 'Zonal Manager') {
      const { userIds } = await getZonalScope(req.user.id);
      return res.json(users.filter(u => userIds.has(u._id)));
    }
    res.json(users);
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.post('/api/users', requireAdmin, async (req, res) => {
  try {
    const body = { ...req.body };
    body.username = (body.username || '').trim();
    body.name = (body.name || '').trim();
    if (!body.username || !body.name) {
      return res.status(400).json({ message: 'Name and username are required.' });
    }
    if (!body.password || body.password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    body.createdBy = req.user?.name || req.user?.username || 'Admin';
    const created = await User.create(body);
    const { password, ...safeUser } = created;
    res.status(201).json(safeUser);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.put('/api/users/:id', requireAdmin, async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.password) {
      if (String(update.password).length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters.' });
      }
      update.password = await bcrypt.hash(update.password, 10);
    } else {
      delete update.password;
    }
    delete update.confirmPassword;
    const user = await User.findByIdAndUpdate(req.params.id, update, { new: true, exclude: ['password'] });
    await cacheDel(`user_me:${req.params.id}`);
    res.json(user);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.delete('/api/users/:id', requireAdmin, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    await cacheDel(`user_me:${req.params.id}`);
    res.json({ success: true });
  }
  catch (e) { res.status(500).json({ message: e.message }); }
});
app.post('/api/users/bulk', requireAdmin, async (req, res) => {
  try {
    const data = req.body;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Data must be a non-empty array');
    }
    const creator = req.user?.name || req.user?.username || 'Admin';
    const prepared = data.map((raw, idx) => {
      const row = { ...raw };
      row.username = (row.username || '').trim();
      row.name = (row.name || '').trim();
      row.userType = (row.userType || '').trim();
      if (!row.username || !row.name || !row.userType) {
        throw new Error(`Row ${idx + 1}: userType, name, and username are required.`);
      }
      if (!row.password || String(row.password).length < 8) {
        throw new Error(`Row ${idx + 1} (${row.username}): password must be at least 8 characters.`);
      }
      if (typeof row.allocatedStates === 'string') {
        row.allocatedStates = row.allocatedStates
          .split(/[;|]/)
          .map(s => s.trim())
          .filter(Boolean);
      } else if (!Array.isArray(row.allocatedStates)) {
        row.allocatedStates = [];
      }
      if (typeof row.allocatedZones === 'string') {
        row.allocatedZones = row.allocatedZones
          .split(/[;|]/)
          .map(s => s.trim())
          .filter(Boolean);
      } else if (!Array.isArray(row.allocatedZones)) {
        row.allocatedZones = [];
      }
      row.status = row.status || 'Active';
      row.createdBy = creator;
      return row;
    });
    const result = await User.insertMany(prepared);
    res.status(201).json({ success: true, count: result.length });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

function normalizeTenDigitMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  return /^\d{10}$/.test(digits) ? digits : null;
}

async function generateCustomerId() {
  const seq = await getNextSequence('customerCode');
  return `CUST-${seq.slice(-6)}`;
}

// Custom bulk for customers to handle unique sequence generation
app.post('/api/customers/bulk', async (req, res) => {
  try {
    const data = req.body;
    if (!Array.isArray(data)) throw new Error('Data must be an array');
    for (let item of data) {
      const mobile = normalizeTenDigitMobile(item.registeredNumber);
      if (!mobile) throw new Error(`Invalid 10-digit mobile number: ${item.registeredNumber}`);
      item.registeredNumber = mobile;
      if (!item.customerCode) {
        item.customerCode = await generateCustomerId();
      }
    }
    const result = await Customer.insertMany(data);
    res.status(201).json({ success: true, count: result.length });
  } catch (e) { res.status(400).json({ message: e.message }); }
});

app.post('/api/customers', async (req, res) => {
  try {
    const mobile = normalizeTenDigitMobile(req.body.registeredNumber);
    if (!mobile) {
      return res.status(400).json({ message: 'Registered mobile number must be a valid 10-digit number.' });
    }
    const existing = await Customer.findOne({ registeredNumber: mobile });
    if (existing) {
      return res.status(409).json({ message: `Customer already exists with mobile ${mobile} (ID: ${existing.customerCode}).` });
    }
    const customerCode = await generateCustomerId();
    const created = await Customer.create({
      ...req.body,
      registeredNumber: mobile,
      customerCode,
    });
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

app.put('/api/customers/:id', async (req, res) => {
  try {
    const update = { ...req.body };
    if (update.registeredNumber !== undefined) {
      const mobile = normalizeTenDigitMobile(update.registeredNumber);
      if (!mobile) {
        return res.status(400).json({ message: 'Registered mobile number must be a valid 10-digit number.' });
      }
      update.registeredNumber = mobile;
    }
    delete update.customerCode; // keep system-generated Customer ID immutable
    const updated = await Customer.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!updated) return res.status(404).json({ message: 'Customer not found' });
    res.json(updated);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

makeCRUD(app, '/api/customers', Customer);

app.get('/api/customers/by-phone/:phone', async (req, res) => {
  try {
    const mobile = normalizeTenDigitMobile(req.params.phone);
    if (!mobile) return res.status(400).json({ message: 'Please provide a valid 10-digit mobile number.' });
    const customer = await Customer.findOne({ registeredNumber: mobile });
    if (!customer) return res.status(404).json({ message: 'Customer not found' });
    res.json(customer);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

// Custom POST for complaints to sync customer details
app.post('/api/complaints', async (req, res) => {
  try {
    const mobile = normalizeTenDigitMobile(req.body.registeredNumber);
    if (!mobile) {
      return res.status(400).json({ message: 'Registered Number must be a valid 10-digit mobile number.' });
    }
    req.body.registeredNumber = mobile;

    // Sync customer details using 10-digit registeredNumber as unique ID
    const customerData = {
      name: req.body.name || '',
      alternateNumber: req.body.alternateNumber || '',
      email: req.body.email || '',
      address: req.body.address || '',
      pin: req.body.pin || '',
      city: req.body.city || '',
      district: req.body.district || '',
      landmark: req.body.landmark || '',
      state: req.body.state || '',
    };

    let customer = await Customer.findOne({ registeredNumber: mobile });
    if (!customer) {
      const customerCode = await generateCustomerId();
      customer = await Customer.create({
        ...customerData,
        registeredNumber: mobile,
        customerCode,
      });
    } else {
      customer = await Customer.findByIdAndUpdate(customer._id, customerData);
    }

    // Also create a Customer login user if one doesn't exist for this 10-digit mobile
    const existingCustomerUser = await User.findOne({ username: mobile });
    if (!existingCustomerUser) {
      await User.create({
        username: mobile,
        password: '12345678',
        name: req.body.name || mobile,
        email: req.body.email || '',
        userType: 'Customer',
        designation: 'Customer',
        employeeId: customer.customerCode,
        contactNo: mobile,
        address: req.body.address || '',
        pincode: req.body.pin || '',
        city: req.body.city || '',
        district: req.body.district || '',
        landmark: req.body.landmark || '',
        state: req.body.state || '',
        status: 'Active',
        createdBy: req.user?.name || req.user?.username || 'New Complaint',
      });
    }

    let isUnique = false;
    let newComplaintNo = '';
    while (!isUnique) {
      const now = new Date();
      const yy = String(now.getFullYear()).slice(-2);
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const random = String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
      newComplaintNo = `KVT${yy}${mm}${dd}${random}`;
      const exists = await Complaint.exists({ complaintNo: newComplaintNo });
      if (!exists) isUnique = true;
    }

    req.body.complaintNo = newComplaintNo;
    req.body.customerCode = customer.customerCode;
    req.body.logs = [{
      date: new Date().toISOString(),
      user: req.user ? req.user.name : 'System',
      remarks: req.body.remarks || 'Complaint Created',
      action: `Created with status ${req.body.status || 'Open'}`
    }];

    const complaint = await Complaint.create(req.body);
    await createTrackerRequestFromComplaint(complaint, complaint.status, req.user);
    res.status(201).json(complaint);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// ── Complaint Documents (View, Upload, Download with (1), (2), (3) numbering) ──
app.get('/api/complaints/:id/documents', async (req, res) => {
  try {
    const { documentType } = req.query;
    const query = { complaintId: req.params.id };
    if (documentType) query.documentType = documentType;
    const docs = await ComplaintDocument.find(query, { sort: { createdAt: 1 } });
    res.json(docs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/complaints/:id/documents', async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: 'Complaint not found.' });

    const { documentType, files } = req.body;
    const cleanType = (documentType || '').trim();
    if (!cleanType) {
      return res.status(400).json({ message: 'Please select a Document Type.' });
    }
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ message: 'Please choose at least one file to upload.' });
    }

    const existingSameType = await ComplaintDocument.find({
      complaintId: complaint._id,
      documentType: cleanType,
    });
    let nextNum = existingSameType.length;

    const createdDocs = [];
    for (const f of files) {
      if (!f.fileData) continue;
      nextNum += 1;
      const displayName = `${cleanType} (${nextNum})`;
      const doc = await ComplaintDocument.create({
        complaintId: complaint._id,
        complaintNo: complaint.complaintNo || '',
        documentType: cleanType,
        sequenceNo: nextNum,
        displayName,
        fileName: f.fileName || `${displayName}`,
        mimeType: f.mimeType || 'application/octet-stream',
        fileData: f.fileData,
        uploadedBy: req.user?.name || req.user?.username || 'System',
      });
      createdDocs.push(doc);
    }

    if (createdDocs.length > 0) {
      await Complaint.findOneAndUpdate(
        { _id: complaint._id },
        {
          $push: {
            logs: {
              date: new Date().toISOString(),
              user: req.user?.name || req.user?.username || 'System',
              remarks: createdDocs.map(d => d.displayName).join(', '),
              action: `Uploaded ${createdDocs.length} document(s)`,
            },
          },
        }
      );
    }

    res.status(201).json(createdDocs);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

app.delete('/api/complaints/:id/documents/:docId', async (req, res) => {
  try {
    await ComplaintDocument.findByIdAndDelete(req.params.docId);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Hierarchy-aware & user-wise complaint listing
app.get('/api/complaints', async (req, res) => {
  try {
    const [allComplaints, mappings, branches, zones] = await Promise.all([
      Complaint.find({}, { sort: { createdAt: -1 } }),
      StateMapping.find({}),
      Branch.find({}),
      Zone.find({}),
    ]);

    const zoneById = new Map(zones.map(z => [z._id, z]));
    const branchById = new Map(branches.map(b => [b._id, b]));

    // Build lookup by lowercase state
    const mappingByState = new Map();
    for (const m of mappings) {
      if (m.state) mappingByState.set(m.state.trim().toLowerCase(), m);
    }
    const branchByState = new Map();
    for (const b of branches) {
      for (const st of (b.states || [])) {
        if (st) branchByState.set(st.trim().toLowerCase(), b);
      }
    }

    const enriched = allComplaints.map(c => {
      const stKey = (c.state || '').trim().toLowerCase();
      const mapRow = mappingByState.get(stKey);
      const branchRow = (mapRow?.branchId && branchById.get(mapRow.branchId)) || branchByState.get(stKey);
      const zoneRow = (mapRow?.zoneId && zoneById.get(mapRow.zoneId)) || (branchRow?.zoneId && zoneById.get(branchRow.zoneId));
      const coords = Array.isArray(mapRow?.coordinator) ? mapRow.coordinator : (mapRow?.coordinator ? [mapRow.coordinator] : []);
      const techs = Array.isArray(mapRow?.technician) ? mapRow.technician : (mapRow?.technician ? [mapRow.technician] : []);
      return {
        ...c,
        zoneId: zoneRow?._id || mapRow?.zoneId || '',
        zoneName: zoneRow?.name || mapRow?.zoneName || '',
        branchId: branchRow?._id || mapRow?.branchId || '',
        branchName: branchRow?.name || mapRow?.branchName || '',
        mappedCoordinators: coords,
        mappedTechnicians: techs,
      };
    });

    const role = req.user?.userType;
    const uName = (req.user?.name || '').trim().toLowerCase();
    const uUsername = (req.user?.username || '').trim().toLowerCase();

    if (role === 'Technician') {
      const filtered = enriched.filter(c => {
        const assigned = (c.technicianName || '').trim().toLowerCase();
        return assigned && (assigned === uName || assigned === uUsername);
      });
      return res.json(filtered);
    }

    if (role === 'Service Center') {
      const scMappings = await ServiceCenterMapping.find({});
      const myTechs = new Set();
      for (const sm of scMappings) {
        const scName = (sm.serviceCenterName || '').trim().toLowerCase();
        const scUser = (sm.serviceCenterUsername || '').trim().toLowerCase();
        if (sm.serviceCenterId === req.user.id || scName === uName || scUser === uUsername) {
          for (const t of (sm.technicians || [])) {
            myTechs.add(String(t).trim().toLowerCase());
          }
        }
      }
      const filtered = enriched.filter(c => {
        const sc = (c.serviceCenterName || '').trim().toLowerCase();
        const tech = (c.technicianName || '').trim().toLowerCase();
        return (
          (sc && (sc === uName || sc === uUsername)) ||
          (tech && (tech === uName || tech === uUsername || myTechs.has(tech)))
        );
      });
      return res.json(filtered);
    }

    if (role === 'Coordinator') {
      const myStates = new Set();
      const myTechs = new Set();
      for (const m of mappings) {
        const coords = Array.isArray(m.coordinator) ? m.coordinator : (m.coordinator ? [m.coordinator] : []);
        const isMine = coords.some(cn => {
          const low = cn.trim().toLowerCase();
          return low === uName || low === uUsername;
        });
        if (isMine) {
          if (m.state) myStates.add(m.state.trim().toLowerCase());
          const coordTechMap = m.coordinatorTechnicians || {};
          for (const cn of coords) {
            if (cn.trim().toLowerCase() === uName || cn.trim().toLowerCase() === uUsername) {
              for (const t of (coordTechMap[cn] || m.technician || [])) {
                myTechs.add(t.trim().toLowerCase());
              }
            }
          }
        }
      }
      if (myStates.size > 0 || myTechs.size > 0) {
        const filtered = enriched.filter(c => {
          const stKey = (c.state || '').trim().toLowerCase();
          const techKey = (c.technicianName || '').trim().toLowerCase();
          return myStates.has(stKey) || (techKey && myTechs.has(techKey));
        });
        return res.json(filtered);
      }
    }

    if (role === 'Zonal Manager') {
      const { zoneIds, zoneNames, states } = await getZonalScope(req.user.id);
      const filtered = enriched.filter(c => {
        const zId = c.zoneId || '';
        const zName = (c.zoneName || '').trim().toLowerCase();
        const st = (c.state || '').trim().toLowerCase();
        return (zId && zoneIds.has(zId)) || (zName && zoneNames.has(zName)) || (st && states.has(st));
      });
      return res.json(filtered);
    }

    if (role === 'Distributor') {
      const myDealers = await getDistributorDealerSet(req.user);
      const filtered = enriched.filter(c => {
        const shop = (c.dealerShop || '').trim().toLowerCase();
        const dist = (c.distributorName || '').trim().toLowerCase();
        const creator = (c.createdBy || '').trim().toLowerCase();
        return (
          (shop && myDealers.has(shop)) ||
          (dist && (dist === uName || dist === uUsername)) ||
          creator === uName ||
          creator === uUsername
        );
      });
      return res.json(filtered);
    }

    if (role === 'Customer') {
      const filtered = enriched.filter(c => {
        const reg = (c.registeredNumber || '').trim();
        const creator = (c.createdBy || '').trim().toLowerCase();
        return (reg && reg === (req.user?.username || '').trim()) || creator === uName || creator === uUsername;
      });
      return res.json(filtered);
    }

    res.json(enriched);
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.get('/api/complaints/:id', async (req, res) => {
  try { res.json(await Complaint.findById(req.params.id)); }
  catch (e) { res.status(500).json({ message: e.message }); }
});
async function appendComplaintTrackerLog(trackerType, trackerDoc, actor, prevStatus = null) {
  if (!trackerDoc?.status || trackerDoc.status === prevStatus) return;
  const complaint = trackerDoc.complaintId
    ? await Complaint.findById(trackerDoc.complaintId)
    : (trackerDoc.complaintNo ? await Complaint.findOne({ complaintNo: trackerDoc.complaintNo }) : null);
  if (!complaint) return;

  const ref = trackerDoc.requestNo || trackerDoc.complaintNo || '';
  const suffix = ref ? ` (${ref})` : '';
  const st = trackerDoc.status;
  let action = `${trackerType} Status: ${st}${suffix}`;
  if (st === 'Requested') action = `${trackerType} Requested${suffix}`;
  else if (st === 'Pending Approval') action = `${trackerType} Submitted for Approval${suffix}`;
  else if (st === 'Approved') action = `${trackerType} Approved${suffix}`;
  else if (st === 'Hold') action = `${trackerType} On Hold${suffix}`;
  else if (st === 'Rejected') action = `${trackerType} Rejected${suffix}`;
  else if (st === 'Order Updated') {
    action = `${trackerType} Order Updated${trackerDoc.orderNo ? ` (Order No: ${trackerDoc.orderNo})` : ''}${suffix}`;
  } else if (st === 'Dispatched') {
    action = `${trackerType} Dispatched${trackerDoc.dispatchInvoice ? ` (Invoice: ${trackerDoc.dispatchInvoice})` : ''}${suffix}`;
  }

  const remarks = trackerDoc.dispatchRemarks || trackerDoc.csRemarks || (trackerDoc.orderNo && st === 'Order Updated' ? `Order Date: ${trackerDoc.orderDate || ''}`.trim() : '') || '';
  await Complaint.findOneAndUpdate(
    { _id: complaint._id },
    {
      $push: {
        logs: {
          date: new Date().toISOString(),
          user: actor?.name || actor?.username || 'System',
          remarks,
          action,
        },
      },
    },
    { new: true }
  );
}

async function createTrackerRequestFromComplaint(complaintDoc, targetStatus, user) {
  if (!complaintDoc) return null;
  if (targetStatus !== 'Open(Spare Parts)' && targetStatus !== 'Open(Replacement)') return null;

  const isSpare = targetStatus === 'Open(Spare Parts)';
  const Model = isSpare ? SparePartsTracker : ReplacementTracker;
  const complaintNo = complaintDoc.complaintNo || complaintDoc._id;

  const existingList = await Model.find({ complaintNo });
  const hasActive = existingList.some(item => item.status && item.status !== 'Rejected');
  if (hasActive) return null;

  let dealerAddress = complaintDoc.dealerAddress || '';
  if (!dealerAddress && complaintDoc.dealerShop) {
    const dDoc = await Dealer.findOne({ shopName: complaintDoc.dealerShop });
    if (dDoc?.address) dealerAddress = dDoc.address;
  }

  const basePayload = {
    complaintId: complaintDoc._id,
    complaintNo,
    contactNo: complaintDoc.registeredNumber || complaintDoc.alternateNumber || '',
    customerName: complaintDoc.name || complaintDoc.customerName || '',
    address: complaintDoc.address || '',
    state: complaintDoc.state || '',
    dealer: complaintDoc.dealerShop || '',
    dealerAddress,
    technician: complaintDoc.technicianName || '',
    status: 'Requested',
    requestedBy: user?.name || user?.username || 'System',
    requestedAt: new Date().toISOString(),
  };

  const hasProduct = Boolean(complaintDoc.productCategory || complaintDoc.productGroup || complaintDoc.productModel);
  if (isSpare) {
    basePayload.rows = hasProduct ? [{
      category: complaintDoc.productCategory || '',
      productGroup: complaintDoc.productGroup || '',
      product: complaintDoc.productModel || '',
      sparePart: '',
      spareType: '',
      quantity: '',
      linkFolder: '',
      remark: complaintDoc.remarks || '',
    }] : [];
  } else {
    basePayload.dispatchTo = 'dealer';
    basePayload.distributorName = '';
    basePayload.rows = hasProduct ? [{
      category: complaintDoc.productCategory || '',
      productGroup: complaintDoc.productGroup || '',
      product: complaintDoc.productModel || '',
      quantity: '1',
      linkFolder: '',
      remark: complaintDoc.remarks || '',
    }] : [];
  }

  const created = await Model.create(basePayload);
  await appendComplaintTrackerLog(isSpare ? 'Spare Part' : 'Replacement', created, user, null);
  return created;
}

async function applyComplaintSpareInventory(complaintDoc, actor) {
  if (!complaintDoc || complaintDoc.status !== 'Closed' || complaintDoc.closureType !== 'With spare part') return;
  const chargeType = complaintDoc.chargeType;
  if (chargeType !== 'FOC' && chargeType !== 'Chargeable') return;
  const spareRows = Array.isArray(complaintDoc.closedSpareParts) ? complaintDoc.closedSpareParts : [];
  if (spareRows.length === 0) return;

  // Resolve technician user (from complaint technicianName, or logged-in Technician)
  let techUser = null;
  const techName = (complaintDoc.technicianName || '').trim().toLowerCase();
  if (techName) {
    const allUsers = await User.find({});
    techUser = allUsers.find(u =>
      (u.name || '').trim().toLowerCase() === techName ||
      (u.username || '').trim().toLowerCase() === techName
    ) || null;
  }
  if (!techUser && actor?.userType === 'Technician' && actor?.id) {
    techUser = await User.findById(actor.id);
  }
  if (!techUser) return;

  const allSpares = await SparePart.find({});
  for (const row of spareRows) {
    const qty = Number(row.quantity) || 0;
    const spName = (row.sparePart || '').trim().toLowerCase();
    if (qty <= 0 || !spName) continue;

    const spareDoc = allSpares.find(sp => (sp.sparePartName || '').trim().toLowerCase() === spName);
    if (!spareDoc) continue;

    const freshRow = await findInventoryRow(techUser._id, 'SparePart', spareDoc._id, 'Fresh');
    const available = Number(freshRow?.quantity) || 0;
    if (!freshRow || available <= 0) continue;

    const adjustQty = Math.min(qty, available);
    await upsertInventoryStock({
      ownerType: freshRow.ownerType || 'user',
      ownerId: techUser._id,
      ownerName: techUser.name || techUser.username,
      ownerUsername: techUser.username || '',
      ownerRole: techUser.userType || 'Technician',
      itemType: 'SparePart',
      itemDoc: spareDoc,
      stockCondition: 'Fresh',
      deltaQty: -adjustQty,
    });

    if (chargeType === 'FOC') {
      await upsertInventoryStock({
        ownerType: freshRow.ownerType || 'user',
        ownerId: techUser._id,
        ownerName: techUser.name || techUser.username,
        ownerUsername: techUser.username || '',
        ownerRole: techUser.userType || 'Technician',
        itemType: 'SparePart',
        itemDoc: spareDoc,
        stockCondition: 'Defective',
        deltaQty: adjustQty,
        unitPrice: freshRow.lastUnitPrice || 0,
      });
    }

    await StockMovement.create({
      ownerId: techUser._id,
      ownerName: techUser.name || techUser.username,
      itemType: 'SparePart',
      itemId: spareDoc._id,
      itemName: spareDoc.sparePartName,
      itemCode: spareDoc.sparePartCode || '',
      fromCondition: 'Fresh',
      toCondition: chargeType === 'FOC' ? 'Defective' : 'Sold',
      quantity: adjustQty,
      complaintNo: complaintDoc.complaintNo || '',
      reason: chargeType === 'FOC'
        ? 'FOC Spare Replacement (Complaint Closed)'
        : 'Chargeable Spare Sold (Complaint Closed)',
      remarks: complaintDoc.remarks || '',
      createdBy: actor?.name || actor?.username || 'System',
    });
  }
}

app.put('/api/complaints/:id', async (req, res) => {
  try {
    const existing = await Complaint.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Complaint not found' });
    if (existing.status === 'Closed' || existing.status === 'Cancelled') {
      return res.status(400).json({ message: 'Complaint is closed or cancelled and cannot be modified.' });
    }

    const updateData = { ...req.body };
    delete updateData.logs;

    const nextStatus = req.body.status || existing.status;
    const closureNote = nextStatus === 'Closed' && req.body.closureType ? ` (${req.body.closureType})` : '';
    const logEntry = {
      date: new Date().toISOString(),
      user: req.user ? req.user.name : 'System',
      remarks: req.body.remarks || 'Complaint Updated',
      action: `Status updated to ${nextStatus}${closureNote}`
    };

    const updated = await Complaint.findOneAndUpdate(
      { _id: req.params.id },
      { $set: updateData, $push: { logs: logEntry } },
      { new: true }
    );
    await createTrackerRequestFromComplaint(updated, nextStatus, req.user);
    await applyComplaintSpareInventory(updated, req.user);
    res.json(updated);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});
app.delete('/api/complaints/:id', async (req, res) => {
  try { res.status(400).json({ message: 'Complaints cannot be deleted once created.' }); }
  catch (e) { res.status(500).json({ message: e.message }); }
});

async function bulkUpsertByKey(Model, data, keyField) {
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('Data must be a non-empty array');
  }
  const existingList = await Model.find({});
  const existingMap = new Map(
    existingList
      .filter(item => item[keyField])
      .map(item => [String(item[keyField]).trim().toLowerCase(), item])
  );

  // Deduplicate rows within the same CSV (latest row wins)
  const deduped = new Map();
  for (const raw of data) {
    const keyVal = String(raw[keyField] || '').trim().toLowerCase();
    if (!keyVal) continue;
    deduped.set(keyVal, raw);
  }

  const toInsert = [];
  let updated = 0;
  for (const [keyVal, row] of deduped.entries()) {
    const existing = existingMap.get(keyVal);
    if (existing) {
      await Model.findByIdAndUpdate(existing._id, row);
      updated += 1;
    } else {
      toInsert.push(row);
    }
  }

  let inserted = 0;
  if (toInsert.length > 0) {
    const res = await Model.insertMany(toInsert);
    inserted = res.length;
  }
  return { success: true, count: inserted, updated };
}

app.post('/api/products/bulk', async (req, res) => {
  try {
    res.status(201).json(await bulkUpsertByKey(Product, req.body, 'modelNo'));
  } catch (e) { res.status(400).json({ message: e.message }); }
});
makeCRUD(app, '/api/products', Product);

app.post('/api/spare-parts/bulk', async (req, res) => {
  try {
    res.status(201).json(await bulkUpsertByKey(SparePart, req.body, 'sparePartCode'));
  } catch (e) { res.status(400).json({ message: e.message }); }
});
makeCRUD(app, '/api/spare-parts', SparePart);
app.post('/api/spare-part-product-mappings/bulk', async (req, res) => {
  try {
    const data = req.body;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Data must be a non-empty array');
    }
    const [allSpares, allProds, existing] = await Promise.all([
      SparePart.find({}),
      Product.find({}),
      SparePartProductMapping.find({}),
    ]);
    const existingKeys = new Set(
      existing.map(m => `${(m.sparePartCode || m.sparePartName || '').trim().toLowerCase()}::${(m.productModelNo || m.productName || '').trim().toLowerCase()}`)
    );

    const toInsert = [];
    for (const raw of data) {
      const spCodeRaw = (raw.sparePartCode || '').trim();
      const spNameRaw = (raw.sparePartName || '').trim();
      const prodSkuRaw = (raw.productModelNo || '').trim();
      const prodNameRaw = (raw.productName || '').trim();

      const spDoc = allSpares.find(s =>
        (spCodeRaw && (s.sparePartCode || '').trim().toLowerCase() === spCodeRaw.toLowerCase()) ||
        (spNameRaw && (s.sparePartName || '').trim().toLowerCase() === spNameRaw.toLowerCase())
      );
      const prodDoc = allProds.find(p =>
        (prodSkuRaw && (p.modelNo || '').trim().toLowerCase() === prodSkuRaw.toLowerCase()) ||
        (prodNameRaw && (p.productName || '').trim().toLowerCase() === prodNameRaw.toLowerCase())
      );

      const sparePartCode = spCodeRaw || spDoc?.sparePartCode || '';
      const sparePartName = spNameRaw || spDoc?.sparePartName || '';
      const productModelNo = prodSkuRaw || prodDoc?.modelNo || '';
      const productName = prodNameRaw || prodDoc?.productName || '';
      if ((!sparePartCode && !sparePartName) || (!productModelNo && !productName)) continue;

      const dedupKey = `${(sparePartCode || sparePartName).toLowerCase()}::${(productModelNo || productName).toLowerCase()}`;
      if (existingKeys.has(dedupKey)) continue;
      existingKeys.add(dedupKey);

      toInsert.push({
        sparePartId: spDoc?._id || '',
        sparePartCode,
        sparePartName,
        productId: prodDoc?._id || '',
        productModelNo,
        productName,
        category: (raw.category || '').trim() || prodDoc?.category || spDoc?.category || '',
        productGroup: (raw.productGroup || '').trim() || prodDoc?.productGroup || spDoc?.productGroup || '',
        status: 'Active',
      });
    }

    if (toInsert.length === 0) {
      return res.status(201).json({ success: true, count: 0 });
    }
    const result = await SparePartProductMapping.insertMany(toInsert);
    res.status(201).json({ success: true, count: result.length });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
makeCRUD(app, '/api/spare-part-product-mappings', SparePartProductMapping);
makeCRUD(app, '/api/product-categories', ProductCategory);
makeCRUD(app, '/api/product-groups', ProductGroup);

// Get product groups filtered by category
app.get('/api/product-groups/by-category/:category', async (req, res) => {
  try {
    const groups = await ProductGroup.find(
      { category: req.params.category, status: 'Active' },
      { sort: { name: 1 } }
    );
    res.json(groups);
  } catch (e) { res.status(500).json({ message: e.message }); }
});

makeCRUD(app, '/api/dealers', Dealer);
makeCRUD(app, '/api/sdr', SDR);
app.post('/api/sdr-mappings/bulk', async (req, res) => {
  try {
    const data = req.body;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Data must be a non-empty array');
    }
    const [existing, allSdrs] = await Promise.all([
      SDRMapping.find({}),
      SDR.find({}),
    ]);
    const findSdr = (type, code, val) => allSdrs.find(s =>
      s.sdrType === type &&
      ((code && (s.sdrCode || '').trim().toLowerCase() === code.toLowerCase()) ||
       (val && (s.sdrValue || '').trim().toLowerCase() === val.toLowerCase()))
    );

    const makeKey = (m) =>
      `${(m.mappingType || 'combined').trim().toLowerCase()}::${(m.productGroup || '').trim().toLowerCase()}::${(m.symptom || '').trim().toLowerCase()}::${(m.defect || '').trim().toLowerCase()}::${(m.repair || '').trim().toLowerCase()}`;
    const existingKeys = new Set(existing.map(makeKey));

    const toInsert = [];
    for (const raw of data) {
      const productCategory = (raw.productCategory || '').trim();
      const productGroup = (raw.productGroup || '').trim();
      const sDoc = findSdr('Symptom', (raw.symptomCode || '').trim(), (raw.symptom || '').trim());
      const dDoc = findSdr('Defect', (raw.defectCode || '').trim(), (raw.defect || '').trim());
      const rDoc = findSdr('Repair', (raw.repairCode || '').trim(), (raw.repair || '').trim());

      const symptomCode = (raw.symptomCode || '').trim() || sDoc?.sdrCode || '';
      const symptom = (raw.symptom || '').trim() || sDoc?.sdrValue || '';
      const defectCode = (raw.defectCode || '').trim() || dDoc?.sdrCode || '';
      const defect = (raw.defect || '').trim() || dDoc?.sdrValue || '';
      const repairCode = (raw.repairCode || '').trim() || rDoc?.sdrCode || '';
      const repair = (raw.repair || '').trim() || rDoc?.sdrValue || '';

      let mappingType = (raw.mappingType || '').trim();
      if (!mappingType) {
        if (productGroup && symptom && !defect && !repair) mappingType = 'group_symptom';
        else if (symptom && defect && !productGroup && !repair) mappingType = 'symptom_defect';
        else if (defect && repair && !productGroup && !symptom) mappingType = 'defect_repair';
        else mappingType = 'combined';
      }

      if (mappingType === 'group_symptom' && (!productGroup || !symptom)) continue;
      if (mappingType === 'symptom_defect' && (!symptom || !defect)) continue;
      if (mappingType === 'defect_repair' && (!defect || !repair)) continue;
      if (!productGroup && !symptom && !defect && !repair) continue;

      const doc = {
        mappingType,
        productCategory,
        productGroup,
        symptomCode,
        symptom,
        defectCode,
        defect,
        repairCode,
        repair,
        status: (raw.status || '').trim() || 'Active',
      };
      const key = makeKey(doc);
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);
      toInsert.push(doc);
    }

    if (toInsert.length === 0) {
      return res.status(201).json({ success: true, count: 0 });
    }
    const result = await SDRMapping.insertMany(toInsert);
    res.status(201).json({ success: true, count: result.length });
  } catch (e) { res.status(400).json({ message: e.message }); }
});
makeCRUD(app, '/api/sdr-mappings', SDRMapping);

app.get('/api/spare-parts-tracker', async (req, res) => {
  try {
    const list = await SparePartsTracker.find({}, { sort: { createdAt: -1 } });
    if (req.user?.userType === 'Distributor') {
      const myDealers = await getDistributorDealerSet(req.user);
      return res.json(list.filter(r => myDealers.has((r.dealer || '').trim().toLowerCase())));
    }
    res.json(list);
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.post('/api/spare-parts-tracker', async (req, res) => {
  try {
    const created = await SparePartsTracker.create(req.body);
    await appendComplaintTrackerLog('Spare Part', created, req.user, null);
    res.status(201).json(created);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.put('/api/spare-parts-tracker/:id', async (req, res) => {
  try {
    const existing = await SparePartsTracker.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Spare Part Request not found' });
    if (existing.status === 'Rejected') {
      return res.status(400).json({ message: 'Rejected requests cannot be modified.' });
    }
    const updated = await SparePartsTracker.findByIdAndUpdate(req.params.id, req.body, { new: true });
    await appendComplaintTrackerLog('Spare Part', updated, req.user, existing.status);
    res.json(updated);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
makeCRUD(app, '/api/spare-parts-tracker', SparePartsTracker);

app.get('/api/replacement-tracker', async (req, res) => {
  try {
    const list = await ReplacementTracker.find({}, { sort: { createdAt: -1 } });
    if (req.user?.userType === 'Distributor') {
      const myDealers = await getDistributorDealerSet(req.user);
      const uName = (req.user?.name || '').trim().toLowerCase();
      const uUser = (req.user?.username || '').trim().toLowerCase();
      return res.json(list.filter(r => {
        const d = (r.dealer || '').trim().toLowerCase();
        const dist = (r.distributorName || '').trim().toLowerCase();
        return myDealers.has(d) || (dist && (dist === uName || dist === uUser)) || (d && (d === uName || d === uUser));
      }));
    }
    res.json(list);
  } catch (e) { res.status(500).json({ message: e.message }); }
});
app.post('/api/replacement-tracker', async (req, res) => {
  try {
    const created = await ReplacementTracker.create(req.body);
    await appendComplaintTrackerLog('Replacement', created, req.user, null);
    res.status(201).json(created);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
app.put('/api/replacement-tracker/:id', async (req, res) => {
  try {
    const existing = await ReplacementTracker.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Replacement Request not found' });
    if (existing.status === 'Rejected') {
      return res.status(400).json({ message: 'Rejected requests cannot be modified.' });
    }
    const updated = await ReplacementTracker.findByIdAndUpdate(req.params.id, req.body, { new: true });
    await appendComplaintTrackerLog('Replacement', updated, req.user, existing.status);
    res.json(updated);
  } catch (e) { res.status(400).json({ message: e.message }); }
});
makeCRUD(app, '/api/replacement-tracker', ReplacementTracker);

makeCRUD(app, '/api/state-mapping', StateMapping);
makeCRUD(app, '/api/zones', Zone);
makeCRUD(app, '/api/branches', Branch);
makeCRUD(app, '/api/service-center-mappings', ServiceCenterMapping);
makeCRUD(app, '/api/distributor-mappings', DistributorMapping);
makeCRUD(app, '/api/quotations', Quotation);
makeCRUD(app, '/api/plumber-meet', PlumberMeet);

// ── Inventory, Purchase & Billing Routes ─────────────────────────────────────
const VALID_CONDITIONS = ['Fresh', 'Defective', 'Broken'];
const normalizeCondition = (c) => (VALID_CONDITIONS.includes(c) ? c : 'Fresh');

const StockMovement = db.collection('stockmovements', {
  requiredFields: ['ownerId', 'itemType', 'itemId', 'fromCondition', 'toCondition', 'quantity'],
});

async function findInventoryRow(ownerId, itemType, itemId, stockCondition = 'Fresh') {
  const cond = normalizeCondition(stockCondition);
  const all = await InventoryStock.find({ ownerId, itemType, itemId });
  return all.find(r => (r.stockCondition || 'Fresh') === cond) || null;
}

async function upsertInventoryStock({
  ownerType,
  ownerId,
  ownerName,
  ownerUsername = '',
  ownerRole = '',
  itemType,
  itemDoc,
  stockCondition = 'Fresh',
  deltaQty,
  unitPrice = 0,
}) {
  const cond = normalizeCondition(stockCondition);
  const existing = await findInventoryRow(ownerId, itemType, itemDoc._id, cond);
  const itemName = itemType === 'Product' ? itemDoc.productName : itemDoc.sparePartName;
  const itemCode = itemType === 'Product' ? (itemDoc.modelNo || '') : (itemDoc.sparePartCode || '');

  if (existing) {
    const nextQty = (Number(existing.quantity) || 0) + Number(deltaQty);
    return InventoryStock.findByIdAndUpdate(existing._id, {
      quantity: nextQty,
      stockCondition: cond,
      itemName,
      itemCode,
      category: itemDoc.category || '',
      productGroup: itemDoc.productGroup || '',
      hsn: itemDoc.hsn || '',
      lastUnitPrice: unitPrice > 0 ? Number(unitPrice) : (existing.lastUnitPrice || 0),
      ownerName,
      ownerUsername,
      ownerRole,
    });
  }

  return InventoryStock.create({
    ownerType,
    ownerId,
    ownerName,
    ownerUsername,
    ownerRole,
    itemType,
    itemId: itemDoc._id,
    itemName,
    itemCode,
    category: itemDoc.category || '',
    productGroup: itemDoc.productGroup || '',
    hsn: itemDoc.hsn || '',
    stockCondition: cond,
    quantity: Number(deltaQty),
    lastUnitPrice: Number(unitPrice) || 0,
  });
}

// Get inventory stock (Admin/Dispatch/Zonal Manager can view; Zonal Manager scoped to their zones)
app.get('/api/inventory', async (req, res) => {
  try {
    const isPrivileged = ['Admin', 'Dispatch', 'Commercial', 'Zonal Manager'].includes(req.user?.userType);
    const { ownerId } = req.query;
    let query = {};
    if (!isPrivileged) {
      query = { ownerId: req.user.id };
    } else if (ownerId) {
      query = { ownerId };
    }
    const items = await InventoryStock.find(query, { sort: { updatedAt: -1 } });
    if (req.user?.userType === 'Zonal Manager') {
      const { userIds } = await getZonalScope(req.user.id);
      return res.json(items.filter(it => it.ownerId === 'CENTRAL' || userIds.has(it.ownerId)));
    }
    res.json(items);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get logged-in user's own inventory & incoming bills
app.get('/api/inventory/my', async (req, res) => {
  try {
    const stock = await InventoryStock.find({ ownerId: req.user.id }, { sort: { updatedAt: -1 } });
    const bills = await Billing.find({ billedToUserId: req.user.id }, { sort: { createdAt: -1 } });
    res.json({ stock, bills });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Purchase history & create purchase (adds to CENTRAL inventory)
app.get('/api/inventory/purchases', async (req, res) => {
  try {
    const list = await Purchase.find({}, { sort: { createdAt: -1 } });
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/inventory/purchases', async (req, res) => {
  try {
    const { supplierName, invoiceNo, purchaseDate, remarks, items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Please add at least one product or spare part.' });
    }

    const resolvedItems = [];
    let totalAmount = 0;

    for (const row of items) {
      const qty = Number(row.quantity);
      const unitPrice = Number(row.unitPrice) || 0;
      if (!['Product', 'SparePart'].includes(row.itemType) || !row.itemId) {
        return res.status(400).json({ message: 'Invalid item type or item selection.' });
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        return res.status(400).json({ message: 'Quantity must be greater than 0.' });
      }

      const itemDoc = row.itemType === 'Product'
        ? await Product.findById(row.itemId)
        : await SparePart.findById(row.itemId);
      if (!itemDoc) {
        return res.status(404).json({ message: `${row.itemType} not found.` });
      }

      const lineTotal = qty * unitPrice;
      const cond = normalizeCondition(row.stockCondition);
      totalAmount += lineTotal;
      resolvedItems.push({
        itemType: row.itemType,
        itemId: itemDoc._id,
        itemName: row.itemType === 'Product' ? itemDoc.productName : itemDoc.sparePartName,
        itemCode: row.itemType === 'Product' ? (itemDoc.modelNo || '') : (itemDoc.sparePartCode || ''),
        category: itemDoc.category || '',
        productGroup: itemDoc.productGroup || '',
        hsn: itemDoc.hsn || '',
        stockCondition: cond,
        quantity: qty,
        unitPrice,
        total: lineTotal,
        itemDoc,
      });
    }

    // Update CENTRAL stock for each item
    for (const entry of resolvedItems) {
      await upsertInventoryStock({
        ownerType: 'central',
        ownerId: 'CENTRAL',
        ownerName: 'Central Warehouse',
        itemType: entry.itemType,
        itemDoc: entry.itemDoc,
        stockCondition: entry.stockCondition,
        deltaQty: entry.quantity,
        unitPrice: entry.unitPrice,
      });
    }

    const seq = await getNextSequence('purchaseNo');
    const purchaseNo = `PUR-${seq.slice(-6)}`;
    const purchase = await Purchase.create({
      purchaseNo,
      supplierName: (supplierName || '').trim() || 'Direct Supplier',
      invoiceNo: (invoiceNo || '').trim(),
      purchaseDate: purchaseDate || new Date().toISOString().slice(0, 10),
      remarks: (remarks || '').trim(),
      createdBy: req.user?.name || req.user?.username || 'Admin',
      items: resolvedItems.map(({ itemDoc, ...rest }) => rest),
      totalAmount,
    });

    res.status(201).json(purchase);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Billing / Stock Transfer history & create bill (moves stock from CENTRAL to target User)
app.get('/api/inventory/billings', async (req, res) => {
  try {
    const isPrivileged = ['Admin', 'Dispatch', 'Commercial', 'Zonal Manager'].includes(req.user?.userType);
    const query = isPrivileged ? {} : { billedToUserId: req.user.id };
    const list = await Billing.find(query, { sort: { createdAt: -1 } });
    if (req.user?.userType === 'Zonal Manager') {
      const { userIds } = await getZonalScope(req.user.id);
      return res.json(list.filter(b => userIds.has(b.billedToUserId)));
    }
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/inventory/billings', async (req, res) => {
  try {
    const { billedToUserId, billedToType = 'user', billDate, remarks, items } = req.body;
    if (!billedToUserId) {
      return res.status(400).json({ message: 'Please select a user or dealer to bill/dispatch.' });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Please add at least one product or spare part to bill.' });
    }

    let targetOwner = null;
    if (billedToType === 'dealer') {
      const dealerDoc = await Dealer.findById(billedToUserId);
      if (!dealerDoc) return res.status(404).json({ message: 'Selected dealer shop not found.' });
      targetOwner = {
        ownerType: 'dealer',
        ownerId: dealerDoc._id,
        ownerName: dealerDoc.shopName,
        ownerUsername: dealerDoc.mobile || '',
        ownerRole: 'Dealer Shop',
      };
    } else {
      const targetUser = await User.findById(billedToUserId);
      if (!targetUser) return res.status(404).json({ message: 'Selected user not found.' });
      targetOwner = {
        ownerType: 'user',
        ownerId: targetUser._id,
        ownerName: targetUser.name || targetUser.username,
        ownerUsername: targetUser.username,
        ownerRole: targetUser.userType,
      };
    }

    // Aggregate requested quantities per (itemType, itemId) to validate stock accurately
    const requestedTotals = new Map();
    const resolvedItems = [];
    let totalAmount = 0;

    for (const row of items) {
      const qty = Number(row.quantity);
      const unitPrice = Number(row.unitPrice) || 0;
      if (!['Product', 'SparePart'].includes(row.itemType) || !row.itemId) {
        return res.status(400).json({ message: 'Invalid item type or item selection.' });
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        return res.status(400).json({ message: 'Quantity must be greater than 0.' });
      }

      const itemDoc = row.itemType === 'Product'
        ? await Product.findById(row.itemId)
        : await SparePart.findById(row.itemId);
      if (!itemDoc) {
        return res.status(404).json({ message: `${row.itemType} not found.` });
      }

      const cond = normalizeCondition(row.stockCondition);
      const key = `${row.itemType}:${row.itemId}:${cond}`;
      requestedTotals.set(key, (requestedTotals.get(key) || 0) + qty);

      const lineTotal = qty * unitPrice;
      totalAmount += lineTotal;
      resolvedItems.push({
        itemType: row.itemType,
        itemId: itemDoc._id,
        itemName: row.itemType === 'Product' ? itemDoc.productName : itemDoc.sparePartName,
        itemCode: row.itemType === 'Product' ? (itemDoc.modelNo || '') : (itemDoc.sparePartCode || ''),
        category: itemDoc.category || '',
        productGroup: itemDoc.productGroup || '',
        hsn: itemDoc.hsn || '',
        stockCondition: cond,
        quantity: qty,
        unitPrice,
        total: lineTotal,
        itemDoc,
      });
    }

    // Validate available Central Warehouse stock for every item before mutating
    for (const [key, reqQty] of requestedTotals.entries()) {
      const [itemType, itemId, cond] = key.split(':');
      const stockDoc = await findInventoryRow('CENTRAL', itemType, itemId, cond);
      const available = Number(stockDoc?.quantity) || 0;
      if (available < reqQty) {
        const label = stockDoc?.itemName || itemId;
        return res.status(400).json({
          message: `Insufficient Central ${cond} stock for "${label}". Available: ${available}, Requested: ${reqQty}.`,
        });
      }
    }

    // Deduct from CENTRAL and add to target user's inventory
    for (const entry of resolvedItems) {
      await upsertInventoryStock({
        ownerType: 'central',
        ownerId: 'CENTRAL',
        ownerName: 'Central Warehouse',
        itemType: entry.itemType,
        itemDoc: entry.itemDoc,
        stockCondition: entry.stockCondition,
        deltaQty: -entry.quantity,
      });

      await upsertInventoryStock({
        ownerType: targetOwner.ownerType,
        ownerId: targetOwner.ownerId,
        ownerName: targetOwner.ownerName,
        ownerUsername: targetOwner.ownerUsername,
        ownerRole: targetOwner.ownerRole,
        itemType: entry.itemType,
        itemDoc: entry.itemDoc,
        stockCondition: entry.stockCondition,
        deltaQty: entry.quantity,
        unitPrice: entry.unitPrice,
      });
    }

    const seq = await getNextSequence('billNo');
    const billNo = `BILL-${seq.slice(-6)}`;
    const billing = await Billing.create({
      billNo,
      billDate: billDate || new Date().toISOString().slice(0, 10),
      billedToType: targetOwner.ownerType,
      billedToUserId: targetOwner.ownerId,
      billedToName: targetOwner.ownerName,
      billedToUsername: targetOwner.ownerUsername,
      billedToUserType: targetOwner.ownerRole,
      sourceOwnerId: 'CENTRAL',
      remarks: (remarks || '').trim(),
      createdBy: req.user?.name || req.user?.username || 'Admin',
      items: resolvedItems.map(({ itemDoc, ...rest }) => rest),
      totalAmount,
    });

    res.status(201).json(billing);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// Consume Fresh stock against Complaint (Fresh -> Defective) or mark Transit Damage (Fresh -> Broken)
app.get('/api/inventory/movements', async (req, res) => {
  try {
    const isPrivileged = ['Admin', 'Dispatch', 'Commercial'].includes(req.user?.userType);
    const query = isPrivileged ? {} : { ownerId: req.user.id };
    const list = await StockMovement.find(query, { sort: { createdAt: -1 } });
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/inventory/consume', async (req, res) => {
  try {
    const {
      ownerId: reqOwnerId,
      itemType,
      itemId,
      quantity,
      toCondition, // 'Defective' | 'Broken'
      complaintNo = '',
      reason = '',
      remarks = '',
    } = req.body;

    const qty = Number(quantity);
    if (!['Product', 'SparePart'].includes(itemType) || !itemId) {
      return res.status(400).json({ message: 'Invalid item type or item.' });
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      return res.status(400).json({ message: 'Quantity must be greater than 0.' });
    }
    if (!['Defective', 'Broken'].includes(toCondition)) {
      return res.status(400).json({ message: 'Target condition must be Defective or Broken.' });
    }

    const isPrivileged = ['Admin', 'Dispatch', 'Commercial'].includes(req.user?.userType);
    const ownerId = isPrivileged && reqOwnerId ? reqOwnerId : req.user.id;

    const freshRow = await findInventoryRow(ownerId, itemType, itemId, 'Fresh');
    const available = Number(freshRow?.quantity) || 0;
    if (!freshRow || available < qty) {
      return res.status(400).json({
        message: `Insufficient Fresh stock. Available: ${available}, Requested: ${qty}.`,
      });
    }

    const itemDoc = itemType === 'Product'
      ? await Product.findById(itemId)
      : await SparePart.findById(itemId);
    if (!itemDoc) {
      return res.status(404).json({ message: `${itemType} not found.` });
    }

    await upsertInventoryStock({
      ownerType: freshRow.ownerType || (ownerId === 'CENTRAL' ? 'central' : 'user'),
      ownerId,
      ownerName: freshRow.ownerName || req.user?.name || req.user?.username,
      ownerUsername: freshRow.ownerUsername || '',
      ownerRole: freshRow.ownerRole || '',
      itemType,
      itemDoc,
      stockCondition: 'Fresh',
      deltaQty: -qty,
    });

    const updatedTarget = await upsertInventoryStock({
      ownerType: freshRow.ownerType || (ownerId === 'CENTRAL' ? 'central' : 'user'),
      ownerId,
      ownerName: freshRow.ownerName || req.user?.name || req.user?.username,
      ownerUsername: freshRow.ownerUsername || '',
      ownerRole: freshRow.ownerRole || '',
      itemType,
      itemDoc,
      stockCondition: toCondition,
      deltaQty: qty,
      unitPrice: freshRow.lastUnitPrice || 0,
    });

    const movement = await StockMovement.create({
      ownerId,
      ownerName: freshRow.ownerName || req.user?.name || req.user?.username,
      itemType,
      itemId,
      itemName: freshRow.itemName,
      itemCode: freshRow.itemCode || '',
      fromCondition: 'Fresh',
      toCondition,
      quantity: qty,
      complaintNo: (complaintNo || '').trim(),
      reason: reason || (toCondition === 'Defective' ? 'Consumed against Complaint' : 'Transit Broken'),
      remarks: (remarks || '').trim(),
      createdBy: req.user?.name || req.user?.username || 'System',
    });

    // If complaintNo provided, append a log entry on that complaint
    if (complaintNo && toCondition === 'Defective') {
      const comp = await Complaint.findOne({ complaintNo: complaintNo.trim() });
      if (comp) {
        await Complaint.findOneAndUpdate(
          { _id: comp._id },
          {
            $push: {
              logs: {
                date: new Date().toISOString(),
                user: req.user?.name || req.user?.username || 'System',
                remarks: `${freshRow.itemName} × ${qty} consumed (${remarks || 'Defective return'})`,
                action: 'Spare/Product Consumed (Fresh → Defective)',
              },
            },
          }
        );
      }
    }

    res.status(201).json({ movement, updatedTarget });
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

// ── Admin Page Access Settings Routes ────────────────────────────────────────
function requireAdmin(req, res, next) {
  if (req.user?.userType !== 'Admin') {
    return res.status(403).json({ message: 'Admin privileges required.' });
  }
  next();
}

app.get('/api/settings/page-access', requireAdmin, async (req, res) => {
  try {
    const configs = await PagePermission.find({}, { sort: { updatedAt: -1 } });
    res.json(configs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.put('/api/settings/page-access', requireAdmin, async (req, res) => {
  try {
    const { scope, target, pages } = req.body;
    if (!['role', 'user'].includes(scope) || !target || typeof pages !== 'object') {
      return res.status(400).json({ message: 'Invalid scope, target, or pages payload.' });
    }
    if (scope === 'role' && target === 'Admin') {
      return res.status(400).json({ message: 'Admin always has full access and cannot be restricted.' });
    }
    const existing = await PagePermission.findOne({ scope, target });
    if (existing) {
      const updated = await PagePermission.findByIdAndUpdate(existing._id, {
        pages,
        updatedBy: req.user?.username || 'Admin',
      });
      return res.json(updated);
    }
    const created = await PagePermission.create({
      scope,
      target,
      pages,
      updatedBy: req.user?.username || 'Admin',
    });
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

app.delete('/api/settings/page-access/:scope/:target', requireAdmin, async (req, res) => {
  try {
    const { scope, target } = req.params;
    const existing = await PagePermission.findOne({ scope, target });
    if (existing) {
      await PagePermission.findByIdAndDelete(existing._id);
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ── Admin Home Screen Template Settings Routes ───────────────────────────────
app.get('/api/settings/home-templates', requireAdmin, async (req, res) => {
  try {
    const configs = await HomeTemplate.find({}, { sort: { updatedAt: -1 } });
    res.json(configs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.put('/api/settings/home-templates', requireAdmin, async (req, res) => {
  try {
    const { scope, target, templateId } = req.body;
    if (!['role', 'user'].includes(scope) || !target || !templateId) {
      return res.status(400).json({ message: 'Invalid scope, target, or templateId.' });
    }
    const existing = await HomeTemplate.findOne({ scope, target });
    if (existing) {
      const updated = await HomeTemplate.findByIdAndUpdate(existing._id, {
        templateId,
        updatedBy: req.user?.username || 'Admin',
      });
      return res.json(updated);
    }
    const created = await HomeTemplate.create({
      scope,
      target,
      templateId,
      updatedBy: req.user?.username || 'Admin',
    });
    res.status(201).json(created);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

app.delete('/api/settings/home-templates/:scope/:target', requireAdmin, async (req, res) => {
  try {
    const { scope, target } = req.params;
    const existing = await HomeTemplate.findOne({ scope, target });
    if (existing) {
      await HomeTemplate.findByIdAndDelete(existing._id);
    }
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Serve built Vite frontend in production (Coolify single-container deployment)
const distPath = path.resolve(__dirname, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const httpServer = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT} [db=${dbMode}, redis=${getRedisStatus()}]`);
});

async function shutdown(signal) {
  console.log(`\n${signal} received: closing HTTP server...`);
  httpServer.close(async () => {
    try {
      if (db?.pool && typeof db.pool.end === 'function') {
        await db.pool.end();
      }
    } catch (e) {
      console.error('Error closing DB pool:', e.message);
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Promise Rejection:', reason);
});
