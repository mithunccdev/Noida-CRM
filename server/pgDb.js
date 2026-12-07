import pg from 'pg';
import crypto from 'node:crypto';

const { Pool } = pg;

/**
 * PostgreSQL-backed collection adapter matching the LocalDB interface.
 * Uses a JSONB table (crm_records) with GIN indexing and connection pooling
 * so multiple Coolify replicas can handle 100+ concurrent logins/writes safely.
 */
export class PgDB {
  constructor(connectionString) {
    this.pool = new Pool({
      connectionString,
      max: Number(process.env.PG_POOL_MAX) || 25,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
      ssl: process.env.PG_SSL === 'true' ? { rejectUnauthorized: false } : false,
    });
    this._readyPromise = null;
  }

  async init() {
    if (!this._readyPromise) {
      this._readyPromise = (async () => {
        await this.pool.query(`
          CREATE TABLE IF NOT EXISTS crm_records (
            collection TEXT NOT NULL,
            _id TEXT NOT NULL,
            data JSONB NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            PRIMARY KEY (collection, _id)
          );
          CREATE INDEX IF NOT EXISTS idx_crm_records_col ON crm_records (collection);
          CREATE INDEX IF NOT EXISTS idx_crm_records_data_gin ON crm_records USING GIN (data);
          CREATE INDEX IF NOT EXISTS idx_crm_records_updated ON crm_records (collection, updated_at DESC);
          CREATE INDEX IF NOT EXISTS idx_crm_records_username ON crm_records (collection, (LOWER(data->>'username')));
          CREATE INDEX IF NOT EXISTS idx_crm_records_phone ON crm_records (collection, (data->>'registeredNumber'));
          CREATE INDEX IF NOT EXISTS idx_crm_records_complaint ON crm_records (collection, (data->>'complaintNo'));
          CREATE INDEX IF NOT EXISTS idx_crm_records_owner ON crm_records (collection, (data->>'ownerId'));
          CREATE INDEX IF NOT EXISTS idx_crm_records_state ON crm_records (collection, (LOWER(data->>'state')));
          CREATE INDEX IF NOT EXISTS idx_crm_records_name ON crm_records (collection, (LOWER(data->>'name')));
        `);
      })();
    }
    return this._readyPromise;
  }

  collection(name, options = {}) {
    return new PgCollection(this, name, options);
  }
}

class PgCollection {
  constructor(db, name, options = {}) {
    this.db = db;
    this.name = name;
    this.defaults = options.defaults || {};
    this.uniqueFields = options.uniqueFields || [];
    this.compositeUnique = options.compositeUnique || [];
    this.requiredFields = options.requiredFields || [];
    this.beforeCreate = options.beforeCreate || null;
  }

  _stripFields(doc, exclude = []) {
    if (!doc || exclude.length === 0) return doc;
    const copy = { ...doc };
    for (const field of exclude) {
      delete copy[field];
    }
    return copy;
  }

