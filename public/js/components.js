// Shared UI components

const UI = {
  toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span> ${this.escapeHtml(message)}`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  },

  formatDate(dateStr) {
    if (!dateStr) return '—';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  },

  formatRelativeDate(dateStr) {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = date - now;
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return `${Math.abs(diffDays)}d overdue`;
    if (diffDays === 0) return 'Due today';
    if (diffDays === 1) return 'Due tomorrow';
    return `${diffDays}d left`;
  },

  isOverdue(dateStr, status) {
    if (!dateStr || status === 'done') return false;
    return new Date(dateStr) < new Date();
  },

  getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  },

  statusBadge(status) {
    const labels = { 'todo': 'To Do', 'in-progress': 'In Progress', 'review': 'Review', 'done': 'Done' };
    return `<span class="badge badge-${status}">${labels[status] || status}</span>`;
  },

  priorityBadge(priority) {
    return `<span class="badge badge-${priority}">${priority}</span>`;
  },

  roleBadge(role) {
    return `<span class="badge badge-${role}">${role}</span>`;
  },

  projectStatusBadge(status) {
    return `<span class="badge badge-${status}">${status}</span>`;
  },

  loading() {
    return '<div class="loading-spinner"><div class="spinner"></div></div>';
  },

  emptyState(icon, title, text, actionHtml = '') {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">${icon}</div>
        <div class="empty-state-title">${title}</div>
        <div class="empty-state-text">${text}</div>
        ${actionHtml}
      </div>
    `;
  },

  appShell(activePage, content) {
    const user = API.getUser();
    if (!user) return content;

    const navItems = [
      { id: 'dashboard', icon: '📊', label: 'Dashboard', path: '/dashboard' },
      { id: 'projects', icon: '📁', label: 'Projects', path: '/projects' },
    ];

    return `
      <div class="app-container">
        <aside class="sidebar" id="sidebar">
          <div class="sidebar-header">
            <a href="#/dashboard" class="sidebar-logo">
              <div class="logo-icon">⚡</div>
              <span class="logo-text">TaskFlow</span>
            </a>
          </div>
          <nav class="sidebar-nav">
            <div class="nav-section-title">Navigation</div>
            ${navItems.map(item => `
              <a href="#${item.path}" class="nav-item ${activePage === item.id ? 'active' : ''}" id="nav-${item.id}">
                <span class="nav-icon">${item.icon}</span>
                ${item.label}
              </a>
            `).join('')}
          </nav>
          <div class="sidebar-footer">
            <div class="user-card">
              <div class="user-avatar" style="background-color: ${user.avatar_color || '#6366f1'}">
                ${this.getInitials(user.name)}
              </div>
              <div class="user-info">
                <div class="user-name">${this.escapeHtml(user.name)}</div>
                <div class="user-role">${user.role} ${user.role === 'admin' ? '👑' : ''}</div>
              </div>
              <button class="btn-logout" onclick="App.logout()" title="Logout" id="btn-logout">⏻</button>
            </div>
          </div>
        </aside>
        <main class="main-content" id="main-content">
          ${content}
        </main>
      </div>
    `;
  },

  modal(id, title, bodyHtml, footerHtml = '') {
    return `
      <div class="modal-overlay" id="${id}-overlay" onclick="UI.closeModal('${id}', event)">
        <div class="modal" onclick="event.stopPropagation()">
          <div class="modal-header">
            <h3 class="modal-title">${title}</h3>
            <button class="modal-close" onclick="UI.closeModal('${id}')">&times;</button>
          </div>
          <div class="modal-body" id="${id}-body">
            ${bodyHtml}
          </div>
          ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
        </div>
      </div>
    `;
  },

  openModal(id) {
    const overlay = document.getElementById(`${id}-overlay`);
    if (overlay) overlay.classList.add('active');
  },

  closeModal(id, event) {
    if (event && event.target !== event.currentTarget) return;
    const overlay = document.getElementById(`${id}-overlay`);
    if (overlay) overlay.classList.remove('active');
  }
};
