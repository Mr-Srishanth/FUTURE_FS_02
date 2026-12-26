const API_BASE = '/api/leads';
const TASKS_API = '/api/tasks';
const STAGES = ['New', 'Contacted', 'Qualified', 'Converted', 'Lost'];

const screens = {
  dashboard: document.getElementById('screen-dashboard'),
  leads: document.getElementById('screen-leads'),
  pipeline: document.getElementById('screen-pipeline'),
  tasks: document.getElementById('screen-tasks'),
  form: document.getElementById('screen-form'),
  details: document.getElementById('screen-details')
};

const navLinks = document.querySelectorAll('.nav-link');
const toastEl = document.getElementById('toast');

let currentLeadId = null;

const AVATAR_PALETTES = [
  { bg: 'rgba(99, 102, 241, 0.22)', fg: '#a5b4fc' },
  { bg: 'rgba(16, 185, 129, 0.22)', fg: '#6ee7b7' },
  { bg: 'rgba(56, 189, 248, 0.22)', fg: '#7dd3fc' },
  { bg: 'rgba(245, 158, 11, 0.22)', fg: '#fde68a' },
  { bg: 'rgba(168, 85, 247, 0.22)', fg: '#d8b4fe' },
  { bg: 'rgba(236, 72, 153, 0.22)', fg: '#f9a8d4' }
];

function getInitials(name) {
  if (!name) return '?';
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarHtml(name, large = false) {
  const str = String(name || '');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  const palette = AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
  const cls = large ? 'avatar avatar-lg' : 'avatar';
  return `<div class="${cls}" style="background:${palette.bg};color:${palette.fg}">${escapeHtml(getInitials(name))}</div>`;
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.remove('hidden');
  setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 3000);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString();
}

function setActiveScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle('hidden', key !== name);
  });
  navLinks.forEach((btn) => {
    const route = btn.dataset.route;
    btn.classList.toggle('active', route === name);
  });
}

async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

// Screen 1: Dashboard
async function loadDashboard() {
  setActiveScreen('dashboard');
  try {
    const stats = await apiFetch(`${API_BASE}/stats`);
    renderStatsCards(stats);
    renderBreakdown('status-breakdown', stats.byStatus, stats.total, true);
    renderBreakdown('source-breakdown', stats.bySource, stats.total, false);
    renderRecentLeads(stats.recentLeads);
  } catch (err) {
    showToast(err.message);
  }
}

function renderStatsCards(stats) {
  const winRate = stats.total > 0 ? Math.round(((stats.byStatus.Converted || 0) / stats.total) * 100) : 0;
  const cards = [
    { label: 'Total Contacts', value: stats.total, dot: '#6366f1' },
    { label: 'New', value: stats.byStatus.New || 0, dot: '#38bdf8' },
    { label: 'Qualified', value: stats.byStatus.Qualified || 0, dot: '#a78bfa' },
    { label: 'Converted', value: stats.byStatus.Converted || 0, dot: '#34d399' },
    { label: 'Win Rate', value: `${winRate}%`, dot: '#22c55e' }
  ];
  document.getElementById('stats-cards').innerHTML = cards
    .map(
      (c) => `
      <div class="stat-card">
        <div class="stat-top">
          <span class="stat-label">${escapeHtml(c.label)}</span>
          <span class="stat-dot" style="background:${c.dot}"></span>
        </div>
        <div class="stat-value">${c.value}</div>
      </div>`
    )
    .join('');
}

function renderBreakdown(containerId, map, total, colorByStatus = false) {
  const el = document.getElementById(containerId);
  const entries = Object.entries(map || {});
  if (!entries.length) {
    el.innerHTML = '<p class="subtitle">No data yet.</p>';
    return;
  }
  el.innerHTML = entries
    .map(([label, count]) => {
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      const fillClass = colorByStatus ? `progress-fill fill-${escapeHtml(label)}` : 'progress-fill';
      return `
        <div class="breakdown-row">
          <div class="breakdown-meta">
            <span>${escapeHtml(label)}</span>
            <span><strong>${count}</strong> (${pct}%)</span>
          </div>
          <div class="progress-track">
            <div class="${fillClass}" style="width: ${pct}%"></div>
          </div>
        </div>`;
    })
    .join('');
}

