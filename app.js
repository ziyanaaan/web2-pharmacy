// ============================================
//  PHARMALINK - Supply Chain Management App
//  API-driven frontend
// ============================================

const API = '';  // same origin

// ========================
//  UTILITIES
// ========================

function toast(message, type = 'success') {
  var container = document.getElementById('toast-container');
  var el = document.createElement('div');
  el.className = 'toast toast-' + type;
  el.textContent = message;
  container.appendChild(el);
  setTimeout(function () { el.remove(); }, 3100);
}

function showModal(html) {
  document.getElementById('modal-box').innerHTML = html;
  document.getElementById('modal-overlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.add('hidden');
}

// Close modal when clicking overlay
document.getElementById('modal-overlay').addEventListener('click', function (e) {
  if (e.target === this) closeModal();
});

// Live clock
function updateClock() {
  var now = new Date();
  var h = now.getHours();
  var m = String(now.getMinutes()).padStart(2, '0');
  var ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  var dateStr = now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  document.getElementById('live-clock').textContent = dateStr + '  •  ' + h + ':' + m + ' ' + ampm;
}
updateClock();
setInterval(updateClock, 30000);

// Format currency
function formatCurrency(val) {
  return '₹' + Number(val).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Owner type to emoji
function ownerIcon(type) {
  var icons = { Manufacturer: '🏭', Distributor: '🚚', Pharmacy: '💊', Hospital: '🏥' };
  return icons[type] || '📦';
}

// Owner type badge class
function ownerClass(type) {
  return (type || '').toLowerCase();
}

// Status badge
function statusBadge(status) {
  return '<span class="badge badge-' + status + '">' + status.charAt(0).toUpperCase() + status.slice(1) + '</span>';
}

// Stock badge
function stockBadge(stock) {
  if (stock === 0) return '<span class="badge badge-out-of-stock">Out of Stock</span>';
  if (stock < 50) return '<span class="badge badge-low-stock">Low Stock</span>';
  return '<span class="badge badge-in-stock">In Stock</span>';
}

// ========================
//  PAGE NAVIGATION
// ========================

function showPage(pageName) {
  var title = document.getElementById('page-title');
  var content = document.getElementById('page-content');

  // Fade animation
  content.style.animation = 'none';
  content.offsetHeight; // trigger reflow
  content.style.animation = 'fadeIn 0.3s ease';

  var titles = {
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    add: 'Add Medicine',
    transfer: 'Transfer Ownership',
    history: 'Transfer History',
    search: 'Search'
  };

  title.textContent = titles[pageName] || 'Dashboard';

  // Route to the page
  if (pageName === 'dashboard') showDashboard();
  else if (pageName === 'inventory') showInventory();
  else if (pageName === 'add') showAddForm();
  else if (pageName === 'transfer') showTransferForm();
  else if (pageName === 'history') showTransferHistory();
  else if (pageName === 'search') showSearch();

  // Highlight active nav
  var buttons = document.querySelectorAll('.nav-btn');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].classList.remove('active');
  }
  var activeBtn = document.getElementById('nav-' + pageName);
  if (activeBtn) activeBtn.classList.add('active');
}

// ========================
//  DASHBOARD
// ========================