  _buildWhere(query = {}, startIdx = 2) {
    const clauses = ['collection = $1'];
    const params = [this.name];
    let idx = startIdx;

    for (const [key, val] of Object.entries(query)) {
      if (key === '_id') {
        clauses.push(`_id = $${idx++}`);
        params.push(String(val));
      } else {
        clauses.push(`data @> $${idx++}::jsonb`);
        params.push(JSON.stringify({ [key]: val }));
      }
    }
    return { whereSql: clauses.join(' AND '), params };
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

  async _validateUnique(client, doc, excludeId = null) {
    for (const field of this.uniqueFields) {
      if (doc[field] === undefined || doc[field] === null || doc[field] === '') continue;
      const val = doc[field];
      const res = typeof val === 'string'
        ? await client.query(
            `SELECT _id FROM crm_records WHERE collection = $1 AND LOWER(data->>$2) = LOWER($3) LIMIT 2`,
            [this.name, field, val.trim()]
          )
        : await client.query(
            `SELECT _id FROM crm_records WHERE collection = $1 AND data @> $2::jsonb LIMIT 2`,
            [this.name, JSON.stringify({ [field]: val })]
          );
      const conflict = res.rows.find(r => r._id !== excludeId);
      if (conflict) {
        throw new Error(`Duplicate value for unique field \`${field}\`: ${doc[field]}`);
      }
    }
    for (const tuple of this.compositeUnique) {
      const hasAll = tuple.every(f => doc[f] !== undefined && doc[f] !== null && doc[f] !== '');
      if (!hasAll) continue;
      const clauses = ['collection = $1'];
      const params = [this.name];
      let idx = 2;
      for (const f of tuple) {
        clauses.push(`LOWER(data->>$${idx++}) = LOWER($${idx++})`);
        params.push(f, String(doc[f]).trim());
      }
      const res = await client.query(
        `SELECT _id FROM crm_records WHERE ${clauses.join(' AND ')} LIMIT 2`,
        params
      );
      const conflict = res.rows.find(r => r._id !== excludeId);
      if (conflict) {
        throw new Error(`Duplicate record for (${tuple.join(', ')})`);
      }
    }
  }

  async find(query = {}, options = {}) {
    await this.db.init();
    const { whereSql, params } = this._buildWhere(query);
    const res = await this.db.pool.query(
      `SELECT data FROM crm_records WHERE ${whereSql} ORDER BY updated_at DESC`,
      params
    );
    let rows = res.rows.map(r => r.data);
    if (options.sort) {
      rows = this._sortRows(rows, options.sort);
    }
    if (options.exclude) {
      rows = rows.map(d => this._stripFields(d, options.exclude));
    }
    return rows;
  }

  async findOne(query = {}, options = {}) {
    await this.db.init();
    const { whereSql, params } = this._buildWhere(query);
    const res = await this.db.pool.query(
      `SELECT data FROM crm_records WHERE ${whereSql} LIMIT 1`,
      params
    );
    if (res.rows.length === 0) return null;
    const doc = res.rows[0].data;
    return options.exclude ? this._stripFields(doc, options.exclude) : doc;
  }

  async findById(id, options = {}) {
    return this.findOne({ _id: id }, options);
  }

  async exists(query = {}) {
    const found = await this.findOne(query);
    return !!found;
  }

  async create(data) {
    await this.db.init();
    const now = new Date().toISOString();
    let doc = {
      ...this.defaults,
      ...JSON.parse(JSON.stringify(data)),
      _id: data._id || crypto.randomBytes(12).toString('hex'),
      createdAt: data.createdAt || now,
      updatedAt: now,
    };
    if (this.beforeCreate) {
      doc = await this.beforeCreate(doc);
    }
    this._validateRequired(doc);

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      await this._validateUnique(client, doc);
      await client.query(
        `INSERT INTO crm_records (collection, _id, data, created_at, updated_at)
         VALUES ($1, $2, $3::jsonb, $4::timestamptz, $5::timestamptz)`,
        [this.name, doc._id, JSON.stringify(doc), doc.createdAt, doc.updatedAt]
      );
      await client.query('COMMIT');
      return doc;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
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

  _applyUpdate(target, update, now) {
    const hasOperators = update.$set || update.$inc || update.$push;
    if (!hasOperators) {
      const next = { ...target, ...JSON.parse(JSON.stringify(update)) };
      next._id = target._id;
      next.createdAt = target.createdAt;
      next.updatedAt = now;
      return next;
    }

    const next = JSON.parse(JSON.stringify(target));
    if (update.$set) Object.assign(next, JSON.parse(JSON.stringify(update.$set)));
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        next[k] = (Number(next[k]) || 0) + v;
      }
    }
    if (update.$push) {
      for (const [k, v] of Object.entries(update.$push)) {
        if (!Array.isArray(next[k])) next[k] = [];
        next[k].push(JSON.parse(JSON.stringify(v)));
      }
    }
    next._id = target._id;
    next.createdAt = target.createdAt;
    next.updatedAt = now;
    return next;
  }

  async findOneAndUpdate(query, update = {}, options = {}) {
    await this.db.init();
    const { whereSql, params } = this._buildWhere(query);
    const now = new Date().toISOString();
    const client = await this.db.pool.connect();

    try {
      await client.query('BEGIN');
      const existingRes = await client.query(
        `SELECT _id, data FROM crm_records WHERE ${whereSql} LIMIT 1 FOR UPDATE`,
        params
      );

      if (existingRes.rows.length === 0) {
        if (!options.upsert) {
          await client.query('ROLLBACK');
          return null;
        }
        const base = { ...this.defaults, ...query };
        const next = this._applyUpdate(base, update, now);
        next._id = next._id || crypto.randomBytes(12).toString('hex');
        next.createdAt = next.createdAt || now;
        await this._validateUnique(client, next);
        await client.query(
          `INSERT INTO crm_records (collection, _id, data, created_at, updated_at)
           VALUES ($1, $2, $3::jsonb, $4::timestamptz, $5::timestamptz)`,
          [this.name, next._id, JSON.stringify(next), next.createdAt, next.updatedAt]
        );
        await client.query('COMMIT');
        return options.exclude ? this._stripFields(next, options.exclude) : next;
      }

      const row = existingRes.rows[0];
      const updated = this._applyUpdate(row.data, update, now);
      await this._validateUnique(client, updated, updated._id);
      await client.query(
        `UPDATE crm_records SET data = $3::jsonb, updated_at = $4::timestamptz
         WHERE collection = $1 AND _id = $2`,
        [this.name, row._id, JSON.stringify(updated), updated.updatedAt]
      );
      await client.query('COMMIT');
      return options.exclude ? this._stripFields(updated, options.exclude) : updated;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async findByIdAndDelete(id) {
    await this.db.init();
    const res = await this.db.pool.query(
      `DELETE FROM crm_records WHERE collection = $1 AND _id = $2 RETURNING data`,
      [this.name, String(id)]
    );
    return res.rows[0]?.data || null;
  }
}
