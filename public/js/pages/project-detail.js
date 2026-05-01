// Project Detail page with Kanban board

const ProjectDetailPage = {
  project: null,
  tasks: [],
  members: [],
  activeTab: 'board',

  async render(params) {
    const app = document.getElementById('app');
    app.innerHTML = UI.appShell('projects', `
      <div class="page-header">
        <div class="detail-header">
          <button class="back-btn" onclick="Router.navigate('/projects')">←</button>
          <div>
            <h1 class="page-title" id="project-title">Loading...</h1>
            <p class="page-subtitle" id="project-subtitle"></p>
          </div>
        </div>
        <div style="display: flex; gap: 10px; align-items: center;">
          <button class="mobile-menu-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰</button>
          <button class="btn btn-primary" onclick="ProjectDetailPage.showCreateTaskModal()" id="btn-add-task">
            + Add Task
          </button>
        </div>
      </div>
      <div class="page-body" id="project-detail-content">
        ${UI.loading()}
      </div>
    `);

    await this.loadProject(params.id);
  },

  async loadProject(id) {
    try {
      const [project, tasks] = await Promise.all([
        API.getProject(id),
        API.getTasks(id)
      ]);

      this.project = project;
      this.tasks = tasks;
      this.members = project.members || [];
      this.renderContent();
    } catch (error) {
      document.getElementById('project-detail-content').innerHTML = 
        UI.emptyState('❌', 'Failed to load project', error.message);
    }
  },

  renderContent() {
    const project = this.project;
    const user = API.getUser();
    const isAdmin = user.role === 'admin' || this.members.some(m => m.id === user.id && m.role === 'admin');

    document.getElementById('project-title').innerHTML = `${UI.escapeHtml(project.name)} ${UI.projectStatusBadge(project.status)}`;
    document.getElementById('project-subtitle').textContent = project.description || 'No description';

    const container = document.getElementById('project-detail-content');

    // Stats bar
    const stats = project.task_stats;
    const totalTasks = parseInt(stats.total) || 0;
    const doneTasks = parseInt(stats.done) || 0;
    const progress = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    container.innerHTML = `
      <div class="stats-grid fade-in" style="margin-bottom: 20px;">
        <div class="card stat-card accent" style="padding: 16px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div class="stat-value" style="font-size: 1.5rem;">${totalTasks}</div>
              <div class="stat-label">Total Tasks</div>
            </div>
            <div class="stat-icon">📋</div>
          </div>
        </div>
        <div class="card stat-card success" style="padding: 16px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div class="stat-value" style="font-size: 1.5rem;">${progress}%</div>
              <div class="stat-label">Complete</div>
            </div>
            <div class="stat-icon">✓</div>
          </div>
        </div>
        <div class="card stat-card danger" style="padding: 16px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div class="stat-value" style="font-size: 1.5rem;">${stats.overdue}</div>
              <div class="stat-label">Overdue</div>
            </div>
            <div class="stat-icon">🔥</div>
          </div>
        </div>
        <div class="card stat-card info" style="padding: 16px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <div>
              <div class="stat-value" style="font-size: 1.5rem;">${this.members.length}</div>
              <div class="stat-label">Members</div>
            </div>
            <div class="stat-icon">👥</div>
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="detail-tabs">
        <button class="tab-btn ${this.activeTab === 'board' ? 'active' : ''}" onclick="ProjectDetailPage.switchTab('board')">📋 Board</button>
        <button class="tab-btn ${this.activeTab === 'list' ? 'active' : ''}" onclick="ProjectDetailPage.switchTab('list')">📑 List</button>
        <button class="tab-btn ${this.activeTab === 'members' ? 'active' : ''}" onclick="ProjectDetailPage.switchTab('members')">👥 Members</button>
        ${isAdmin ? `<button class="tab-btn ${this.activeTab === 'settings' ? 'active' : ''}" onclick="ProjectDetailPage.switchTab('settings')">⚙️ Settings</button>` : ''}
      </div>

      <div id="tab-content" class="fade-in"></div>

      <!-- Create Task Modal -->
      ${UI.modal('create-task', 'Create New Task', `
        <form id="create-task-form" onsubmit="ProjectDetailPage.handleCreateTask(event)">
          <div class="form-group">
            <label class="form-label" for="task-title">Task Title *</label>
            <input type="text" id="task-title" class="form-input" placeholder="What needs to be done?" required maxlength="300">
          </div>
          <div class="form-group">
            <label class="form-label" for="task-description">Description</label>
            <textarea id="task-description" class="form-textarea" placeholder="Add more details..."></textarea>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="task-status">Status</label>
              <select id="task-status" class="form-select">
                <option value="todo">To Do</option>
                <option value="in-progress">In Progress</option>
                <option value="review">Review</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="task-priority">Priority</label>
              <select id="task-priority" class="form-select">
                <option value="low">Low</option>
                <option value="medium" selected>Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="task-assignee">Assign To</label>
              <select id="task-assignee" class="form-select">
                <option value="">Unassigned</option>
                ${this.members.map(m => `<option value="${m.id}">${UI.escapeHtml(m.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="task-due">Due Date</label>
              <input type="date" id="task-due" class="form-input">
            </div>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;" id="create-task-submit">Create Task</button>
        </form>
      `)}

      <!-- Edit Task Modal -->
      ${UI.modal('edit-task', 'Edit Task', '<div id="edit-task-form-container"></div>')}

      <!-- Add Member Modal -->
      ${UI.modal('add-member', 'Add Team Member', `
        <form id="add-member-form" onsubmit="ProjectDetailPage.handleAddMember(event)">
          <div class="form-group">
            <label class="form-label" for="member-email">Member Email *</label>
            <input type="email" id="member-email" class="form-input" placeholder="Enter team member's email" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="member-role">Role</label>
            <select id="member-role" class="form-select">
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;" id="add-member-submit">Add Member</button>
        </form>
      `)}
    `;

    this.renderTab();
  },

  switchTab(tab) {
    this.activeTab = tab;
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    this.renderTab();
  },

  renderTab() {
    const tabContent = document.getElementById('tab-content');
    switch (this.activeTab) {
      case 'board': this.renderBoard(tabContent); break;
      case 'list': this.renderList(tabContent); break;
      case 'members': this.renderMembers(tabContent); break;
      case 'settings': this.renderSettings(tabContent); break;
    }
  },

  renderBoard(container) {
    const columns = [
      { key: 'todo', title: 'To Do', dot: 'todo' },
      { key: 'in-progress', title: 'In Progress', dot: 'in-progress' },
      { key: 'review', title: 'Review', dot: 'review' },
      { key: 'done', title: 'Done', dot: 'done' }
    ];

    container.innerHTML = `
      <div class="kanban-board">
        ${columns.map(col => {
          const colTasks = this.tasks.filter(t => t.status === col.key);
          return `
            <div class="kanban-column">
              <div class="kanban-column-header">
                <span class="kanban-column-title">
                  <span class="column-dot ${col.dot}"></span>
                  ${col.title}
                </span>
                <span class="kanban-count">${colTasks.length}</span>
              </div>
              <div class="kanban-tasks">
                ${colTasks.length === 0 
                  ? '<p style="text-align: center; color: var(--text-muted); font-size: 0.82rem; padding: 20px 0;">No tasks</p>'
                  : colTasks.map(task => this.renderTaskCard(task)).join('')
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  },

  renderTaskCard(task) {
    const isOverdue = UI.isOverdue(task.due_date, task.status);
    return `
      <div class="task-card" onclick="ProjectDetailPage.showEditTaskModal(${task.id})">
        <div style="display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; margin-bottom: 6px;">
          ${UI.priorityBadge(task.priority)}
        </div>
        <div class="task-title">${UI.escapeHtml(task.title)}</div>
        <div class="task-meta">
          ${task.assigned_to_name 
            ? `<div class="task-assignee">
                <div class="task-assignee-avatar" style="background-color: ${task.assigned_to_color || '#6366f1'}">${UI.getInitials(task.assigned_to_name)}</div>
                ${UI.escapeHtml(task.assigned_to_name)}
              </div>`
            : '<span style="font-size: 0.78rem; color: var(--text-muted);">Unassigned</span>'
          }
          ${task.due_date 
            ? `<span class="task-due ${isOverdue ? 'overdue' : ''}">📅 ${UI.formatRelativeDate(task.due_date)}</span>`
            : ''
          }
        </div>
      </div>
    `;
  },

  renderList(container) {
    if (this.tasks.length === 0) {
      container.innerHTML = UI.emptyState('📋', 'No tasks yet', 'Click "+ Add Task" to create one.');
      return;
    }

    container.innerHTML = `
      <div class="table-container">
        <table class="data-table">
          <thead>
            <tr>
              <th>Task</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th>Due Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${this.tasks.map(task => `
              <tr>
                <td>
                  <div style="font-weight: 600;">${UI.escapeHtml(task.title)}</div>
                  ${task.description ? `<div style="font-size: 0.78rem; color: var(--text-muted); margin-top: 2px;">${UI.escapeHtml(task.description).substring(0, 80)}</div>` : ''}
                </td>
                <td>${UI.statusBadge(task.status)}</td>
                <td>${UI.priorityBadge(task.priority)}</td>
                <td>
                  ${task.assigned_to_name 
                    ? `<div class="task-assignee">
                        <div class="task-assignee-avatar" style="background-color: ${task.assigned_to_color || '#6366f1'}">${UI.getInitials(task.assigned_to_name)}</div>
                        ${UI.escapeHtml(task.assigned_to_name)}
                      </div>`
                    : '<span style="color: var(--text-muted);">—</span>'
                  }
                </td>
                <td>
                  <span class="${UI.isOverdue(task.due_date, task.status) ? 'task-due overdue' : ''}">${UI.formatDate(task.due_date)}</span>
                </td>
                <td>
                  <div style="display: flex; gap: 6px;">
                    <button class="btn btn-ghost btn-sm" onclick="ProjectDetailPage.showEditTaskModal(${task.id})">✏️</button>
                    <button class="btn btn-ghost btn-sm" onclick="ProjectDetailPage.deleteTask(${task.id})" style="color: var(--danger);">🗑️</button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  },

  renderMembers(container) {
    const user = API.getUser();
    const isAdmin = user.role === 'admin' || this.members.some(m => m.id === user.id && m.role === 'admin');

    container.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
        <h3 style="font-weight: 600;">Team Members (${this.members.length})</h3>
        ${isAdmin ? '<button class="btn btn-secondary btn-sm" onclick="UI.openModal(\'add-member\')">+ Add Member</button>' : ''}
      </div>
      <div class="members-list">
        ${this.members.map(m => `
          <div class="member-row">
            <div class="user-avatar" style="background-color: ${m.avatar_color || '#6366f1'}">${UI.getInitials(m.name)}</div>
            <div class="member-details">
              <div class="member-name">${UI.escapeHtml(m.name)}</div>
              <div class="member-email">${UI.escapeHtml(m.email)}</div>
            </div>
            ${UI.roleBadge(m.role)}
            ${isAdmin && m.id !== user.id 
              ? `<button class="btn btn-ghost btn-icon" onclick="ProjectDetailPage.removeMember(${m.id})" title="Remove member" style="color: var(--danger);">✕</button>`
              : ''
            }
          </div>
        `).join('')}
      </div>
    `;
  },

  renderSettings(container) {
    const p = this.project;
    container.innerHTML = `
      <div class="card" style="max-width: 600px;">
        <h3 style="font-weight: 700; margin-bottom: 20px;">Project Settings</h3>
        <form onsubmit="ProjectDetailPage.handleUpdateProject(event)">
          <div class="form-group">
            <label class="form-label" for="edit-name">Project Name</label>
            <input type="text" id="edit-name" class="form-input" value="${UI.escapeHtml(p.name)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-description">Description</label>
            <textarea id="edit-description" class="form-textarea">${UI.escapeHtml(p.description || '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="edit-status">Status</label>
            <select id="edit-status" class="form-select">
              <option value="active" ${p.status === 'active' ? 'selected' : ''}>Active</option>
              <option value="completed" ${p.status === 'completed' ? 'selected' : ''}>Completed</option>
              <option value="archived" ${p.status === 'archived' ? 'selected' : ''}>Archived</option>
            </select>
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="submit" class="btn btn-primary" id="update-project-submit">Save Changes</button>
            <button type="button" class="btn btn-danger" onclick="ProjectDetailPage.deleteProject()">Delete Project</button>
          </div>
        </form>
      </div>
    `;
  },

  showCreateTaskModal() {
    UI.openModal('create-task');
  },

  showEditTaskModal(taskId) {
    const task = this.tasks.find(t => t.id === taskId);
    if (!task) return;

    const formContainer = document.getElementById('edit-task-form-container');
    formContainer.innerHTML = `
      <form onsubmit="ProjectDetailPage.handleUpdateTask(event, ${task.id})">
        <div class="form-group">
          <label class="form-label">Task Title *</label>
          <input type="text" class="form-input" value="${UI.escapeHtml(task.title)}" id="edit-task-title" required>
        </div>
        <div class="form-group">
          <label class="form-label">Description</label>
          <textarea class="form-textarea" id="edit-task-description">${UI.escapeHtml(task.description || '')}</textarea>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Status</label>
            <select class="form-select" id="edit-task-status">
              <option value="todo" ${task.status === 'todo' ? 'selected' : ''}>To Do</option>
              <option value="in-progress" ${task.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
              <option value="review" ${task.status === 'review' ? 'selected' : ''}>Review</option>
              <option value="done" ${task.status === 'done' ? 'selected' : ''}>Done</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Priority</label>
            <select class="form-select" id="edit-task-priority">
              <option value="low" ${task.priority === 'low' ? 'selected' : ''}>Low</option>
              <option value="medium" ${task.priority === 'medium' ? 'selected' : ''}>Medium</option>
              <option value="high" ${task.priority === 'high' ? 'selected' : ''}>High</option>
              <option value="critical" ${task.priority === 'critical' ? 'selected' : ''}>Critical</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Assign To</label>
            <select class="form-select" id="edit-task-assignee">
              <option value="">Unassigned</option>
              ${this.members.map(m => `<option value="${m.id}" ${task.assigned_to === m.id ? 'selected' : ''}>${UI.escapeHtml(m.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Due Date</label>
            <input type="date" class="form-input" id="edit-task-due" value="${task.due_date ? task.due_date.split('T')[0] : ''}">
          </div>
        </div>
        <div style="display: flex; gap: 10px;">
          <button type="submit" class="btn btn-primary" style="flex: 1;" id="update-task-submit">Update Task</button>
          <button type="button" class="btn btn-danger" onclick="ProjectDetailPage.deleteTask(${task.id})">Delete</button>
        </div>
      </form>
    `;
    UI.openModal('edit-task');
  },

  async handleCreateTask(e) {
    e.preventDefault();
    const btn = document.getElementById('create-task-submit');
    btn.textContent = 'Creating...';
    btn.disabled = true;

    try {
      const data = {
        title: document.getElementById('task-title').value,
        description: document.getElementById('task-description').value,
        status: document.getElementById('task-status').value,
        priority: document.getElementById('task-priority').value,
        assigned_to: document.getElementById('task-assignee').value || null,
        due_date: document.getElementById('task-due').value || null
      };

      const task = await API.createTask(this.project.id, data);
      this.tasks.unshift(task);
      UI.toast('Task created!', 'success');
      UI.closeModal('create-task');
      // Reset form
      document.getElementById('create-task-form').reset();
      this.renderTab();
      // Update stats
      this.loadProject(this.project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Create Task';
      btn.disabled = false;
    }
  },

  async handleUpdateTask(e, taskId) {
    e.preventDefault();
    const btn = document.getElementById('update-task-submit');
    btn.textContent = 'Updating...';
    btn.disabled = true;

    try {
      const data = {
        title: document.getElementById('edit-task-title').value,
        description: document.getElementById('edit-task-description').value,
        status: document.getElementById('edit-task-status').value,
        priority: document.getElementById('edit-task-priority').value,
        assigned_to: document.getElementById('edit-task-assignee').value || null,
        due_date: document.getElementById('edit-task-due').value || null
      };

      const updatedTask = await API.updateTask(taskId, data);
      const idx = this.tasks.findIndex(t => t.id === taskId);
      if (idx !== -1) this.tasks[idx] = updatedTask;
      
      UI.toast('Task updated!', 'success');
      UI.closeModal('edit-task');
      this.renderTab();
      this.loadProject(this.project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Update Task';
      btn.disabled = false;
    }
  },

  async deleteTask(taskId) {
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      await API.deleteTask(taskId);
      this.tasks = this.tasks.filter(t => t.id !== taskId);
      UI.toast('Task deleted', 'success');
      UI.closeModal('edit-task');
      this.renderTab();
      this.loadProject(this.project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
    }
  },

  async handleAddMember(e) {
    e.preventDefault();
    const btn = document.getElementById('add-member-submit');
    btn.textContent = 'Adding...';
    btn.disabled = true;

    try {
      const email = document.getElementById('member-email').value;
      const role = document.getElementById('member-role').value;
      await API.addMember(this.project.id, email, role);
      UI.toast('Member added!', 'success');
      UI.closeModal('add-member');
      document.getElementById('add-member-form').reset();
      await this.loadProject(this.project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Add Member';
      btn.disabled = false;
    }
  },

  async removeMember(userId) {
    if (!confirm('Remove this member from the project?')) return;

    try {
      await API.removeMember(this.project.id, userId);
      UI.toast('Member removed', 'success');
      await this.loadProject(this.project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
    }
  },

  async handleUpdateProject(e) {
    e.preventDefault();
    const btn = document.getElementById('update-project-submit');
    btn.textContent = 'Saving...';
    btn.disabled = true;

    try {
      await API.updateProject(this.project.id, {
        name: document.getElementById('edit-name').value,
        description: document.getElementById('edit-description').value,
        status: document.getElementById('edit-status').value
      });
      UI.toast('Project updated!', 'success');
      await this.loadProject(this.project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Save Changes';
      btn.disabled = false;
    }
  },

  async deleteProject() {
    if (!confirm('Are you sure? This will delete the project and ALL its tasks permanently.')) return;
    if (!confirm('This action cannot be undone. Continue?')) return;

    try {
      await API.deleteProject(this.project.id);
      UI.toast('Project deleted', 'success');
      Router.navigate('/projects');
    } catch (error) {
      UI.toast(error.message, 'error');
    }
  }
};
