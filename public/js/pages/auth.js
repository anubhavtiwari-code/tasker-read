// Auth pages (Login & Register)

const AuthPage = {
  renderLogin() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="auth-page">
        <div class="auth-card fade-in">
          <div class="auth-logo">
            <div class="logo-icon">⚡</div>
            <h1>TaskFlow</h1>
            <p>Sign in to manage your projects</p>
          </div>
          <form class="auth-form" id="login-form" onsubmit="AuthPage.handleLogin(event)">
            <div class="form-group">
              <label class="form-label" for="login-email">Email Address</label>
              <input type="email" id="login-email" class="form-input" placeholder="Enter your email" required autocomplete="email">
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input type="password" id="login-password" class="form-input" placeholder="Enter your password" required autocomplete="current-password">
            </div>
            <button type="submit" class="btn btn-primary" id="login-submit">
              Sign In
            </button>
          </form>
          <div class="auth-switch">
            Don't have an account? <a href="#/register">Create one</a>
          </div>
        </div>
      </div>
    `;
  },

  renderRegister() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="auth-page">
        <div class="auth-card fade-in">
          <div class="auth-logo">
            <div class="logo-icon">⚡</div>
            <h1>TaskFlow</h1>
            <p>Create your account to get started</p>
          </div>
          <form class="auth-form" id="register-form" onsubmit="AuthPage.handleRegister(event)">
            <div class="form-group">
              <label class="form-label" for="register-name">Full Name</label>
              <input type="text" id="register-name" class="form-input" placeholder="Enter your full name" required minlength="2" maxlength="100">
            </div>
            <div class="form-group">
              <label class="form-label" for="register-email">Email Address</label>
              <input type="email" id="register-email" class="form-input" placeholder="Enter your email" required autocomplete="email">
            </div>
            <div class="form-group">
              <label class="form-label" for="register-password">Password</label>
              <input type="password" id="register-password" class="form-input" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password">
            </div>
            <div class="form-group">
              <label class="form-label" for="register-role">Account Role</label>
              <select id="register-role" class="form-select">
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary" id="register-submit">
              Create Account
            </button>
          </form>
          <div class="auth-switch">
            Already have an account? <a href="#/login">Sign in</a>
          </div>
        </div>
      </div>
    `;
  },

  async handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('login-submit');
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    btn.textContent = 'Signing in...';
    btn.disabled = true;

    try {
      const data = await API.login(email, password);
      API.setToken(data.token);
      API.setUser(data.user);
      UI.toast('Welcome back, ' + data.user.name + '!', 'success');
      Router.navigate('/dashboard');
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Sign In';
      btn.disabled = false;
    }
  },

  async handleRegister(e) {
    e.preventDefault();
    const btn = document.getElementById('register-submit');
    const name = document.getElementById('register-name').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const role = document.getElementById('register-role').value;

    btn.textContent = 'Creating account...';
    btn.disabled = true;

    try {
      const data = await API.register(name, email, password, role);
      API.setToken(data.token);
      API.setUser(data.user);
      UI.toast('Account created! Welcome, ' + data.user.name + '!', 'success');
      Router.navigate('/dashboard');
    } catch (error) {
      UI.toast(error.message, 'error');
      btn.textContent = 'Create Account';
      btn.disabled = false;
    }
  }
};
