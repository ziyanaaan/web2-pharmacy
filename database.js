// ============================================
//  DATABASE SETUP - SQLite with sql.js
//  Pure JavaScript — no native compilation
// ============================================

const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'pharmalink.db');

let db = null;

async function initDatabase() {
  const SQL = await initSqlJs();

  // Load existing DB file or create new
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
    console.log('📂 Loaded existing database');
  } else {
    db = new SQL.Database();
    console.log('🆕 Created new database');
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON');

  // --- CREATE TABLES ---
  db.run(`
    CREATE TABLE IF NOT EXISTS owners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('Manufacturer','Distributor','Pharmacy','Hospital')),
      contact TEXT,
      address TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS medicines (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      stock INTEGER NOT NULL DEFAULT 0,
      price REAL NOT NULL DEFAULT 0,
      expiry TEXT,
      location TEXT,
      owner_id INTEGER,
      manufacturer TEXT,
      batch_number TEXT,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (owner_id) REFERENCES owners(id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      medicine_id TEXT NOT NULL,
      from_owner_id INTEGER NOT NULL,
      to_owner_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      reason TEXT,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      resolved_at DATETIME,
      FOREIGN KEY (medicine_id) REFERENCES medicines(id),
      FOREIGN KEY (from_owner_id) REFERENCES owners(id),
      FOREIGN KEY (to_owner_id) REFERENCES owners(id)
    )
  `);

  // --- SEED DATA ---
  seedData();
  saveDatabase();

  return db;
}

function seedData() {
  var result = db.exec('SELECT COUNT(*) as count FROM owners');
  var ownerCount = result[0].values[0][0];

  if (ownerCount === 0) {
    db.run("INSERT INTO owners (name, type, contact, address) VALUES ('MedCorp Pharmaceuticals', 'Manufacturer', '+91 98765 43210', '12 Industrial Area, Mumbai')");
    db.run("INSERT INTO owners (name, type, contact, address) VALUES ('PharmaDist India', 'Distributor', '+91 91234 56789', '45 Commerce St, Delhi')");
    db.run("INSERT INTO owners (name, type, contact, address) VALUES ('HealthFirst Pharmacy', 'Pharmacy', '+91 87654 32109', '78 MG Road, Bangalore')");
    db.run("INSERT INTO owners (name, type, contact, address) VALUES ('CureAll Labs', 'Manufacturer', '+91 99887 76655', '23 Biotech Park, Hyderabad')");
    db.run("INSERT INTO owners (name, type, contact, address) VALUES ('MediSupply Chain', 'Distributor', '+91 90909 80808', '56 Logistics Hub, Chennai')");
    db.run("INSERT INTO owners (name, type, contact, address) VALUES ('CityLife Hospital', 'Hospital', '+91 81818 71717', '99 Hospital Road, Pune')");
    console.log('✅ Seeded 6 owners');
  }

  result = db.exec('SELECT COUNT(*) as count FROM medicines');
  var medCount = result[0].values[0][0];

  if (medCount === 0) {
    var meds = [
      ["MED-001", "Amoxicillin 500mg", "Antibiotic", 150, 12.50, "2026-12-01", "Shelf A-1", 3, "MedCorp Pharmaceuticals", "BATCH-2024-A01", "Broad-spectrum antibiotic capsule"],
      ["MED-002", "Paracetamol 500mg", "Painkiller", 500, 5.00, "2027-06-15", "Shelf B-3", 3, "CureAll Labs", "BATCH-2024-P02", "Fever and pain relief tablet"],
      ["MED-003", "Ibuprofen 400mg", "Anti-inflammatory", 45, 8.99, "2026-10-10", "Shelf B-2", 2, "MedCorp Pharmaceuticals", "BATCH-2024-I03", "Non-steroidal anti-inflammatory drug"],
      ["MED-004", "Cetirizine 10mg", "Antihistamine", 200, 3.50, "2027-03-20", "Shelf C-1", 3, "CureAll Labs", "BATCH-2024-C04", "Allergy relief tablet"],
      ["MED-005", "Omeprazole 20mg", "Antacid", 80, 15.00, "2026-08-30", "Shelf A-4", 2, "MedCorp Pharmaceuticals", "BATCH-2024-O05", "Proton pump inhibitor for acid reflux"],
      ["MED-006", "Metformin 500mg", "Antidiabetic", 300, 7.25, "2027-01-15", "Shelf D-2", 1, "MedCorp Pharmaceuticals", "BATCH-2024-M06", "Type 2 diabetes management"],
      ["MED-007", "Azithromycin 250mg", "Antibiotic", 20, 22.00, "2026-05-01", "Shelf A-2", 3, "CureAll Labs", "BATCH-2024-Z07", "Macrolide antibiotic for infections"],
      ["MED-008", "Vitamin D3 1000IU", "Supplement", 400, 6.00, "2028-12-31", "Shelf E-1", 3, "CureAll Labs", "BATCH-2024-V08", "Vitamin D supplement softgel"]
    ];

    var stmt = db.prepare("INSERT INTO medicines (id, name, category, stock, price, expiry, location, owner_id, manufacturer, batch_number, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    for (var i = 0; i < meds.length; i++) {
      stmt.run(meds[i]);
    }
    stmt.free();
    console.log('✅ Seeded 8 medicines');
  }

  result = db.exec('SELECT COUNT(*) as count FROM transfers');
  var transferCount = result[0].values[0][0];

  if (transferCount === 0) {
    db.run("INSERT INTO transfers (medicine_id, from_owner_id, to_owner_id, quantity, reason, status, created_at, resolved_at) VALUES ('MED-001', 1, 2, 200, 'Quarterly distribution batch', 'approved', '2026-03-15 10:30:00', '2026-03-15 14:00:00')");
    db.run("INSERT INTO transfers (medicine_id, from_owner_id, to_owner_id, quantity, reason, status, created_at, resolved_at) VALUES ('MED-001', 2, 3, 150, 'Pharmacy restocking order', 'approved', '2026-03-20 09:00:00', '2026-03-20 11:30:00')");
    db.run("INSERT INTO transfers (medicine_id, from_owner_id, to_owner_id, quantity, reason, status, created_at, resolved_at) VALUES ('MED-006', 1, 5, 100, 'New distributor onboarding', 'pending', '2026-04-01 08:00:00', NULL)");
    db.run("INSERT INTO transfers (medicine_id, from_owner_id, to_owner_id, quantity, reason, status, created_at, resolved_at) VALUES ('MED-003', 1, 2, 50, 'Emergency supply request', 'rejected', '2026-03-28 16:00:00', '2026-03-29 09:00:00')");
    console.log('✅ Seeded 4 transfers');
  }
}

function saveDatabase() {
  var data = db.export();
  var buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

// Helper: run a query and return array of objects
function queryAll(sql, params) {
  var stmt = db.prepare(sql);
  if (params) stmt.bind(params);
  var results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// Helper: run a query and return first row as object
function queryOne(sql, params) {
  var rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

// Helper: run a statement (INSERT/UPDATE/DELETE) and save
function runSql(sql, params) {
  if (params) {
    db.run(sql, params);
  } else {
    db.run(sql);
  }
  saveDatabase();
}

module.exports = { initDatabase, queryAll, queryOne, runSql, saveDatabase };
