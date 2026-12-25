/**
 * views-murid.js — Portal Murid SI-TKA:
 * 1. Beranda Murid (4 KPI, 2 SVG Grafik, Katalog Paket Gratis & Premium Bergembok, Pagination)
 * 2. Materi Belajar (Filter, Pencarian, Card Anti-Wrap, Modal Reader, Pagination)
 * 3. Latihan & Simulasi TKA + Modal Pembayaran QRIS Statis Unik Per Anak & Input Kode Khusus
 * 4. Notifikasi & Menu Kode Akses Saya (Kode dari Admin + 1-klik Buka Gembok, Pagination)
 * 5. Ruang Ujian Mode TKA Asli (Fullscreen 70/30 Desktop & Drawer Mobile, Ragu-ragu, Timer, Layar Jeda 60 Menit)
 * 6. Riwayat Nilai, Pembahasan Soal Berpaginasi & Unduh Rapor PDF
 */
(function () {
  var SI = window.SI, Ikon = window.Ikon, esc = SI.esc;

  function ambilJedaMenit(pk) {
    var raw = pk ? pk.jeda_transisi_menit : undefined;
    if (raw !== undefined && raw !== null && String(raw).trim() !== '' && !isNaN(Number(raw))) {
      return Math.max(0, Number(raw));
    }
    var def = SI.Sesi.boot && SI.Sesi.boot.pengaturan && SI.Sesi.boot.pengaturan.JEDA_DEFAULT_MENIT;
    return (def !== undefined && String(def).trim() !== '' && !isNaN(Number(def))) ? Math.max(0, Number(def)) : 1;
  }
  function labelJedaPendek(menit) {
    var m = Number(menit) || 0;
    if (m <= 0) return 'Tanpa Jeda';
    if (m === 1) return 'Jeda 1m (60d)';
    if (m < 1) return 'Jeda ' + Math.round(m * 60) + 'd';
    return 'Jeda ' + m + 'm';
  }
  function labelJedaPanjang(menit) {
    var m = Number(menit) || 0;
    if (m <= 0) return '0 detik';
    if (m === 1) return '1 menit (60 detik)';
    if (m < 1) return Math.round(m * 60) + ' detik';
    return m + ' menit';
  }

  function labelFokusTka(fk) {
    if (fk === 'Literasi') return '<span class="badge badge-info">Literasi</span>';
    if (fk === 'Numerasi') return '<span class="badge badge-warn">Numerasi</span>';
    return '<span class="badge badge-neutral">Simulasi Mix</span>';
  }

  // Helper kartu paket proporsional anti-overflow & anti-wrap
  function renderPaketCard(pk) {
    var isPrem = pk.tipe_akses === 'Premium';
    var badgeHtml = !isPrem
      ? '<span class="badge badge-free">GRATIS</span>'
      : (pk.terbuka
        ? '<span class="badge badge-ok">' + Ikon('unlock', 12) + '<span>TERBUKA</span></span>'
        : '<span class="badge badge-premium">' + Ikon('lock', 12) + '<span>PREMIUM</span></span>');

    var btnHtml = pk.terbuka
      ? '<button type="button" class="btn btn-primary btn-sm" data-mulai-ujian="' + esc(pk.id) + '">' + Ikon('clipboard-check', 15) + '<span>Mulai Ujian</span></button>'
      : '<button type="button" class="btn btn-accent btn-sm" data-buka-premium="' + esc(pk.id) + '">' + Ikon('lock', 15) + '<span>' + (pk.status_transaksi === 'Kode_Diterbitkan' ? 'Masukkan Kode' : 'Buka Gembok') + '</span></button>';

    return '<article class="card card-interactive">' +
      '<div class="card-head"><h3 class="card-title" title="' + esc(pk.nama_paket) + '">' + esc(pk.nama_paket) + '</h3>' + badgeHtml + '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">' + labelFokusTka(pk.fokus_tka) + '</div>' +
      '<p class="card-desc">' + esc(pk.deskripsi || 'Latihan persiapan ujian TKA SMP/MTs.') + '</p>' +
      '<div class="card-meta">' +
        '<span class="meta-chip">' + Ikon('file-text', 13) + '<span>' + (pk.jumlah_soal || 0) + ' Soal</span></span>' +
        '<span class="meta-chip">' + Ikon('clock', 13) + '<span>' + (pk.durasi_total_menit || 60) + ' Mnt</span></span>' +
        '<span class="meta-chip">' + Ikon('hourglass', 13) + '<span>' + labelJedaPendek(ambilJedaMenit(pk)) + '</span></span>' +
      '</div>' +
      '<div class="card-foot">' +
        '<span class="meta-chip" style="background:transparent;padding-left:0;font-weight:700;color:var(--primary)">' + (isPrem ? SI.formatRupiah(pk.harga_dasar) : 'Akses Gratis') + '</span>' +
        btnHtml +
      '</div>' +
    '</article>';
  }

  // Modal Pembayaran (QRIS Statis, E-Wallet, Rekening Bank) & Input Kode Khusus Pembuka Gembok
  function bukaModalPremium(paketId, paketObj) {
    SI.T('bayar.ajukan', { paket_id: paketId }).then(function (trx) {
      var me = SI.Sesi.me || {};
      var metode = trx.metode_bayar || { ewallet: [], bank: [], catatan: '' };
      var qrisSrc = trx.qris_url || metode.qris_url || SI.buatQrisSvgDataUrl(trx.qris_label || 'QRIS-UNIK', trx.nominal_tagihan, me.nama_lengkap);
      var statusBadge = trx.status_bayar === 'Kode_Diterbitkan'
        ? '<span class="badge badge-ok">Kode Khusus Siap Dipakai!</span>'
        : (trx.status_bayar === 'Menunggu_Verifikasi'
          ? '<span class="badge badge-warn">Menunggu Verifikasi Admin</span>'
          : '<span class="badge badge-info">Menunggu Pembayaran</span>');

      var ewHtml = (metode.ewallet || []).map(function (w) {
        return '<div class="pay-method-card"><div class="pay-method-info"><strong>' + esc(w.nama) + '</strong><span>' + esc(w.nomor) + ' • a.n. ' + esc(w.atas_nama || '-') + '</span></div>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-salin-bayar="' + esc(w.nomor) + '">' + Ikon('copy', 13) + '<span>Salin</span></button></div>';
      }).join('');
      var bankHtml = (metode.bank || []).map(function (b) {
        return '<div class="pay-method-card"><div class="pay-method-info"><strong>' + esc(b.nama) + '</strong><span>' + esc(b.nomor) + ' • a.n. ' + esc(b.atas_nama || '-') + '</span></div>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-salin-bayar="' + esc(b.nomor) + '">' + Ikon('copy', 13) + '<span>Salin</span></button></div>';
      }).join('');

      SI.Modal.buka({
        judul: 'Buka Gembok — ' + ((paketObj && paketObj.nama_paket) || 'Simulasi Intensif TKA'),
        besar: true,
        html:
          '<div class="grid-2" style="margin-bottom:0">' +
            '<div>' +
              '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px">' +
                '<strong>1. Pilih Metode Pembayaran</strong>' + statusBadge +
              '</div>' +
              '<div class="tabs" style="margin-bottom:10px">' +
                '<button type="button" class="tab-btn aktif" data-pay-tab="qris">QRIS Statis</button>' +
                (ewHtml ? '<button type="button" class="tab-btn" data-pay-tab="ewallet">E-Wallet (' + metode.ewallet.length + ')</button>' : '') +
                (bankHtml ? '<button type="button" class="tab-btn" data-pay-tab="bank">Transfer Bank (' + metode.bank.length + ')</button>' : '') +
              '</div>' +
              '<div id="payPaneQris">' +
                '<div class="qris-frame">' +
                  '<img src="' + qrisSrc + '" alt="QRIS Pembayaran" style="width:205px;margin:0 auto 10px;border-radius:10px">' +
                  '<div style="font-size:13px;color:var(--muted)">Nominal Unik Murid:</div>' +
                  '<div class="mono" style="font-size:20px;font-weight:800;color:var(--primary);margin:2px 0 8px">' + SI.formatRupiah(trx.nominal_tagihan) + '</div>' +
                  '<a class="btn btn-secondary btn-sm" href="' + qrisSrc + '" download="QRIS-' + esc(trx.qris_label || trx.id) + '.png">' + Ikon('download', 14) + '<span>Simpan Gambar QRIS</span></a>' +
                '</div>' +
              '</div>' +
              (ewHtml ? '<div id="payPaneEwallet" hidden><div style="margin-bottom:8px;font-size:13px;color:var(--muted)">Transfer tepat sebesar <strong class="mono" style="color:var(--primary)">' + SI.formatRupiah(trx.nominal_tagihan) + '</strong> ke salah satu E-Wallet berikut:</div>' + ewHtml + '</div>' : '') +
              (bankHtml ? '<div id="payPaneBank" hidden><div style="margin-bottom:8px;font-size:13px;color:var(--muted)">Transfer tepat sebesar <strong class="mono" style="color:var(--primary)">' + SI.formatRupiah(trx.nominal_tagihan) + '</strong> ke rekening bank berikut:</div>' + bankHtml + '</div>' : '') +
              '<p class="field-hint" style="margin-top:10px">' + esc(metode.catatan || ('Nominal unik dibuat khusus untuk akun ' + (me.nama_lengkap || '') + ' agar Admin mudah memverifikasi.')) + '</p>' +
            '</div>' +
            '<div>' +
              '<strong style="display:block;margin-bottom:10px">2. Unggah Bukti Pembayaran</strong>' +
              '<label class="dropzone" for="inBuktiBayar" style="display:block;margin-bottom:10px">' +
                Ikon('upload', 22) + '<div style="margin-top:6px;font-weight:600;font-size:13.5px" id="lblBuktiNama">Pilih tangkapan layar bukti bayar (JPG/PNG)</div>' +
                '<input type="file" id="inBuktiBayar" accept="image/*" style="display:none">' +
              '</label>' +
              '<button type="button" class="btn btn-primary btn-block" id="btnKirimBukti" style="margin-bottom:16px">Kirim Bukti ke Admin</button>' +
              '<div class="card" style="background:#FFFBEB;border-color:#FDE68A;padding:14px">' +
                '<strong style="display:block;font-size:14px;color:#92400E;margin-bottom:6px">3. Sudah Terima Kode Khusus dari Admin?</strong>' +
                '<p style="margin:0 0 10px;font-size:12.5px;color:#78350F">Kode Khusus juga otomatis muncul di menu <strong>Kode Akses Saya</strong> & lonceng notifikasi setelah Admin menyetujui.</p>' +
                '<div style="display:flex;gap:8px">' +
                  '<input class="input mono" id="inKodeKlaim" value="' + esc(trx.status_bayar === 'Kode_Diterbitkan' ? (trx.kode_khusus || '') : '') + '" placeholder="Contoh: TKA-8492-PRO">' +
                  '<button type="button" class="btn btn-success" id="btnKlaimKode">Buka</button>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>',
        footer: '<a href="#/murid-bantuan" class="btn btn-secondary btn-sm" onclick="SI.Modal.tutup()">' + Ikon('message-circle', 14) + '<span>Belum Dapat Kode? Hubungi Admin</span></a>',
        onReady: function (body) {
          body.querySelectorAll('[data-pay-tab]').forEach(function (b) {
            b.addEventListener('click', function () {
              var t = b.getAttribute('data-pay-tab');
              body.querySelectorAll('[data-pay-tab]').forEach(function (x) { x.classList.toggle('aktif', x === b); });
              var pq = document.getElementById('payPaneQris'); if (pq) pq.hidden = t !== 'qris';
              var pe = document.getElementById('payPaneEwallet'); if (pe) pe.hidden = t !== 'ewallet';
              var pb = document.getElementById('payPaneBank'); if (pb) pb.hidden = t !== 'bank';
            });
          });
          body.querySelectorAll('[data-salin-bayar]').forEach(function (b) {
            b.addEventListener('click', function () { SI.salinTeks(b.getAttribute('data-salin-bayar'), 'Nomor tujuan'); });
          });
          var fileTerpilih = null;
          document.getElementById('inBuktiBayar').addEventListener('change', function (e) {
            fileTerpilih = e.target.files[0] || null;
            if (fileTerpilih) document.getElementById('lblBuktiNama').textContent = fileTerpilih.name;
          });
          document.getElementById('btnKirimBukti').addEventListener('click', function () {
            if (!fileTerpilih) { SI.Toast.warn('Pilih gambar bukti transfer terlebih dahulu.'); return; }
            var btn = this; btn.disabled = true; btn.textContent = 'Mengunggah...';
            SI.bacaFileBase64(fileTerpilih).then(function (f) {
              return SI.T('bayar.unggahBukti', { transaksi_id: trx.id, bukti_base64: f.base64, bukti_mime: f.type });
            }).then(function () {
              SI.Toast.ok('Bukti pembayaran terkirim! Tunggu Kode Khusus dari Admin di Notifikasi.');
              SI.Modal.tutup();
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); btn.disabled = false; btn.textContent = 'Kirim Bukti ke Admin'; });
          });
          document.getElementById('btnKlaimKode').addEventListener('click', function () {
            var kode = document.getElementById('inKodeKlaim').value.trim();
            if (!kode) { SI.Toast.warn('Masukkan Kode Khusus terlebih dahulu.'); return; }
            SI.T('bayar.klaimKode', { kode_khusus: kode, paket_id: paketId }, { sesudah: [['auth.boot', {}]] }).then(function () {
              SI.Toast.ok('Gembok berhasil dibuka! Paket Simulasi Intensif siap dikerjakan.');
              SI.Modal.tutup();
              window.Shell.terpasang = false;
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });
        }
      });
    }).catch(function (ex) { SI.Toast.err(ex.message); });
  }

  function ikatAksiPaket(container, paketList) {
    container.addEventListener('click', function (e) {
      var bMulai = e.target.closest('[data-mulai-ujian]');
      if (bMulai) {
        location.hash = '#/ujian/' + bMulai.getAttribute('data-mulai-ujian');
        return;
      }
      var bPrem = e.target.closest('[data-buka-premium]');
      if (bPrem) {
        var pid = bPrem.getAttribute('data-buka-premium');
        var pk = (paketList || []).find(function (x) { return x.id === pid; });
        bukaModalPremium(pid, pk);
      }
    });
  }

  // ---------- 1. BERANDA MURID ----------
  SI.Router.daftar('murid-dashboard', {
    judul: 'Beranda Belajar',
    role: 'murid',
    muat: function () { return [['murid.dashboard', {}], ['paket.list', { page: 1, perPage: 6 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      var tipe = ctx.st.tipe || '';
      return Promise.all([
        SI.Q('murid.dashboard', {}, { ttl: 10000 }),
        SI.Q('paket.list', { page: page, perPage: 6, tipe: tipe }, { ttl: 5000 })
      ]).then(function (res) {
        if (ctx.basi()) return;
        var dash = res[0], pakets = res[1];
        var k = dash.kpi || {};
        var bannerKode = k.kode_siap > 0
          ? '<div class="card" style="background:#F0FDFA;border-color:#99F6E4;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
              '<div style="display:flex;align-items:center;gap:12px"><div class="kpi-ico teal">' + Ikon('key', 20) + '</div><div><strong>Ada ' + k.kode_siap + ' Kode Khusus Siap Digunakan!</strong><div style="font-size:13px;color:var(--muted)">Admin telah menerbitkan kode pembuka gembok Simulasi Intensif TKA Anda.</div></div></div>' +
              '<a href="#/murid-kode" class="btn btn-success btn-sm">Buka Menu Kode Akses</a>' +
            '</div>'
          : '';

        ctx.el.innerHTML =
          bannerKode +
          '<div class="grid-kpi">' +
            '<div class="kpi-card"><div class="kpi-ico">' + Ikon('book-open', 20) + '</div><div class="kpi-body"><div class="kpi-label">Modul Materi</div><div class="kpi-val">' + (k.total_materi || 0) + '</div></div></div>' +
            '<div class="kpi-card"><div class="kpi-ico teal">' + Ikon('trending-up', 20) + '</div><div class="kpi-body"><div class="kpi-label">Rata-Rata Skor</div><div class="kpi-val">' + (k.rata_skor || 0) + '</div></div></div>' +
            '<div class="kpi-card"><div class="kpi-ico slate">' + Ikon('clipboard-check', 20) + '</div><div class="kpi-body"><div class="kpi-label">Simulasi Selesai</div><div class="kpi-val">' + (k.total_simulasi || 0) + '</div></div></div>' +
            '<div class="kpi-card"><div class="kpi-ico amber">' + Ikon('unlock', 20) + '</div><div class="kpi-body"><div class="kpi-label">Paket Premium Aktif</div><div class="kpi-val">' + (k.premium_terbuka || 0) + '</div></div></div>' +
          '</div>' +
          '<div class="grid-charts">' +
            '<div class="card"><div class="card-head"><h3 class="card-title">Perkembangan Skor Latihan & TKA</h3><span class="badge badge-info">Riwayat Terakhir</span></div>' +
              SI.Charts.line((dash.grafik_tren || []).map(function (x) { return { label: x.label, val: x.skor }; })) +
            '</div>' +
            '<div class="card"><div class="card-head"><h3 class="card-title">Penguasaan Per Topik TKA</h3><span class="badge badge-ok">Skor %</span></div>' +
              SI.Charts.bar((dash.grafik_mapel || []).map(function (x) { return { label: x.label, val: x.skor }; }), { maxY: 100, suffix: '%' }) +
            '</div>' +
          '</div>' +
          '<div class="page-head" style="margin-top:6px"><div><h1 style="font-size:18px">Katalog Latihan & Simulasi Intensif TKA</h1><p>Latihan reguler gratis untuk semua murid. Simulasi Intensif dibuka dengan Kode Khusus.</p></div>' +
            '<div class="tabs" style="margin-bottom:0">' +
              '<button type="button" class="tab-btn ' + (tipe === '' ? 'aktif' : '') + '" data-tipe="">Semua</button>' +
              '<button type="button" class="tab-btn ' + (tipe === 'Gratis' ? 'aktif' : '') + '" data-tipe="Gratis">Gratis</button>' +
              '<button type="button" class="tab-btn ' + (tipe === 'Premium' ? 'aktif' : '') + '" data-tipe="Premium">Premium Intensif</button>' +
            '</div>' +
          '</div>' +
          (pakets.items.length
            ? '<div class="grid-cards" id="gridPaketDash">' + pakets.items.map(renderPaketCard).join('') + '</div>' + SI.renderPagination(pakets.meta, 'dashPk')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('layers', 24) + '</div><h3>Belum Ada Paket</h3><p>Tidak ditemukan paket pada kategori ini.</p></div>');

        ctx.nanti(function () {
          ctx.el.querySelectorAll('[data-tipe]').forEach(function (b) {
            b.addEventListener('click', function () { ctx.st.tipe = b.getAttribute('data-tipe'); ctx.st.page = 1; SI.Router.muatUlang(); });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) {
            b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); });
          });
          var grid = document.getElementById('gridPaketDash');
          if (grid) ikatAksiPaket(grid, pakets.items);
        });
      });
    }
  });

  // ---------- 2. MATERI BELAJAR ----------
  SI.Router.daftar('murid-materi', {
    judul: 'Materi Belajar TKA',
    role: 'murid',
    muat: function () { return [['materi.list', { page: 1, perPage: 6 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, q = ctx.st.q || '', mapel = ctx.st.mapel || '', tipeLampiran = ctx.st.tipe || '';
      return SI.Q('materi.list', { page: page, perPage: 6, q: q, mapel: mapel, tipe_lampiran: tipeLampiran }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Materi Belajar & Modul Ringkas</h1><p>Akses bacaan konsep inti, modul PDF, video pembelajaran, dan tautan sumber belajar pilihan.</p></div></div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariMateri" value="' + esc(q) + '" placeholder="Cari judul atau ringkasan materi...">' +
            '<select class="select select-inline" id="fltMapel">' +
              SI.renderOpsiKategori(mapel, 'Semua Mata Pelajaran') +
            '</select>' +
            '<select class="select select-inline" id="fltTipeMat">' +
              '<option value="">Semua Format</option>' +
              '<option value="pdf"' + (tipeLampiran === 'pdf' ? ' selected' : '') + '>Ada File PDF</option>' +
              '<option value="video"' + (tipeLampiran === 'video' ? ' selected' : '') + '>Ada Video</option>' +
              '<option value="link"' + (tipeLampiran === 'link' ? ' selected' : '') + '>Ada Tautan Sumber</option>' +
            '</select>' +
          '</div></div>' +
          (res.items.length
            ? '<div class="grid-cards">' + res.items.map(function (m) {
                var links = Array.isArray(m.sumber_links) ? m.sumber_links : [];
                var chips = [];
                if (m.pdf_url) chips.push('<span class="meta-chip">' + Ikon('file-text', 13) + '<span>PDF</span></span>');
                if (m.video_url) chips.push('<span class="meta-chip">' + Ikon('video', 13) + '<span>Video</span></span>');
                if (links.length) chips.push('<span class="meta-chip">' + Ikon('link', 13) + '<span>' + links.length + ' Link</span></span>');
                if (!chips.length) chips.push('<span class="meta-chip">' + Ikon('book-open', 13) + '<span>Teks</span></span>');
                return '<article class="card card-interactive">' +
                  '<div class="card-head"><span class="badge badge-info">' + esc(m.mata_pelajaran) + '</span><span class="badge badge-free">Gratis</span></div>' +
                  '<h3 class="card-title" style="margin-bottom:8px" title="' + esc(m.judul_materi) + '">' + esc(m.judul_materi) + '</h3>' +
                  '<p class="card-desc">' + SI.formatMath(m.ringkasan) + '</p>' +
                  '<div class="card-foot">' +
                    '<div class="materi-chips">' + chips.join('') + '</div>' +
                    '<button type="button" class="btn btn-primary btn-sm" data-baca-materi="' + esc(m.id) + '">Pelajari</button>' +
                  '</div>' +
                '</article>';
              }).join('') + '</div>' + SI.renderPagination(res.meta, 'mat')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('book-open', 24) + '</div><h3>Materi Tidak Ditemukan</h3><p>Ubah kata kunci atau filter format lampiran.</p></div>');

        ctx.nanti(function () {
          document.getElementById('cariMateri').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltMapel').addEventListener('change', function (e) { ctx.st.mapel = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltTipeMat').addEventListener('change', function (e) { ctx.st.tipe = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ctx.el.querySelectorAll('[data-baca-materi]').forEach(function (b) {
            b.addEventListener('click', function () {
              var m = res.items.find(function (x) { return x.id === b.getAttribute('data-baca-materi'); });
              if (!m) return;
              var vid = SI.urlEmbedVideo(m.video_url);
              var pdfLink = m.pdf_url ? SI.urlAman(m.pdf_url) : '';
              var links = Array.isArray(m.sumber_links) ? m.sumber_links : [];

              var vidHtml = '';
              if (vid) {
                if (vid.jenis === 'mp4') {
                  vidHtml = '<div style="margin-top:14px"><strong style="font-size:13.5px;display:block;margin-bottom:6px">Video Pembelajaran</strong>' +
                    '<div class="video-box"><video controls preload="metadata" src="' + esc(vid.embedUrl) + '"></video></div>' +
                    '<div style="margin-top:8px"><a class="btn btn-secondary btn-sm" href="' + esc(vid.linkUrl) + '" target="_blank" rel="noopener noreferrer">' + Ikon('external-link', 14) + '<span>Buka Video di Tab Baru</span></a></div></div>';
                } else if (vid.embedUrl) {
                  vidHtml = '<div style="margin-top:14px"><strong style="font-size:13.5px;display:block;margin-bottom:6px">Video Pembelajaran</strong>' +
                    '<div class="video-box"><iframe src="' + esc(vid.embedUrl) + '" title="' + esc(m.judul_materi) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' +
                    '<div style="margin-top:8px"><a class="btn btn-secondary btn-sm" href="' + esc(vid.linkUrl) + '" target="_blank" rel="noopener noreferrer">' + Ikon('external-link', 14) + '<span>Buka Video di Tab Baru</span></a></div></div>';
                } else {
                  vidHtml = '<div style="margin-top:14px"><strong style="font-size:13.5px;display:block;margin-bottom:6px">Tautan Video Pembelajaran</strong>' +
                    '<a class="btn btn-secondary btn-sm" href="' + esc(vid.linkUrl) + '" target="_blank" rel="noopener noreferrer">' + Ikon('video', 15) + '<span>Tonton Video Pembelajaran</span></a></div>';
                }
              }

              var pdfHtml = '';
              if (pdfLink) {
                pdfHtml = '<div style="margin-top:14px"><strong style="font-size:13.5px;display:block;margin-bottom:6px">Berkas Modul PDF</strong>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                    '<a class="btn btn-secondary btn-sm" href="' + esc(pdfLink) + '" target="_blank" rel="noopener noreferrer">' + Ikon('download', 15) + '<span>Buka / Unduh File PDF</span></a>' +
                  '</div></div>';
              }

              var linksHtml = '';
              if (links.length) {
                linksHtml = '<div style="margin-top:14px"><strong style="font-size:13.5px;display:block;margin-bottom:6px">Sumber Belajar Tambahan (' + links.length + ')</strong>' +
                  '<div class="sumber-link-list">' + links.map(function (lk) {
                    var safeUrl = SI.urlAman(lk.url);
                    return '<div class="sumber-link-item">' +
                      '<div class="sumber-link-info"><strong>' + esc(lk.judul || 'Sumber Belajar') + '</strong><span>' + esc((lk.kategori || 'Tautan') + ' • ' + safeUrl) + '</span></div>' +
                      '<a class="btn btn-primary btn-sm" href="' + esc(safeUrl) + '" target="_blank" rel="noopener noreferrer">' + Ikon('external-link', 14) + '<span>Buka</span></a>' +
                    '</div>';
                  }).join('') + '</div></div>';
              }

              SI.Modal.buka({
                judul: m.judul_materi,
                html:
                  '<span class="badge badge-info" style="margin-bottom:10px">' + esc(m.mata_pelajaran) + '</span>' +
                  '<p style="color:var(--muted);margin-top:0">' + SI.formatMath(m.ringkasan) + '</p>' +
                  '<div class="card" style="background:var(--bg);white-space:pre-line;line-height:1.75">' + (m.konten_teks ? SI.formatMath(m.konten_teks) : 'Pelajari lampiran PDF, video, dan tautan sumber belajar di bawah ini.') + '</div>' +
                  vidHtml + pdfHtml + linksHtml,
                footer: '<a href="#/murid-paket" class="btn btn-primary" onclick="SI.Modal.tutup()">Lanjut ke Latihan Soal</a>'
              });
            });
          });
        });
      });
    }
  });

  // ---------- 3. LATIHAN & SIMULASI TKA ----------
  SI.Router.daftar('murid-paket', {
    judul: 'Latihan & Simulasi TKA',
    role: 'murid',
    muat: function () { return [['paket.list', { page: 1, perPage: 6 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, pp = ctx.st.perPage || 6, q = ctx.st.q || '', tipe = ctx.st.tipe || '', mapel = ctx.st.mapel || '', fokus = ctx.st.fokus || '';
      return SI.Q('paket.list', { page: page, perPage: pp, q: q, tipe: tipe, mapel: mapel, fokus_tka: fokus }, { ttl: 5000 }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Ruang Latihan & Simulasi Intensif TKA</h1><p>Pilih khusus soal <b>Literasi</b>, <b>Numerasi</b>, atau <b>Simulasi Mix (Keduanya)</b>.</p></div></div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariPaket" value="' + esc(q) + '" placeholder="Cari nama paket atau mapel...">' +
            '<select class="select select-inline" id="fltFokusPk">' +
              '<option value="">Semua Fokus TKA</option>' +
              '<option value="Literasi"' + (fokus === 'Literasi' ? ' selected' : '') + '>Literasi</option>' +
              '<option value="Numerasi"' + (fokus === 'Numerasi' ? ' selected' : '') + '>Numerasi</option>' +
              '<option value="Mix"' + (fokus === 'Mix' ? ' selected' : '') + '>Mix / Simulasi Lengkap</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltMapelPk">' +
              SI.renderOpsiKategori(mapel, 'Semua Mapel / Kategori') +
            '</select>' +
            '<select class="select select-inline" id="fltTipe">' +
              '<option value="">Semua Akses</option>' +
              '<option value="Gratis"' + (tipe === 'Gratis' ? ' selected' : '') + '>Gratis</option>' +
              '<option value="Premium"' + (tipe === 'Premium' ? ' selected' : '') + '>Premium Intensif</option>' +
            '</select>' +
          '</div></div>' +
          (res.items.length
            ? '<div class="grid-cards" id="gridPaketAll">' + res.items.map(renderPaketCard).join('') + '</div>' + SI.renderPagination(res.meta, 'pk')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('clipboard-check', 24) + '</div><h3>Paket Tidak Ditemukan</h3><p>Coba hapus filter pencarian.</p></div>');

        ctx.nanti(function () {
          document.getElementById('cariPaket').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltFokusPk').addEventListener('change', function (e) { ctx.st.fokus = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltMapelPk').addEventListener('change', function (e) { ctx.st.mapel = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltTipe').addEventListener('change', function (e) { ctx.st.tipe = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ctx.el.querySelectorAll('[data-perpage]').forEach(function (sel) {
            sel.addEventListener('change', function (e) { ctx.st.perPage = e.target.value === 'all' ? 'all' : Number(e.target.value); ctx.st.page = 1; SI.Router.muatUlang(); });
          });
          var g = document.getElementById('gridPaketAll');
          if (g) ikatAksiPaket(g, res.items);
        });
      });
    }
  });

  // ---------- 4. NOTIFIKASI & KODE AKSES SAYA ----------
  SI.Router.daftar('murid-kode', {
    judul: 'Notifikasi & Kode Akses Saya',
    role: 'murid',
    muat: function () { return [['bayar.listMurid', { page: 1, perPage: 8 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      return SI.Q('bayar.listMurid', { page: page, perPage: 8 }).then(function (res) {
        if (ctx.basi()) return;
        var trx = res.transaksi || [], notifs = res.notifikasi || { items: [], meta: {} };
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Notifikasi & Kode Khusus Pembuka Gembok</h1><p>Kode Khusus yang diterbitkan Admin muncul otomatis di sini agar Anda mudah membuka paket Premium.</p></div>' +
            '<div class="page-actions">' +
              '<a href="#/murid-bantuan" class="btn btn-secondary btn-sm">' + Ikon('message-circle', 15) + '<span>Hubungi Admin</span></a>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnBacaSemua">' + Ikon('check', 15) + '<span>Tandai Semua Dibaca</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="card" style="margin-bottom:18px;background:var(--primary-soft);border-color:#BFDBFE">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
              '<div><strong>Punya Kode Khusus dari Admin?</strong><div style="font-size:13px;color:var(--muted)">Masukkan kode langsung di sini untuk membuka gembok Simulasi Intensif TKA Anda.</div></div>' +
              '<form id="formKlaimCepat" style="display:flex;gap:8px;flex-wrap:wrap">' +
                '<input class="input mono" id="inKodeDirect" style="width:210px" placeholder="TKA-XXXX-XXXX" required>' +
                '<button type="submit" class="btn btn-primary">' + Ikon('unlock', 15) + '<span>Buka Gembok</span></button>' +
              '</form>' +
            '</div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div>' +
              '<h2 style="font-size:16px;margin:0 0 12px">Notifikasi & Kode Akses Masuk</h2>' +
              (notifs.items.length ? notifs.items.map(function (n) {
                var adaKode = !!n.kode_khusus_terkait;
                return '<div class="card" style="margin-bottom:12px;border-left:4px solid ' + (adaKode ? 'var(--success)' : 'var(--primary)') + '">' +
                  '<div class="card-head"><h3 class="card-title">' + esc(n.judul) + '</h3><span class="badge ' + (n.sudah_dibaca === 'true' ? 'badge-neutral' : 'badge-warn') + '">' + (n.sudah_dibaca === 'true' ? 'Dibaca' : 'Baru') + '</span></div>' +
                  '<p style="margin:0 0 12px;font-size:13.5px;color:var(--muted)">' + esc(n.pesan) + '</p>' +
                  (adaKode ? (
                    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
                      '<span class="code-pill">' + esc(n.kode_khusus_terkait) + '</span>' +
                      '<button type="button" class="btn btn-secondary btn-sm" data-salin-kode="' + esc(n.kode_khusus_terkait) + '">' + Ikon('copy', 14) + '<span>Salin</span></button>' +
                      '<button type="button" class="btn btn-success btn-sm" data-pakai-kode="' + esc(n.kode_khusus_terkait) + '" data-paket="' + esc(n.paket_id_terkait) + '">' + Ikon('unlock', 14) + '<span>Pakai & Buka Sekarang</span></button>' +
                    '</div>'
                  ) : '<span class="field-hint">' + SI.formatTgl(n.created_at) + '</span>') +
                '</div>';
              }).join('') + SI.renderPagination(notifs.meta, 'ntf')
                : '<div class="empty-state"><div class="empty-ico">' + Ikon('bell', 24) + '</div><h3>Belum Ada Notifikasi</h3><p>Notifikasi Kode Khusus dari Admin akan tampil di sini.</p></div>') +
            '</div>' +
            '<div>' +
              '<h2 style="font-size:16px;margin:0 0 12px">Status Pengajuan Paket Premium</h2>' +
              (trx.length ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Paket</th><th>Nominal</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
                trx.map(function (t) {
                  var stCls = t.status_bayar === 'Terbuka' ? 'badge-ok' : (t.status_bayar === 'Kode_Diterbitkan' ? 'badge-info' : (t.status_bayar === 'Ditolak' ? 'badge-danger' : 'badge-warn'));
                  return '<tr><td class="td-trunc">' + esc(t.nama_paket) + '</td><td class="mono">' + SI.formatRupiah(t.nominal_tagihan) + '</td><td><span class="badge ' + stCls + '">' + esc(t.status_bayar.replace(/_/g, ' ')) + '</span></td>' +
                    '<td>' + (t.status_bayar === 'Terbuka'
                      ? '<a href="#/ujian/' + esc(t.paket_id) + '" class="btn btn-primary btn-sm">Mulai</a>'
                      : '<button type="button" class="btn btn-secondary btn-sm" data-buka-trx="' + esc(t.paket_id) + '">Detail</button>') + '</td></tr>';
                }).join('') + '</tbody></table></div>'
                : '<div class="empty-state"><div class="empty-ico">' + Ikon('credit-card', 24) + '</div><h3>Belum Ada Transaksi Premium</h3><p>Pilih paket Simulasi Intensif di menu Latihan & Simulasi.</p></div>') +
            '</div>' +
          '</div>';

        ctx.nanti(function () {
          document.getElementById('btnBacaSemua').addEventListener('click', function () {
            SI.T('notif.bacaSemua', {}, { sesudah: [['auth.boot', {}]] }).then(function () {
              SI.Toast.ok('Semua notifikasi ditandai dibaca.');
              window.Shell.terpasang = false;
              SI.Router.muatUlang();
            });
          });
          document.getElementById('formKlaimCepat').addEventListener('submit', function (e) {
            e.preventDefault();
            var kd = document.getElementById('inKodeDirect').value.trim();
            SI.T('bayar.klaimKode', { kode_khusus: kd }, { sesudah: [['auth.boot', {}]] }).then(function () {
              SI.Toast.ok('Gembok paket Premium berhasil dibuka!');
              window.Shell.terpasang = false;
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });
          ctx.el.querySelectorAll('[data-salin-kode]').forEach(function (b) {
            b.addEventListener('click', function () { SI.salinTeks(b.getAttribute('data-salin-kode'), 'Kode Khusus'); });
          });
          ctx.el.querySelectorAll('[data-pakai-kode]').forEach(function (b) {
            b.addEventListener('click', function () {
              SI.T('bayar.klaimKode', { kode_khusus: b.getAttribute('data-pakai-kode'), paket_id: b.getAttribute('data-paket') }, { sesudah: [['auth.boot', {}]] }).then(function () {
                SI.Toast.ok('Gembok paket Premium berhasil dibuka! Siap mengikuti Simulasi TKA.');
                window.Shell.terpasang = false;
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-buka-trx]').forEach(function (b) {
            b.addEventListener('click', function () { bukaModalPremium(b.getAttribute('data-buka-trx')); });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 5. RUANG UJIAN MODE TKA ASLI + AUTOSAVE LOCAL-FIRST & SINKRONISASI PERIODIK ----------
  var _examTimer = null;
  var _examSyncTimer = null;
  function hentikanTimerUjian() {
    if (_examTimer) { clearInterval(_examTimer); _examTimer = null; }
  }
  function hentikanSemuaTimerUjian() {
    hentikanTimerUjian();
    if (_examSyncTimer) { clearTimeout(_examSyncTimer); _examSyncTimer = null; }
  }

  function formatJam(detik) {
    var s = Math.max(0, Math.floor(detik));
    var j = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), d = s % 60;
    return [j, m, d].map(function (x) { return (x < 10 ? '0' : '') + x; }).join(':');
  }

  SI.Router.daftar('ujian', {
    judul: 'Simulasi Ujian TKA',
    tanpaShell: true,
    render: function (ctx) {
      window.Shell.terpasang = false;
      hentikanSemuaTimerUjian();
      var paketId = ctx.param;
      if (!paketId) { location.hash = '#/murid-paket'; return; }

      var draftKey = 'sitka_ujian_draft_' + (SI.Sesi.uid || 'guest') + '_' + paketId;
      function bacaDraftLokal() {
        try { return JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch (e) { return null; }
      }
      function tulisDraftLokal(payload) {
        try { localStorage.setItem(draftKey, JSON.stringify(payload)); } catch (e) {}
      }
      function hapusDraftLokal() {
        try { localStorage.removeItem(draftKey); } catch (e) {}
      }

      return SI.T('ujian.mulai', { paket_id: paketId }).then(function (data) {
        if (ctx.basi()) return;
        var sesi = data.sesi, paket = data.paket, soalAll = data.soal || [];
        var jawaban = Object.assign({}, data.jawaban || {});
        var ragu = Object.assign({}, data.ragu || {});

        // Kelompokkan soal berdasarkan section
        var sectionNames = [];
        soalAll.forEach(function (s) {
          var sn = s.section_nama || 'Bagian 1';
          if (sectionNames.indexOf(sn) === -1) sectionNames.push(sn);
        });
        var secIdx = Math.min(sectionNames.length - 1, Math.max(0, Number(sesi.section_aktif) || 0));
        var qIdx = 0;

        // Pulihkan draf lokal dari localStorage jika berasal dari sesi yang sama (tahan refresh / F5)
        var draftAwal = bacaDraftLokal();
        var adaPerubahanLokal = false;
        if (draftAwal && draftAwal.riwayat_id === sesi.id) {
          if (draftAwal.jawaban && typeof draftAwal.jawaban === 'object') {
            Object.assign(jawaban, draftAwal.jawaban);
          }
          if (draftAwal.ragu && typeof draftAwal.ragu === 'object') {
            Object.assign(ragu, draftAwal.ragu);
          }
          if (Number(draftAwal.secIdx) === secIdx && Number(draftAwal.qIdx) >= 0) {
            qIdx = Number(draftAwal.qIdx) || 0;
          }
          adaPerubahanLokal = !!draftAwal.dirty;
        } else if (draftAwal && draftAwal.riwayat_id !== sesi.id) {
          hapusDraftLokal();
        }

        var statusSinkron = adaPerubahanLokal
          ? 'Tersimpan di perangkat (siap disinkronkan)'
          : 'Tersimpan aman (perangkat & server)';

        function perbaruiLabelSinkron(teks) {
          statusSinkron = teks;
          var elSync = document.getElementById('examSyncTxt');
          if (elSync) elSync.textContent = teks;
        }

        function simpanKeLocalStorage(tandaiUbah) {
          if (tandaiUbah) adaPerubahanLokal = true;
          tulisDraftLokal({
            riwayat_id: sesi.id,
            paket_id: paketId,
            jawaban: jawaban,
            ragu: ragu,
            secIdx: secIdx,
            qIdx: qIdx,
            dirty: adaPerubahanLokal,
            updated_at: Date.now()
          });
          if (tandaiUbah) perbaruiLabelSinkron('Tersimpan di perangkat • Sinkron berkala');
        }

        // Interval sinkronisasi server tersebar alami 65–85 detik (dalam rentang 60–90 detik)
        // agar 200 murid serentak tidak memukul server pada detik yang sama
        var sedangSinkron = false;
        function sinkronKeServer() {
          if (!adaPerubahanLokal || sedangSinkron || sesi.status_pengerjaan === 'Selesai') return Promise.resolve();
          if (!document.getElementById('examClockTxt') && !document.getElementById('jedaClock')) return Promise.resolve();
          sedangSinkron = true;
          perbaruiLabelSinkron('Menyinkronkan ke server...');
          var snapJ = Object.assign({}, jawaban);
          var snapR = Object.assign({}, ragu);
          return SI.T('ujian.simpanProgres', { riwayat_id: sesi.id, jawaban: snapJ, ragu: snapR }, { diam: true }).then(function () {
            // Hanya tandai bersih jika tidak ada klik baru selama proses kirim
            if (JSON.stringify(jawaban) === JSON.stringify(snapJ) && JSON.stringify(ragu) === JSON.stringify(snapR)) {
              adaPerubahanLokal = false;
              simpanKeLocalStorage(false);
            }
            var jamStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
            perbaruiLabelSinkron('Tersinkron ke server (' + jamStr + ')');
          }).catch(function () {
            perbaruiLabelSinkron('Tersimpan di perangkat (tunggu koneksi)');
          }).finally(function () {
            sedangSinkron = false;
          });
        }

        function jadwalkanSinkronPeriodik() {
          if (_examSyncTimer) clearTimeout(_examSyncTimer);
          var jedaMs = 65000 + Math.floor(Math.random() * 20000);
          _examSyncTimer = setTimeout(function () {
            if (!document.getElementById('examClockTxt') && !document.getElementById('jedaClock')) return;
            sinkronKeServer().then(jadwalkanSinkronPeriodik);
          }, jedaMs);
        }
        jadwalkanSinkronPeriodik();
        simpanKeLocalStorage(false);

        function autoSave() {
          simpanKeLocalStorage(true);
        }

        function gambarLayarJeda(akhirIso, totalMenit) {
          hentikanTimerUjian();
          var totalMnt = (totalMenit === undefined || totalMenit === null || totalMenit === '') ? 1 : Math.max(0, Number(totalMenit) || 0);
          var targetMs = new Date(akhirIso).getTime();
          var totalMs = Math.max(1000, Math.round(totalMnt * 60000));
          var sisaAwal = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
          var nextNama = sectionNames[secIdx] || ('Bagian ' + (secIdx + 1));

          ctx.el.innerHTML =
            '<div class="break-screen">' +
              '<div class="break-card">' +
                '<div class="kpi-ico amber" style="width:56px;height:56px;margin:0 auto 14px;border-radius:16px">' + Ikon('hourglass', 28) + '</div>' +
                '<span class="badge badge-warn" style="margin-bottom:10px">MODE UJIAN TKA ASLI • NAVIGASI TERKUNCI</span>' +
                '<h1 style="margin:0 0 8px;font-size:22px">Jeda Waktu Transisi Antar-Bagian</h1>' +
                '<p style="margin:0;color:var(--muted);font-size:14px">Sesuai prosedur ujian TKA asli, terdapat jeda waktu <strong>' + labelJedaPanjang(totalMnt) + '</strong> sebelum memasuki soal/section berikutnya. Progres Anda sudah tersimpan aman di server.</p>' +
                '<div class="break-clock" id="jedaClock">' + formatJam(sisaAwal) + '</div>' +
                '<div class="prog-bar"><i id="jedaProg" style="width:0%"></i></div>' +
                '<div class="card" style="background:var(--bg);margin-bottom:16px;padding:12px 14px;font-size:13.5px">' +
                  '<strong>Berikutnya:</strong> ' + esc(nextNama) +
                '</div>' +
                '<button type="button" class="btn btn-primary btn-block" id="btnLanjutJeda" disabled>' + Ikon('lock', 16) + '<span>Menunggu Waktu Jeda Selesai...</span></button>' +
                '<div style="display:flex;justify-content:center;gap:8px;margin-top:12px;flex-wrap:wrap">' +
                  '<a href="#/murid-dashboard" class="btn btn-ghost btn-sm">Kembali ke Beranda (Timer Tetap Berjalan)</a>' +
                  (SI.isDemoMode() || (SI.Sesi.me && SI.Sesi.me.role === 'admin')
                    ? '<button type="button" class="btn btn-secondary btn-sm" id="btnSkipJedaDemo">Simulasi Selesai Jeda (Demo/Admin)</button>' : '') +
                '</div>' +
              '</div>' +
            '</div>';

          function tick() {
            var sisa = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
            var elClock = document.getElementById('jedaClock');
            var elProg = document.getElementById('jedaProg');
            var btn = document.getElementById('btnLanjutJeda');
            if (!elClock) { hentikanTimerUjian(); return; }
            elClock.textContent = formatJam(sisa);
            var persen = Math.min(100, Math.max(0, Math.round(((totalMs - sisa * 1000) / totalMs) * 100)));
            elProg.style.width = persen + '%';
            if (sisa <= 0) {
              hentikanTimerUjian();
              btn.disabled = false;
              btn.innerHTML = Ikon('unlock', 16) + '<span>Lanjut ke ' + esc(nextNama) + '</span>';
            }
          }
          tick();
          _examTimer = setInterval(tick, 1000);

          var lanjut = function () {
            SI.T('ujian.lanjutSetelahJeda', { riwayat_id: sesi.id }).then(function () {
              sesi.status_pengerjaan = 'Sedang_Berjalan';
              qIdx = 0;
              simpanKeLocalStorage(false);
              gambarUjian();
            }).catch(function (ex) { SI.Toast.warn(ex.message); });
          };
          document.getElementById('btnLanjutJeda').addEventListener('click', lanjut);
          var skipBtn = document.getElementById('btnSkipJedaDemo');
          if (skipBtn) skipBtn.addEventListener('click', lanjut);
        }

        function gambarUjian() {
          hentikanTimerUjian();
          var secNama = sectionNames[secIdx] || 'Bagian 1';
          var soalSec = soalAll.filter(function (s) { return (s.section_nama || 'Bagian 1') === secNama; });
          if (qIdx >= soalSec.length) qIdx = 0;
          var q = soalSec[qIdx];
          var isLastSec = secIdx >= sectionNames.length - 1;
          var isLastQ = qIdx >= soalSec.length - 1;

          var opsiList = ['A', 'B', 'C', 'D', 'E'].filter(function (k) { return !!q['opsi_' + k.toLowerCase()]; });
          var terjawabSec = soalSec.filter(function (s) { return !!jawaban[s.id]; }).length;
          var durasiDetik = Math.max(60, (Number(paket.durasi_total_menit) || 60) * 60);
          var sisaDetik = Math.max(60, durasiDetik - Math.floor((Date.now() - new Date(sesi.waktu_mulai).getTime()) / 1000));

          var tipeSoal = String(q.tipe_soal || 'PG').toUpperCase();
          var labelTipe = tipeSoal === 'PGK'
            ? '<span class="badge badge-info">Pilihan Ganda Kompleks — Pilih lebih dari satu jawaban benar</span>'
            : (tipeSoal === 'BS'
              ? '<span class="badge badge-warn">Benar – Salah — Tentukan Benar atau Salah untuk tiap pernyataan</span>'
              : '<span class="badge badge-neutral">Pilihan Ganda</span>');

          var opsiHtml = '';
          if (tipeSoal === 'PGK') {
            var terpilihArr = String(jawaban[q.id] || '').split(',').filter(Boolean);
            opsiHtml = opsiList.map(function (k) {
              var aktif = terpilihArr.indexOf(k) > -1;
              return '<button type="button" class="exam-opt ' + (aktif ? 'terpilih' : '') + '" data-pgk="' + k + '" style="width:100%;text-align:left">' +
                '<span class="exam-opt-chk">' + (aktif ? Ikon('check', 15) : '') + '</span>' +
                '<span class="math-body" style="font-size:15px;line-height:1.5"><strong>' + k + '.</strong> ' + SI.formatMath(q['opsi_' + k.toLowerCase()]) + '</span>' +
              '</button>';
            }).join('');
          } else if (tipeSoal === 'BS') {
            var bsArr = String(jawaban[q.id] || '').split(',');
            opsiHtml = '<div class="table-wrap"><table class="bs-table"><thead><tr><th style="width:44px">No</th><th>Pernyataan</th><th class="bs-col">Benar</th><th class="bs-col">Salah</th></tr></thead><tbody>' +
              opsiList.map(function (k, idx) {
                var val = (bsArr[idx] || '').trim().toUpperCase();
                return '<tr><td class="mono" style="font-weight:700">' + (idx + 1) + '</td><td class="math-body">' + SI.formatMath(q['opsi_' + k.toLowerCase()]) + '</td>' +
                  '<td class="bs-col"><button type="button" class="bs-choice ' + (val === 'B' ? 'aktif-b' : '') + '" data-bs-idx="' + idx + '" data-bs-val="B">Benar</button></td>' +
                  '<td class="bs-col"><button type="button" class="bs-choice ' + (val === 'S' ? 'aktif-s' : '') + '" data-bs-idx="' + idx + '" data-bs-val="S">Salah</button></td></tr>';
              }).join('') + '</tbody></table></div>';
          } else {
            opsiHtml = opsiList.map(function (k) {
              var aktif = jawaban[q.id] === k;
              return '<button type="button" class="exam-opt ' + (aktif ? 'terpilih' : '') + '" data-opsi="' + k + '" style="width:100%;text-align:left">' +
                '<span class="exam-opt-key">' + k + '</span>' +
                '<span class="math-body" style="font-size:15px;line-height:1.5">' + SI.formatMath(q['opsi_' + k.toLowerCase()]) + '</span>' +
              '</button>';
            }).join('');
          }

          ctx.el.innerHTML =
            '<div class="exam-shell">' +
              '<header class="exam-header">' +
                '<div style="min-width:0">' +
                  '<div style="font-weight:700;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(paket.nama_paket) + '</div>' +
                  '<span class="badge badge-info">' + esc(secNama) + ' (' + (secIdx + 1) + '/' + sectionNames.length + ')</span>' +
                '</div>' +
                '<div class="exam-timer" id="examTimer">' + Ikon('clock', 16) + '<span id="examClockTxt">' + formatJam(sisaDetik) + '</span></div>' +
                '<div style="display:flex;gap:8px;align-items:center">' +
                  '<button type="button" class="btn btn-secondary btn-sm exam-drawer-btn" id="btnToggleNav">' + Ikon('grid', 15) + '<span>Nomor</span></button>' +
                  '<button type="button" class="btn btn-danger btn-sm" id="btnSelesaiUjian">Selesai</button>' +
                '</div>' +
              '</header>' +
              '<div class="exam-body">' +
                '<section class="exam-q-card">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
                    '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><strong style="font-size:15px">Soal Nomor ' + (qIdx + 1) + ' dari ' + soalSec.length + '</strong>' + labelTipe + '</div>' +
                    '<button type="button" class="btn btn-sm ' + (ragu[q.id] ? 'btn-accent' : 'btn-secondary') + '" id="btnRagu">' + Ikon('flag', 14) + '<span>' + (ragu[q.id] ? 'Ditandai Ragu-ragu' : 'Tandai Ragu-ragu') + '</span></button>' +
                  '</div>' +
                  '<div class="exam-q-text math-body">' + SI.formatMath(q.pertanyaan_teks) + '</div>' +
                  (q.gambar_url ? '<div style="margin-bottom:16px"><img src="' + esc(q.gambar_url) + '" alt="Ilustrasi soal" style="max-height:280px;border-radius:10px;border:1px solid var(--border);cursor:zoom-in" id="imgSoalZoom"></div>' : '') +
                  '<div id="opsiList">' + opsiHtml + '</div>' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:20px;padding-top:16px;border-top:1px solid var(--border);flex-wrap:wrap">' +
                    '<button type="button" class="btn btn-secondary" id="btnPrevQ"' + (qIdx === 0 ? ' disabled' : '') + '>' + Ikon('arrow-left', 16) + '<span>Sebelumnya</span></button>' +
                    (isLastQ
                      ? (isLastSec
                        ? '<button type="button" class="btn btn-success" id="btnFinishSec">' + Ikon('check', 16) + '<span>Kumpulkan Jawaban</span></button>'
                        : '<button type="button" class="btn btn-primary" id="btnNextSec"><span>Lanjut Bagian Berikutnya (' + labelJedaPendek(ambilJedaMenit(paket)) + ')</span>' + Ikon('arrow-right', 16) + '</button>')
                      : '<button type="button" class="btn btn-primary" id="btnNextQ"><span>Soal Berikutnya</span>' + Ikon('arrow-right', 16) + '</button>') +
                  '</div>' +
                '</section>' +
                '<aside class="exam-nav-panel" id="examNavPanel">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><strong>Navigasi Nomor Soal</strong><span class="badge badge-ok">' + terjawabSec + '/' + soalSec.length + '</span></div>' +
                  '<div style="font-size:12px;color:var(--muted);display:flex;gap:10px;flex-wrap:wrap"><span>Biru = Dijawab</span><span>Kuning = Ragu</span><span>Putih = Kosong</span></div>' +
                  '<div class="q-grid">' +
                    soalSec.map(function (s, idx) {
                      var cls = (idx === qIdx ? 'aktif ' : '') + (ragu[s.id] ? 'ragu' : (jawaban[s.id] ? 'dijawab' : ''));
                      return '<button type="button" class="q-num ' + cls + '" data-qidx="' + idx + '">' + (idx + 1) + '</button>';
                    }).join('') +
                  '</div>' +
                  '<div style="font-size:12px;color:var(--success);display:flex;align-items:center;gap:6px">' + Ikon('check', 14) + '<span id="examSyncTxt">' + esc(statusSinkron) + '</span></div>' +
                '</aside>' +
              '</div>' +
            '</div>';

          _examTimer = setInterval(function () {
            sisaDetik--;
            var elT = document.getElementById('examClockTxt');
            if (!elT) { hentikanTimerUjian(); return; }
            elT.textContent = formatJam(sisaDetik);
            if (sisaDetik <= 300) document.getElementById('examTimer').classList.add('kritis');
            if (sisaDetik <= 0) { hentikanTimerUjian(); kumpulkan(); }
          }, 1000);

          function kumpulkan() {
            hentikanSemuaTimerUjian();
            SI.T('ujian.selesai', { riwayat_id: sesi.id, jawaban: jawaban, ragu: ragu }).then(function () {
              adaPerubahanLokal = false;
              hapusDraftLokal();
              SI.Data.hapusSemua();
              SI.Toast.ok('Ujian selesai! Menampilkan skor dan pembahasan.');
              location.hash = '#/murid-riwayat/' + sesi.id;
            }).catch(function (ex) {
              jadwalkanSinkronPeriodik();
              SI.Toast.err(ex.message);
            });
          }

          document.getElementById('opsiList').addEventListener('click', function (e) {
            var btnPg = e.target.closest('[data-opsi]');
            if (btnPg) {
              jawaban[q.id] = btnPg.getAttribute('data-opsi');
              autoSave();
              gambarUjian();
              return;
            }
            var btnPgk = e.target.closest('[data-pgk]');
            if (btnPgk) {
              var k = btnPgk.getAttribute('data-pgk');
              var arr = String(jawaban[q.id] || '').split(',').filter(Boolean);
              var pos = arr.indexOf(k);
              if (pos > -1) arr.splice(pos, 1); else arr.push(k);
              arr.sort();
              jawaban[q.id] = arr.join(',');
              autoSave();
              gambarUjian();
              return;
            }
            var btnBs = e.target.closest('[data-bs-idx]');
            if (btnBs) {
              var idx = Number(btnBs.getAttribute('data-bs-idx'));
              var val = btnBs.getAttribute('data-bs-val');
              var cur = String(jawaban[q.id] || '').split(',');
              while (cur.length < opsiList.length) cur.push('');
              cur[idx] = val;
              jawaban[q.id] = cur.slice(0, opsiList.length).join(',');
              autoSave();
              gambarUjian();
            }
          });
          document.getElementById('btnRagu').addEventListener('click', function () {
            ragu[q.id] = !ragu[q.id];
            autoSave();
            gambarUjian();
          });
          document.getElementById('btnPrevQ').addEventListener('click', function () {
            if (qIdx > 0) { qIdx--; simpanKeLocalStorage(false); gambarUjian(); }
          });
          var btnNext = document.getElementById('btnNextQ');
          if (btnNext) btnNext.addEventListener('click', function () {
            if (paket.cakupan_jeda === 'antar_soal' || paket.cakupan_jeda === 'keduanya') {
              qIdx++;
              simpanKeLocalStorage(false);
              SI.T('ujian.masukJeda', { riwayat_id: sesi.id, next_section: secIdx, next_soal_idx: qIdx, jawaban: jawaban, ragu: ragu }).then(function (r) {
                adaPerubahanLokal = false;
                simpanKeLocalStorage(false);
                perbaruiLabelSinkron('Tersinkron ke server');
                gambarLayarJeda(r.waktu_jeda_berakhir, r.jeda_menit);
              }).catch(function (ex) { qIdx--; simpanKeLocalStorage(false); SI.Toast.err(ex.message); });
            } else {
              qIdx++; simpanKeLocalStorage(false); gambarUjian();
            }
          });
          var btnNextSec = document.getElementById('btnNextSec');
          if (btnNextSec) btnNextSec.addEventListener('click', function () {
            var nextS = secIdx + 1;
            SI.T('ujian.masukJeda', { riwayat_id: sesi.id, next_section: nextS, jawaban: jawaban, ragu: ragu }).then(function (r) {
              secIdx = nextS;
              qIdx = 0;
              adaPerubahanLokal = false;
              simpanKeLocalStorage(false);
              perbaruiLabelSinkron('Tersinkron ke server (pindah bagian)');
              if (r.jeda_menit > 0) gambarLayarJeda(r.waktu_jeda_berakhir, r.jeda_menit);
              else gambarUjian();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });
          var btnFin = document.getElementById('btnFinishSec');
          if (btnFin) btnFin.addEventListener('click', kumpulkan);
          document.getElementById('btnSelesaiUjian').addEventListener('click', function () {
            SI.Modal.buka({
              judul: 'Selesaikan & Kumpulkan Ujian?',
              html: '<p style="margin:0">Pastikan seluruh jawaban Anda sudah diperiksa. Skor dan pembahasan akan langsung tampil setelah dikumpulkan.</p>',
              footer: '<button type="button" class="btn btn-secondary" onclick="SI.Modal.tutup()">Batal</button><button type="button" class="btn btn-primary" id="btnKonfKumpul">Ya, Kumpulkan Sekarang</button>',
              onReady: function () { document.getElementById('btnKonfKumpul').addEventListener('click', function () { SI.Modal.tutup(); kumpulkan(); }); }
            });
          });
          document.getElementById('btnToggleNav').addEventListener('click', function () {
            document.getElementById('examNavPanel').classList.toggle('buka');
          });
          document.querySelectorAll('[data-qidx]').forEach(function (b) {
            b.addEventListener('click', function () { qIdx = Number(b.getAttribute('data-qidx')); simpanKeLocalStorage(false); gambarUjian(); });
          });
        }

        ctx.nanti(function () {
          if (sesi.status_pengerjaan === 'Dalam_Jeda' && sesi.waktu_jeda_berakhir) {
            gambarLayarJeda(sesi.waktu_jeda_berakhir, ambilJedaMenit(paket));
          } else {
            gambarUjian();
          }
        });
      });
    }
  });

  // ---------- 6. RIWAYAT NILAI & PEMBAHASAN ----------
  SI.Router.daftar('murid-riwayat', {
    judul: 'Riwayat & Pembahasan Nilai',
    role: 'murid',
    kerangka: 'tabel',
    muat: function () { return [['ujian.riwayat', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      if (ctx.param) {
        var pgDet = ctx.st.pgDet || 1;
        return SI.Q('ujian.detail', { riwayat_id: ctx.param, page: pgDet, perPage: 10 }).then(function (d) {
          if (ctx.basi()) return;
          var r = d.riwayat, pk = d.paket, pemb = d.pembahasan;
          ctx.el.innerHTML =
            '<div class="page-head"><div><h1>Hasil & Pembahasan — ' + esc(pk.nama_paket) + '</h1><p>Tanggal selesai: ' + SI.formatTgl(r.waktu_selesai) + '</p></div>' +
              '<div class="page-actions">' +
                '<a href="#/murid-riwayat" class="btn btn-secondary btn-sm">' + Ikon('arrow-left', 15) + '<span>Kembali</span></a>' +
                '<button type="button" class="btn btn-primary btn-sm" onclick="window.print()">' + Ikon('printer', 15) + '<span>Cetak / Unduh PDF</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="grid-kpi">' +
              '<div class="kpi-card"><div class="kpi-ico">' + Ikon('award', 20) + '</div><div class="kpi-body"><div class="kpi-label">Skor Akhir</div><div class="kpi-val">' + r.skor_akhir + '</div></div></div>' +
              '<div class="kpi-card"><div class="kpi-ico teal">' + Ikon('check', 20) + '</div><div class="kpi-body"><div class="kpi-label">Jawaban Benar</div><div class="kpi-val">' + r.jumlah_benar + '</div></div></div>' +
              '<div class="kpi-card"><div class="kpi-ico amber">' + Ikon('x', 20) + '</div><div class="kpi-body"><div class="kpi-label">Salah / Kosong</div><div class="kpi-val">' + r.jumlah_salah + ' / ' + r.jumlah_kosong + '</div></div></div>' +
              '<div class="kpi-card"><div class="kpi-ico slate">' + Ikon('layers', 20) + '</div><div class="kpi-body"><div class="kpi-label">Total Bagian</div><div class="kpi-val">' + (d.analisis || []).length + '</div></div></div>' +
            '</div>' +
            (d.analisis && d.analisis.length ? '<div class="card" style="margin-bottom:18px"><h3 class="card-title" style="margin-bottom:12px">Analisis Penguasaan Per Bagian</h3>' + SI.Charts.bar(d.analisis.map(function (a) { return { label: a.section, val: a.persen }; }), { maxY: 100, suffix: '%' }) + '</div>' : '') +
            pemb.items.map(function (s, idx) {
              return '<div class="card" style="margin-bottom:12px">' +
                '<div class="card-head"><h3 class="card-title">Soal #' + s.nomor_urut + ' — ' + esc(s.section_nama) + '</h3>' +
                  '<span class="badge ' + (s.benar ? 'badge-ok' : 'badge-danger') + '">' + (s.benar ? 'Benar' : 'Perlu Evaluasi') + '</span></div>' +
                '<p class="math-body" style="margin:0 0 10px;font-size:15px">' + SI.formatMath(s.pertanyaan_teks) + '</p>' +
                '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' +
                  '<span class="badge badge-neutral">Jawaban Anda: ' + esc(s.jawaban_murid || 'Kosong') + '</span>' +
                  '<span class="badge badge-ok">Kunci Jawaban: ' + esc(s.kunci_jawaban) + '</span>' +
                '</div>' +
                '<div class="math-body" style="background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:12px;font-size:13.5px"><strong>Pembahasan:</strong> ' + SI.formatMath(s.pembahasan) + '</div>' +
              '</div>';
            }).join('') +
            SI.renderPagination(pemb.meta, 'pemb');

          ctx.nanti(function () {
            ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.pgDet = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          });
        });
      }

      var page = ctx.st.page || 1;
      return SI.Q('ujian.riwayat', { page: page, perPage: 10 }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Riwayat Nilai & Pembahasan</h1><p>Pantau seluruh hasil latihan dan simulasi TKA Anda.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-secondary btn-sm" onclick="window.print()">' + Ikon('printer', 15) + '<span>Cetak PDF</span></button></div>' +
          '</div>' +
          (res.items.length
            ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Paket Ujian</th><th>Status</th><th>Benar / Salah</th><th>Skor</th><th>Aksi</th></tr></thead><tbody>' +
                res.items.map(function (r) {
                  return '<tr><td>' + SI.formatTgl(r.waktu_mulai) + '</td><td class="td-trunc">' + esc(r.nama_paket) + '</td>' +
                    '<td><span class="badge ' + (r.status_pengerjaan === 'Selesai' ? 'badge-ok' : 'badge-warn') + '">' + esc(r.status_pengerjaan.replace(/_/g, ' ')) + '</span></td>' +
                    '<td class="mono">' + (r.jumlah_benar || 0) + ' / ' + (r.jumlah_salah || 0) + '</td>' +
                    '<td class="mono" style="font-weight:700;color:var(--primary)">' + (r.skor_akhir || 0) + '</td>' +
                    '<td>' + (r.status_pengerjaan === 'Selesai'
                      ? '<a href="#/murid-riwayat/' + esc(r.id) + '" class="btn btn-primary btn-sm">Pembahasan</a>'
                      : '<a href="#/ujian/' + esc(r.paket_id) + '" class="btn btn-accent btn-sm">Lanjutkan</a>') + '</td></tr>';
                }).join('') + '</tbody></table></div>' + SI.renderPagination(res.meta, 'riw')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('trending-up', 24) + '</div><h3>Belum Ada Riwayat Ujian</h3><p>Mulai latihan gratis pertama Anda untuk melihat skor dan analisis di sini.</p><a href="#/murid-paket" class="btn btn-primary">Lihat Paket Latihan</a></div>');

        ctx.nanti(function () {
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 7. HUBUNGI ADMIN & KONFIRMASI BANTUAN ----------
  SI.Router.daftar('murid-bantuan', {
    judul: 'Hubungi Admin',
    role: 'murid',
    muat: function () { return [['bantuan.riwayat', {}]]; },
    render: function (ctx) {
      return SI.Q('bantuan.riwayat', {}).then(function (res) {
        if (ctx.basi()) return;
        var me = SI.Sesi.me || {};
        var waAdm = res.wa_admin || ((SI.Sesi.boot && SI.Sesi.boot.pengaturan && SI.Sesi.boot.pengaturan.WA_ADMIN_KONTAK) || '');
        var trxList = res.transaksi || [];
        var riwList = res.riwayat || [];
        var teksWaAwal = 'Halo Admin ' + (res.institusi || 'SI-TKA') + ', saya ' + (me.nama_lengkap || '') + ' (' + (me.email || '') + '). Saya ingin menanyakan kendala pembayaran / kode buka gembok.';
        var linkWa = SI.linkWaAdmin(waAdm, teksWaAwal);

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Hubungi Admin & Pusat Bantuan</h1><p>Belum menerima kode buka gembok atau ingin mempercepat verifikasi bukti transfer? Kirim laporan atau chat Admin langsung.</p></div></div>' +
          '<div class="grid-2" style="margin-bottom:18px">' +
            '<div class="card">' +
              '<div class="card-head"><h3 class="card-title">1. Chat WhatsApp Admin Langsung</h3><span class="badge badge-ok">Respon Cepat</span></div>' +
              '<p style="font-size:13.5px;color:var(--muted);margin-top:0">Klik tombol di bawah untuk langsung terhubung ke WhatsApp Admin dengan format identitas Anda yang sudah terisi otomatis.</p>' +
              '<div class="card" style="background:var(--bg);margin-bottom:12px">' +
                '<div style="font-size:12.5px;color:var(--muted)">Kontak Resmi Admin:</div>' +
                '<div class="mono" style="font-size:17px;font-weight:700;color:var(--primary)">' + esc(waAdm || 'Belum diatur') + '</div>' +
              '</div>' +
              (linkWa
                ? '<a href="' + esc(linkWa) + '" target="_blank" rel="noopener noreferrer" class="btn btn-success btn-block">' + Ikon('message-circle', 16) + '<span>Chat WhatsApp Admin Sekarang</span></a>'
                : '<button type="button" class="btn btn-secondary btn-block" disabled>Nomor WhatsApp Admin belum diatur</button>') +
            '</div>' +
            '<form class="card" id="formBantuan">' +
              '<div class="card-head"><h3 class="card-title">2. Kirim Permintaan ke Lonceng Admin</h3><span class="badge badge-info">Langsung Terpantau</span></div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Kategori Kendala</label><select class="select" id="btKat">' +
                  '<option value="Belum Dapat Kode Gembok">Belum Dapat Kode Gembok</option>' +
                  '<option value="Minta Verifikasi Bukti Bayar">Minta Verifikasi Bukti Bayar</option>' +
                  '<option value="Kendala Login / Akun">Kendala Login / Akun</option>' +
                  '<option value="Lainnya">Kendala Lainnya</option>' +
                '</select></div>' +
                '<div class="field"><label>Paket / Transaksi Terkait (Opsional)</label><select class="select" id="btPkt">' +
                  '<option value="">-- Tidak Spesifik --</option>' +
                  trxList.map(function (t) {
                    return '<option value="' + esc(t.paket_id) + '">' + esc(t.nama_paket) + ' (' + esc(t.status_bayar.replace(/_/g, ' ')) + ')</option>';
                  }).join('') +
                '</select></div>' +
              '</div>' +
              '<div class="field"><label>Pesan / Detail Kendala</label><textarea class="textarea" id="btPesan" required placeholder="Contoh: Saya sudah transfer Rp 50.xxx dan unggah bukti pukul 10.15, mohon bantuan verifikasi kode buka gemboknya."></textarea></div>' +
              '<button type="submit" class="btn btn-primary btn-block">' + Ikon('send', 15) + '<span>Kirim Permintaan ke Admin</span></button>' +
            '</form>' +
          '</div>' +
          '<div class="card">' +
            '<h3 class="card-title" style="margin-bottom:10px">Riwayat Permintaan Bantuan Anda</h3>' +
            (riwList.length
              ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Waktu</th><th>Kategori</th><th>Pesan</th><th>Status</th></tr></thead><tbody>' +
                  riwList.map(function (r) {
                    return '<tr><td>' + SI.formatTgl(r.created_at) + '</td><td><strong>' + esc(r.judul) + '</strong></td><td>' + esc(r.pesan) + '</td><td><span class="badge badge-ok">Terkirim ke Admin</span></td></tr>';
                  }).join('') +
                '</tbody></table></div>'
              : '<p style="margin:0;color:var(--muted);font-size:13.5px">Belum ada permintaan bantuan yang dikirim.</p>') +
          '</div>';

        ctx.nanti(function () {
          document.getElementById('formBantuan').addEventListener('submit', function (e) {
            e.preventDefault();
            SI.T('bantuan.kirim', {
              kategori: document.getElementById('btKat').value,
              paket_id: document.getElementById('btPkt').value,
              pesan: document.getElementById('btPesan').value.trim()
            }, { sesudah: [['bantuan.riwayat', {}]] }).then(function () {
              SI.Toast.ok('Permintaan terkirim! Admin akan segera melihat pemberitahuan Anda.');
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });
        });
      });
    }
  });
})();
