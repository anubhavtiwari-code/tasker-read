// Dashboard page

const DashboardPage = {
  async render() {
    const app = document.getElementById('app');
    app.innerHTML = UI.appShell('dashboard', `
      <div class="page-header">
        <div>
          <h1 class="page-title">📊 Dashboard</h1>
          <p class="page-subtitle">Overview of your projects and tasks</p>
        </div>
        <button class="mobile-menu-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰</button>
      </div>
      <div class="page-body" id="dashboard-content">
        ${UI.loading()}
      </div>
    `);

    await this.loadData();
  },

  async loadData() {
    try {
      const [stats, recentTasks, overdueTasks] = await Promise.all([
        API.getDashboardStats(),
        API.getRecentTasks(),
        API.getOverdueTasks()
      ]);

      this.renderContent(stats, recentTasks, overdueTasks);
    } catch (error) {
      document.getElementById('dashboard-content').innerHTML = 
        UI.emptyState('❌', 'Failed to load', error.message);
    }
  },

  renderContent(stats, recentTasks, overdueTasks) {
    const container = document.getElementById('dashboard-content');
    const p = stats.projects;
    const t = stats.tasks;
    const m = stats.my_tasks;

    container.innerHTML = `
      <div class="stats-grid fade-in">
        <div class="card stat-card accent">
          <div class="stat-icon">📁</div>
          <div class="stat-value">${p.total_projects}</div>
          <div class="stat-label">Total Projects (${p.active_projects} active)</div>
        </div>
        <div class="card stat-card info">
          <div class="stat-icon">📋</div>
          <div class="stat-value">${t.total_tasks}</div>
          <div class="stat-label">Total Tasks</div>
        </div>
        <div class="card stat-card success">
          <div class="stat-icon">✓</div>
          <div class="stat-value">${t.done_tasks}</div>
          <div class="stat-label">Completed Tasks</div>
        </div>
        <div class="card stat-card warning">
          <div class="stat-icon">⏳</div>
          <div class="stat-value">${m.my_pending}</div>
          <div class="stat-label">My Pending Tasks</div>
        </div>
        <div class="card stat-card danger">
          <div class="stat-icon">🔥</div>
          <div class="stat-value">${t.overdue_tasks}</div>
          <div class="stat-label">Overdue Tasks</div>
        </div>
      </div>

      <!-- Status Breakdown -->
      <div class="card fade-in" style="margin-bottom: 24px;">
        <div class="section-header">
          <h3 class="section-title">📈 Task Status Breakdown</h3>
        </div>
        <div class="stats-grid" style="margin-bottom: 0;">
          <div style="text-align: center; padding: 12px;">
            <div style="font-size: 1.4rem; font-weight: 700; color: var(--text-muted)">${t.todo_tasks}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted)">To Do</div>
            <div style="height: 4px; background: var(--text-muted); border-radius: 4px; margin-top: 8px; opacity: 0.3;"></div>
          </div>
          <div style="text-align: center; padding: 12px;">
            <div style="font-size: 1.4rem; font-weight: 700; color: var(--info)">${t.in_progress_tasks}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted)">In Progress</div>
            <div style="height: 4px; background: var(--info); border-radius: 4px; margin-top: 8px; opacity: 0.5;"></div>
          </div>
          <div style="text-align: center; padding: 12px;">
            <div style="font-size: 1.4rem; font-weight: 700; color: var(--warning)">${t.review_tasks}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted)">Review</div>
            <div style="height: 4px; background: var(--warning); border-radius: 4px; margin-top: 8px; opacity: 0.5;"></div>
          </div>
          <div style="text-align: center; padding: 12px;">
            <div style="font-size: 1.4rem; font-weight: 700; color: var(--success)">${t.done_tasks}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted)">Done</div>
            <div style="height: 4px; background: var(--success); border-radius: 4px; margin-top: 8px; opacity: 0.5;"></div>
          </div>
        </div>
      </div>

      <div class="dashboard-grid fade-in">
        <!-- Recent Tasks -->
        <div class="card">
          <div class="section-header">
            <h3 class="section-title">🕐 Recent Tasks</h3>
          </div>
          ${recentTasks.length === 0 
            ? '<p style="color: var(--text-muted); font-size: 0.88rem;">No tasks yet. Create a project and add tasks to get started!</p>'
            : `<div style="display: flex; flex-direction: column; gap: 8px;">
                ${recentTasks.map(task => `
                  <div class="task-card" onclick="Router.navigate('/projects/${task.project_id}')" style="margin: 0;">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                      <span class="task-title" style="margin-bottom: 0;">${UI.escapeHtml(task.title)}</span>
                      ${UI.priorityBadge(task.priority)}
                    </div>
                    <div class="task-meta">
                      <span style="font-size: 0.78rem; color: var(--text-muted);">📁 ${UI.escapeHtml(task.project_name)}</span>
                      ${UI.statusBadge(task.status)}
                    </div>
                  </div>
                `).join('')}
              </div>`
          }
        </div>

        <!-- Overdue Tasks -->
        <div class="card">
          <div class="section-header">
            <h3 class="section-title">🔥 Overdue Tasks</h3>
          </div>
          ${overdueTasks.length === 0 
            ? '<p style="color: var(--text-muted); font-size: 0.88rem;">No overdue tasks — great job! 🎉</p>'
            : `<div style="display: flex; flex-direction: column; gap: 8px;">
                ${overdueTasks.map(task => `
                  <div class="task-card" onclick="Router.navigate('/projects/${task.project_id}')" style="border-color: rgba(239, 68, 68, 0.2);">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
                      <span class="task-title" style="margin-bottom: 0;">${UI.escapeHtml(task.title)}</span>
                      ${UI.priorityBadge(task.priority)}
                    </div>
                    <div class="task-meta">
                      <span style="font-size: 0.78rem; color: var(--text-muted);">📁 ${UI.escapeHtml(task.project_name)}</span>
                      <span class="task-due overdue">📅 ${UI.formatRelativeDate(task.due_date)}</span>
                    </div>
                  </div>
                `).join('')}
              </div>`
          }
        </div>
      </div>
    `;
  }
};
