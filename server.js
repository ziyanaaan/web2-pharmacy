// ============================================
//  PHARMALINK - Express REST API Server
// ============================================

const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase, queryAll, queryOne, runSql } = require('./database');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname))); // serve index.html, style.css, app.js

// ========================
//  DASHBOARD
// ========================

app.get('/api/dashboard', (req, res) => {
  try {
    const totalMedicines = queryOne('SELECT COUNT(*) as count FROM medicines').count;
    const lowStock = queryOne('SELECT COUNT(*) as count FROM medicines WHERE stock < 50 AND stock > 0').count;
    const outOfStock = queryOne('SELECT COUNT(*) as count FROM medicines WHERE stock = 0').count;
    const totalValue = queryOne('SELECT COALESCE(SUM(stock * price), 0) as total FROM medicines').total;
    const totalOwners = queryOne('SELECT COUNT(*) as count FROM owners').count;
    const pendingTransfers = queryOne("SELECT COUNT(*) as count FROM transfers WHERE status = 'pending'").count;

    const recentMedicines = queryAll(`
      SELECT m.*, o.name as owner_name, o.type as owner_type
      FROM medicines m
      LEFT JOIN owners o ON m.owner_id = o.id
      ORDER BY m.created_at DESC LIMIT 5
    `);

    const recentTransfers = queryAll(`
      SELECT t.*, m.name as medicine_name,
        fo.name as from_owner_name, fo.type as from_owner_type,
        tow.name as to_owner_name, tow.type as to_owner_type
      FROM transfers t
      JOIN medicines m ON t.medicine_id = m.id
      JOIN owners fo ON t.from_owner_id = fo.id
      JOIN owners tow ON t.to_owner_id = tow.id
      ORDER BY t.created_at DESC LIMIT 5
    `);

    res.json({
      totalMedicines, lowStock, outOfStock, totalValue,
      totalOwners, pendingTransfers,
      recentMedicines, recentTransfers
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
//  MEDICINES CRUD
// ========================

app.get('/api/medicines', (req, res) => {
  try {
    const medicines = queryAll(`
      SELECT m.*, o.name as owner_name, o.type as owner_type
      FROM medicines m
      LEFT JOIN owners o ON m.owner_id = o.id
      ORDER BY m.created_at DESC
    `);
    res.json(medicines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/medicines/:id', (req, res) => {
  try {
    const med = queryOne(`
      SELECT m.*, o.name as owner_name, o.type as owner_type
      FROM medicines m
      LEFT JOIN owners o ON m.owner_id = o.id
      WHERE m.id = ?
    `, [req.params.id]);

    if (!med) return res.status(404).json({ error: 'Medicine not found' });
    res.json(med);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/medicines', (req, res) => {
  try {
    const { id, name, category, stock, price, expiry, location, owner_id, manufacturer, batch_number, description } = req.body;
    const medId = id || 'MED-' + String(Date.now()).slice(-6);

    runSql(`
      INSERT INTO medicines (id, name, category, stock, price, expiry, location, owner_id, manufacturer, batch_number, description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [medId, name, category, stock || 0, price || 0, expiry || null, location || null, owner_id || null, manufacturer || null, batch_number || null, description || null]);

    const newMed = queryOne('SELECT * FROM medicines WHERE id = ?', [medId]);
    res.status(201).json(newMed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/medicines/:id', (req, res) => {
  try {
    const { name, category, stock, price, expiry, location, owner_id, manufacturer, batch_number, description } = req.body;
    const existing = queryOne('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Medicine not found' });

    runSql(`
      UPDATE medicines SET name=?, category=?, stock=?, price=?, expiry=?, location=?, owner_id=?, manufacturer=?, batch_number=?, description=?
      WHERE id=?
    `, [
      name || existing.name, category || existing.category, stock ?? existing.stock,
      price ?? existing.price, expiry || existing.expiry, location || existing.location,
      owner_id ?? existing.owner_id, manufacturer || existing.manufacturer,
      batch_number || existing.batch_number, description || existing.description,
      req.params.id
    ]);

    const updated = queryOne('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/medicines/:id', (req, res) => {
  try {
    const existing = queryOne('SELECT * FROM medicines WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Medicine not found' });

    // Delete related transfers first to avoid FK issues
    runSql('DELETE FROM transfers WHERE medicine_id = ?', [req.params.id]);
    runSql('DELETE FROM medicines WHERE id = ?', [req.params.id]);
    res.json({ message: 'Medicine deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
//  OWNERS CRUD
// ========================

app.get('/api/owners', (req, res) => {
  try {
    const owners = queryAll('SELECT * FROM owners ORDER BY type, name');
    res.json(owners);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/owners', (req, res) => {
  try {
    const { name, type, contact, address } = req.body;
    runSql('INSERT INTO owners (name, type, contact, address) VALUES (?, ?, ?, ?)', [name, type, contact, address]);

    // Get the last inserted id
    const newOwner = queryOne('SELECT * FROM owners ORDER BY id DESC LIMIT 1');
    res.status(201).json(newOwner);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
//  TRANSFERS
// ========================

app.get('/api/transfers', (req, res) => {
  try {
    const transfers = queryAll(`
      SELECT t.*, m.name as medicine_name,
        fo.name as from_owner_name, fo.type as from_owner_type,
        tow.name as to_owner_name, tow.type as to_owner_type
      FROM transfers t
      JOIN medicines m ON t.medicine_id = m.id
      JOIN owners fo ON t.from_owner_id = fo.id
      JOIN owners tow ON t.to_owner_id = tow.id
      ORDER BY t.created_at DESC
    `);
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transfers', (req, res) => {
  try {
    const { medicine_id, from_owner_id, to_owner_id, quantity, reason } = req.body;

    const med = queryOne('SELECT * FROM medicines WHERE id = ?', [medicine_id]);
    if (!med) return res.status(404).json({ error: 'Medicine not found' });

    const fromOwner = queryOne('SELECT * FROM owners WHERE id = ?', [from_owner_id]);
    const toOwner = queryOne('SELECT * FROM owners WHERE id = ?', [to_owner_id]);
    if (!fromOwner || !toOwner) return res.status(404).json({ error: 'Owner not found' });

    if (from_owner_id === to_owner_id) return res.status(400).json({ error: 'Cannot transfer to the same owner' });
    if (quantity <= 0) return res.status(400).json({ error: 'Quantity must be positive' });
    if (quantity > med.stock) return res.status(400).json({ error: 'Insufficient stock. Available: ' + med.stock });

    runSql(
      'INSERT INTO transfers (medicine_id, from_owner_id, to_owner_id, quantity, reason) VALUES (?, ?, ?, ?, ?)',
      [medicine_id, from_owner_id, to_owner_id, quantity, reason || null]
    );

    const newTransfer = queryOne(`
      SELECT t.*, m.name as medicine_name,
        fo.name as from_owner_name, tow.name as to_owner_name
      FROM transfers t
      JOIN medicines m ON t.medicine_id = m.id
      JOIN owners fo ON t.from_owner_id = fo.id
      JOIN owners tow ON t.to_owner_id = tow.id
      ORDER BY t.id DESC LIMIT 1
    `);

    res.status(201).json(newTransfer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/transfers/:id/approve', (req, res) => {
  try {
    const transfer = queryOne('SELECT * FROM transfers WHERE id = ?', [Number(req.params.id)]);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'pending') return res.status(400).json({ error: 'Transfer is already ' + transfer.status });

    const med = queryOne('SELECT * FROM medicines WHERE id = ?', [transfer.medicine_id]);
    if (med.stock < transfer.quantity) {
      return res.status(400).json({ error: 'Insufficient stock to approve. Available: ' + med.stock });
    }

    // Update transfer status
    runSql("UPDATE transfers SET status = 'approved', resolved_at = datetime('now') WHERE id = ?", [Number(req.params.id)]);
    // Update medicine: reduce stock, change owner
    runSql('UPDATE medicines SET stock = stock - ?, owner_id = ? WHERE id = ?', [transfer.quantity, transfer.to_owner_id, transfer.medicine_id]);

    res.json({ message: 'Transfer approved successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/transfers/:id/reject', (req, res) => {
  try {
    const transfer = queryOne('SELECT * FROM transfers WHERE id = ?', [Number(req.params.id)]);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'pending') return res.status(400).json({ error: 'Transfer is already ' + transfer.status });

    runSql("UPDATE transfers SET status = 'rejected', resolved_at = datetime('now') WHERE id = ?", [Number(req.params.id)]);

    res.json({ message: 'Transfer rejected' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
//  SEARCH
// ========================

app.get('/api/search', (req, res) => {
  try {
    const q = req.query.q || '';
    if (!q.trim()) return res.json([]);

    const pattern = '%' + q + '%';
    const medicines = queryAll(`
      SELECT m.*, o.name as owner_name, o.type as owner_type
      FROM medicines m
      LEFT JOIN owners o ON m.owner_id = o.id
      WHERE m.name LIKE ? OR m.id LIKE ? OR m.category LIKE ? OR m.manufacturer LIKE ?
      ORDER BY m.name
    `, [pattern, pattern, pattern, pattern]);

    res.json(medicines);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ========================
//  FALLBACK
// ========================

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ========================
//  START SERVER (async)
// ========================

async function start() {
  await initDatabase();

  app.listen(PORT, () => {
    console.log(`\n🚀 PharmaLink server running at http://localhost:${PORT}\n`);
  });
}

start().catch(err => {
  console.error('❌ Failed to start server:', err);
});