function renderRecentLeads(leads) {
  const el = document.getElementById('recent-leads-list');
  if (!leads || !leads.length) {
    el.innerHTML = '<p class="subtitle">No contacts yet. Add your first lead!</p>';
    return;
  }
  el.innerHTML = leads
    .map(
      (lead) => `
      <div class="recent-item" data-id="${lead._id}">
        <div class="recent-item-left">
          ${getAvatarHtml(lead.name)}
          <div class="recent-item-info">
            <strong>${escapeHtml(lead.name)}</strong>
            <span>${escapeHtml(lead.company || 'No company')} &middot; ${escapeHtml(lead.email)}</span>
          </div>
        </div>
        <span class="badge badge-${escapeHtml(lead.status)}">${escapeHtml(lead.status)}</span>
      </div>`
    )
    .join('');

  el.querySelectorAll('.recent-item').forEach((item) => {
    item.addEventListener('click', () => navigate(`#lead/${item.dataset.id}`));
  });
}

// Screen 2: Contacts (Leads List)
async function loadLeadsList() {
  setActiveScreen('leads');
  const search = document.getElementById('search-input').value.trim();
  const status = document.getElementById('filter-status').value;
  const source = document.getElementById('filter-source').value;

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status && status !== 'All') params.set('status', status);
  if (source && source !== 'All') params.set('source', source);

  try {
    const query = params.toString() ? `?${params.toString()}` : '';
    const leads = await apiFetch(`${API_BASE}${query}`);
    renderLeadsTable(leads);
  } catch (err) {
    showToast(err.message);
  }
}

function renderLeadsTable(leads) {
  const tbody = document.getElementById('leads-table-body');
  const emptyEl = document.getElementById('leads-empty');

  if (!leads.length) {
    tbody.innerHTML = '';
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  tbody.innerHTML = leads
    .map(
      (lead) => `
      <tr>
        <td>
          <div class="lead-cell">
            ${getAvatarHtml(lead.name)}
            <span class="lead-cell-name">${escapeHtml(lead.name)}</span>
          </div>
        </td>
        <td>${escapeHtml(lead.company || '—')}</td>
        <td>
          <div class="contact-cell">
            <span class="contact-email">${escapeHtml(lead.email)}</span>
            <span class="contact-phone">${escapeHtml(lead.phone || 'No phone')}</span>
          </div>
        </td>
        <td><span class="badge badge-${escapeHtml(lead.status)}">${escapeHtml(lead.status)}</span></td>
        <td>${escapeHtml(lead.source)}</td>
        <td>
          <div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-action="view" data-id="${lead._id}">View</button>
            <button class="btn btn-secondary btn-sm" data-action="edit" data-id="${lead._id}">Edit</button>
            <button class="btn btn-danger btn-sm" data-action="delete" data-id="${lead._id}">Delete</button>
          </div>
        </td>
      </tr>`
    )
    .join('');

  tbody.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const { action, id } = btn.dataset;
      if (action === 'view') navigate(`#lead/${id}`);
      if (action === 'edit') navigate(`#edit/${id}`);
      if (action === 'delete') handleDeleteLead(id, () => loadLeadsList());
    });
  });
}

// Screen 3: Pipeline Board
async function loadPipeline() {
  setActiveScreen('pipeline');
  try {
    const leads = await apiFetch(API_BASE);
    renderPipelineBoard(leads);
  } catch (err) {
    showToast(err.message);
  }
}

