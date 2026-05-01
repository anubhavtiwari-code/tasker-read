// Main App entry point

const App = {
  init() {
    // Register routes
    Router.register('/login', () => AuthPage.renderLogin());
    Router.register('/register', () => AuthPage.renderRegister());
    Router.register('/dashboard', () => DashboardPage.render());
    Router.register('/projects', () => ProjectsPage.render());
    Router.register('/projects/:id', (params) => ProjectDetailPage.render(params));

    // Start router
    Router.init();
  },

  logout() {
    API.removeToken();
    UI.toast('Logged out successfully', 'info');
    Router.navigate('/login');
  }
};

// Start the app
document.addEventListener('DOMContentLoaded', () => App.init());
