/**
 * views-auth.js — Shell aplikasi (Sidebar + Topbar + Mobile Bottom Nav)
 * serta halaman Masuk/Daftar (Email+Password & Google Sign-In), Akses Darurat, & Verifikasi QR Publik.
 */
(function () {
  var SI = window.SI, Ikon = window.Ikon, esc = SI.esc;

  // ---------- Shell Aplikasi (Murid & Admin) ----------
  window.Shell = {
    terpasang: false,
    peranAktif: '',
    pastikan: function (routeId, judul) {
      var boot = SI.Sesi.boot;
      var me = (boot && boot.me) || SI.Sesi.me || { nama_lengkap: 'Pengguna', role: 'murid' };
      var root = document.getElementById('appRoot');
      if (!this.terpasang || this.peranAktif !== me.role || !document.getElementById('pageContent')) {
        this.peranAktif = me.role;
        this.terpasang = true;
        var menu = (boot && boot.menu) || [];
        var badge = (boot && boot.badge) || {};
        var grupOrder = [];
        var grupMap = {};
        menu.forEach(function (m) {
          var g = m.grup || 'Menu';
          if (!grupMap[g]) { grupMap[g] = []; grupOrder.push(g); }
          grupMap[g].push(m);
        });
        var navHtml = grupOrder.map(function (g) {
          var itemsHtml = grupMap[g].map(function (m) {
            var b = badge[m.id] ? '<span class="nav-badge">' + badge[m.id] + '</span>' : '';
            return '<a class="nav-item" data-nav="' + m.id + '" href="#/' + m.id + '" title="' + esc(m.label) + '" aria-label="' + esc(m.label) + '">' +
              Ikon(m.ikon, 18) + '<span class="nav-label">' + esc(m.label) + '</span>' + b + '</a>';
          }).join('');
          return '<div class="sb-group">' +
            (grupOrder.length > 1 ? '<div class="sb-group-label">' + esc(g) + '</div>' : '') +
            itemsHtml + '</div>';
        }).join('');

        var bnavItems = me.role === 'murid'
          ? [
              { id: 'murid-dashboard', label: 'Beranda', ikon: 'home' },
              { id: 'murid-materi', label: 'Materi', ikon: 'book-open' },
              { id: 'murid-paket', label: 'Ujian TKA', ikon: 'clipboard-check' },
              { id: 'murid-kode', label: 'Kode Akses', ikon: 'key', b: badge['murid-kode'] || 0 }
            ]
          : [
              { id: 'admin-dashboard', label: 'Ringkas', ikon: 'layout-dashboard' },
              { id: 'admin-soal', label: 'Soal', ikon: 'file-text' },
              { id: 'admin-bayar', label: 'QRIS', ikon: 'credit-card', b: badge['admin-bayar'] || 0 },
              { id: 'admin-profil', label: 'Profil', ikon: 'user-check' }
            ];

        var bnavHtml = bnavItems.map(function (m) {
          return '<a class="bnav-item" data-bnav="' + m.id + '" href="#/' + m.id + '">' +
            Ikon(m.ikon, 20) + '<span>' + esc(m.label) + '</span>' +
            (m.b ? '<span class="bnav-badge">' + m.b + '</span>' : '') + '</a>';
        }).join('');

        var inisial = String(me.nama_lengkap || 'S').split(' ').slice(0, 2).map(function (x) { return x[0] || ''; }).join('').toUpperCase();
        var notifCount = me.role === 'admin'
          ? ((boot && boot.notif_belum) || (badge && badge['admin-bayar']) || 0)
          : ((boot && boot.notif_belum) || 0);
        var notifDot = notifCount ? '<span class="bell-dot" id="bellDot">' + notifCount + '</span>' : '';

        var isMini = false;
        try { isMini = sessionStorage.getItem('sitka_sb_mini') === '1'; } catch (e) {}

        var sbBrand = (boot && boot.branding && boot.branding.nama) || SI.brandingPub().nama || 'SI-TKA SMP/MTs';
        var sbSub = (boot && boot.branding && boot.branding.subjudul) || (me.role === 'admin' ? 'Panel Administrator' : 'Portal Belajar Murid');
        var sbLogo = SI.logoUrl();
        var userCardTag = me.role === 'admin'
          ? '<a href="#/admin-profil" class="sb-user" title="Profil & Manajemen Admin"><div class="avatar">' + esc(inisial) + '</div><div class="sb-user-info"><strong>' + esc(me.nama_lengkap) + '</strong><span>' + esc(me.email || me.role) + '</span></div></a>'
          : '<div class="sb-user"><div class="avatar" title="' + esc(me.nama_lengkap) + '">' + esc(inisial) + '</div><div class="sb-user-info"><strong>' + esc(me.nama_lengkap) + '</strong><span>' + esc(me.email || me.role) + '</span></div></div>';

        root.innerHTML =
          '<div class="shell' + (isMini ? ' sb-mini' : '') + '" id="appShell">' +
            '<div class="sb-overlay" id="sbOverlay"></div>' +
            '<aside class="sidebar" id="sidebar" aria-label="Navigasi utama">' +
              '<div class="sb-brand">' +
                '<img src="' + esc(sbLogo) + '" alt="Logo Aplikasi" width="34" height="34">' +
                '<div class="sb-brand-txt"><strong>' + esc(sbBrand) + '</strong>' +
                '<span>' + esc(me.role === 'admin' ? 'Panel Administrator' : sbSub) + '</span></div>' +
              '</div>' +
              '<nav class="sb-nav" id="sbNav">' + navHtml + '</nav>' +
              '<div class="sb-foot">' +
                userCardTag +
                '<button type="button" class="btn-logout" id="btnLogout" title="Keluar Akun" aria-label="Keluar Akun">' + Ikon('log-out', 16) + '<span>Keluar Akun</span></button>' +
              '</div>' +
            '</aside>' +
            '<div class="main-wrap">' +
              '<header class="topbar">' +
                '<div class="tb-left">' +
                  '<button type="button" class="btn btn-ghost btn-icon tb-menu-btn" id="btnToggleMenu" title="Perluas / Ringkas Sidebar" aria-label="Toggle menu navigasi">' + Ikon('menu', 20) + '</button>' +
                  '<h2 class="tb-title" id="tbTitle">' + esc(judul || 'SI-TKA') + '</h2>' +
                '</div>' +
                '<div class="tb-right">' +
                  (SI.isDemoMode() ? '<span class="demo-pill">Mode Demo Interaktif</span>' : '') +
                  (me.role === 'admin'
                    ? '<button type="button" class="btn btn-ghost btn-icon bell-btn" id="btnAdminBell" title="Notifikasi & Aktivasi Kode Gembok" aria-label="Notifikasi Admin">' + Ikon('bell', 19) + notifDot + '</button>'
                    : '<a href="#/murid-kode" class="btn btn-ghost btn-icon bell-btn" title="Notifikasi & Kode Akses" aria-label="Notifikasi dan Kode Akses">' + Ikon('bell', 19) + notifDot + '</a>') +
                  '<button type="button" class="btn btn-ghost btn-icon" id="btnRefreshData" title="Segarkan data terbaru" aria-label="Segarkan data">' + Ikon('refresh-cw', 18) + '</button>' +
                '</div>' +
              '</header>' +
              '<main class="page-content" id="pageContent"></main>' +
            '</div>' +
            '<nav class="bottom-nav" aria-label="Navigasi bawah">' + bnavHtml + '</nav>' +
          '</div>';

        var bellAdm = document.getElementById('btnAdminBell');
        if (bellAdm) {
          bellAdm.addEventListener('click', function () {
            SI.Modal.buka({
              judul: 'Pusat Notifikasi & Aktivasi Pembayaran',
              besar: true,
              html: '<div id="admBellBody"><div class="skel" style="height:120px"></div></div>',
              footer: '<button type="button" class="btn btn-secondary btn-sm" id="btnAdmBacaSemua">' + Ikon('check', 14) + '<span>Tandai Semua Dibaca</span></button>' +
                '<a href="#/admin-bayar" class="btn btn-primary btn-sm" onclick="SI.Modal.tutup()">' + Ikon('credit-card', 14) + '<span>Buka QRIS & Setujui Massal</span></a>',
              onReady: function () {
                SI.Q('notif.adminList', { page: 1, perPage: 15 }, { paksa: true }).then(function (r) {
                  var box = document.getElementById('admBellBody');
                  if (!box) return;
                  var items = (r.notifikasi && r.notifikasi.items) || [];
                  var summary =
                    '<div class="grid-2" style="margin-bottom:14px">' +
                      '<div class="card" style="background:#FFFBEB;border-color:#FDE68A;padding:12px">' +
                        '<div style="font-size:12px;color:#92400E;font-weight:600">Menunggu Verifikasi & Kode</div>' +
                        '<div style="font-size:22px;font-weight:800;color:#B45309">' + (r.pending_verifikasi || 0) + ' transaksi</div>' +
                      '</div>' +
                      '<div class="card" style="background:var(--primary-soft);border-color:#BFDBFE;padding:12px">' +
                        '<div style="font-size:12px;color:var(--primary);font-weight:600">Menunggu Transfer Murid</div>' +
                        '<div style="font-size:22px;font-weight:800;color:var(--primary)">' + (r.pending_bayar || 0) + ' transaksi</div>' +
                      '</div>' +
                    '</div>';
                  var listHtml = items.length ? items.map(function (n) {
                    var unread = n.sudah_dibaca !== 'true';
                    return '<div class="card" style="margin-bottom:10px;padding:12px;border-left:4px solid ' + (unread ? 'var(--accent)' : 'var(--border-strong)') + '">' +
                      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center">' +
                        '<strong style="font-size:13.5px">' + esc(n.judul) + '</strong>' +
                        '<span class="badge ' + (unread ? 'badge-warn' : 'badge-neutral') + '">' + (unread ? 'Baru' : 'Dibaca') + '</span>' +
                      '</div>' +
                      '<p style="margin:6px 0 4px;font-size:13px;color:var(--muted)">' + esc(n.pesan) + '</p>' +
                      '<span class="field-hint">' + SI.formatTgl(n.created_at) + '</span>' +
                    '</div>';
                  }).join('') : '<p style="color:var(--muted);margin:0">Belum ada notifikasi aktivitas pembayaran atau kendala murid.</p>';
                  box.innerHTML = summary + listHtml;
                }).catch(function (ex) {
                  var box = document.getElementById('admBellBody');
                  if (box) box.innerHTML = '<p style="color:var(--danger)">' + esc(ex.message) + '</p>';
                });

                document.getElementById('btnAdmBacaSemua').addEventListener('click', function () {
                  SI.T('notif.bacaSemuaAdmin', {}, { sesudah: [['auth.boot', {}]] }).then(function () {
                    var d = document.getElementById('bellDot');
                    if (d) d.remove();
                    SI.Toast.ok('Semua notifikasi Admin ditandai dibaca.');
                    SI.Modal.tutup();
                  }).catch(function (ex) { SI.Toast.err(ex.message); });
                });
              }
            });
          });
        }

        var shellEl = document.getElementById('appShell');
        var sb = document.getElementById('sidebar');
        var ov = document.getElementById('sbOverlay');
        var tutupSb = function () { sb.classList.remove('buka'); ov.classList.remove('aktif'); };
        document.getElementById('btnToggleMenu').addEventListener('click', function () {
          if (window.innerWidth > 860) {
            var mini = shellEl.classList.toggle('sb-mini');
            try { sessionStorage.setItem('sitka_sb_mini', mini ? '1' : '0'); } catch (e) {}
          } else {
            sb.classList.toggle('buka');
            ov.classList.toggle('aktif');
          }
        });
        ov.addEventListener('click', tutupSb);
        sb.addEventListener('click', function (e) { if (e.target.closest('a')) tutupSb(); });
        document.getElementById('btnLogout').addEventListener('click', function () {
          SI.Sesi.hapus();
          window.Shell.terpasang = false;
          SI.Toast.ok('Anda telah keluar dari akun.');
          location.hash = '#/masuk';
        });
        document.getElementById('btnRefreshData').addEventListener('click', function () {
          SI.Data.hapusSemua();
          SI.Toast.ok('Menyegarkan data dari server...');
          SI.Router.muatUlang();
        });
      }
      var titleEl = document.getElementById('tbTitle');
      if (titleEl) titleEl.textContent = judul || 'SI-TKA';
      document.querySelectorAll('#sbNav .nav-item').forEach(function (a) {
        a.classList.toggle('aktif', a.getAttribute('data-nav') === routeId);
      });
      document.querySelectorAll('.bnav-item').forEach(function (a) {
        a.classList.toggle('aktif', a.getAttribute('data-bnav') === routeId);
      });
      return document.getElementById('pageContent');
    },
    perbaruiMenu: function () {
      this.terpasang = false;
    }
  };

  function pwFieldHtml(id, placeholder, autoComp) {
    return '<div class="pw-wrap">' +
      '<input class="input" id="' + id + '" type="password" required placeholder="' + esc(placeholder || '') + '"' + (autoComp ? (' autocomplete="' + esc(autoComp) + '"') : '') + '>' +
      '<button type="button" class="pw-toggle" data-pw-toggle="' + id + '" title="Tampilkan kata sandi" aria-label="Tampilkan kata sandi" aria-pressed="false">' + Ikon('eye', 17) + '</button>' +
    '</div>';
  }
  function ikatToggleSandi(root) {
    (root || document).querySelectorAll('[data-pw-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var inp = document.getElementById(btn.getAttribute('data-pw-toggle'));
        if (!inp) return;
        var tampil = inp.type === 'password';
        inp.type = tampil ? 'text' : 'password';
        btn.setAttribute('aria-pressed', tampil ? 'true' : 'false');
        btn.setAttribute('title', tampil ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
        btn.setAttribute('aria-label', tampil ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
        btn.innerHTML = Ikon(tampil ? 'eye-off' : 'eye', 17);
      });
    });
  }

  // ---------- Helper Login 1-Trip Turbo2 (_sesudah) ----------
  function masukBerhasil(res) {
    SI.Sesi.simpan(res.data.token, res.data.me);
    var bootRes = res.sesudah && res.sesudah[0];
    if (bootRes && bootRes.ok) SI.Sesi.terapkanBoot(bootRes.data);
    var tujuan = res.data.me.role === 'admin' ? 'admin-dashboard' : 'murid-dashboard';
    window.Shell.terpasang = false;
    SI.Toast.ok('Selamat datang, ' + res.data.me.nama_lengkap + '!');
    location.hash = '#/' + tujuan;
    // Prefetch 4 menu utama saat idle
    setTimeout(function () { if (window.SITKA_PREFETCH) window.SITKA_PREFETCH(); }, 600);
  }

  // ---------- Halaman Masuk & Daftar (Email/Password + Google Sign-In) ----------
  SI.Router.daftar('masuk', {
    judul: 'Masuk SI-TKA',
    tanpaShell: true,
    render: function (ctx) {
      window.Shell.terpasang = false;
      var tab = ctx.st.tab || 'login';
      SI.API.hangatkan('auth');

      ctx.el.innerHTML =
        '<div class="auth-shell">' +
          '<header class="auth-nav">' +
            '<div class="auth-brand"><img src="' + esc(SI.logoUrl()) + '" alt="Logo Aplikasi"><span>' + esc(SI.brandingPub().nama || 'SI-TKA SMP/MTs') + '</span></div>' +
            '<div style="display:flex;gap:8px;align-items:center">' +
              '<a href="#/verifikasi" class="btn btn-ghost btn-sm">' + Ikon('qr', 16) + '<span>Verifikasi QR</span></a>' +
              '<a href="#/darurat" class="btn btn-secondary btn-sm">' + Ikon('shield', 16) + '<span>Admin</span></a>' +
            '</div>' +
          '</header>' +
          '<section class="auth-grid">' +
            '<div class="auth-hero">' +
              '<span class="badge badge-info" style="margin-bottom:12px">Sistem Interaktif Persiapan TKA • PWA Ready</span>' +
              '<h1>Siap Hadapi <span>Ujian TKA SMP/MTs</span> dengan Simulasi Asli</h1>' +
              '<p class="lead">Belajar materi terstruktur dan berlatih soal secara gratis. Tingkatkan kesiapan melalui Simulasi Intensif TKA ber-timer dan jeda transisi resmi layaknya ujian sesungguhnya.</p>' +
              '<div class="hero-points">' +
                '<div class="hero-point"><div class="kpi-ico teal">' + Ikon('book-open', 18) + '</div><div><strong>Materi & Latihan Gratis</strong><span>Akses terbuka setelah daftar akun</span></div></div>' +
                '<div class="hero-point"><div class="kpi-ico amber">' + Ikon('lock', 18) + '</div><div><strong>Simulasi Intensif TKA</strong><span>QRIS unik & Kode Khusus Admin</span></div></div>' +
                '<div class="hero-point"><div class="kpi-ico">' + Ikon('hourglass', 18) + '</div><div><strong>Mode Ujian TKA Asli</strong><span>Timer, ragu-ragu & jeda 1 menit (60 detik)</span></div></div>' +
                '<div class="hero-point"><div class="kpi-ico slate">' + Ikon('trending-up', 18) + '</div><div><strong>Analisis & Rapor PDF</strong><span>Grafik progres & pembahasan rinci</span></div></div>' +
              '</div>' +
            '</div>' +
            '<div class="auth-card">' +
              '<div class="seg-tabs">' +
                '<button type="button" class="seg-btn ' + (tab === 'login' ? 'aktif' : '') + '" data-tab="login">Masuk Akun</button>' +
                '<button type="button" class="seg-btn ' + (tab === 'register' ? 'aktif' : '') + '" data-tab="register">Daftar Murid</button>' +
              '</div>' +
              (tab === 'login' ? (
                '<form id="formLogin" novalidate>' +
                  '<div class="field"><label for="lgEmail">Email</label><input class="input" id="lgEmail" type="email" required placeholder="nama@sekolah.sch.id" autocomplete="email"></div>' +
                  '<div class="field"><label for="lgPass">Kata Sandi</label>' + pwFieldHtml('lgPass', 'Masukkan kata sandi', 'current-password') + '</div>' +
                  '<div id="authErr" class="field-err" style="margin-bottom:10px"></div>' +
                  '<button type="submit" class="btn btn-primary btn-block" id="btnSubmitAuth">Masuk ke SI-TKA</button>' +
                '</form>'
              ) : (
                '<form id="formReg" novalidate>' +
                  '<div class="field"><label for="rgNama">Nama Lengkap</label><input class="input" id="rgNama" required placeholder="Contoh: Aisyah Putri"></div>' +
                  '<div class="form-row-2">' +
                    '<div class="field"><label for="rgSekolah">Asal Sekolah</label><input class="input" id="rgSekolah" placeholder="SMPN / MTsN ..."></div>' +
                    '<div class="field"><label for="rgKelas">Kelas</label><select class="select" id="rgKelas"><option value="7">Kelas 7</option><option value="8">Kelas 8</option><option value="9" selected>Kelas 9</option></select></div>' +
                  '</div>' +
                  '<div class="form-row-2">' +
                    '<div class="field"><label for="rgEmail">Email</label><input class="input" id="rgEmail" type="email" required placeholder="email@contoh.com"></div>' +
                    '<div class="field"><label for="rgWa">No. WhatsApp</label><input class="input" id="rgWa" type="tel" placeholder="08xxxxxxxxxx"></div>' +
                  '</div>' +
                  '<div class="field"><label for="rgPass">Kata Sandi (min. 8 karakter)</label>' + pwFieldHtml('rgPass', 'Minimal 8 karakter', 'new-password') + '</div>' +
                  '<div id="authErr" class="field-err" style="margin-bottom:10px"></div>' +
                  '<button type="submit" class="btn btn-primary btn-block" id="btnSubmitAuth">Daftar Akun Gratis</button>' +
                '</form>'
              )) +
              '<div class="divider">atau lanjutkan cepat</div>' +
              '<div id="googleBtnWrap"><button type="button" class="btn btn-secondary btn-block" id="btnGoogleSign">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.4 7.3 24 12 24z"/><path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l4-3.1z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.6 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9z"/></svg>' +
                '<span>' + (tab === 'login' ? 'Masuk dengan Akun Google' : 'Daftar dengan Akun Google') + '</span></button></div>' +
              (SI.isDemoMode() ? (
                '<div class="demo-box">' +
                  '<strong>Pratinjau Mode Demo Aktif</strong> — Uji seluruh portal tanpa perlu setup GAS terlebih dahulu:' +
                  '<div class="demo-box-btns">' +
                    '<button type="button" class="btn btn-primary btn-sm" style="flex:1" id="btnDemoMurid">Masuk Murid Demo</button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" style="flex:1" id="btnDemoAdmin">Masuk Admin Demo</button>' +
                  '</div>' +
                '</div>'
              ) : '') +
            '</div>' +
          '</section>' +
        '</div>';

      ctx.nanti(function () {
        SI.Q('auth.config', {}, { diam: true }).then(function (cfg) {
          if (cfg && cfg.pengaturan) {
            SI.terapkanBranding({
              nama: cfg.pengaturan.NAMA_INSTITUSI || cfg.appName || 'SI-TKA SMP/MTs',
              subjudul: cfg.pengaturan.SUBJUDUL_APP || '',
              logo: cfg.pengaturan.APP_LOGO_URL || cfg.logoUrl || ''
            });
          }
        }).catch(function () {});

        document.querySelectorAll('.seg-btn').forEach(function (b) {
          b.addEventListener('click', function () { ctx.st.tab = b.getAttribute('data-tab'); SI.Router.navigasi(); });
        });
        ikatToggleSandi(ctx.el);

        var fLogin = document.getElementById('formLogin');
        if (fLogin) {
          fLogin.addEventListener('submit', function (e) {
            e.preventDefault();
            var btn = document.getElementById('btnSubmitAuth'), err = document.getElementById('authErr');
            err.textContent = ''; btn.disabled = true; btn.textContent = 'Memeriksa...';
            SI.T('auth.login', { email: document.getElementById('lgEmail').value, password: document.getElementById('lgPass').value }, {
              lengkap: true, sesudah: [['auth.boot', {}]]
            }).then(masukBerhasil).catch(function (ex) {
              err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Masuk ke SI-TKA';
            });
          });
        }

        var fReg = document.getElementById('formReg');
        if (fReg) {
          fReg.addEventListener('submit', function (e) {
            e.preventDefault();
            var btn = document.getElementById('btnSubmitAuth'), err = document.getElementById('authErr');
            err.textContent = ''; btn.disabled = true; btn.textContent = 'Mendaftarkan...';
            SI.T('auth.register', {
              nama_lengkap: document.getElementById('rgNama').value,
              asal_sekolah: document.getElementById('rgSekolah').value,
              kelas: document.getElementById('rgKelas').value,
              email: document.getElementById('rgEmail').value,
              no_wa: document.getElementById('rgWa').value,
              password: document.getElementById('rgPass').value
            }, { lengkap: true, sesudah: [['auth.boot', {}], ['murid.dashboard', {}]] })
              .then(masukBerhasil)
              .catch(function (ex) {
                err.textContent = ex.message; btn.disabled = false; btn.textContent = 'Daftar Akun Gratis';
              });
          });
        }

        document.getElementById('btnGoogleSign').addEventListener('click', function () {
          if (SI.isDemoMode()) {
            SI.T('auth.google', { idToken: 'demo-google' }, { lengkap: true, sesudah: [['auth.boot', {}], ['murid.dashboard', {}]] }).then(masukBerhasil);
            return;
          }
          SI.Q('auth.config', {}).then(function (cfg) {
            if (!cfg || !cfg.googleClientId) {
              SI.Toast.warn('Google Client ID belum dipasang oleh Admin di menu Keamanan.');
              return;
            }
            if (!window.google || !window.google.accounts) {
              var s = document.createElement('script');
              s.src = 'https://accounts.google.com/gsi/client';
              s.onload = function () { initGsi_(cfg.googleClientId); };
              document.head.appendChild(s);
            } else {
              initGsi_(cfg.googleClientId);
            }
          });
        });

        function initGsi_(clientId) {
          window.google.accounts.id.initialize({
            client_id: clientId,
            callback: function (resp) {
              SI.T('auth.google', { idToken: resp.credential }, { lengkap: true, sesudah: [['auth.boot', {}], ['murid.dashboard', {}]] })
                .then(masukBerhasil)
                .catch(function (ex) { SI.Toast.err(ex.message); });
            }
          });
          window.google.accounts.id.prompt();
        }

        var dm = document.getElementById('btnDemoMurid');
        if (dm) dm.addEventListener('click', function () {
          SI.T('auth.login', { email: 'aisyah@smpn1.sch.id', password: 'Murid123!' }, {
            lengkap: true, sesudah: [['auth.boot', {}], ['murid.dashboard', {}], ['paket.list', { page: 1, perPage: 6 }]]
          }).then(masukBerhasil);
        });
        var da = document.getElementById('btnDemoAdmin');
        if (da) da.addEventListener('click', function () {
          SI.T('auth.login', { email: 'admin@sitka.sch.id', password: 'Admin123!' }, {
            lengkap: true, sesudah: [['auth.boot', {}], ['admin.dashboard', {}]]
          }).then(masukBerhasil);
        });
      });
    }
  });

  // ---------- Halaman Akses Darurat Admin (/#darurat) ----------
  SI.Router.daftar('darurat', {
    judul: 'Akses Admin Darurat',
    tanpaShell: true,
    render: function (ctx) {
      window.Shell.terpasang = false;
      ctx.el.innerHTML =
        '<div class="break-screen">' +
          '<div class="auth-card" style="max-width:420px;text-align:left">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">' +
              '<div class="kpi-ico">' + Ikon('shield', 20) + '</div>' +
              '<div><h2 style="margin:0;font-size:18px">Akses Admin Darurat</h2><span class="field-hint">Masuk pertama kali menggunakan kredensial dari Log Setup GAS</span></div>' +
            '</div>' +
            '<form id="formDarurat">' +
              '<div class="field"><label for="drUser">Username Admin</label><input class="input" id="drUser" value="darurat" required></div>' +
              '<div class="field"><label for="drPass">Kata Sandi Darurat</label>' + pwFieldHtml('drPass', 'Salin dari Log setupAppEnvironment()', 'current-password') + '</div>' +
              '<div id="drErr" class="field-err" style="margin-bottom:10px"></div>' +
              '<button type="submit" class="btn btn-primary btn-block" id="btnDr">Masuk Panel Admin</button>' +
            '</form>' +
            '<div style="margin-top:14px;text-align:center"><a href="#/masuk" class="btn btn-ghost btn-sm">' + Ikon('arrow-left', 15) + '<span>Kembali ke Halaman Masuk</span></a></div>' +
          '</div>' +
        '</div>';

      ctx.nanti(function () {
        ikatToggleSandi(ctx.el);
        document.getElementById('formDarurat').addEventListener('submit', function (e) {
          e.preventDefault();
          var err = document.getElementById('drErr'); err.textContent = '';
          SI.T('auth.login', { username: document.getElementById('drUser').value, password: document.getElementById('drPass').value }, {
            lengkap: true, sesudah: [['auth.boot', {}], ['admin.dashboard', {}]]
          }).then(masukBerhasil).catch(function (ex) { err.textContent = ex.message; });
        });
      });
    }
  });

  // ---------- Verifikasi Dokumen Resmi Ber-QR Publik (/#verifikasi/KODE) ----------
  SI.Router.daftar('verifikasi', {
    judul: 'Verifikasi Dokumen QR SI-TKA',
    tanpaShell: true,
    render: function (ctx) {
      window.Shell.terpasang = false;
      var kode = ctx.param || '';
      ctx.el.innerHTML =
        '<div class="break-screen">' +
          '<div class="auth-card" style="max-width:520px">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">' +
              '<div class="kpi-ico teal">' + Ikon('qr', 22) + '</div>' +
              '<div><h2 style="margin:0;font-size:18px">Verifikasi Dokumen Resmi SI-TKA</h2><span class="field-hint">Cek keaslian sertifikat & rapor simulasi TKA ber-QR</span></div>' +
            '</div>' +
            '<form id="formVerif" style="display:flex;gap:8px;margin-bottom:16px">' +
              '<input class="input mono" id="inKodeVerif" value="' + esc(kode) + '" placeholder="Masukkan 20 karakter kode verifikasi" required>' +
              '<button type="submit" class="btn btn-primary">Periksa</button>' +
            '</form>' +
            '<div id="hasilVerif"></div>' +
            '<div style="margin-top:16px;text-align:center"><a href="#/masuk" class="btn btn-ghost btn-sm">' + Ikon('arrow-left', 15) + '<span>Kembali ke SI-TKA</span></a></div>' +
          '</div>' +
        '</div>';

      function cekKode(k) {
        if (!k) return;
        var box = document.getElementById('hasilVerif');
        box.innerHTML = '<div class="skel" style="height:80px"></div>';
        SI.Q('de.verifikasiPublik', { kode: k }, { paksa: true }).then(function (r) {
          if (!r || !r.sah) {
            box.innerHTML = '<div class="card" style="border-color:#FECACA;background:#FEF2F2"><strong style="color:#991B1B">Dokumen Tidak Terdaftar</strong><p style="margin:6px 0 0;font-size:13.5px;color:#7F1D1D">' + esc((r && r.pesan) || 'Kode verifikasi tidak ditemukan.') + '</p></div>';
            return;
          }
          box.innerHTML =
            '<div class="card" style="border-color:#99F6E4;background:#F0FDFA">' +
              '<span class="badge badge-ok" style="margin-bottom:8px">' + Ikon('check', 14) + '<span>DOKUMEN SAH & TERVERIFIKASI</span></span>' +
              '<div style="font-size:13.5px;display:grid;gap:5px">' +
                '<div><strong>Nomor:</strong> <span class="mono">' + esc(r.nomor) + '</span></div>' +
                '<div><strong>Penerima:</strong> ' + esc(r.penerima) + '</div>' +
                '<div><strong>Perihal:</strong> ' + esc(r.perihal) + '</div>' +
                '<div><strong>Tanggal Terbit:</strong> ' + SI.formatTgl(r.terbit) + '</div>' +
                '<div><strong>Hash Integritas:</strong> <span class="mono" style="font-size:12px">' + esc(r.hashPdf) + '</span></div>' +
              '</div>' +
            '</div>';
        });
      }

      ctx.nanti(function () {
        document.getElementById('formVerif').addEventListener('submit', function (e) {
          e.preventDefault();
          cekKode(document.getElementById('inKodeVerif').value.trim());
        });
        if (kode) cekKode(kode);
      });
    }
  });
})();