function renderPipelineBoard(leads) {
  const board = document.getElementById('pipeline-board');
  const grouped = {};
  STAGES.forEach((s) => { grouped[s] = []; });
  leads.forEach((l) => {
    if (grouped[l.status]) grouped[l.status].push(l);
  });

  board.innerHTML = STAGES.map((stage) => {
    const items = grouped[stage];
    const cardsHtml = items.length
      ? items.map((lead) => `
        <div class="pipeline-card">
          <div class="pipeline-card-top" data-id="${lead._id}">
            ${getAvatarHtml(lead.name)}
            <div>
              <div class="pipeline-card-name">${escapeHtml(lead.name)}</div>
              <div class="pipeline-card-company">${escapeHtml(lead.company || lead.email)}</div>
            </div>
          </div>
          <select class="select pipeline-stage-select" data-id="${lead._id}" aria-label="Move stage">
            ${STAGES.map((s) => `<option value="${s}" ${s === lead.status ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
      `).join('')
      : '<p class="subtitle" style="font-size:12px;">No leads in stage</p>';

    return `
      <div class="pipeline-column">
        <div class="pipeline-col-header">
          <span class="pipeline-col-title">${escapeHtml(stage)}</span>
          <span class="pipeline-count">${items.length}</span>
        </div>
        ${cardsHtml}
      </div>
    `;
  }).join('');

  board.querySelectorAll('.pipeline-card-top').forEach((el) => {
    el.addEventListener('click', () => navigate(`#lead/${el.dataset.id}`));
  });

  board.querySelectorAll('.pipeline-stage-select').forEach((sel) => {
    sel.addEventListener('change', async (e) => {
      const id = sel.dataset.id;
      const newStatus = e.target.value;
      try {
        await apiFetch(`${API_BASE}/${id}`, {
          method: 'PUT',
          body: JSON.stringify({ status: newStatus })
        });
        showToast(`Moved lead to ${newStatus}`);
        loadPipeline();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

// Screen 4: Tasks
async function loadTasks() {
  setActiveScreen('tasks');
  const completedFilter = document.getElementById('task-filter-status').value;
  const params = new URLSearchParams();
  if (completedFilter !== 'all') params.set('completed', completedFilter);

  try {
    const [tasks, leads] = await Promise.all([
      apiFetch(`${TASKS_API}${params.toString() ? `?${params.toString()}` : ''}`),
      apiFetch(API_BASE)
    ]);
    populateTaskLeadSelect(leads);
    renderTasksList(tasks);
  } catch (err) {
    showToast(err.message);
  }
}

function populateTaskLeadSelect(leads) {
  const select = document.getElementById('task-lead');
  const current = select.value;
  select.innerHTML = '<option value="">No linked lead</option>' +
    leads.map((l) => `<option value="${l._id}">${escapeHtml(l.name)}${l.company ? ` (${escapeHtml(l.company)})` : ''}</option>`).join('');
  if (current) select.value = current;
}

function renderTasksList(tasks) {
  const list = document.getElementById('tasks-list');
  if (!tasks.length) {
    list.innerHTML = '<div class="empty-state"><h4>No tasks found</h4><p>Add a follow-up task above to stay on top of your pipeline.</p></div>';
    return;
  }

  list.innerHTML = tasks.map((t) => `
    <div class="task-item ${t.completed ? 'completed' : ''}">
      <div class="task-left">
        <input type="checkbox" class="task-checkbox" data-id="${t._id}" ${t.completed ? 'checked' : ''} />
        <div>
          <div class="task-title">${escapeHtml(t.title)}</div>
          <div class="task-meta">
            ${t.lead ? `Linked to <strong>${escapeHtml(t.lead.name)}</strong>` : 'General task'}
          </div>
        </div>
      </div>
      <div class="row-actions" style="align-items:center;">
        <span class="priority-badge priority-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
        <button class="btn btn-danger btn-sm" data-delete-task="${t._id}">Delete</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.task-checkbox').forEach((cb) => {
    cb.addEventListener('change', async () => {
      try {
        await apiFetch(`${TASKS_API}/${cb.dataset.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ completed: cb.checked })
        });
        loadTasks();
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  list.querySelectorAll('button[data-delete-task]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await apiFetch(`${TASKS_API}/${btn.dataset.deleteTask}`, { method: 'DELETE' });
        showToast('Task deleted');
        loadTasks();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

document.getElementById('task-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const title = document.getElementById('task-title').value.trim();
  const lead = document.getElementById('task-lead').value;
  const priority = document.getElementById('task-priority').value;
  if (!title || title.length < 2) {
    showToast('Please enter a valid task title.');
    return;
  }
  try {
    await apiFetch(TASKS_API, {
      method: 'POST',
      body: JSON.stringify({ title, lead: lead || null, priority })
    });
    document.getElementById('task-title').value = '';
    showToast('Task added');
    loadTasks();
  } catch (err) {
    showToast(err.message);
  }
});

document.getElementById('task-filter-status').addEventListener('change', loadTasks);

// Screen 5: Add / Edit Lead Form
async function loadLeadForm(id = null) {
  setActiveScreen('form');
  const formError = document.getElementById('form-error');
  formError.classList.add('hidden');
  formError.textContent = '';

  const form = document.getElementById('lead-form');
  form.reset();
  document.getElementById('lead-id').value = id || '';

  if (id) {
    document.getElementById('form-title').textContent = 'Edit Lead';
    document.getElementById('form-subtitle').textContent = 'Update lead information';
    document.getElementById('form-submit-btn').textContent = 'Update Lead';
    try {
      const lead = await apiFetch(`${API_BASE}/${id}`);
      document.getElementById('lead-name').value = lead.name || '';
      document.getElementById('lead-email').value = lead.email || '';
      document.getElementById('lead-phone').value = lead.phone || '';
      document.getElementById('lead-company').value = lead.company || '';
      document.getElementById('lead-status').value = lead.status || 'New';
      document.getElementById('lead-source').value = lead.source || 'Website';
      document.getElementById('lead-notes').value = lead.notes || '';
    } catch (err) {
      formError.textContent = err.message;
      formError.classList.remove('hidden');
    }
  } else {
    document.getElementById('form-title').textContent = 'Add New Lead';
    document.getElementById('form-subtitle').textContent = 'Enter lead details below';
    document.getElementById('form-submit-btn').textContent = 'Save Lead';
  }
}

document.getElementById('lead-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const formError = document.getElementById('form-error');
  formError.classList.add('hidden');

  const id = document.getElementById('lead-id').value;
  const payload = {
    name: document.getElementById('lead-name').value.trim(),
    email: document.getElementById('lead-email').value.trim(),
    phone: document.getElementById('lead-phone').value.trim(),
    company: document.getElementById('lead-company').value.trim(),
    status: document.getElementById('lead-status').value,
    source: document.getElementById('lead-source').value,
    notes: document.getElementById('lead-notes').value.trim()
  };

  if (!payload.name || payload.name.length < 2) {
    formError.textContent = 'Please enter a valid name (at least 2 characters).';
    formError.classList.remove('hidden');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    formError.textContent = 'Please enter a valid email address.';
    formError.classList.remove('hidden');
    return;
  }

  try {
    if (id) {
      await apiFetch(`${API_BASE}/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      showToast('Lead updated successfully');
      navigate(`#lead/${id}`);
    } else {
      const created = await apiFetch(API_BASE, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      showToast('Lead created successfully');
      navigate(`#lead/${created._id}`);
    }
  } catch (err) {
    formError.textContent = err.message;
    formError.classList.remove('hidden');
  }
});

// Screen 6: Lead Details View
async function loadLeadDetails(id) {
  setActiveScreen('details');
  currentLeadId = id;
  try {
    const lead = await apiFetch(`${API_BASE}/${id}`);
    document.getElementById('details-name').textContent = lead.name;
    document.getElementById('details-content').innerHTML = `
      <div class="details-header-card">
        <div class="details-profile">
          ${getAvatarHtml(lead.name, true)}
          <div>
            <h3>${escapeHtml(lead.name)}</h3>
            <p>${escapeHtml(lead.company || 'Independent / No company')}</p>
          </div>
        </div>
        <span class="badge badge-${escapeHtml(lead.status)}">${escapeHtml(lead.status)}</span>
      </div>
      <div class="details-grid">
        <div class="detail-item">
          <label>Email</label>
          <a href="mailto:${escapeHtml(lead.email)}">${escapeHtml(lead.email)}</a>
        </div>
        <div class="detail-item">
          <label>Phone</label>
          ${lead.phone ? `<a href="tel:${escapeHtml(lead.phone)}">${escapeHtml(lead.phone)}</a>` : '<p>—</p>'}
        </div>
        <div class="detail-item">
          <label>Source</label>
          <p>${escapeHtml(lead.source)}</p>
        </div>
        <div class="detail-item">
          <label>Company</label>
          <p>${escapeHtml(lead.company || '—')}</p>
        </div>
        <div class="detail-item">
          <label>Created</label>
          <p>${escapeHtml(formatDate(lead.createdAt))}</p>
        </div>
        <div class="detail-item">
          <label>Last Updated</label>
          <p>${escapeHtml(formatDate(lead.updatedAt))}</p>
        </div>
      </div>
      <div class="detail-notes">
        <label>Notes</label>
        <p>${escapeHtml(lead.notes || 'No notes added.')}</p>
      </div>
    `;
  } catch (err) {
    showToast(err.message);
    navigate('#leads');
  }
}

async function handleDeleteLead(id, onSuccess) {
  if (!confirm('Are you sure you want to delete this lead?')) return;
  try {
    await apiFetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    showToast('Lead deleted successfully');
    onSuccess();
  } catch (err) {
    showToast(err.message);
  }
}

// Global Search
const globalSearchInput = document.getElementById('global-search-input');
const globalSearchDropdown = document.getElementById('global-search-results');
let globalSearchTimer = null;

globalSearchInput.addEventListener('input', () => {
  clearTimeout(globalSearchTimer);
  const q = globalSearchInput.value.trim();
  if (!q) {
    globalSearchDropdown.classList.add('hidden');
    globalSearchDropdown.innerHTML = '';
    return;
  }
  globalSearchTimer = setTimeout(async () => {
    try {
      const [leads, tasks] = await Promise.all([
        apiFetch(`${API_BASE}?search=${encodeURIComponent(q)}`),
        apiFetch(`${TASKS_API}?search=${encodeURIComponent(q)}`)
      ]);
      let html = '';
      if (leads.length) {
        html += '<div class="search-result-group">Contacts</div>';
        html += leads.slice(0, 5).map((l) => `
          <div class="search-result-item" data-nav="#lead/${l._id}">
            <span><strong>${escapeHtml(l.name)}</strong> &middot; ${escapeHtml(l.company || l.email)}</span>
            <span class="badge badge-${escapeHtml(l.status)}">${escapeHtml(l.status)}</span>
          </div>
        `).join('');
      }
      if (tasks.length) {
        html += '<div class="search-result-group">Tasks</div>';
        html += tasks.slice(0, 5).map((t) => `
          <div class="search-result-item" data-nav="#tasks">
            <span>${escapeHtml(t.title)}</span>
            <span class="priority-badge priority-${escapeHtml(t.priority)}">${escapeHtml(t.priority)}</span>
          </div>
        `).join('');
      }
      if (!html) {
        html = '<div class="search-result-item"><span>No matching contacts or tasks</span></div>';
      }
      globalSearchDropdown.innerHTML = html;
      globalSearchDropdown.classList.remove('hidden');
      globalSearchDropdown.querySelectorAll('[data-nav]').forEach((el) => {
        el.addEventListener('click', () => {
          globalSearchDropdown.classList.add('hidden');
          globalSearchInput.value = '';
          navigate(el.dataset.nav);
        });
      });
    } catch {
      globalSearchDropdown.classList.add('hidden');
    }
  }, 200);
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.global-search-box')) {
    globalSearchDropdown.classList.add('hidden');
  }
});

// Navigation & Event Listeners
function navigate(hash) {
  window.location.hash = hash;
}

function handleRoute() {
  const hash = window.location.hash || '#dashboard';
  if (hash === '#dashboard') {
    loadDashboard();
  } else if (hash === '#leads') {
    loadLeadsList();
  } else if (hash === '#pipeline') {
    loadPipeline();
  } else if (hash === '#tasks') {
    loadTasks();
  } else if (hash === '#add') {
    loadLeadForm(null);
  } else if (hash.startsWith('#edit/')) {
    loadLeadForm(hash.slice('#edit/'.length));
  } else if (hash.startsWith('#lead/')) {
    loadLeadDetails(hash.slice('#lead/'.length));
  } else {
    loadDashboard();
  }
}

navLinks.forEach((btn) => {
  btn.addEventListener('click', () => {
    navigate(`#${btn.dataset.route}`);
  });
});

document.getElementById('topbar-add-btn').addEventListener('click', () => navigate('#add'));
document.getElementById('dash-add-btn').addEventListener('click', () => navigate('#add'));
document.getElementById('leads-add-btn').addEventListener('click', () => navigate('#add'));
document.getElementById('pipeline-add-btn').addEventListener('click', () => navigate('#add'));
document.getElementById('view-all-leads-btn').addEventListener('click', () => navigate('#leads'));
document.getElementById('form-cancel-btn').addEventListener('click', () => navigate('#leads'));
document.getElementById('form-back-btn').addEventListener('click', () => navigate('#leads'));
document.getElementById('details-back-btn').addEventListener('click', () => navigate('#leads'));
document.getElementById('details-edit-btn').addEventListener('click', () => {
  if (currentLeadId) navigate(`#edit/${currentLeadId}`);
});
document.getElementById('details-delete-btn').addEventListener('click', () => {
  if (currentLeadId) handleDeleteLead(currentLeadId, () => navigate('#leads'));
});

let searchTimer = null;
document.getElementById('search-input').addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadLeadsList, 250);
});
document.getElementById('filter-status').addEventListener('change', loadLeadsList);
document.getElementById('filter-source').addEventListener('change', loadLeadsList);

window.addEventListener('hashchange', handleRoute);
handleRoute();
