/**
 * core.js — Mesin Frontend GAS Scale Turbo2 untuk SI-TKA:
 * - API client (POST text/plain tanpa CORS preflight, retry baca & SERVER_BUSY, timeout 45d)
 * - Data layer (SWR 30d, dedupe inflight, write epoch, tick batcher <=10, prefetch idle & niat, sessionStorage per user)
 * - Router instan (skeleton tunda 90ms, seq guard, segarkanDiam posisi gulir tetap, HST state per halaman)
 * - Utilitas: Toast, Modal, Pagination Pill, SVG Charts (tanpa CDN), Ekspor Excel/CSV & Cetak PDF
 */
window.SI = (function () {
  var CFG = window.CONFIG || {};
  var BACA = {};

  function aksiBaca(daftar) {
    daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; });
  }
  aksiBaca('auth.config auth.boot murid.dashboard materi.list paket.list bayar.listMurid bayar.metodeGet ujian.riwayat ujian.detail admin.dashboard soal.list soal.ringkasan bayar.listAdmin admin.laporan admin.users admin.rahasiaGet notif.status crm.list de.list de.verifikasiPublik');

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ---------- Renderer Simbol & Rumus Matematika Aman XSS & Anti-Error ----------
  var MATH_MAP = {
    '\\times': '×', '\\cdot': '·', '\\div': '÷', '\\pm': '±', '\\mp': '∓',
    '\\leq': '≤', '\\le': '≤', '\\geq': '≥', '\\ge': '≥', '\\neq': '≠', '\\ne': '≠',
    '\\approx': '≈', '\\equiv': '≡', '\\infty': '∞', '\\pi': 'π', '\\degree': '°',
    '\\alpha': 'α', '\\beta': 'β', '\\gamma': 'γ', '\\delta': 'δ', '\\Delta': 'Δ',
    '\\theta': 'θ', '\\lambda': 'λ', '\\mu': 'μ', '\\sigma': 'σ', '\\omega': 'ω',
    '\\angle': '∠', '\\triangle': '△', '\\perp': '⊥', '\\parallel': '∥',
    '\\cup': '∪', '\\cap': '∩', '\\in': '∈', '\\notin': '∉', '\\subset': '⊂', '\\subseteq': '⊆',
    '\\rightarrow': '→', '\\to': '→', '\\Rightarrow': '⇒', '\\leftrightarrow': '↔',
    '\\sum': '∑', '\\prod': '∏', '\\int': '∫', '\\forall': '∀', '\\exists': '∃', '\\therefore': '∴'
  };

  function renderMathExpr_(rawEscaped) {
    var out = rawEscaped;
    // \frac{a}{b} atau \dfrac{a}{b} (dukungan bertingkat 2 pass)
    for (var pass = 0; pass < 2; pass++) {
      out = out.replace(/\\d?frac\{([^{}]+)\}\{([^{}]+)\}/g, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>');
      out = out.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, '<span class="m-sqrt"><sup>$1</sup>√<span class="m-rad">$2</span></span>');
      out = out.replace(/\\sqrt\{([^{}]+)\}/g, '<span class="m-sqrt">√<span class="m-rad">$1</span></span>');
      out = out.replace(/\\overline\{([^{}]+)\}/g, '<span class="m-over">$1</span>');
    }
    // Simbol LaTeX standar
    out = out.replace(/\\[a-zA-Z]+/g, function (cmd) { return MATH_MAP[cmd] || cmd; });
    // Derajat ^\circ atau ^{o}
    out = out.replace(/\^\{\\circ\}|\^\\circ/g, '°');
    // Pangkat & indeks: x^{2n+1}, x^2, a_{12}, a_1
    out = out.replace(/\^\{([^{}]+)\}/g, '<sup>$1</sup>');
    out = out.replace(/\^([A-Za-z0-9+\-]+)/g, '<sup>$1</sup>');
    out = out.replace(/_\{([^{}]+)\}/g, '<sub>$1</sub>');
    out = out.replace(/([A-Za-z0-9)])_([A-Za-z0-9]+)/g, '$1<sub>$2</sub>');
    return out;
  }

  function formatMath(teks) {
    var safe = esc(teks);
    if (!safe) return '';
    try {
      // 1. Blok display $$...$$ atau \[...\]
      var res = safe.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g, function (_, a, b) {
        return '<span class="m-display">' + renderMathExpr_(a || b) + '</span>';
      });
      // 2. Inline $...$ (tanpa lookbehind agar kompatibel di semua browser mobile) atau \(...\)
      res = res.replace(/\$(?!\s)((?:[^$\n]*?[^\s$])|[^\s$])\$|\\\((.+?)\\\)/g, function (_, a, b) {
        return '<span class="m-inline">' + renderMathExpr_(a || b) + '</span>';
      });
      // 3. Perintah/ekspresi LaTeX yang ditulis langsung tanpa tanda $
      if (/\\(?:d?frac|sqrt|times|div|pm|leq?|geq?|neq?|pi|angle|triangle|perp|parallel|approx|circ|overline)|[\^_]\{|\^[0-9n]/.test(res)) {
        res = renderMathExpr_(res);
      }
      return res;
    } catch (e) {
      return safe;
    }
  }

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments, s = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(s, a); }, ms);
    };
  }

  function hashData(d) {
    var s = JSON.stringify(d || ''), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return h;
  }

  function formatRupiah(n) {
    return 'Rp ' + (Number(n) || 0).toLocaleString('id-ID');
  }

  function formatTgl(iso) {
    if (!iso) return '-';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function ApiError(code, message, fields) {
    this.code = code || 'SERVER';
    this.message = message || 'Terjadi kesalahan.';
    this.fields = fields || null;
  }
  ApiError.prototype = Object.create(Error.prototype);

  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  function isDemoMode() {
    var u = String(CFG.GAS_API_URL || '');
    return !u || u.indexOf('GANTI_DENGAN_ID_DEPLOY_ANDA') > -1 || CFG.USE_MOCK === true;
  }

  // ---------- Top Loading Bar + Animasi Loading Elegan (tunda 180ms agar cache 0ms tidak berkedip) ----------
  var _muatN = 0;
  var _muatTimer = null;
  var Muat = {
    mulai: function (label) {
      _muatN++;
      var el = document.getElementById('topProgress');
      if (el) el.classList.add('aktif');
      if (_muatN === 1) {
        clearTimeout(_muatTimer);
        _muatTimer = setTimeout(function () {
          if (_muatN > 0) {
            var box = document.getElementById('elegantLoader');
            var txt = document.getElementById('elLoaderTxt');
            if (txt && label) txt.textContent = label;
            else if (txt) txt.textContent = 'Menyinkronkan data SI-TKA...';
            if (box) box.hidden = false;
          }
        }, 180);
      }
    },
    selesai: function () {
      _muatN = Math.max(0, _muatN - 1);
      if (!_muatN) {
        clearTimeout(_muatTimer);
        var el = document.getElementById('topProgress');
        if (el) el.classList.remove('aktif');
        var box = document.getElementById('elegantLoader');
        if (box) box.hidden = true;
      }
    }
  };

  // ---------- Toast ----------
  var Toast = {
    tampil: function (pesan, tipe) {
      var root = document.getElementById('toastRoot');
      if (!root) return;
      var el = document.createElement('div');
      el.className = 'toast ' + (tipe || 'ok');
      el.innerHTML = '<span>' + esc(pesan) + '</span>';
      root.appendChild(el);
      setTimeout(function () { el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 200); }, 3400);
    },
    ok: function (p) { this.tampil(p, 'ok'); },
    err: function (p) { this.tampil(p, 'err'); },
    warn: function (p) { this.tampil(p, 'warn'); }
  };

  // ---------- Modal ----------
  var Modal = {
    buka: function (opts) {
      var root = document.getElementById('modalRoot');
      if (!root) return;
      root.innerHTML =
        '<div class="modal-backdrop" id="modalBackdrop" role="dialog" aria-modal="true">' +
          '<div class="modal-box ' + (opts.besar ? 'modal-lg' : '') + '">' +
            '<div class="modal-head">' +
              '<h3>' + esc(opts.judul || '') + '</h3>' +
              '<button type="button" class="btn btn-ghost btn-icon" id="modalCloseBtn" aria-label="Tutup dialog">' + window.Ikon('x', 18) + '</button>' +
            '</div>' +
            '<div class="modal-body" id="modalBody">' + (opts.html || '') + '</div>' +
            (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
          '</div>' +
        '</div>';
      var close = function () { Modal.tutup(); if (opts.onClose) opts.onClose(); };
      document.getElementById('modalCloseBtn').addEventListener('click', close);
      document.getElementById('modalBackdrop').addEventListener('click', function (e) {
        if (e.target.id === 'modalBackdrop') close();
      });
      if (opts.onReady) opts.onReady(document.getElementById('modalBody'));
    },
    tutup: function () {
      var root = document.getElementById('modalRoot');
      if (root) root.innerHTML = '';
    }
  };

  // ---------- Sesi (sessionStorage saja — tanpa data sensitif di localStorage) ----------
  var Sesi = {
    token: '',
    me: null,
    boot: null,
    uid: 'guest',
    muat: function () {
      try {
        this.token = sessionStorage.getItem('sitka_token') || '';
        this.me = JSON.parse(sessionStorage.getItem('sitka_me') || 'null');
        this.uid = (this.me && this.me.id) ? this.me.id : 'guest';
        API.token = this.token;
      } catch (e) {}
    },
    simpan: function (token, me) {
      this.token = token;
      this.me = me;
      this.uid = (me && me.id) ? me.id : 'guest';
      API.token = token;
      try {
        sessionStorage.setItem('sitka_token', token);
        sessionStorage.setItem('sitka_me', JSON.stringify(me));
      } catch (e) {}
    },
    simpanToken: function (t) {
      this.token = t;
      API.token = t;
      try { sessionStorage.setItem('sitka_token', t); } catch (e) {}
    },
    terapkanBoot: function (b) {
      this.boot = b;
      if (b && b.me) {
        this.me = b.me;
        this.uid = b.me.id;
        try {
          sessionStorage.setItem('sitka_me', JSON.stringify(b.me));
          sessionStorage.setItem('sitka_boot_' + this.uid, JSON.stringify(b));
        } catch (e) {}
      }
    },
    bootTersimpan: function () {
      try { return JSON.parse(sessionStorage.getItem('sitka_boot_' + this.uid) || 'null'); } catch (e) { return null; }
    },
    hapus: function () {
      var oldUid = this.uid;
      this.token = ''; this.me = null; this.boot = null; this.uid = 'guest';
      API.token = '';
      Data.hapusSemua(oldUid);
      Router.HST = {};
      try {
        sessionStorage.removeItem('sitka_token');
        sessionStorage.removeItem('sitka_me');
        sessionStorage.removeItem('sitka_boot_' + oldUid);
      } catch (e) {}
    },
    berakhir: function (msg) {
      this.hapus();
      Toast.warn(msg || 'Sesi berakhir. Silakan masuk kembali.');
      location.hash = '#/masuk';
    }
  };

  // ---------- API Client (GAS-PRO-API + Turbo2 §4.1) ----------
  var kurasNotif = debounce(function () {
    API.panggil('notif.kuras', {}, { diam: true }).catch(function () {});
  }, 600);

  var API = {
    token: '',
    putus: false,
    lastMs: 0,
    versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this;
      var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) Muat.mulai();

      var promise = isDemoMode() && window.SITKA_MOCK
        ? window.SITKA_MOCK.handle(req)
        : this._kirim(req, o, 0);

      return promise.then(function (res) {
        if (!o.diam) Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms;
        if (res.v) self.versiServer = res.v;
        if (res.nq > 0) kurasNotif();
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this;
      var ctrl = window.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';

      return fetch(CFG.GAS_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB text/plain (anti CORS preflight)
        body: JSON.stringify(req),
        redirect: 'follow',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        clearTimeout(batas);
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.text();
      }).then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error('Respons server bukan JSON. Pastikan URL /exec dan akses Web App "Siapa saja".'); }
      }).then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) {
          return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
    },
    hangatkan: function (lingkup) {
      if (isDemoMode()) return;
      try {
        var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
        if (Date.now() - t < 240000) return;
        sessionStorage.setItem(k, Date.now());
        fetch(CFG.GAS_API_URL + '?w=' + encodeURIComponent(lingkup), { mode: 'no-cors' }).catch(function () {});
      } catch (e) {}
    }
  };

  // ---------- Lapisan Data SWR + Batcher + Prefetch (Turbo2 §4.2) ----------
  var Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 60000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {};
      var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) {
        if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
        return Promise.resolve(e.d);
      }
      return this._jaringan(a, p, k, false);
    },
    _jaringan: function (a, p, k, latar) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pr = this._antre(a, p, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h };
        self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
        return d;
      }, function (er) {
        delete self.inflight[k];
        if (latar) return null;
        throw er;
      });
      this.inflight[k] = pr;
      return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) {
          self.antre = [];
          setTimeout(function () { self._kirimAntre(); }, 0);
        }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) {
          var j = paket[0];
          API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal);
          continue;
        }
        (function (paket) {
          API.panggil('batch', {
            calls: paket.map(function (x) { return { action: x.a, payload: x.p }; })
          }, { diam: paket.every(function (x) { return x.diam; }) }).then(function (hasil) {
            paket.forEach(function (x, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) x.ok(r.data);
              else {
                if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message);
                x.gagal(new ApiError((r.error || {}).code, (r.error || {}).message));
              }
            });
          }, function (er) { paket.forEach(function (x) { x.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++;
      var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) {
        var q = minta && minta[i];
        if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
      });
      this.simpanSesi();
    },
    hapusSemua: function (uid) {
      this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++;
      try { sessionStorage.removeItem('sitka_swr_' + (uid || Sesi.uid)); } catch (e) {}
    },
    prefetch: function (daftar, segera) {
      var self = this;
      var run = function () {
        (daftar || []).forEach(function (x) {
          var k = self.kunci(x[0], x[1]);
          if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true);
        });
      };
      if (segera) run();
      else if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 2200 });
      else setTimeout(run, 800);
    },
    simpanSesi: debounce(function () {
      try {
        var o = {};
        Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30)
          .forEach(function (k) { o[k] = Data.c[k]; });
        sessionStorage.setItem('sitka_swr_' + Sesi.uid, JSON.stringify(o));
      } catch (e) {}
    }, 1000),
    pulihkanSesi: function () {
      try {
        var o = JSON.parse(sessionStorage.getItem('sitka_swr_' + Sesi.uid) || '{}');
        Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
      } catch (e) {}
    }
  };

  function Q(a, p, o) { return Data.ambil(a, p, o); }
  function T(a, p, o) { return API.panggil(a, p, o); }

  // ---------- Router Instan (Skeleton tunda 90ms + seq guard + segarkanDiam) ----------
  var Router = {
    halaman: {},
    HST: {},
    seq: 0,
    aktif: null,
    daftar: function (id, def) { this.halaman[id] = def; },
    parseHash: function () {
      var raw = (location.hash || '').replace(/^#\/?/, '');
      var parts = raw.split('?');
      var segs = parts[0].split('/').filter(Boolean);
      var q = {};
      if (parts[1]) {
        parts[1].split('&').forEach(function (kv) {
          var p = kv.split('=');
          if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
        });
      }
      return { id: segs[0] || '', param: segs[1] || '', q: q };
    },
    skeletonHtml: function (jenis) {
      if (jenis === 'tabel') {
        return '<div class="card"><div class="skel" style="height:28px;width:240px;margin-bottom:16px"></div>' +
          '<div class="skel" style="height:40px;margin-bottom:10px"></div>'.repeat(5) + '</div>';
      }
      return '<div class="grid-kpi">' + '<div class="skel" style="height:82px"></div>'.repeat(4) + '</div>' +
        '<div class="grid-cards">' + '<div class="skel" style="height:185px"></div>'.repeat(3) + '</div>';
    },
    navigasi: function (opsi) {
      opsi = opsi || {};
      var parsed = this.parseHash();
      var id = parsed.id;

      // Rute publik verifikasi dokumen QR atau darurat
      if (id === 'verifikasi' || id === 'darurat' || id === 'masuk') {
        if (Sesi.token && id === 'masuk') {
          location.hash = '#/' + (Sesi.me.role === 'admin' ? 'admin-dashboard' : 'murid-dashboard');
          return;
        }
      } else if (!Sesi.token) {
        id = 'masuk';
      } else if (!id || !this.halaman[id]) {
        id = Sesi.me && Sesi.me.role === 'admin' ? 'admin-dashboard' : 'murid-dashboard';
      }

      var def = this.halaman[id];
      if (!def) return;
      if (def.role && Sesi.me && Sesi.me.role !== def.role) {
        location.hash = '#/' + (Sesi.me.role === 'admin' ? 'admin-dashboard' : 'murid-dashboard');
        return;
      }

      this.aktif = { id: id, param: parsed.param, q: parsed.q, def: def };
      var mySeq = ++this.seq;
      Data.dipakai = {};

      var target = def.tanpaShell ? document.getElementById('appRoot') : window.Shell.pastikan(id, def.judul);
      if (!target) return;

      var skelTimer = null;
      if (!opsi.diam) {
        if (opsi.redup) target.classList.add('memuat-ulang');
        else {
          skelTimer = setTimeout(function () {
            if (Router.seq === mySeq) target.innerHTML = Router.skeletonHtml(def.kerangka);
          }, 90);
        }
      }

      var st = this.HST[id] = this.HST[id] || {};
      var el = document.createElement('div');
      var nantiList = [];
      var ctx = {
        id: id, param: parsed.param, q: parsed.q, st: st, el: el,
        basi: function () { return Router.seq !== mySeq; },
        nanti: function (fn) { nantiList.push(fn); }
      };

      var scrollY = window.scrollY;
      Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        target.classList.remove('memuat-ulang');
        target.innerHTML = '';
        target.appendChild(el);
        nantiList.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
        if (opsi.diam) window.scrollTo(0, scrollY);
        else window.scrollTo(0, 0);
      }).catch(function (err) {
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        target.classList.remove('memuat-ulang');
        target.innerHTML =
          '<div class="empty-state"><div class="empty-ico">' + window.Ikon('shield', 24) + '</div>' +
          '<h3>Gagal Memuat Halaman</h3><p>' + esc(err.message || 'Periksa koneksi internet Anda.') + '</p>' +
          '<button type="button" class="btn btn-primary" id="btnRetryPage">Coba Muat Ulang</button></div>';
        var rb = document.getElementById('btnRetryPage');
        if (rb) rb.addEventListener('click', function () { Router.navigasi({ redup: false }); });
      });
    },
    segarkanDiam: debounce(function () {
      if (Router.aktif && !Router.aktif.def.tanpaShell) Router.navigasi({ diam: true });
    }, 140),
    muatUlang: function () {
      Router.navigasi({ redup: true });
    }
  };

  // ---------- Komponen Pagination Pill ----------
  function renderPagination(meta, idPrefix) {
    if (!meta) return '';
    var p = meta.page || 1, tp = meta.totalPages || 1, tot = meta.total || 0, pp = meta.perPage || 10;
    var dari = tot ? ((p - 1) * pp + 1) : 0;
    var sampai = Math.min(tot, p * pp);
    var btns = '<button type="button" class="pg-btn" data-pg="' + (p - 1) + '"' + (p <= 1 ? ' disabled' : '') + '>Sebelumnya</button>';
    var start = Math.max(1, p - 2), end = Math.min(tp, p + 2);
    for (var i = start; i <= end; i++) {
      btns += '<button type="button" class="pg-btn' + (i === p ? ' aktif' : '') + '" data-pg="' + i + '">' + i + '</button>';
    }
    btns += '<button type="button" class="pg-btn" data-pg="' + (p + 1) + '"' + (p >= tp ? ' disabled' : '') + '>Berikutnya</button>';
    return '<div class="pagination" data-pg-wrap="' + (idPrefix || 'pg') + '">' +
      '<span>Menampilkan <strong>' + dari + '–' + sampai + '</strong> dari <strong>' + tot + '</strong> data</span>' +
      '<div class="pg-btns">' + btns + '</div></div>';
  }

  // ---------- SVG Charts Tanpa CDN (Turbo2 §4.7) ----------
  var Charts = {
    line: function (points, opts) {
      opts = opts || {};
      if (!points || !points.length) return '<div class="empty-state" style="padding:24px"><p style="margin:0">Belum ada data untuk grafik.</p></div>';
      var w = 480, h = 195, padL = 34, padR = 16, padT = 18, padB = 30;
      var maxY = opts.maxY || 100;
      var stepX = points.length > 1 ? (w - padL - padR) / (points.length - 1) : 0;
      var coords = points.map(function (pt, i) {
        var x = points.length === 1 ? (padL + (w - padL - padR) / 2) : (padL + i * stepX);
        var y = padT + (h - padT - padB) * (1 - Math.min(maxY, Math.max(0, Number(pt.val) || 0)) / maxY);
        return { x: Math.round(x), y: Math.round(y), label: pt.label, val: pt.val };
      });
      var dLine = coords.map(function (c, i) { return (i === 0 ? 'M' : 'L') + c.x + ' ' + c.y; }).join(' ');
      var dArea = dLine + ' L' + coords[coords.length - 1].x + ' ' + (h - padB) + ' L' + coords[0].x + ' ' + (h - padB) + ' Z';
      var grid = [0, 25, 50, 75, 100].map(function (v) {
        var y = Math.round(padT + (h - padT - padB) * (1 - v / 100));
        return '<line x1="' + padL + '" y1="' + y + '" x2="' + (w - padR) + '" y2="' + y + '" stroke="#E2E8F0" stroke-dasharray="3 3"/>' +
          '<text x="' + (padL - 6) + '" y="' + (y + 4) + '" text-anchor="end" font-size="10.5" fill="#64748B">' + v + '</text>';
      }).join('');
      var dots = coords.map(function (c) {
        return '<circle cx="' + c.x + '" cy="' + c.y + '" r="4.5" fill="#1E3A8A" stroke="#FFFFFF" stroke-width="2"><title>' + esc(c.label + ': ' + c.val) + '</title></circle>' +
          '<text x="' + c.x + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10.5" fill="#475569">' + esc(String(c.label).slice(0, 8)) + '</text>';
      }).join('');
      return '<div class="chart-box"><svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik perkembangan nilai">' +
        grid + '<path d="' + dArea + '" fill="#1E3A8A" opacity="0.09"/>' +
        '<path d="' + dLine + '" fill="none" stroke="#1E3A8A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        dots + '</svg></div>';
    },
    bar: function (items, opts) {
      opts = opts || {};
      if (!items || !items.length) return '<div class="empty-state" style="padding:24px"><p style="margin:0">Belum ada data penguasaan topik.</p></div>';
      var maxV = opts.maxY || Math.max(10, Math.max.apply(null, items.map(function (x) { return Number(x.val) || 0; })));
      var w = 420, h = 195, padL = 34, padR = 14, padT = 18, padB = 34;
      var slot = (w - padL - padR) / items.length;
      var bw = Math.min(44, Math.max(18, slot * 0.54));
      var bars = items.map(function (it, i) {
        var val = Number(it.val) || 0;
        var bh = Math.round(((h - padT - padB) * val) / maxV);
        var x = Math.round(padL + i * slot + (slot - bw) / 2);
        var y = (h - padB) - bh;
        var fill = i % 2 === 0 ? '#1E3A8A' : '#0D9488';
        return '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="5" fill="' + fill + '"/>' +
          '<text x="' + (x + bw / 2) + '" y="' + (y - 5) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#0F172A">' + val + (opts.suffix || '') + '</text>' +
          '<text x="' + (x + bw / 2) + '" y="' + (h - 12) + '" text-anchor="middle" font-size="10.5" fill="#475569">' + esc(String(it.label).slice(0, 11)) + '</text>';
      }).join('');
      return '<div class="chart-box"><svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik batang">' +
        '<line x1="' + padL + '" y1="' + (h - padB) + '" x2="' + (w - padR) + '" y2="' + (h - padB) + '" stroke="#CBD5E1"/>' +
        bars + '</svg></div>';
    }
  };

  // ---------- Ekspor CSV/Excel & Salin Teks ----------
  function eksporCSV(namaFile, headers, rows) {
    var bom = '\uFEFF';
    var csv = [headers.join(',')].concat(rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v === undefined || v === null ? '' : v).replace(/"/g, '""') + '"'; }).join(',');
    })).join('\r\n');
    var blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile.endsWith('.csv') ? namaFile : (namaFile + '.csv');
    document.body.appendChild(a); a.click(); a.remove();
    Toast.ok('Berkas Excel/CSV berhasil diunduh.');
  }

  function salinTeks(teks, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(teks).then(function () { Toast.ok((label || 'Teks') + ' berhasil disalin.'); })
        .catch(function () { fallbackCopy_(teks, label); });
    } else {
      fallbackCopy_(teks, label);
    }
  }
  function fallbackCopy_(teks, label) {
    var ta = document.createElement('textarea');
    ta.value = teks; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); Toast.ok((label || 'Teks') + ' berhasil disalin.'); } catch (e) {}
    ta.remove();
  }

  function bacaFileBase64(file) {
    return new Promise(function (ok, gagal) {
      var fr = new FileReader();
      fr.onload = function () { ok({ base64: fr.result, name: file.name, type: file.type }); };
      fr.onerror = function () { gagal(new Error('Gagal membaca berkas.')); };
      fr.readAsDataURL(file);
    });
  }

  // Kompres gambar (QRIS / bukti bayar) agar tajam dibaca kamera, cepat diunggah, & aman kuota GAS
  function kompresGambar(file, maxDim, maxBase64Len) {
    maxDim = maxDim || 640;
    maxBase64Len = maxBase64Len || 42000;
    return bacaFileBase64(file).then(function (raw) {
      if (!/^image\//i.test(file.type || '') || raw.base64.length <= maxBase64Len) return raw;
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          var w = img.width, h = img.height;
          if (w > maxDim || h > maxDim) {
            var r = Math.min(maxDim / w, maxDim / h);
            w = Math.max(1, Math.round(w * r));
            h = Math.max(1, Math.round(h * r));
          }
          var cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          var q = 0.88, dataUrl = cv.toDataURL('image/jpeg', q);
          while (dataUrl.length > maxBase64Len && q > 0.45) {
            q -= 0.1;
            dataUrl = cv.toDataURL('image/jpeg', q);
          }
          resolve({ base64: dataUrl, name: file.name.replace(/\.[^.]+$/, '.jpg'), type: 'image/jpeg' });
        };
        img.onerror = function () { resolve(raw); };
        img.src = raw.base64;
      });
    });
  }

  // Generate QRIS Statis SVG unik per anak/label saat belum diunggah gambar kustom
  function buatQrisSvgDataUrl(label, nominal, namaMurid) {
    var seed = String(label || 'QRIS') + ':' + String(nominal || 50000);
    var h = hashData(seed);
    var rects = '';
    for (var r = 0; r < 11; r++) {
      for (var c = 0; c < 11; c++) {
        var corner = (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        var bit = corner || (((h >>> ((r * 11 + c) % 24)) ^ (r * 7 + c * 13)) & 1);
        if (bit) rects += '<rect x="' + (24 + c * 14) + '" y="' + (48 + r * 14) + '" width="12" height="12" rx="2" fill="#0F172A"/>';
      }
    }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="255" viewBox="0 0 220 255">' +
      '<rect width="220" height="255" rx="14" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="2"/>' +
      '<rect x="0" y="0" width="220" height="36" rx="12" fill="#1E3A8A"/>' +
      '<text x="110" y="23" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">QRIS SI-TKA • ' + esc(label) + '</text>' +
      rects +
      '<text x="110" y="220" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#1E3A8A">' + esc(formatRupiah(nominal)) + '</text>' +
      '<text x="110" y="238" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#475569">' + esc(String(namaMurid || 'Akun Murid').slice(0, 24)) + '</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  return {
    esc: esc, formatMath: formatMath, debounce: debounce, hashData: hashData, formatRupiah: formatRupiah, formatTgl: formatTgl,
    isDemoMode: isDemoMode, Toast: Toast, Modal: Modal, Sesi: Sesi, API: API, Data: Data, Q: Q, T: T,
    Router: Router, renderPagination: renderPagination, Charts: Charts, eksporCSV: eksporCSV,
    salinTeks: salinTeks, bacaFileBase64: bacaFileBase64, kompresGambar: kompresGambar, buatQrisSvgDataUrl: buatQrisSvgDataUrl
  };
})();
