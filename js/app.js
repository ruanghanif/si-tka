/**
 * app.js — Bootstrap SPA SI-TKA (GAS Scale Turbo2):
 * - F5 tanpa menunggu (pulihkan boot & cache SWR dari sessionStorage + revalidasi diam)
 * - Prefetch per peran saat idle & prefetch niat saat kursor/sentuhan mendekat (mouseover/touchstart/focusin)
 * - Polling adaptif (60d aktif / 180d diam, hanya saat tab terlihat)
 * - Registrasi Service Worker & banner instalasi PWA (beforeinstallprompt)
 */
(function () {
  var SI = window.SI;

  // ---------- 1. Prefetch Per Peran (Idle) & Per Niat (Hover/Touch/Focus) ----------
  window.SITKA_PREFETCH = function () {
    var menu = (SI.Sesi.boot && SI.Sesi.boot.menu) || [];
    var daftar = menu.slice(0, 5).reduce(function (acc, m) {
      var def = SI.Router.halaman[m.id];
      return def && def.muat ? acc.concat(def.muat({})) : acc;
    }, []);
    SI.Data.prefetch(daftar, false);
  };

  var niatTerakhir = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target && e.target.closest && e.target.closest('a[href^="#/"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0];
      var def = SI.Router.halaman[id];
      if (!def || !def.muat || !SI.Sesi.token) return;
      if (Date.now() - (niatTerakhir[id] || 0) < 30000) return;
      niatTerakhir[id] = Date.now();
      SI.Data.prefetch(def.muat({}), true);
    }, { passive: true });
  });

  // ---------- 2. Polling Adaptif Ringan (Turbo2 §4.6) ----------
  var terakhirAktif = Date.now();
  ['mousemove', 'keydown', 'touchstart', 'click'].forEach(function (ev) {
    document.addEventListener(ev, function () { terakhirAktif = Date.now(); }, { passive: true });
  });
  function jadwalkanPoll() {
    var diam = Date.now() - terakhirAktif > 120000;
    setTimeout(function () {
      if (SI.Sesi.token && document.visibilityState === 'visible' && (!SI.Router.aktif || SI.Router.aktif.id !== 'ujian')) {
        SI.API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          if (SI.Sesi.boot && SI.hashData(b) !== SI.hashData(SI.Sesi.boot)) {
            var pengUbah = JSON.stringify(b.pengaturan || {}) !== JSON.stringify(SI.Sesi.boot.pengaturan || {});
            SI.Sesi.terapkanBoot(b);
            var dot = document.getElementById('bellDot');
            if (dot && b.notif_belum) dot.textContent = b.notif_belum;
            if (pengUbah) {
              SI.Data.hapusSemua();
              SI.Router.segarkanDiam();
            }
          }
        }).catch(function () {});
      }
      jadwalkanPoll();
    }, diam ? 180000 : 60000);
  }

  // ---------- 3. PWA Install Prompt & Service Worker ----------
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    if (sessionStorage.getItem('sitka_pwa_dismissed') !== '1') {
      var b = document.getElementById('pwaBanner');
      if (b) b.hidden = false;
    }
  });
  var btnInst = document.getElementById('btnInstallPwa');
  if (btnInst) {
    btnInst.addEventListener('click', function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        document.getElementById('pwaBanner').hidden = true;
      });
    });
  }
  var btnDis = document.getElementById('btnDismissPwa');
  if (btnDis) {
    btnDis.addEventListener('click', function () {
      sessionStorage.setItem('sitka_pwa_dismissed', '1');
      document.getElementById('pwaBanner').hidden = true;
    });
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  // ---------- 4. Boot 0-Menunggu (Turbo2 §4.3) ----------
  window.addEventListener('hashchange', function () { SI.Router.navigasi(); });

  SI.Sesi.muat();
  var bootLama = SI.Sesi.bootTersimpan();
  function mulaiRuteAman_() {
    try {
      SI.Router.navigasi();
    } catch (e) {
      SI.Sesi.hapus();
      location.hash = '#/masuk';
      try { SI.Router.navigasi(); } catch (_) {}
    }
  }
  if (SI.Sesi.token && bootLama) {
    // 0 menunggu pada F5: render langsung dari boot & SWR tersimpan, lalu revalidasi diam
    SI.Sesi.terapkanBoot(bootLama);
    SI.Data.pulihkanSesi();
    mulaiRuteAman_();
    window.SITKA_PREFETCH();
    SI.API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      if (SI.hashData(b) !== SI.hashData(bootLama)) {
        SI.Sesi.terapkanBoot(b);
        window.Shell.perbaruiMenu();
        SI.Router.navigasi({ diam: true });
      }
    }).catch(function (er) {
      if (er && er.code === 'AUTH_REQUIRED') SI.Sesi.berakhir(er.message);
    });
  } else if (SI.Sesi.token) {
    SI.API.panggil('auth.boot', {}).then(function (b) {
      SI.Sesi.terapkanBoot(b);
      mulaiRuteAman_();
      window.SITKA_PREFETCH();
    }).catch(function () {
      SI.Sesi.hapus();
      mulaiRuteAman_();
    });
  } else {
    mulaiRuteAman_();
  }

  jadwalkanPoll();

  // ---------- 5. Floating Scroll-to-Top & Scroll-to-Bottom Elegan ----------
  (function initScrollDock_() {
    var Ikon = window.Ikon;
    if (!Ikon) return;
    var dock = document.createElement('div');
    dock.id = 'scrollDock';
    dock.className = 'scroll-dock tersembunyi';
    dock.setAttribute('aria-label', 'Navigasi gulir halaman');
    dock.innerHTML =
      '<button type="button" class="scroll-dock-btn" id="btnScrollTop" title="Gulir ke paling atas" aria-label="Gulir ke paling atas">' + Ikon('chevron-up', 17) + '</button>' +
      '<div class="scroll-dock-sep" aria-hidden="true"></div>' +
      '<button type="button" class="scroll-dock-btn" id="btnScrollBottom" title="Gulir ke paling bawah" aria-label="Gulir ke paling bawah">' + Ikon('chevron-down', 17) + '</button>';
    document.body.appendChild(dock);

    var btnTop = document.getElementById('btnScrollTop');
    var btnBot = document.getElementById('btnScrollBottom');

    function perbaruiDock() {
      var inExam = SI.Router.aktif && SI.Router.aktif.id === 'ujian';
      var modalAda = !!document.getElementById('modalBackdrop');
      var doc = document.documentElement;
      var scrollH = Math.max(doc.scrollHeight, document.body.scrollHeight || 0);
      var viewH = window.innerHeight || doc.clientHeight || 0;
      var maxScroll = scrollH - viewH;
      var y = window.scrollY || doc.scrollTop || 0;

      if (inExam || modalAda || maxScroll < 140) {
        dock.classList.add('tersembunyi');
        return;
      }
      dock.classList.remove('tersembunyi');
      btnTop.disabled = y <= 60;
      btnBot.disabled = y >= maxScroll - 40;
    }

    btnTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    btnBot.addEventListener('click', function () {
      var scrollH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight || 0);
      window.scrollTo({ top: scrollH, behavior: 'smooth' });
    });

    var jadwalkan = SI.debounce(perbaruiDock, 50);
    window.addEventListener('scroll', perbaruiDock, { passive: true });
    window.addEventListener('resize', jadwalkan, { passive: true });
    window.addEventListener('hashchange', function () { setTimeout(perbaruiDock, 180); });

    var rootEl = document.getElementById('appRoot');
    if (rootEl && window.MutationObserver) {
      new MutationObserver(jadwalkan).observe(rootEl, { childList: true, subtree: true });
    }
    setTimeout(perbaruiDock, 250);
  })();
})();
