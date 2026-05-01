// API helper module
const API = {
  baseUrl: '/api',
  
  getToken() {
    return localStorage.getItem('taskflow_token');
  },

  setToken(token) {
    localStorage.setItem('taskflow_token', token);
  },

  removeToken() {
    localStorage.removeItem('taskflow_token');
    localStorage.removeItem('taskflow_user');
  },

  getUser() {
    const user = localStorage.getItem('taskflow_user');
    return user ? JSON.parse(user) : null;
  },

  setUser(user) {
    localStorage.setItem('taskflow_user', JSON.stringify(user));
  },

  isLoggedIn() {
    return !!this.getToken();
  },

  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    const token = this.getToken();
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          this.removeToken();
          window.location.hash = '#/login';
        }
        throw new Error(data.error || 'Request failed');
      }

      return data;
    } catch (error) {
      throw error;
    }
  },

  // Auth
  login(email, password) {
    return this.request('/auth/login', { method: 'POST', body: { email, password } });
  },

  register(name, email, password, role) {
    return this.request('/auth/register', { method: 'POST', body: { name, email, password, role } });
  },

  getMe() {
    return this.request('/auth/me');
  },

  // Projects
  getProjects() {
    return this.request('/projects');
  },

  getProject(id) {
    return this.request(`/projects/${id}`);
  },

  createProject(data) {
    return this.request('/projects', { method: 'POST', body: data });
  },

  updateProject(id, data) {
    return this.request(`/projects/${id}`, { method: 'PUT', body: data });
  },

  deleteProject(id) {
    return this.request(`/projects/${id}`, { method: 'DELETE' });
  },

  addMember(projectId, email, role) {
    return this.request(`/projects/${projectId}/members`, { method: 'POST', body: { email, role } });
  },

  removeMember(projectId, userId) {
    return this.request(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' });
  },

  // Tasks
  getTasks(projectId, filters = {}) {
    const params = new URLSearchParams(filters).toString();
    return this.request(`/tasks/project/${projectId}${params ? '?' + params : ''}`);
  },

  createTask(projectId, data) {
    return this.request(`/tasks/project/${projectId}`, { method: 'POST', body: data });
  },

  updateTask(id, data) {
    return this.request(`/tasks/${id}`, { method: 'PUT', body: data });
  },

  deleteTask(id) {
    return this.request(`/tasks/${id}`, { method: 'DELETE' });
  },

  // Dashboard
  getDashboardStats() {
    return this.request('/dashboard/stats');
  },

  getRecentTasks() {
    return this.request('/dashboard/recent-tasks');
  },

  getOverdueTasks() {
    return this.request('/dashboard/overdue');
  },

  // Users
  getUsers() {
    return this.request('/users');
  }
};
