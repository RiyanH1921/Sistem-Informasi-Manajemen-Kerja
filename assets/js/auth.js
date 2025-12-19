// Simple prototyping auth and attendance logic using localStorage
(function(){
  // Helpers
  function getUsers(){
    return JSON.parse(localStorage.getItem('users') || '[]');
  }
  function saveUsers(users){
    localStorage.setItem('users', JSON.stringify(users));
  }
  function getTokens(){
    return JSON.parse(localStorage.getItem('pwResetTokens') || '{}');
  }
  function saveTokens(t){ localStorage.setItem('pwResetTokens', JSON.stringify(t)); }
  // Create default admin for testing if no users exist
  if(getUsers().length === 0){
    saveUsers([{name:'Admin',email:'admin@example.com',password:'admin123',role:'admin'}]);
    console.info('Default admin user created: admin@example.com / admin123');
  }
  function showMessage(el, text, isError){
    if(!el) return;
    el.style.display = 'block';
    el.style.color = isError ? '#b33' : '#1a7';
    el.textContent = text;
    setTimeout(()=> el.style.display = 'none', 5000);
  }

  // Register
  var registerForm = document.getElementById('register-form');
  if(registerForm){
    registerForm.addEventListener('submit', function(e){
      e.preventDefault();
      var name = this.name.value.trim();
      var email = this.email.value.trim().toLowerCase();
      var role = this.role.value;
      var pw = this.password.value;
      var pw2 = this.password2.value;
      var msg = document.getElementById('register-message');
      if(!email || !pw || pw !== pw2 || !role){
        showMessage(msg, 'Periksa input: email, kata sandi, dan jabatan harus diisi / cocok', true);
        return;
      }
      var users = getUsers();
      if(users.find(u=>u.email===email)){ showMessage(msg,'Email sudah terdaftar', true); return; }
      users.push({name:name,email:email,password:pw,role:role});
      saveUsers(users);
      showMessage(msg,'Akun berhasil dibuat, dialihkan ke halaman masuk...');
      setTimeout(()=> window.location.href = 'login.html', 1200);
    });
  }

  // Login
  var loginForm = document.getElementById('login-form');
  if(loginForm){
    loginForm.addEventListener('submit', function(e){
      e.preventDefault();
      var email = this.email.value.trim().toLowerCase();
      var pw = this.password.value;
      var msg = document.getElementById('login-message');
      var users = getUsers();
      var user = users.find(u=>u.email===email && u.password===pw);
      if(!user){ showMessage(msg,'Email atau kata sandi salah', true); return; }
      // success
      var token = 't_' + Math.random().toString(36).slice(2) + Date.now();
      localStorage.setItem('authToken', token);
      localStorage.setItem('authUserEmail', email);
      showMessage(msg,'Masuk berhasil, mengalihkan...');
      setTimeout(()=> window.location.href = '../absensi/index.html', 800);
    });
  }

  // Forgot password
  var forgotForm = document.getElementById('forgot-form');
  if(forgotForm){
    forgotForm.addEventListener('submit', function(e){
      e.preventDefault();
      var email = this.email.value.trim().toLowerCase();
      var msg = document.getElementById('forgot-message');
      var users = getUsers();
      var user = users.find(u=>u.email===email);
      if(!user){ showMessage(msg,'Alamat email tidak ditemukan', true); return; }
      var token = 'r_' + Math.random().toString(36).slice(2);
      var tokens = getTokens(); tokens[token] = email; saveTokens(tokens);
      // Simulate sending email by showing reset link on-screen.
      var link = location.origin + location.pathname.replace(/auth\/forgot-password.html$/,'') + 'auth/reset-password.html?token=' + token;
      showMessage(msg,'Tautan reset dibuat. (Simulasi) Buka: ' + link);
    });
  }

  // Reset password
  var resetForm = document.getElementById('reset-form');
  if(resetForm){
    // check token
    var params = new URLSearchParams(location.search);
    var token = params.get('token');
    var tokens = getTokens();
    var msg = document.getElementById('reset-message');
    if(!token || !tokens[token]){ showMessage(msg,'Tautan reset tidak valid atau sudah kedaluwarsa', true); }
    resetForm.addEventListener('submit', function(e){
      e.preventDefault();
      var pw = this.password.value;
      var pw2 = this.password2.value;
      if(!pw || pw !== pw2){ showMessage(msg,'Password tidak cocok', true); return; }
      var email = tokens[token];
      var users = getUsers();
      var user = users.find(u=>u.email===email);
      if(!user){ showMessage(msg,'User tidak ditemukan', true); return; }
      user.password = pw; saveUsers(users);
      delete tokens[token]; saveTokens(tokens);
      showMessage(msg,'Kata sandi berhasil diubah, dialihkan ke masuk...');
      setTimeout(()=> window.location.href = 'login.html', 1200);
    });
  }

  // Attendance & protection
  function protectPage(){
    var token = localStorage.getItem('authToken');
    if(!token){
      var base = (location.pathname.indexOf('/absensi/') !== -1) ? '../auth/login.html' : '/auth/login.html';
      window.location.href = base;
      return false;
    }
    return true;
  }
  if(location.pathname.indexOf('/absensi/') !== -1){
    // page protection
    if(!protectPage()) return;
    var emailEl = document.getElementById('user-email');
    var email = localStorage.getItem('authUserEmail') || '';
    if(emailEl) emailEl.textContent = email;

    var logEl = document.getElementById('attendance-log');
    function renderLogs(){
      var logs = JSON.parse(localStorage.getItem('attendance') || '[]').filter(l=>l.email===email);
      if(!logEl) return;
      logEl.innerHTML = logs.slice().reverse().map(l=>'<div style="padding:8px;border-bottom:1px solid #eee">'+(new Date(l.time)).toLocaleString()+' — <strong>'+ (l.type==='in' ? 'Check In':'Check Out') +'</strong></div>').join('');
    }
    renderLogs();

    document.getElementById('check-in').addEventListener('click', function(){
      var logs = JSON.parse(localStorage.getItem('attendance') || '[]');
      logs.push({email:email,type:'in',time:Date.now()}); localStorage.setItem('attendance', JSON.stringify(logs)); renderLogs();
    });
    document.getElementById('check-out').addEventListener('click', function(){
      var logs = JSON.parse(localStorage.getItem('attendance') || '[]');
      logs.push({email:email,type:'out',time:Date.now()}); localStorage.setItem('attendance', JSON.stringify(logs)); renderLogs();
    });
    document.getElementById('logout').addEventListener('click', function(){
      localStorage.removeItem('authToken'); localStorage.removeItem('authUserEmail'); window.location.href = '../auth/login.html';
    });
  }
})();