function showDashboard() {
  var content = document.getElementById('page-content');
  content.innerHTML = '<div class="empty-state"><span class="empty-icon">⏳</span><p>Loading dashboard...</p></div>';

  fetch(API + '/api/dashboard')
    .then(function (res) { return res.json(); })
    .then(function (data) {
      var html = '';

      // Stats cards
      html += '<div class="stats-row">';
      html += '  <div class="stat-card">';
      html += '    <span class="stat-icon">💊</span>';
      html += '    <div class="number">' + data.totalMedicines + '</div>';
      html += '    <div class="label">Total Medicines</div>';
      html += '  </div>';
      html += '  <div class="stat-card warning">';
      html += '    <span class="stat-icon">⚠️</span>';
      html += '    <div class="number">' + data.lowStock + '</div>';
      html += '    <div class="label">Low Stock</div>';
      html += '  </div>';
      html += '  <div class="stat-card">';
      html += '    <span class="stat-icon">💰</span>';
      html += '    <div class="number">' + formatCurrency(data.totalValue) + '</div>';
      html += '    <div class="label">Inventory Value</div>';
      html += '  </div>';
      html += '  <div class="stat-card info">';
      html += '    <span class="stat-icon">🔄</span>';
      html += '    <div class="number">' + data.pendingTransfers + '</div>';
      html += '    <div class="label">Pending Transfers</div>';
      html += '  </div>';
      html += '  <div class="stat-card">';
      html += '    <span class="stat-icon">🏢</span>';
      html += '    <div class="number">' + data.totalOwners + '</div>';
      html += '    <div class="label">Partners</div>';
      html += '  </div>';
      html += '</div>';

      // Two column grid
      html += '<div class="grid-2">';

      // Recent medicines
      html += '<div>';
      html += '  <div class="section-header">';
      html += '    <h3>Recent Medicines</h3>';
      html += '    <span class="badge-count">' + data.recentMedicines.length + ' items</span>';
      html += '  </div>';
      html += '  <div class="table-wrapper">';
      html += '    <table>';
      html += '      <thead><tr><th>Name</th><th>Stock</th><th>Owner</th></tr></thead>';
      html += '      <tbody>';
      for (var i = 0; i < data.recentMedicines.length; i++) {
        var m = data.recentMedicines[i];
        html += '<tr>';
        html += '  <td><strong>' + m.name + '</strong><br><span style="font-size:11px;color:var(--text-muted)">' + m.id + '</span></td>';
        html += '  <td>' + m.stock + ' units ' + stockBadge(m.stock) + '</td>';
        html += '  <td><span class="owner-tag ' + ownerClass(m.owner_type) + '">' + ownerIcon(m.owner_type) + ' ' + (m.owner_name || 'N/A') + '</span></td>';
        html += '</tr>';
      }
      html += '      </tbody>';
      html += '    </table>';
      html += '  </div>';
      html += '</div>';

      // Recent transfers
      html += '<div>';
      html += '  <div class="section-header">';
      html += '    <h3>Recent Transfers</h3>';
      html += '    <span class="badge-count">' + data.recentTransfers.length + ' records</span>';
      html += '  </div>';
      html += '  <div class="table-wrapper">';
      html += '    <table>';
      html += '      <thead><tr><th>Medicine</th><th>Flow</th><th>Status</th></tr></thead>';
      html += '      <tbody>';
      for (var i = 0; i < data.recentTransfers.length; i++) {
        var t = data.recentTransfers[i];
        html += '<tr>';
        html += '  <td><strong>' + t.medicine_name + '</strong><br><span style="font-size:11px;color:var(--text-muted)">' + t.quantity + ' units</span></td>';
        html += '  <td><div class="transfer-flow">';
        html += '    <span class="entity">' + ownerIcon(t.from_owner_type) + ' ' + t.from_owner_name.split(' ')[0] + '</span>';
        html += '    <span class="arrow">→</span>';
        html += '    <span class="entity">' + ownerIcon(t.to_owner_type) + ' ' + t.to_owner_name.split(' ')[0] + '</span>';
        html += '  </div></td>';
        html += '  <td>' + statusBadge(t.status) + '</td>';
        html += '</tr>';
      }
      if (data.recentTransfers.length === 0) {
        html += '<tr><td colspan="3" style="text-align:center;color:var(--text-muted);padding:30px">No transfers yet</td></tr>';
      }
      html += '      </tbody>';
      html += '    </table>';
      html += '  </div>';
      html += '</div>';

      html += '</div>'; // end grid

      content.innerHTML = html;
    })
    .catch(function (err) {
      content.innerHTML = '<div class="empty-state"><span class="empty-icon">❌</span><p>Failed to load dashboard</p><p style="font-size:12px">' + err.message + '</p></div>';
    });
}

// ========================
//  INVENTORY
// ========================

