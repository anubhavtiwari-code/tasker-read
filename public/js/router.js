// Simple hash-based router
const Router = {
  routes: {},
  currentPage: null,

  register(path, handler) {
    this.routes[path] = handler;
  },

  navigate(path) {
    window.location.hash = `#${path}`;
  },

  async handleRoute() {
    const hash = window.location.hash.slice(1) || '/dashboard';
    
    // Auth guard
    if (!API.isLoggedIn() && !hash.startsWith('/login') && !hash.startsWith('/register')) {
      window.location.hash = '#/login';
      return;
    }

    if (API.isLoggedIn() && (hash === '/login' || hash === '/register')) {
      window.location.hash = '#/dashboard';
      return;
    }

    // Match route
    let matchedRoute = null;
    let params = {};

    for (const [pattern, handler] of Object.entries(this.routes)) {
      const regex = new RegExp('^' + pattern.replace(/:\w+/g, '([^/]+)') + '$');
      const match = hash.match(regex);
      if (match) {
        matchedRoute = handler;
        const paramNames = (pattern.match(/:\w+/g) || []).map(p => p.slice(1));
        paramNames.forEach((name, i) => {
          params[name] = match[i + 1];
        });
        break;
      }
    }

    if (matchedRoute) {
      this.currentPage = hash;
      await matchedRoute(params);
    } else {
      window.location.hash = '#/dashboard';
    }
  },

  init() {
    window.addEventListener('hashchange', () => this.handleRoute());
    this.handleRoute();
  }
};
