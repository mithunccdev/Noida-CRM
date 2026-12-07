import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

/**
 * Simple persistent local JSON-file database.
 * Stores all collections in server/data/db.json with atomic writes
 * and Mongoose-like collection helpers (_id, timestamps, unique checks).
 */
class LocalDB {
  constructor(dbFile = DB_FILE) {
    this.dbFile = dbFile;
    this.collections = {};
    this._writeQueue = Promise.resolve();
    this._load();
  }

  _load() {
    fs.mkdirSync(path.dirname(this.dbFile), { recursive: true });
    if (fs.existsSync(this.dbFile)) {
      const raw = fs.readFileSync(this.dbFile, 'utf8').trim();
      this.collections = raw ? JSON.parse(raw) : {};
    } else {
      this.collections = {};
      this._saveSync();
    }
  }

  _saveSync() {
    const data = JSON.stringify(this.collections, null, 2);
    const tmpFile = `${this.dbFile}.tmp`;
    try {
      fs.writeFileSync(tmpFile, data, 'utf8');
      fs.renameSync(tmpFile, this.dbFile);
    } catch (err) {
      if (err && (err.code === 'EPERM' || err.code === 'EBUSY')) {
        fs.writeFileSync(this.dbFile, data, 'utf8');
        try { fs.unlinkSync(tmpFile); } catch {}
      } else {
        throw err;
      }
    }
  }

  _persist() {
    this._writeQueue = this._writeQueue.then(() => this._saveSync());
    return this._writeQueue;
  }

  _ensureCollection(name) {
    if (!Array.isArray(this.collections[name])) {
      this.collections[name] = [];
    }
    return this.collections[name];
  }

  collection(name, options = {}) {
    this._ensureCollection(name);
    return new LocalCollection(this, name, options);
  }
}

class LocalCollection {
  constructor(db, name, options = {}) {
    this.db = db;
    this.name = name;
    this.defaults = options.defaults || {};
    this.uniqueFields = options.uniqueFields || [];
    this.compositeUnique = options.compositeUnique || [];
    this.requiredFields = options.requiredFields || [];
    this.beforeCreate = options.beforeCreate || null;
  }

  _rows() {
    return this.db._ensureCollection(this.name);
  }

  _matches(doc, query = {}) {
    return Object.entries(query).every(([key, val]) => doc[key] === val);
  }

  _clone(doc) {
    return doc ? JSON.parse(JSON.stringify(doc)) : null;
  }

  _stripFields(doc, exclude = []) {
    if (!doc || exclude.length === 0) return doc;
    const copy = { ...doc };
    for (const field of exclude) {
      delete copy[field];
    }
    return copy;
  }

  _sortRows(rows, sortSpec = {}) {
    const entries = Object.entries(sortSpec);
    if (entries.length === 0) return rows;
    return [...rows].sort((a, b) => {
      for (const [field, dir] of entries) {
        const av = a[field] ?? '';
        const bv = b[field] ?? '';
        if (av < bv) return dir < 0 ? 1 : -1;
        if (av > bv) return dir < 0 ? -1 : 1;
      }
      return 0;
    });
  }

  _validateRequired(doc) {
    for (const field of this.requiredFields) {
      if (doc[field] === undefined || doc[field] === null || doc[field] === '') {
        throw new Error(`Path \`${field}\` is required.`);
      }
    }
  }

  _normVal(v) {
    return typeof v === 'string' ? v.trim().toLowerCase() : v;
  }

  _validateUnique(doc, excludeId = null) {
    const rows = this._rows();
    for (const field of this.uniqueFields) {
      if (doc[field] === undefined || doc[field] === null || doc[field] === '') continue;
      const targetNorm = this._normVal(doc[field]);
      const conflict = rows.find((r) => r._id !== excludeId && this._normVal(r[field]) === targetNorm);
      if (conflict) {
        throw new Error(`Duplicate value for unique field \`${field}\`: ${doc[field]}`);
      }
    }
    for (const tuple of this.compositeUnique) {
      const hasAll = tuple.every(f => doc[f] !== undefined && doc[f] !== null && doc[f] !== '');
      if (!hasAll) continue;
      const conflict = rows.find((r) =>
        r._id !== excludeId && tuple.every(f => this._normVal(r[f]) === this._normVal(doc[f]))
      );
      if (conflict) {
        throw new Error(`Duplicate record for (${tuple.join(', ')})`);
      }
    }
  }