function showInventory() {
  var content = document.getElementById('page-content');
  content.innerHTML = '<div class="empty-state"><span class="empty-icon">⏳</span><p>Loading inventory...</p></div>';

  fetch(API + '/api/medicines')
    .then(function (res) { return res.json(); })
    .then(function (medicines) {
      if (medicines.length === 0) {
        content.innerHTML = '<div class="empty-state"><span class="empty-icon">📦</span><p>No medicines in inventory</p><p style="font-size:13px">Add some medicines to get started</p></div>';
        return;
      }

      var html = '';
      html += '<div class="table-wrapper">';
      html += '<table>';
      html += '  <thead><tr>';
      html += '    <th>Medicine</th><th>Category</th><th>Stock</th>';
      html += '    <th>Price</th><th>Owner</th><th>Expiry</th><th>Status</th><th>Actions</th>';
      html += '  </tr></thead>';
      html += '  <tbody>';

      for (var i = 0; i < medicines.length; i++) {
        var m = medicines[i];
        html += '<tr>';
        html += '  <td><strong>' + m.name + '</strong><br><span style="font-size:11px;color:var(--text-muted)">' + m.id + '</span></td>';
        html += '  <td><span class="badge badge-type">' + m.category + '</span></td>';
        html += '  <td>' + m.stock + ' units</td>';
        html += '  <td>' + formatCurrency(m.price) + '</td>';
        html += '  <td><span class="owner-tag ' + ownerClass(m.owner_type) + '">' + ownerIcon(m.owner_type) + ' ' + (m.owner_name || 'N/A') + '</span></td>';
        html += '  <td>' + (m.expiry || '—') + '</td>';
        html += '  <td>' + stockBadge(m.stock) + '</td>';
        html += '  <td>';
        html += '    <button class="btn btn-danger btn-sm" onclick="confirmRemoveMedicine(\'' + m.id + '\', \'' + m.name.replace(/'/g, "\\'") + '\')">🗑 Remove</button>';
        html += '  </td>';
        html += '</tr>';
      }

      html += '  </tbody>';
      html += '</table>';
      html += '</div>';

      content.innerHTML = html;
    })
    .catch(function (err) {
      content.innerHTML = '<div class="empty-state"><span class="empty-icon">❌</span><p>Failed to load inventory</p></div>';
    });
}

function confirmRemoveMedicine(id, name) {
  var html = '';
  html += '<h3>🗑 Remove Medicine</h3>';
  html += '<p>Are you sure you want to remove <strong>' + name + '</strong> (' + id + ') from inventory? This action cannot be undone.</p>';
  html += '<div class="modal-actions">';
  html += '  <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>';
  html += '  <button class="btn btn-danger" onclick="removeMedicine(\'' + id + '\')">Remove</button>';
  html += '</div>';
  showModal(html);
}

function removeMedicine(id) {
  fetch(API + '/api/medicines/' + id, { method: 'DELETE' })
    .then(function (res) { return res.json(); })
    .then(function () {
      toast('Medicine removed successfully');
      closeModal();
      showInventory();
    })
    .catch(function () {
      toast('Failed to remove medicine', 'error');
    });
}

// ========================
//  ADD MEDICINE
// ========================

function showAddForm() {
  var content = document.getElementById('page-content');

  // First, fetch owners for the dropdown
  fetch(API + '/api/owners')
    .then(function (res) { return res.json(); })
    .then(function (owners) {
      var html = '';
      html += '<div class="card form-card">';
      html += '  <form id="add-form">';
      html += '    <div class="form-grid">';

      html += '      <div class="form-group">';
      html += '        <label>Medicine ID (auto-generated if blank)</label>';
      html += '        <input type="text" id="med-id" placeholder="e.g. MED-009">';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Medicine Name *</label>';
      html += '        <input type="text" id="med-name" placeholder="e.g. Amoxicillin 500mg" required>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Category</label>';
      html += '        <select id="med-category">';
      html += '          <option>Antibiotic</option>';
      html += '          <option>Painkiller</option>';
      html += '          <option>Anti-inflammatory</option>';
      html += '          <option>Antihistamine</option>';
      html += '          <option>Antacid</option>';
      html += '          <option>Antidiabetic</option>';
      html += '          <option>Supplement</option>';
      html += '          <option>First Aid</option>';
      html += '          <option>Other</option>';
      html += '        </select>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Quantity in Stock *</label>';
      html += '        <input type="number" id="med-stock" placeholder="0" min="0" required>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Price (₹) *</label>';
      html += '        <input type="number" step="0.01" id="med-price" placeholder="0.00" min="0" required>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Expiry Date *</label>';
      html += '        <input type="date" id="med-expiry" required>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Location / Shelf</label>';
      html += '        <input type="text" id="med-location" placeholder="e.g. Shelf A-5">';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Current Owner</label>';
      html += '        <select id="med-owner">';
      html += '          <option value="">— Select Owner —</option>';
      for (var i = 0; i < owners.length; i++) {
        html += '<option value="' + owners[i].id + '">' + ownerIcon(owners[i].type) + ' ' + owners[i].name + ' (' + owners[i].type + ')</option>';
      }
      html += '        </select>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Manufacturer</label>';
      html += '        <input type="text" id="med-manufacturer" placeholder="e.g. MedCorp Pharmaceuticals">';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Batch Number</label>';
      html += '        <input type="text" id="med-batch" placeholder="e.g. BATCH-2024-A01">';
      html += '      </div>';

      html += '      <div class="form-group full">';
      html += '        <label>Description</label>';
      html += '        <textarea id="med-description" placeholder="Brief description of the medicine..."></textarea>';
      html += '      </div>';

      html += '    </div>';
      html += '    <div style="margin-top:8px">';
      html += '      <button type="submit" class="btn btn-primary">💊 Add Medicine</button>';
      html += '    </div>';
      html += '  </form>';
      html += '</div>';

      content.innerHTML = html;

      // Handle form submit
      document.getElementById('add-form').addEventListener('submit', function (e) {
        e.preventDefault();

        var body = {
          id: document.getElementById('med-id').value || undefined,
          name: document.getElementById('med-name').value,
          category: document.getElementById('med-category').value,
          stock: Number(document.getElementById('med-stock').value),
          price: Number(document.getElementById('med-price').value),
          expiry: document.getElementById('med-expiry').value,
          location: document.getElementById('med-location').value,
          owner_id: Number(document.getElementById('med-owner').value) || undefined,
          manufacturer: document.getElementById('med-manufacturer').value,
          batch_number: document.getElementById('med-batch').value,
          description: document.getElementById('med-description').value
        };

        fetch(API + '/api/medicines', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        })
          .then(function (res) {
            if (!res.ok) return res.json().then(function (d) { throw new Error(d.error); });
            return res.json();
          })
          .then(function () {
            toast('Medicine added successfully! 💊');
            showPage('inventory');
          })
          .catch(function (err) {
            toast(err.message || 'Failed to add medicine', 'error');
          });
      });
    });
}

