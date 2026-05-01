// Projects listing page

const ProjectsPage = {
  async render() {
    const app = document.getElementById('app');
    app.innerHTML = UI.appShell('projects', `
      <div class="page-header">
        <div>
          <h1 class="page-title">📁 Projects</h1>
          <p class="page-subtitle">Manage your projects and teams</p>
        </div>
        <div style="display: flex; gap: 10px; align-items: center;">
          <button class="mobile-menu-btn" onclick="document.getElementById('sidebar').classList.toggle('open')">☰</button>
          <button class="btn btn-primary" onclick="ProjectsPage.showCreateModal()" id="btn-create-project">
            + New Project
          </button>
        </div>
      </div>
      <div class="page-body" id="projects-content">
        ${UI.loading()}
      </div>
    `);

    await this.loadProjects();
  },

  async loadProjects() {
    try {
      const projects = await API.getProjects();
      this.renderProjects(projects);
    } catch (error) {
      document.getElementById('projects-content').innerHTML = 
        UI.emptyState('❌', 'Failed to load projects', error.message);
    }
  },

  renderProjects(projects) {
    const container = document.getElementById('projects-content');
    
    // Always include the modal HTML so it is available even when there are no projects
    const modalHtml = UI.modal('create-project', 'Create New Project', `
      <form id="create-project-form" onsubmit="ProjectsPage.handleCreate(event)">
        <div class="form-group">
          <label class="form-label" for="project-name">Project Name *</label>
          <input type="text" id="project-name" class="form-input" placeholder="e.g. Website Redesign" required maxlength="200">
        </div>
        <div class="form-group">
          <label class="form-label" for="project-desc">Description</label>
          <textarea id="project-desc" class="form-textarea" placeholder="What's this project about?"></textarea>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%;" id="create-project-submit">Create Project</button>
      </form>
    `);

    if (projects.length === 0) {
      container.innerHTML = UI.emptyState(
        '📁', 
        'No projects yet', 
        'Create your first project to get started.',
        '<button class="btn btn-primary" onclick="ProjectsPage.showCreateModal()">+ Create Project</button>'
      ) + modalHtml;
      return;
    }

    container.innerHTML = `
      <div class="projects-grid fade-in">
        ${projects.map(p => {
          const progress = p.task_count > 0 ? Math.round((p.completed_tasks / p.task_count) * 100) : 0;
          return `
            <div class="card card-clickable project-card" onclick="Router.navigate('/projects/${p.id}')">
              <div class="project-card-header">
                <div>
                  <div class="project-name">${UI.escapeHtml(p.name)}</div>
                  ${UI.projectStatusBadge(p.status)}
                </div>
              </div>
              <div class="project-desc">${UI.escapeHtml(p.description || 'No description')}</div>
              <div class="project-meta">
                <span class="project-meta-item">👥 ${p.member_count} member${p.member_count !== 1 ? 's' : ''}</span>
                <span class="project-meta-item">📋 ${p.task_count} task${p.task_count !== 1 ? 's' : ''}</span>
                <span class="project-meta-item">✓ ${progress}%</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" style="width: ${progress}%"></div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
      ${modalHtml}
    `;
  },

  showCreateModal() {
    // Check if modal exists, if not reload
    if (!document.getElementById('create-project-overlay')) {
      this.render();
      setTimeout(() => UI.openModal('create-project'), 100);
      return;
    }
    UI.openModal('create-project');
  },

  async handleCreate(e) {
    e.preventDefault();
    const btn = document.getElementById('create-project-submit');
    const name = document.getElementById('project-name').value;
    const description = document.getElementById('project-desc').value;

    btn.textContent = 'Creating...';
    btn.disabled = true;

    try {
      const project = await API.createProject({ name, description });
      UI.toast('Project "' + project.name + '" created!', 'success');
      UI.closeModal('create-project');
      Router.navigate('/projects/' + project.id);
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Create Project';
      btn.disabled = false;
    }
  }
};