  async find(query = {}, options = {}) {
    let rows = this._rows().filter((doc) => this._matches(doc, query)).map((d) => this._clone(d));
    if (options.sort) {
      rows = this._sortRows(rows, options.sort);
    }
    if (options.exclude) {
      rows = rows.map((d) => this._stripFields(d, options.exclude));
    }
    return rows;
  }

  async findOne(query = {}, options = {}) {
    const found = this._rows().find((doc) => this._matches(doc, query));
    if (!found) return null;
    const copy = this._clone(found);
    return options.exclude ? this._stripFields(copy, options.exclude) : copy;
  }

  async findById(id, options = {}) {
    return this.findOne({ _id: id }, options);
  }

  async exists(query = {}) {
    return this._rows().some((doc) => this._matches(doc, query));
  }

  async create(data) {
    const now = new Date().toISOString();
    let doc = {
      ...this.defaults,
      ...this._clone(data),
      _id: data._id || crypto.randomBytes(12).toString('hex'),
      createdAt: data.createdAt || now,
      updatedAt: now,
    };
    if (this.beforeCreate) {
      doc = await this.beforeCreate(doc);
    }
    this._validateRequired(doc);
    this._validateUnique(doc);
    this._rows().push(doc);
    await this.db._persist();
    return this._clone(doc);
  }

  async insertMany(items) {
    if (!Array.isArray(items)) throw new Error('Data must be an array');
    const created = [];
    for (const item of items) {
      created.push(await this.create(item));
    }
    return created;
  }

  async findByIdAndUpdate(id, update = {}, options = {}) {
    return this.findOneAndUpdate({ _id: id }, update, options);
  }

  async findOneAndUpdate(query, update = {}, options = {}) {
    const rows = this._rows();
    const idx = rows.findIndex((doc) => this._matches(doc, query));
    const now = new Date().toISOString();

    if (idx === -1) {
      if (!options.upsert) return null;
      const base = { ...query };
      const next = this._applyUpdate(base, update, now, true);
      next._id = next._id || crypto.randomBytes(12).toString('hex');
      next.createdAt = next.createdAt || now;
      this._validateUnique(next);
      rows.push(next);
      await this.db._persist();
      const copy = this._clone(next);
      return options.exclude ? this._stripFields(copy, options.exclude) : copy;
    }

    const updated = this._applyUpdate(this._clone(rows[idx]), update, now, false);
    this._validateUnique(updated, updated._id);
    rows[idx] = updated;
    await this.db._persist();
    const copy = this._clone(updated);
    return options.exclude ? this._stripFields(copy, options.exclude) : copy;
  }

  _applyUpdate(target, update, now) {
    const hasOperators =
      update.$set || update.$inc || update.$push;

    if (!hasOperators) {
      const next = { ...target, ...this._clone(update) };
      next._id = target._id;
      next.createdAt = target.createdAt;
      next.updatedAt = now;
      return next;
    }

    const next = this._clone(target);
    if (update.$set) {
      Object.assign(next, this._clone(update.$set));
    }
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        next[k] = (Number(next[k]) || 0) + v;
      }
    }
    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        if (!Array.isArray(next[k])) next[k] = [];
        next[k].push(this._clone(v));
      }
    }
    next._id = target._id;
    next.createdAt = target.createdAt;
    next.updatedAt = now;
    return next;
  }

  async findByIdAndDelete(id) {
    const rows = this._rows();
    const idx = rows.findIndex((doc) => doc._id === id);
    if (idx === -1) return null;
    const [removed] = rows.splice(idx, 1);
    await this.db._persist();
    return this._clone(removed);
  }
}

export const localDb = new LocalDB();
export default localDb;