// ========================
//  TRANSFER OWNERSHIP
// ========================

function showTransferForm() {
  var content = document.getElementById('page-content');

  // Fetch medicines and owners in parallel
  Promise.all([
    fetch(API + '/api/medicines').then(function (r) { return r.json(); }),
    fetch(API + '/api/owners').then(function (r) { return r.json(); })
  ])
    .then(function (results) {
      var medicines = results[0];
      var owners = results[1];

      var html = '';
      html += '<div class="card form-card">';
      html += '  <form id="transfer-form">';
      html += '    <div class="form-grid">';

      html += '      <div class="form-group full">';
      html += '        <label>Medicine to Transfer *</label>';
      html += '        <select id="tr-medicine" required onchange="onTransferMedicineChange()">';
      html += '          <option value="">— Select Medicine —</option>';
      for (var i = 0; i < medicines.length; i++) {
        var m = medicines[i];
        html += '<option value="' + m.id + '" data-stock="' + m.stock + '" data-owner="' + (m.owner_id || '') + '">';
        html += m.name + ' (' + m.id + ') — ' + m.stock + ' units';
        html += '</option>';
      }
      html += '        </select>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>From (Current Owner) *</label>';
      html += '        <select id="tr-from" required>';
      html += '          <option value="">— Select Source —</option>';
      for (var i = 0; i < owners.length; i++) {
        html += '<option value="' + owners[i].id + '">' + ownerIcon(owners[i].type) + ' ' + owners[i].name + '</option>';
      }
      html += '        </select>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>To (New Owner) *</label>';
      html += '        <select id="tr-to" required>';
      html += '          <option value="">— Select Destination —</option>';
      for (var i = 0; i < owners.length; i++) {
        html += '<option value="' + owners[i].id + '">' + ownerIcon(owners[i].type) + ' ' + owners[i].name + '</option>';
      }
      html += '        </select>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Quantity *</label>';
      html += '        <input type="number" id="tr-quantity" placeholder="0" min="1" required>';
      html += '      </div>';

      html += '      <div class="form-group">';
      html += '        <label>Reason</label>';
      html += '        <input type="text" id="tr-reason" placeholder="e.g. Quarterly distribution">';
      html += '      </div>';

      html += '    </div>';

      // Transfer preview
      html += '    <div id="transfer-preview" style="margin-top:16px;display:none">';
      html += '    </div>';

      html += '    <div style="margin-top:16px">';
      html += '      <button type="submit" class="btn btn-primary">🔄 Initiate Transfer</button>';
      html += '    </div>';
      html += '  </form>';
      html += '</div>';

      content.innerHTML = html;

      // Handle submit
      document.getElementById('transfer-form').addEventListener('submit', function (e) {
        e.preventDefault();

        var fromId = Number(document.getElementById('tr-from').value);
        var toId = Number(document.getElementById('tr-to').value);

        if (fromId === toId) {
          toast('Source and destination cannot be the same', 'error');
          return;
        }

        var body = {
          medicine_id: document.getElementById('tr-medicine').value,
          from_owner_id: fromId,
          to_owner_id: toId,
          quantity: Number(document.getElementById('tr-quantity').value),
          reason: document.getElementById('tr-reason').value
        };

        fetch(API + '/api/transfers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        })
          .then(function (res) {
            if (!res.ok) return res.json().then(function (d) { throw new Error(d.error); });
            return res.json();
          })
          .then(function () {
            toast('Transfer initiated successfully! 🔄');
            showPage('history');
          })
          .catch(function (err) {
            toast(err.message || 'Failed to create transfer', 'error');
          });
      });
    });
}

// Auto-select current owner when medicine changes
function onTransferMedicineChange() {
  var select = document.getElementById('tr-medicine');
  var opt = select.options[select.selectedIndex];
  var ownerId = opt.getAttribute('data-owner');
  var maxStock = opt.getAttribute('data-stock');

  if (ownerId) {
    document.getElementById('tr-from').value = ownerId;
  }
  if (maxStock) {
    document.getElementById('tr-quantity').max = maxStock;
    document.getElementById('tr-quantity').placeholder = 'Max: ' + maxStock;
  }
}

// ========================
//  TRANSFER HISTORY
// ========================

function showTransferHistory() {
  var content = document.getElementById('page-content');
  content.innerHTML = '<div class="empty-state"><span class="empty-icon">⏳</span><p>Loading transfers...</p></div>';

  fetch(API + '/api/transfers')
    .then(function (res) { return res.json(); })
    .then(function (transfers) {
      if (transfers.length === 0) {
        content.innerHTML = '<div class="empty-state"><span class="empty-icon">📜</span><p>No transfers yet</p><p style="font-size:13px">Initiate a transfer from the Transfer Ownership page</p></div>';
        return;
      }

      var html = '';
      html += '<div class="table-wrapper">';
      html += '<table>';
      html += '  <thead><tr>';
      html += '    <th>ID</th><th>Medicine</th><th>From</th><th>To</th>';
      html += '    <th>Qty</th><th>Reason</th><th>Status</th><th>Date</th><th>Actions</th>';
      html += '  </tr></thead>';
      html += '  <tbody>';

      for (var i = 0; i < transfers.length; i++) {
        var t = transfers[i];
        html += '<tr>';
        html += '  <td style="color:var(--text-muted)">#' + t.id + '</td>';
        html += '  <td><strong>' + t.medicine_name + '</strong></td>';
        html += '  <td><span class="owner-tag ' + ownerClass(t.from_owner_type) + '">' + ownerIcon(t.from_owner_type) + ' ' + t.from_owner_name + '</span></td>';
        html += '  <td><span class="owner-tag ' + ownerClass(t.to_owner_type) + '">' + ownerIcon(t.to_owner_type) + ' ' + t.to_owner_name + '</span></td>';
        html += '  <td>' + t.quantity + '</td>';
        html += '  <td style="color:var(--text-muted);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (t.reason || '—') + '</td>';
        html += '  <td>' + statusBadge(t.status) + '</td>';
        html += '  <td style="font-size:12px;color:var(--text-muted)">' + new Date(t.created_at).toLocaleDateString('en-IN') + '</td>';
        html += '  <td>';

        if (t.status === 'pending') {
          html += '    <button class="btn btn-success btn-sm" onclick="approveTransfer(' + t.id + ')">✅ Approve</button> ';
          html += '    <button class="btn btn-danger btn-sm" onclick="rejectTransfer(' + t.id + ')">❌ Reject</button>';
        } else {
          html += '    <span style="font-size:12px;color:var(--text-dim)">Resolved</span>';
        }

        html += '  </td>';
        html += '</tr>';
      }

      html += '  </tbody>';
      html += '</table>';
      html += '</div>';

      content.innerHTML = html;
    })
    .catch(function (err) {
      content.innerHTML = '<div class="empty-state"><span class="empty-icon">❌</span><p>Failed to load transfers</p></div>';
    });
}

function approveTransfer(id) {
  var html = '';
  html += '<h3>✅ Approve Transfer</h3>';
  html += '<p>Approve this transfer? The medicine ownership will be updated and stock will be adjusted accordingly.</p>';
  html += '<div class="modal-actions">';
  html += '  <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>';
  html += '  <button class="btn btn-success" onclick="doApproveTransfer(' + id + ')">Approve</button>';
  html += '</div>';
  showModal(html);
}

function doApproveTransfer(id) {
  fetch(API + '/api/transfers/' + id + '/approve', { method: 'PUT' })
    .then(function (res) {
      if (!res.ok) return res.json().then(function (d) { throw new Error(d.error); });
      return res.json();
    })
    .then(function () {
      toast('Transfer approved! Ownership updated ✅');
      closeModal();
      showTransferHistory();
    })
    .catch(function (err) {
      toast(err.message || 'Failed to approve transfer', 'error');
    });
}

function rejectTransfer(id) {
  var html = '';
  html += '<h3>❌ Reject Transfer</h3>';
  html += '<p>Reject this transfer? No changes will be made to medicine ownership or stock.</p>';
  html += '<div class="modal-actions">';
  html += '  <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>';
  html += '  <button class="btn btn-danger" onclick="doRejectTransfer(' + id + ')">Reject</button>';
  html += '</div>';
  showModal(html);
}

function doRejectTransfer(id) {
  fetch(API + '/api/transfers/' + id + '/reject', { method: 'PUT' })
    .then(function (res) {
      if (!res.ok) return res.json().then(function (d) { throw new Error(d.error); });
      return res.json();
    })
    .then(function () {
      toast('Transfer rejected');
      closeModal();
      showTransferHistory();
    })
    .catch(function (err) {
      toast(err.message || 'Failed to reject transfer', 'error');
    });
}

// ========================
//  SEARCH
// ========================

function showSearch() {
  var content = document.getElementById('page-content');

  var html = '';
  html += '<div class="search-bar">';
  html += '  <input type="text" id="search-input" placeholder="Search by name, ID, category, or manufacturer...">';
  html += '  <button class="btn btn-primary" onclick="doSearch()">🔍 Search</button>';
  html += '</div>';
  html += '<div id="search-results"></div>';

  content.innerHTML = html;

  document.getElementById('search-input').addEventListener('keypress', function (e) {
    if (e.key === 'Enter') doSearch();
  });

  // auto-focus
  document.getElementById('search-input').focus();
}

function doSearch() {
  var query = document.getElementById('search-input').value;
  var resultsDiv = document.getElementById('search-results');

  if (query.trim() === '') {
    resultsDiv.innerHTML = '<div class="empty-state"><span class="empty-icon">🔍</span><p>Type something to search</p></div>';
    return;
  }

  resultsDiv.innerHTML = '<div class="empty-state"><span class="empty-icon">⏳</span><p>Searching...</p></div>';

  fetch(API + '/api/search?q=' + encodeURIComponent(query))
    .then(function (res) { return res.json(); })
    .then(function (results) {
      if (results.length === 0) {
        resultsDiv.innerHTML = '<div class="empty-state"><span class="empty-icon">😕</span><p>No medicines found for "' + query + '"</p></div>';
        return;
      }

      var html = '';
      for (var i = 0; i < results.length; i++) {
        var m = results[i];
        html += '<div class="search-result">';
        html += '  <h3>' + m.name + ' <small>(' + m.id + ')</small></h3>';
        html += '  <p><strong>Category:</strong> ' + m.category + '</p>';
        html += '  <p><strong>Stock:</strong> ' + m.stock + ' units ' + stockBadge(m.stock) + '</p>';
        html += '  <p><strong>Price:</strong> ' + formatCurrency(m.price) + '</p>';
        html += '  <p><strong>Owner:</strong> <span class="owner-tag ' + ownerClass(m.owner_type) + '">' + ownerIcon(m.owner_type) + ' ' + (m.owner_name || 'N/A') + '</span></p>';
        html += '  <p><strong>Location:</strong> ' + (m.location || '—') + '</p>';
        html += '  <p><strong>Expiry:</strong> ' + (m.expiry || '—') + '</p>';
        if (m.manufacturer) html += '  <p><strong>Manufacturer:</strong> ' + m.manufacturer + '</p>';
        if (m.batch_number) html += '  <p><strong>Batch:</strong> ' + m.batch_number + '</p>';
        html += '</div>';
      }

      resultsDiv.innerHTML = html;
    })
    .catch(function () {
      resultsDiv.innerHTML = '<div class="empty-state"><span class="empty-icon">❌</span><p>Search failed</p></div>';
    });
}

// ========================
//  INIT
// ========================

showDashboard();
