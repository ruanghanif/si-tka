/**
 * views-admin.js — Portal Administrator SI-TKA Lengkap:
 * - Ringkasan & Grafik Analitik
 * - Bank Soal & Impor Massal Template Word (.docx) / Google Docs + Pratinjau
 * - Paket Latihan & Konfigurasi Jeda Transisi 60 Menit
 * - Verifikasi QRIS Unik Per Anak (Split Layout 55/45) & Penerbitan Kode Khusus
 * - Laporan Nilai Lengkap + Histogram + Pagination + Ekspor Excel/CSV & PDF
 * - Manajemen Materi, Akun Murid, WA Fonnte & CRM, Doc Engine QR, Keamanan Script Properties & Migrasi Database
 */
(function () {
  var SI = window.SI, Ikon = window.Ikon, esc = SI.esc;

  function ikatPerPage(ctx, propPp, propPg) {
    ctx.el.querySelectorAll('[data-perpage]').forEach(function (sel) {
      sel.addEventListener('change', function (e) {
        ctx.st[propPp || 'perPage'] = e.target.value === 'all' ? 'all' : Number(e.target.value);
        ctx.st[propPg || 'page'] = 1;
        SI.Router.muatUlang();
      });
    });
  }

  // ---------- 1. ADMIN DASHBOARD ----------
  SI.Router.daftar('admin-dashboard', {
    judul: 'Ringkasan Administrator',
    role: 'admin',
    muat: function () { return [['admin.dashboard', {}]]; },
    render: function (ctx) {
      return SI.Q('admin.dashboard', {}).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kpi || {};
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Ringkasan Operasional SI-TKA</h1><p>Statistik real-time murid, bank soal, dan verifikasi pembayaran QRIS.</p></div>' +
            '<div class="page-actions">' +
              '<a href="#/admin-soal" class="btn btn-primary btn-sm">' + Ikon('upload', 15) + '<span>Impor Soal Word/Docs</span></a>' +
              '<a href="#/admin-laporan" class="btn btn-secondary btn-sm">' + Ikon('download', 15) + '<span>Laporan & Ekspor</span></a>' +
            '</div>' +
          '</div>' +
          '<div class="grid-kpi">' +
            '<div class="kpi-card kpi-soft-indigo anim-card anim-d1"><div class="kpi-ico">' + Ikon('users', 20) + '</div><div class="kpi-body"><div class="kpi-label">Murid Terdaftar</div><div class="kpi-val">' + (k.total_murid || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-soft-slate anim-card anim-d2"><div class="kpi-ico slate">' + Ikon('file-text', 20) + '</div><div class="kpi-body"><div class="kpi-label">Total Bank Soal</div><div class="kpi-val">' + (k.total_soal || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-soft-amber anim-card anim-d3"><div class="kpi-ico amber">' + Ikon('credit-card', 20) + '</div><div class="kpi-body"><div class="kpi-label">Menunggu Verifikasi</div><div class="kpi-val">' + (k.verifikasi_menunggu || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-soft-teal anim-card anim-d4"><div class="kpi-ico teal">' + Ikon('unlock', 20) + '</div><div class="kpi-body"><div class="kpi-label">Premium Terbuka</div><div class="kpi-val">' + (k.premium_terbuka || 0) + '</div></div></div>' +
          '</div>' +
          '<div class="grid-charts">' +
            '<div class="card card-soft-head anim-card anim-d4"><div class="card-head"><h3 class="card-title">Tren Rata-Rata Nilai Murid</h3><span class="badge badge-info">Global: ' + (k.rata_skor_global || 0) + '</span></div>' +
              SI.Charts.line((d.grafik_harian || []).map(function (x) { return { label: x.label, val: x.rata }; })) +
            '</div>' +
            '<div class="card card-soft-head anim-card anim-d5"><div class="card-head"><h3 class="card-title">Rata-Rata Per Mata Pelajaran</h3><span class="badge badge-ok">Skor %</span></div>' +
              SI.Charts.bar((d.grafik_mapel || []).map(function (x) { return { label: x.label, val: x.skor }; }), { maxY: 100, suffix: '%' }) +
            '</div>' +
          '</div>' +
          '<div class="card card-soft-head anim-card anim-d5"><div class="card-head"><h3 class="card-title">Antrean Verifikasi Pembayaran QRIS</h3><a href="#/admin-bayar" class="btn btn-secondary btn-sm">Lihat Semua</a></div>' +
            ((d.antrean_bayar || []).length
              ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Murid</th><th>Paket</th><th>Nominal Unik</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
                  d.antrean_bayar.map(function (t) {
                    return '<tr><td><strong>' + esc(t.nama_murid) + '</strong></td><td class="td-trunc">' + esc(t.nama_paket) + '</td><td class="mono">' + SI.formatRupiah(t.nominal_tagihan) + '</td><td><span class="badge badge-warn">Menunggu Verifikasi</span></td><td><a href="#/admin-bayar" class="btn btn-primary btn-sm">Tinjau</a></td></tr>';
                  }).join('') + '</tbody></table></div>'
              : '<p style="margin:0;color:var(--muted);font-size:13.5px">Tidak ada bukti pembayaran yang menunggu verifikasi saat ini.</p>') +
          '</div>';
      });
    }
  });

  // ---------- 1B. KATEGORI & MATA PELAJARAN TERSINKRON (CRUD, FILTER, PAGINATION, PILIH & HAPUS MASSAL) ----------
  SI.Router.daftar('admin-kategori', {
    judul: 'Kategori & Mata Pelajaran',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['kategori.list', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      var pp = ctx.st.perPage || 10;
      var q = ctx.st.q || '';
      var kelompok = ctx.st.kelompok || '';
      var status = ctx.st.status || '';
      var terpilih = {};

      return SI.Q('kategori.list', { page: page, perPage: pp, q: q, kelompok: kelompok, status: status }).then(function (res) {
        if (ctx.basi()) return;
        var rk = res.ringkasan || {};
        var warnaPreset = ['#1E3A8A', '#0F766E', '#0369A1', '#B45309', '#7C3AED', '#BE123C', '#047857', '#334155'];

        function bukaModalKategori(item) {
          var isEdit = !!(item && item.id);
          var wCur = (item && item.warna) || '#1E3A8A';
          SI.Modal.buka({
            judul: isEdit ? 'Edit Kategori / Mata Pelajaran' : 'Tambah Kategori / Mata Pelajaran Baru',
            html:
              '<form id="formKat">' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Nama Kategori / Mapel</label><input class="input" id="ktNama" value="' + esc((item && item.nama_kategori) || '') + '" required placeholder="Contoh: Penalaran Numerasi"></div>' +
                  '<div class="field"><label>Kode Singkat</label><input class="input mono" id="ktKode" value="' + esc((item && item.kode_singkat) || '') + '" placeholder="NUM" maxlength="10"></div>' +
                '</div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Kelompok Layanan</label><select class="select" id="ktKel">' +
                    ['Mata Pelajaran', 'Program Ujian', 'Materi Pengayaan', 'Lainnya'].map(function (kl) {
                      return '<option value="' + esc(kl) + '"' + ((item && item.kelompok === kl) ? ' selected' : '') + '>' + esc(kl) + '</option>';
                    }).join('') +
                  '</select></div>' +
                  '<div class="form-row-2" style="gap:8px">' +
                    '<div class="field"><label>Urutan</label><input class="input" id="ktUrutan" type="number" min="1" value="' + esc((item && item.urutan) || 1) + '"></div>' +
                    '<div class="field"><label>Status</label><select class="select" id="ktStatus"><option value="aktif"' + ((!item || item.status === 'aktif') ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + ((item && item.status === 'nonaktif') ? ' selected' : '') + '>Nonaktif</option></select></div>' +
                  '</div>' +
                '</div>' +
                '<div class="field"><label>Warna Label</label><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
                  '<input class="input mono" id="ktWarna" value="' + esc(wCur) + '" style="width:110px">' +
                  warnaPreset.map(function (w) {
                    return '<button type="button" data-pick-warna="' + w + '" style="width:28px;height:28px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #cbd5e1;background:' + w + ';cursor:pointer" title="' + w + '"></button>';
                  }).join('') +
                '</div></div>' +
                '<div class="field"><label>Deskripsi Singkat</label><textarea class="textarea" id="ktDesk" placeholder="Keterangan cakupan kategori ini...">' + esc((item && item.deskripsi) || '') + '</textarea></div>' +
                (isEdit ? '<div class="field"><label><input type="checkbox" id="ktSync" checked> Otomatis perbarui nama kategori ini pada seluruh Materi & Paket Ujian yang memakainya</label></div>' : '') +
                '<button type="submit" class="btn btn-primary btn-block">' + (isEdit ? 'Simpan Perubahan Kategori' : 'Simpan Kategori Baru') + '</button>' +
              '</form>',
            onReady: function () {
              document.querySelectorAll('[data-pick-warna]').forEach(function (btn) {
                btn.addEventListener('click', function () {
                  document.getElementById('ktWarna').value = btn.getAttribute('data-pick-warna');
                });
              });
              document.getElementById('formKat').addEventListener('submit', function (e) {
                e.preventDefault();
                SI.T('kategori.simpan', {
                  id: item ? item.id : undefined,
                  nama_kategori: document.getElementById('ktNama').value.trim(),
                  kode_singkat: document.getElementById('ktKode').value.trim(),
                  kelompok: document.getElementById('ktKel').value,
                  urutan: Number(document.getElementById('ktUrutan').value) || 1,
                  status: document.getElementById('ktStatus').value,
                  warna: document.getElementById('ktWarna').value.trim(),
                  deskripsi: document.getElementById('ktDesk').value.trim(),
                  sinkronkan: document.getElementById('ktSync') ? document.getElementById('ktSync').checked : true
                }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
                  if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
                  SI.Toast.ok(isEdit ? 'Kategori diperbarui & tersinkron.' : 'Kategori baru tersinkron di seluruh layanan!');
                  SI.Modal.tutup();
                  SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Kategori & Mata Pelajaran Tersinkron</h1><p>Daftar kategori ini otomatis muncul pada form Materi Belajar, Paket Soal TKA, Bank Soal, dan filter Murid.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnNewKategori">' + Ikon('plus', 15) + '<span>Tambah Kategori</span></button></div>' +
          '</div>' +
          '<div class="grid-kpi">' +
            '<div class="kpi-card kpi-tone-blue"><div class="kpi-ico">' + Ikon('tag', 20) + '</div><div class="kpi-body"><div class="kpi-label">Total Kategori</div><div class="kpi-val">' + (rk.total || res.meta.total || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-tone-green"><div class="kpi-ico green">' + Ikon('check', 20) + '</div><div class="kpi-body"><div class="kpi-label">Status Aktif</div><div class="kpi-val">' + (rk.aktif || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-tone-amber"><div class="kpi-ico amber">' + Ikon('layers', 20) + '</div><div class="kpi-body"><div class="kpi-label">Dipakai Layanan</div><div class="kpi-val">' + (rk.dipakai || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-tone-slate"><div class="kpi-ico slate">' + Ikon('lock', 20) + '</div><div class="kpi-body"><div class="kpi-label">Nonaktif</div><div class="kpi-val">' + (rk.nonaktif || 0) + '</div></div></div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariKat" value="' + esc(q) + '" placeholder="Cari nama, kode, atau deskripsi kategori...">' +
            '<select class="select select-inline" id="fltKatKel">' +
              '<option value="">Semua Kelompok</option>' +
              ['Mata Pelajaran', 'Program Ujian', 'Materi Pengayaan', 'Lainnya'].map(function (kl) {
                return '<option value="' + esc(kl) + '"' + (kelompok === kl ? ' selected' : '') + '>' + esc(kl) + '</option>';
              }).join('') +
            '</select>' +
            '<select class="select select-inline" id="fltKatStatus">' +
              '<option value="">Semua Status</option>' +
              '<option value="aktif"' + (status === 'aktif' ? ' selected' : '') + '>Aktif</option>' +
              '<option value="nonaktif"' + (status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option>' +
            '</select>' +
          '</div></div>' +
          '<div class="bulk-bar" id="bulkBarKat" hidden>' +
            '<span id="bulkTxtKat" style="font-weight:600;font-size:13.5px">0 kategori dipilih</span>' +
            '<div style="display:flex;gap:8px">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnBatalKat">Batal Pilih</button>' +
              '<button type="button" class="btn btn-danger btn-sm" id="btnHapusMassalKat">' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button>' +
            '</div>' +
          '</div>' +
          (res.items.length
            ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
                '<th style="width:42px"><input type="checkbox" id="chkAllKat" aria-label="Pilih semua kategori"></th>' +
                '<th>Nama Kategori & Deskripsi</th><th>Kode</th><th>Kelompok</th><th>Pemakaian</th><th>Urutan</th><th>Status</th><th>Aksi</th>' +
              '</tr></thead><tbody>' +
              res.items.map(function (k) {
                return '<tr>' +
                  '<td><input type="checkbox" data-chk-kat="' + esc(k.id) + '" aria-label="Pilih kategori ' + esc(k.nama_kategori) + '"></td>' +
                  '<td><div style="display:flex;align-items:center;gap:8px"><span class="kat-dot" style="background:' + esc(k.warna || '#1E3A8A') + '"></span><strong>' + esc(k.nama_kategori) + '</strong></div>' +
                    (k.deskripsi ? '<div style="font-size:12px;color:var(--muted);margin-top:2px">' + esc(k.deskripsi) + '</div>' : '') + '</td>' +
                  '<td><span class="badge badge-neutral mono">' + esc(k.kode_singkat || '-') + '</span></td>' +
                  '<td><span class="badge badge-info">' + esc(k.kelompok || 'Mata Pelajaran') + '</span></td>' +
                  '<td style="font-size:12.5px">' + (k.jumlah_materi || 0) + ' Materi • ' + (k.jumlah_paket || 0) + ' Paket</td>' +
                  '<td class="mono">#' + esc(k.urutan || 1) + '</td>' +
                  '<td><span class="badge ' + (k.status === 'aktif' ? 'badge-ok' : 'badge-danger') + '">' + esc(k.status) + '</span></td>' +
                  '<td><div style="display:flex;gap:6px;flex-wrap:nowrap">' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-edit-kat="' + esc(k.id) + '">' + Ikon('edit', 14) + '<span>Edit</span></button>' +
                    '<button type="button" class="btn btn-ghost btn-sm" data-tog-kat="' + esc(k.id) + '">' + (k.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
                    '<button type="button" class="btn btn-danger btn-sm" data-del-kat="' + esc(k.id) + '" aria-label="Hapus kategori">' + Ikon('trash', 14) + '</button>' +
                  '</div></td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' + SI.renderPagination(res.meta, 'kat')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('tag', 24) + '</div><h3>Kategori Tidak Ditemukan</h3><p>Tambahkan kategori baru atau ubah filter pencarian.</p></div>');

        ctx.nanti(function () {
          function segarkanBulkKat() {
            var ids = Object.keys(terpilih);
            var bar = document.getElementById('bulkBarKat');
            if (!bar) return;
            bar.hidden = ids.length === 0;
            document.getElementById('bulkTxtKat').textContent = ids.length + ' kategori dipilih';
          }
          var chkAll = document.getElementById('chkAllKat');
          if (chkAll) {
            chkAll.addEventListener('change', function () {
              ctx.el.querySelectorAll('[data-chk-kat]').forEach(function (c) {
                c.checked = chkAll.checked;
                var id = c.getAttribute('data-chk-kat');
                if (chkAll.checked) terpilih[id] = 1; else delete terpilih[id];
              });
              segarkanBulkKat();
            });
          }
          ctx.el.querySelectorAll('[data-chk-kat]').forEach(function (c) {
            c.addEventListener('change', function () {
              var id = c.getAttribute('data-chk-kat');
              if (c.checked) terpilih[id] = 1; else delete terpilih[id];
              segarkanBulkKat();
            });
          });
          document.getElementById('btnBatalKat').addEventListener('click', function () {
            terpilih = {};
            ctx.el.querySelectorAll('[data-chk-kat], #chkAllKat').forEach(function (c) { c.checked = false; });
            segarkanBulkKat();
          });
          document.getElementById('btnHapusMassalKat').addEventListener('click', function () {
            var ids = Object.keys(terpilih);
            if (!ids.length) return;
            if (!confirm('Hapus ' + ids.length + ' kategori terpilih secara permanen?')) return;
            SI.T('kategori.hapus', { ids: ids }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
              if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
              SI.Toast.ok((r.data ? r.data.dihapus : ids.length) + ' kategori dihapus.');
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });

          document.getElementById('cariKat').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltKatKel').addEventListener('change', function (e) { ctx.st.kelompok = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltKatStatus').addEventListener('change', function (e) { ctx.st.status = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('btnNewKategori').addEventListener('click', function () { bukaModalKategori(null); });
          ctx.el.querySelectorAll('[data-edit-kat]').forEach(function (b) {
            b.addEventListener('click', function () {
              var it = res.items.find(function (x) { return x.id === b.getAttribute('data-edit-kat'); });
              if (it) bukaModalKategori(it);
            });
          });
          ctx.el.querySelectorAll('[data-tog-kat]').forEach(function (b) {
            b.addEventListener('click', function () {
              var it = res.items.find(function (x) { return x.id === b.getAttribute('data-tog-kat'); });
              if (!it) return;
              SI.T('kategori.simpan', Object.assign({}, it, { status: it.status === 'aktif' ? 'nonaktif' : 'aktif', sinkronkan: false }), { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
                if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
                SI.Toast.ok('Status kategori diperbarui.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-del-kat]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = b.getAttribute('data-del-kat');
              if (!confirm('Hapus kategori ini secara permanen?')) return;
              SI.T('kategori.hapus', { id: id }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
                if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
                SI.Toast.ok('Kategori berhasil dihapus.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ikatPerPage(ctx);
        });
      });
    }
  });

  // ---------- 2. BANK SOAL (CARD RINGKAS & ELEGAN) & IMPOR WORD / GOOGLE DOCS ----------
  SI.Router.daftar('admin-soal', {
    judul: 'Bank Soal & Impor Word/Docs',
    role: 'admin',
    muat: function () { return [['soal.ringkasan', { page: 1, perPage: 9 }], ['paket.list', { page: 1, perPage: 50 }]]; },
    render: function (ctx) {
      var paketsPromise = SI.Q('paket.list', { page: 1, perPage: 50 });

      // Helper bersama: Modal Tambah / Edit Soal lengkap (PG, PGK, Benar-Salah + Toolbar Simbol Matematika & Pratinjau)
      function bukaModalFormSoal(pakets, soalEdit, defaultPaketId) {
        var s = soalEdit || {
          id: '', paket_id: defaultPaketId || (pakets[0] && pakets[0].id) || '',
          section_nama: 'Bagian 1 — Penalaran Numerasi', bidang_soal: 'Numerasi', tipe_soal: 'PG', pertanyaan_teks: '',
          opsi_a: '', opsi_b: '', opsi_c: '', opsi_d: '', opsi_e: '',
          kunci_jawaban: 'A', tingkat_kesulitan: 'Sedang', status_aktif: 'aktif', pembahasan: ''
        };
        var tipeAwal = String(s.tipe_soal || 'PG').toUpperCase();
        var bidangAwal = String(s.bidang_soal || (/literasi/i.test(s.section_nama || '') ? 'Literasi' : 'Numerasi'));
        var statusAwal = String(s.status_aktif || 'aktif') === 'nonaktif' ? 'nonaktif' : 'aktif';
        var kunciPGK = String(s.kunci_jawaban || '').split(',').map(function (x) { return x.trim().toUpperCase(); });
        var kunciBS = String(s.kunci_jawaban || 'B,S,B,S').split(',').map(function (x) { return x.trim().toUpperCase() === 'S' ? 'S' : 'B'; });
        var simbolList = [
          { lbl: '×', val: '×' }, { lbl: '÷', val: '÷' }, { lbl: '±', val: '±' },
          { lbl: '≤', val: '≤' }, { lbl: '≥', val: '≥' }, { lbl: '≠', val: '≠' },
          { lbl: '≈', val: '≈' }, { lbl: '√', val: '√' }, { lbl: 'π', val: 'π' },
          { lbl: '°', val: '°' }, { lbl: '²', val: '²' }, { lbl: '³', val: '³' },
          { lbl: '∠', val: '∠' }, { lbl: '△', val: '△' }, { lbl: '⊥', val: '⊥' },
          { lbl: 'Pecahan', val: '$\\frac{a}{b}$' }, { lbl: 'Akar', val: '$\\sqrt{x}$' },
          { lbl: 'Pangkat', val: '$x^{2}$' }
        ];

        SI.Modal.buka({
          judul: s.id ? 'Edit Butir Soal #' + (s.nomor_urut || '') : 'Tambah Butir Soal Standar TKA',
          besar: true,
          html:
            '<form id="formSoal">' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Paket Tujuan</label><select class="select" id="slPaket">' +
                  pakets.map(function (pk) { return '<option value="' + esc(pk.id) + '"' + (s.paket_id === pk.id ? ' selected' : '') + '>' + esc(pk.nama_paket) + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="field"><label>Jenis Soal Standar TKA</label><select class="select" id="slTipe">' +
                  '<option value="PG"' + (tipeAwal === 'PG' ? ' selected' : '') + '>Pilihan Ganda (1 Jawaban Benar)</option>' +
                  '<option value="PGK"' + (tipeAwal === 'PGK' ? ' selected' : '') + '>Pilihan Ganda Kompleks (Lebih dari 1 Jawaban)</option>' +
                  '<option value="BS"' + (tipeAwal === 'BS' ? ' selected' : '') + '>Benar – Salah (Pernyataan Majemuk TKA)</option>' +
                '</select></div>' +
              '</div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Nama Section / Bagian</label><input class="input" id="slSec" value="' + esc(s.section_nama) + '"></div>' +
                '<div class="form-row-2" style="gap:8px">' +
                  '<div class="field"><label>Bidang TKA</label><select class="select" id="slBidang"><option value="Literasi"' + (bidangAwal === 'Literasi' ? ' selected' : '') + '>Literasi</option><option value="Numerasi"' + (bidangAwal === 'Numerasi' ? ' selected' : '') + '>Numerasi</option></select></div>' +
                  '<div class="field"><label>Kesulitan</label><select class="select" id="slDiff">' + ['Mudah', 'Sedang', 'Sulit'].map(function (d) { return '<option' + (s.tingkat_kesulitan === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div>' +
                '</div>' +
              '</div>' +
              '<div class="field"><label>Status Tampil Soal (Aktifkan / Nonaktifkan)</label><select class="select" id="slStatus"><option value="aktif"' + (statusAwal === 'aktif' ? ' selected' : '') + '>Aktif — Dimunculkan pada ujian murid</option><option value="nonaktif"' + (statusAwal === 'nonaktif' ? ' selected' : '') + '>Nonaktif — Disembunyikan sementara dari ujian murid</option></select></div>' +
              '<div class="field"><label>Sisip Simbol & Rumus Matematika Cepat (klik untuk menyisipkan ke kolom aktif)</label>' +
                '<div class="math-toolbar" id="mathToolbar">' +
                  simbolList.map(function (it) { return '<button type="button" class="math-sym-btn" data-sym="' + esc(it.val) + '">' + esc(it.lbl) + '</button>'; }).join('') +
                '</div>' +
                '<label for="slTanya">Pertanyaan (mendukung simbol Unicode & LaTeX seperti <code>$\\frac{3}{4}$</code>, <code>$\\sqrt{16}$</code>, <code>x^2</code>)</label>' +
                '<textarea class="textarea" id="slTanya" required placeholder="Tulis naskah soal...">' + esc(s.pertanyaan_teks) + '</textarea>' +
                '<div class="math-preview-box math-body" id="slPrevBox"><strong>Pratinjau Rumus:</strong> <span id="slPrevTxt">' + SI.formatMath(s.pertanyaan_teks || 'Pratinjau soal & simbol matematika tampil otomatis di sini...') + '</span></div>' +
              '</div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label id="lblOpsiA">' + (tipeAwal === 'BS' ? 'Pernyataan 1 (A)' : 'Opsi A') + '</label><input class="input" id="slA" value="' + esc(s.opsi_a) + '" required></div>' +
                '<div class="field"><label id="lblOpsiB">' + (tipeAwal === 'BS' ? 'Pernyataan 2 (B)' : 'Opsi B') + '</label><input class="input" id="slB" value="' + esc(s.opsi_b) + '" required></div>' +
                '<div class="field"><label id="lblOpsiC">' + (tipeAwal === 'BS' ? 'Pernyataan 3 (C)' : 'Opsi C') + '</label><input class="input" id="slC" value="' + esc(s.opsi_c) + '"></div>' +
                '<div class="field"><label id="lblOpsiD">' + (tipeAwal === 'BS' ? 'Pernyataan 4 (D)' : 'Opsi D') + '</label><input class="input" id="slD" value="' + esc(s.opsi_d) + '"></div>' +
              '</div>' +
              '<div class="field"><label id="lblOpsiE">' + (tipeAwal === 'BS' ? 'Pernyataan 5 (E — Opsional)' : 'Opsi E (Opsional)') + '</label><input class="input" id="slE" value="' + esc(s.opsi_e || '') + '" placeholder="Kosongkan jika hanya 4 opsi/pernyataan"></div>' +
              '<div class="card" style="background:var(--bg);padding:12px 14px;margin-bottom:14px">' +
                '<div id="kunciBoxPG"' + (tipeAwal !== 'PG' ? ' hidden' : '') + '>' +
                  '<div class="field" style="margin:0"><label>Kunci Jawaban (Pilihan Ganda)</label><select class="select" id="slKunciPG">' + ['A', 'B', 'C', 'D', 'E'].map(function (k) { return '<option' + (s.kunci_jawaban === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
                '</div>' +
                '<div id="kunciBoxPGK"' + (tipeAwal !== 'PGK' ? ' hidden' : '') + '>' +
                  '<label style="display:block;font-size:13.5px;font-weight:600;margin-bottom:8px">Kunci Jawaban Benar (Centang lebih dari 1 opsi)</label>' +
                  '<div style="display:flex;gap:14px;flex-wrap:wrap">' + ['A', 'B', 'C', 'D', 'E'].map(function (k) {
                    return '<label style="display:inline-flex;align-items:center;gap:6px;font-weight:600;cursor:pointer"><input type="checkbox" class="soal-chk" data-kpgk="' + k + '"' + (kunciPGK.indexOf(k) > -1 ? ' checked' : '') + ' style="margin:0"> Opsi ' + k + '</label>';
                  }).join('') + '</div>' +
                '</div>' +
                '<div id="kunciBoxBS"' + (tipeAwal !== 'BS' ? ' hidden' : '') + '>' +
                  '<label style="display:block;font-size:13.5px;font-weight:600;margin-bottom:8px">Kunci Benar / Salah per Pernyataan (mengikuti pernyataan yang diisi)</label>' +
                  '<div class="form-row-2" style="gap:8px">' + ['1 (A)', '2 (B)', '3 (C)', '4 (D)', '5 (E)'].map(function (lbl, idx) {
                    var v = kunciBS[idx] || 'B';
                    return '<div style="display:flex;align-items:center;justify-content:space-between;background:var(--surface);padding:6px 10px;border-radius:8px;border:1px solid var(--border)"><span style="font-size:13px;font-weight:600">Pernyataan ' + lbl + '</span>' +
                      '<select class="select" style="width:auto;min-height:32px;padding:2px 8px" data-kbs="' + idx + '"><option value="B"' + (v === 'B' ? ' selected' : '') + '>Benar (B)</option><option value="S"' + (v === 'S' ? ' selected' : '') + '>Salah (S)</option></select></div>';
                  }).join('') + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="field"><label>Pembahasan</label><textarea class="textarea" id="slBahas" placeholder="Penjelasan langkah penyelesaian...">' + esc(s.pembahasan) + '</textarea></div>' +
              '<div style="display:flex;justify-content:flex-end;gap:8px">' +
                '<button type="button" class="btn btn-secondary" onclick="SI.Modal.tutup()">Batal</button>' +
                '<button type="submit" class="btn btn-primary">' + (s.id ? 'Simpan Perubahan' : 'Simpan Soal') + '</button>' +
              '</div>' +
            '</form>',
          onReady: function () {
            var activeInp = document.getElementById('slTanya');
            ['slTanya', 'slA', 'slB', 'slC', 'slD', 'slE', 'slBahas'].forEach(function (fid) {
              var el = document.getElementById(fid);
              if (el) el.addEventListener('focus', function () { activeInp = el; });
            });
            document.getElementById('slTipe').addEventListener('change', function (e) {
              var t = e.target.value;
              document.getElementById('kunciBoxPG').hidden = t !== 'PG';
              document.getElementById('kunciBoxPGK').hidden = t !== 'PGK';
              document.getElementById('kunciBoxBS').hidden = t !== 'BS';
              ['A', 'B', 'C', 'D', 'E'].forEach(function (k, idx) {
                var lb = document.getElementById('lblOpsi' + k);
                if (lb) lb.textContent = t === 'BS' ? ('Pernyataan ' + (idx + 1) + ' (' + k + ')' + (k === 'E' ? ' — Opsional' : '')) : ('Opsi ' + k + (k === 'E' ? ' (Opsional)' : ''));
              });
            });
            document.getElementById('slTanya').addEventListener('input', function (e) {
              document.getElementById('slPrevTxt').innerHTML = SI.formatMath(e.target.value || 'Pratinjau soal & simbol matematika tampil otomatis di sini...');
            });
            document.getElementById('mathToolbar').addEventListener('click', function (e) {
              var btn = e.target.closest('[data-sym]');
              if (!btn || !activeInp) return;
              var sym = btn.getAttribute('data-sym');
              var start = activeInp.selectionStart || activeInp.value.length;
              var end = activeInp.selectionEnd || activeInp.value.length;
              activeInp.value = activeInp.value.slice(0, start) + sym + activeInp.value.slice(end);
              activeInp.focus();
              activeInp.setSelectionRange(start + sym.length, start + sym.length);
              if (activeInp.id === 'slTanya') {
                document.getElementById('slPrevTxt').innerHTML = SI.formatMath(activeInp.value);
              }
            });
            document.getElementById('formSoal').addEventListener('submit', function (e) {
              e.preventDefault();
              var tipe = document.getElementById('slTipe').value;
              var opsiVals = ['slA', 'slB', 'slC', 'slD', 'slE'].map(function (id) { return document.getElementById(id).value.trim(); });
              var kunci = document.getElementById('slKunciPG').value;
              if (tipe === 'PGK') {
                var arrPgk = [];
                document.querySelectorAll('[data-kpgk]:checked').forEach(function (c) { arrPgk.push(c.getAttribute('data-kpgk')); });
                if (arrPgk.length < 1) { SI.Toast.warn('Centang minimal 1 jawaban benar untuk Pilihan Ganda Kompleks.'); return; }
                kunci = arrPgk.join(',');
              } else if (tipe === 'BS') {
                var arrBs = [];
                opsiVals.forEach(function (ov, idx) {
                  if (ov) {
                    var selEl = document.querySelector('[data-kbs="' + idx + '"]');
                    arrBs.push(selEl ? selEl.value : 'B');
                  }
                });
                kunci = arrBs.join(',');
              }
              SI.T('soal.simpan', {
                id: s.id || '',
                paket_id: document.getElementById('slPaket').value,
                section_nama: document.getElementById('slSec').value,
                bidang_soal: document.getElementById('slBidang').value,
                tipe_soal: tipe,
                pertanyaan_teks: document.getElementById('slTanya').value,
                opsi_a: opsiVals[0], opsi_b: opsiVals[1], opsi_c: opsiVals[2], opsi_d: opsiVals[3], opsi_e: opsiVals[4],
                kunci_jawaban: kunci,
                tingkat_kesulitan: document.getElementById('slDiff').value,
                status_aktif: document.getElementById('slStatus').value,
                pembahasan: document.getElementById('slBahas').value
              }).then(function () {
                SI.Toast.ok(s.id ? 'Soal berhasil diperbarui.' : 'Soal baru berhasil disimpan.');
                SI.Modal.tutup();
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          }
        });
      }

      // Helper bersama: Modal Impor Template Word (.docx) / Google Docs (Format Tabel Terstruktur)
      function bukaModalImporDocs(pakets, defaultPaketId) {
        var contohTpl = '[SECTION] Bagian 1 — Penalaran Numerasi\n[TIPE] PG\n[SOAL] Hasil dari $\\frac{3}{4} + \\frac{1}{2} \\times \\sqrt{16}$ adalah...\n[A] $\\frac{7}{4}$\n[B] $\\frac{11}{4}$\n[C] $\\frac{13}{4}$\n[D] $\\frac{15}{4}$\n[KUNCI] B\n[PEMBAHASAN] $\\sqrt{16} = 4$, lalu $\\frac{1}{2} \\times 4 = 2$, sehingga $\\frac{3}{4} + 2 = \\frac{11}{4}$.\n[TINGKAT] Sedang\n';
        SI.Modal.buka({
          judul: 'Impor Soal Massal — Template Tabel Word (.docx) / Google Docs',
          besar: true,
          html:
            '<div class="card" style="background:var(--primary-soft);border-color:#BFDBFE;margin-bottom:14px;padding:14px">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px">' +
                '<div><strong>Langkah 1: Unduh Template Tabel Word (.docx) Siap Isi</strong><div style="font-size:12.5px;color:var(--muted)">Sudah berbentuk tabel rapi (kolom <b>No. Soal</b>, <b>Teks/Bacaan/Gambar/Stimulus</b>, <b>Pertanyaan</b>, <b>Opsi Jawaban kiri-kanan</b>, &amp; <b>Kunci Jawaban</b>) untuk PG, PGK, maupun Benar–Salah.</div></div>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnUnduhTplWord">' + Ikon('download', 14) + '<span>Unduh Template Tabel (.docx)</span></button>' +
              '</div>' +
              '<div class="table-wrap"><table class="data-table" style="font-size:12px"><thead><tr><th style="width:62px">No.</th><th style="width:205px">Komponen / Opsi (Kiri)</th><th>Isian Stimulus, Pertanyaan, Jawaban &amp; Kunci (Kanan)</th></tr></thead><tbody>' +
                '<tr><td rowspan="5" class="mono" style="font-weight:700;text-align:center;vertical-align:middle;background:var(--bg)">1</td><td><strong>Teks / Bacaan / Gambar / Stimulus</strong></td><td>Tempel bacaan panjang atau gambar grafik/diagram di sel ini</td></tr>' +
                '<tr><td><strong>Pertanyaan</strong></td><td>Tulis pertanyaan soal (mendukung simbol &amp; rumus matematika)</td></tr>' +
                '<tr><td><strong>Opsi A – E</strong></td><td>Isi teks pilihan A, B, C, D, (E opsional) di kolom kanan ini</td></tr>' +
                '<tr><td><strong>Kunci Jawaban</strong></td><td><span class="badge badge-ok">B</span> (PG) • <span class="badge badge-info">A,C,D</span> (PGK) • <span class="badge badge-warn">B,S,B,S</span> (Benar–Salah)</td></tr>' +
                '<tr><td><strong>Bagian / Tipe / Pembahasan</strong></td><td>Pengaturan bagian, jenis soal (PG/PGK/BS), &amp; pembahasan</td></tr>' +
              '</tbody></table></div>' +
            '</div>' +
            '<div class="field"><label>Paket Tujuan Impor</label><select class="select" id="impPaket">' +
              pakets.map(function (pk) { return '<option value="' + esc(pk.id) + '"' + (defaultPaketId === pk.id ? ' selected' : '') + '>' + esc(pk.nama_paket) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="grid-2" style="margin-bottom:12px">' +
              '<div class="field"><label>Opsi A: Unggah File Word Tabel (.docx)</label><input type="file" class="input" id="impFileDocx" accept=".docx"></div>' +
              '<div class="field"><label>Opsi B: Tempel URL / ID Google Docs</label><input class="input" id="impDocsUrl" placeholder="https://docs.google.com/document/d/.../edit"></div>' +
            '</div>' +
            '<details style="margin-bottom:12px"><summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--muted)">Opsi C: Atau tempel teks cepat (mode tag)</summary>' +
              '<div class="field" style="margin-top:8px"><textarea class="textarea mono" id="impTeks" style="font-size:12.5px">' + esc(contohTpl) + '</textarea></div>' +
            '</details>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
              '<button type="button" class="btn btn-secondary" id="btnPratinjauImpor">' + Ikon('eye', 15) + '<span>Pindai & Pratinjau Soal</span></button>' +
              '<button type="button" class="btn btn-primary" id="btnSimpanImpor">' + Ikon('check', 15) + '<span>Simpan Semua ke Bank Soal</span></button>' +
            '</div>' +
            '<div id="hasilPratinjau"></div>',
          onReady: function () {
            document.getElementById('btnUnduhTplWord').addEventListener('click', function () {
              var blob = SI.buatTemplateSoalDocx();
              var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Template-Soal-Tabel-SI-TKA.docx';
              document.body.appendChild(a); a.click(); a.remove();
              SI.Toast.ok('Template Tabel Word (.docx) berhasil diunduh!');
            });
            function kirimImpor(simpan) {
              var f = document.getElementById('impFileDocx').files[0];
              var url = document.getElementById('impDocsUrl').value.trim();
              var teks = document.getElementById('impTeks').value.trim();
              var pid = document.getElementById('impPaket').value;
              var pPayload = f ? SI.bacaFileBase64(f).then(function (r) { return { paket_id: pid, docx_base64: r.base64, docx_nama: r.name, simpan: simpan }; })
                : Promise.resolve(url ? { paket_id: pid, docs_url: url, simpan: simpan } : { paket_id: pid, teks_template: teks, simpan: simpan });

              pPayload.then(function (pl) { return SI.T('soal.imporDocs', pl); }).then(function (r) {
                if (r.mode === 'pratinjau') {
                  document.getElementById('hasilPratinjau').innerHTML =
                    '<div class="badge badge-ok" style="margin-bottom:8px">Berhasil memindai ' + r.total + ' butir soal</div>' +
                    '<div class="table-wrap"><table class="data-table"><thead><tr><th>Bagian</th><th>Pertanyaan (Render Rumus)</th><th>Kunci</th><th>Status</th></tr></thead><tbody>' +
                    r.items.map(function (it) {
                      return '<tr><td>' + esc(it.section_nama) + '</td><td class="math-body">' + SI.formatMath(it.pertanyaan_teks) + '</td><td><span class="badge badge-ok">' + esc(it.kunci_jawaban) + '</span></td><td><span class="badge badge-info">Valid</span></td></tr>';
                    }).join('') + '</tbody></table></div>';
                } else {
                  SI.Toast.ok(r.total + ' soal berhasil diimpor ke Bank Soal!');
                  SI.Modal.tutup();
                  SI.Router.muatUlang();
                }
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            }
            document.getElementById('btnPratinjauImpor').addEventListener('click', function () { kirimImpor(false); });
            document.getElementById('btnSimpanImpor').addEventListener('click', function () { kirimImpor(true); });
          }
        });
      }

      // MODE B: DETAIL KELOLA BANK SOAL (saat sebuah Card Bank Soal diklik)
      if (ctx.st.paketAktif) {
        var pidAktif = ctx.st.paketAktif;
        var pgDet = ctx.st.pgDet || 1;
        var qDet = ctx.st.qDet || '';
        var diffDet = ctx.st.diffDet || '';
        var bidDet = ctx.st.bidDet || '';
        var stDet = ctx.st.stDet || '';
        var ppDet = ctx.st.ppDet || 10;
        return Promise.all([
          SI.Q('soal.list', { page: pgDet, perPage: ppDet, paket_id: pidAktif, q: qDet, tingkat_kesulitan: diffDet, bidang_soal: bidDet, status_aktif: stDet }),
          paketsPromise
        ]).then(function (res) {
          if (ctx.basi()) return;
          var soals = res[0], pakets = res[1].items || [];
          var rkS = soals.ringkasan || {};
          var pkObj = pakets.find(function (x) { return x.id === pidAktif; }) || { id: pidAktif, nama_paket: pidAktif, mata_pelajaran: '' };
          var terpilih = {};

          ctx.el.innerHTML =
            '<div class="page-head">' +
              '<div>' +
                '<div style="margin-bottom:6px"><button type="button" class="btn btn-secondary btn-sm" id="btnKembaliBank">' + Ikon('arrow-left', 15) + '<span>Kembali ke Daftar Card Bank Soal</span></button></div>' +
                '<h1>' + esc(pkObj.nama_paket) + '</h1>' +
                '<p>' + esc(pkObj.mata_pelajaran) + ' • Fokus: <b>' + esc(pkObj.fokus_tka || 'Mix') + '</b> • Aktif: <b style="color:var(--success)">' + (rkS.aktif != null ? rkS.aktif : (soals.meta ? soals.meta.total : 0)) + '</b> / ' + (rkS.total != null ? rkS.total : (soals.meta ? soals.meta.total : 0)) + ' soal</p>' +
              '</div>' +
              '<div class="page-actions">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="btnTambahSoalDet">' + Ikon('plus', 15) + '<span>Tambah Soal</span></button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnImporDocsDet">' + Ikon('upload', 15) + '<span>Impor Word/Docs</span></button>' +
                '<button type="button" class="btn btn-danger-outline btn-sm" id="btnHapusSemua"' + (!(soals.meta && soals.meta.total) ? ' disabled' : '') + '>' + Ikon('trash', 15) + '<span>Hapus Semua Soal</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="toolbar"><div class="toolbar-group">' +
              '<input class="input input-search" id="cariSoalDet" value="' + esc(qDet) + '" placeholder="Cari soal atau bagian dalam paket ini...">' +
              '<select class="select select-inline" id="fltBidDet">' +
                '<option value="">Semua Bidang TKA</option>' +
                '<option value="Literasi"' + (bidDet === 'Literasi' ? ' selected' : '') + '>Literasi</option>' +
                '<option value="Numerasi"' + (bidDet === 'Numerasi' ? ' selected' : '') + '>Numerasi</option>' +
              '</select>' +
              '<select class="select select-inline" id="fltStDet">' +
                '<option value="">Semua Status</option>' +
                '<option value="aktif"' + (stDet === 'aktif' ? ' selected' : '') + '>Aktif (Tampil)</option>' +
                '<option value="nonaktif"' + (stDet === 'nonaktif' ? ' selected' : '') + '>Nonaktif (Disembunyikan)</option>' +
              '</select>' +
              '<select class="select select-inline" id="fltDiffDet">' +
                '<option value="">Semua Kesulitan</option>' +
                ['Mudah', 'Sedang', 'Sulit'].map(function (d) { return '<option value="' + d + '"' + (diffDet === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') +
              '</select>' +
            '</div></div>' +
            (soals.items.length ? (
              '<div class="bulk-bar">' +
                '<label style="display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;cursor:pointer">' +
                  '<input type="checkbox" class="soal-chk" id="chkPilihSemua" style="margin:0"> <span>Pilih semua (' + soals.items.length + ')</span>' +
                '</label>' +
                '<div class="act-row" style="flex-wrap:wrap">' +
                  '<span class="badge badge-info" id="lblTerpilih">0 dipilih</span>' +
                  '<button type="button" class="btn btn-success btn-xs" id="btnAktifTerpilih" disabled>' + Ikon('check', 13) + '<span>Aktifkan</span></button>' +
                  '<button type="button" class="btn btn-secondary btn-xs" id="btnNonaktifTerpilih" disabled>' + Ikon('lock', 13) + '<span>Nonaktifkan</span></button>' +
                  '<button type="button" class="btn btn-danger btn-xs" id="btnHapusTerpilih" disabled>' + Ikon('trash', 13) + '<span>Hapus Terpilih</span></button>' +
                '</div>' +
              '</div>' +
              soals.items.map(function (s) {
                var tp = String(s.tipe_soal || 'PG').toUpperCase();
                var tpLabel = tp === 'PGK' ? 'PG Kompleks' : (tp === 'BS' ? 'Benar–Salah' : 'PG');
                var isAktif = String(s.status_aktif || 'aktif') !== 'nonaktif';
                var kunciArr = String(s.kunci_jawaban || '').toUpperCase().split(',').map(function (x) { return x.trim(); });
                var opsiRingkas = ['A', 'B', 'C', 'D', 'E'].filter(function (k) { return !!s['opsi_' + k.toLowerCase()]; }).map(function (k, idx) {
                  var isKey = tp === 'BS' ? (kunciArr[idx] === 'B') : (kunciArr.indexOf(k) > -1);
                  var tagBs = tp === 'BS' ? (' <span class="badge ' + (kunciArr[idx] === 'S' ? 'badge-danger' : 'badge-ok') + '" style="margin-left:6px">' + (kunciArr[idx] === 'S' ? 'Salah' : 'Benar') + '</span>') : '';
                  return '<div style="padding:6px 10px;border-radius:7px;font-size:13px;border:1px solid ' + (isKey ? '#99F6E4' : 'var(--border)') + ';background:' + (isKey ? '#F0FDFA' : 'var(--bg)') + '">' +
                    '<strong>' + (tp === 'BS' ? (idx + 1) : k) + '.</strong> <span class="math-body">' + SI.formatMath(s['opsi_' + k.toLowerCase()]) + '</span>' + tagBs + '</div>';
                }).join('');
                return '<div class="soal-item-card" data-soal-wrap="' + esc(s.id) + '" style="' + (!isAktif ? 'opacity:0.72;border-style:dashed' : '') + '">' +
                  '<input type="checkbox" class="soal-chk" data-chk-soal="' + esc(s.id) + '" aria-label="Pilih soal ' + s.nomor_urut + '">' +
                  '<div style="min-width:0">' +
                    '<div class="card-head" style="margin-bottom:8px;flex-wrap:wrap">' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                        '<span class="badge badge-info">No. ' + s.nomor_urut + '</span>' +
                        '<span class="badge ' + (s.bidang_soal === 'Literasi' ? 'badge-info' : 'badge-warn') + '">' + esc(s.bidang_soal || 'Numerasi') + '</span>' +
                        '<span class="badge ' + (tp === 'PG' ? 'badge-neutral' : 'badge-premium') + '">' + tpLabel + '</span>' +
                        '<span class="badge ' + (isAktif ? 'badge-ok' : 'badge-danger') + '">' + (isAktif ? 'Aktif' : 'Nonaktif') + '</span>' +
                        '<span class="badge badge-neutral">' + esc(s.section_nama) + '</span>' +
                        '<span class="badge badge-ok">Kunci: ' + esc(s.kunci_jawaban) + '</span>' +
                      '</div>' +
                      '<div class="act-row">' +
                        '<button type="button" class="btn btn-ghost btn-xs" data-tog-soal="' + esc(s.id) + '" data-cur="' + (isAktif ? 'aktif' : 'nonaktif') + '">' + (isAktif ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
                        '<button type="button" class="btn btn-secondary btn-xs" data-edit-soal="' + esc(s.id) + '">' + Ikon('edit', 13) + '<span>Edit</span></button>' +
                        '<button type="button" class="btn btn-danger-outline btn-xs" data-hapus-soal="' + esc(s.id) + '">' + Ikon('trash', 13) + '<span>Hapus</span></button>' +
                      '</div>' +
                    '</div>' +
                    '<div class="math-body" style="font-size:15px;line-height:1.65;margin-bottom:10px;white-space:pre-line">' + SI.formatMath(s.pertanyaan_teks) + '</div>' +
                    '<div class="form-row-2" style="gap:8px;margin-bottom:10px">' + opsiRingkas + '</div>' +
                    (s.pembahasan ? '<div class="math-body" style="font-size:13px;color:var(--muted);background:var(--bg);padding:8px 10px;border-radius:7px"><strong>Pembahasan:</strong> ' + SI.formatMath(s.pembahasan) + '</div>' : '') +
                  '</div>' +
                '</div>';
              }).join('') + SI.renderPagination(soals.meta, 'soaldet')
            ) : '<div class="empty-state"><div class="empty-ico">' + Ikon('file-text', 24) + '</div><h3>Soal Tidak Ditemukan</h3><p>Tambahkan soal satuan, impor dari Word/Docs, atau ubah filter pencarian.</p></div>');

          ctx.nanti(function () {
            document.getElementById('btnKembaliBank').addEventListener('click', function () {
              ctx.st.paketAktif = ''; ctx.st.pgDet = 1; ctx.st.qDet = ''; ctx.st.diffDet = ''; ctx.st.bidDet = ''; ctx.st.stDet = '';
              SI.Router.muatUlang();
            });
            document.getElementById('btnTambahSoalDet').addEventListener('click', function () { bukaModalFormSoal(pakets, null, pidAktif); });
            document.getElementById('btnImporDocsDet').addEventListener('click', function () { bukaModalImporDocs(pakets, pidAktif); });
            document.getElementById('cariSoalDet').addEventListener('input', SI.debounce(function (e) { ctx.st.qDet = e.target.value; ctx.st.pgDet = 1; SI.Router.muatUlang(); }, 300));
            document.getElementById('fltBidDet').addEventListener('change', function (e) { ctx.st.bidDet = e.target.value; ctx.st.pgDet = 1; SI.Router.muatUlang(); });
            document.getElementById('fltStDet').addEventListener('change', function (e) { ctx.st.stDet = e.target.value; ctx.st.pgDet = 1; SI.Router.muatUlang(); });
            document.getElementById('fltDiffDet').addEventListener('change', function (e) { ctx.st.diffDet = e.target.value; ctx.st.pgDet = 1; SI.Router.muatUlang(); });
            ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.pgDet = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
            ctx.el.querySelectorAll('[data-perpage]').forEach(function (sel) {
              sel.addEventListener('change', function (e) { ctx.st.ppDet = e.target.value === 'all' ? 'all' : Number(e.target.value); ctx.st.pgDet = 1; SI.Router.muatUlang(); });
            });

            function perbaruiBulk() {
              var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
              var lbl = document.getElementById('lblTerpilih'), btn = document.getElementById('btnHapusTerpilih');
              var bAkt = document.getElementById('btnAktifTerpilih'), bNon = document.getElementById('btnNonaktifTerpilih');
              if (lbl) lbl.textContent = ids.length + ' dipilih';
              if (bAkt) bAkt.disabled = !ids.length;
              if (bNon) bNon.disabled = !ids.length;
              if (btn) { btn.disabled = !ids.length; btn.innerHTML = Ikon('trash', 13) + '<span>Hapus (' + ids.length + ')</span>'; }
            }
            var bAktM = document.getElementById('btnAktifTerpilih');
            if (bAktM) bAktM.addEventListener('click', function () {
              var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
              if (!ids.length) return;
              SI.T('soal.setStatus', { ids: ids, status_aktif: 'aktif' }).then(function (r) {
                SI.Toast.ok((r.diubah || ids.length) + ' soal diaktifkan.'); SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
            var bNonM = document.getElementById('btnNonaktifTerpilih');
            if (bNonM) bNonM.addEventListener('click', function () {
              var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
              if (!ids.length) return;
              SI.T('soal.setStatus', { ids: ids, status_aktif: 'nonaktif' }).then(function (r) {
                SI.Toast.ok((r.diubah || ids.length) + ' soal dinonaktifkan.'); SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
            ctx.el.querySelectorAll('[data-tog-soal]').forEach(function (b) {
              b.addEventListener('click', function () {
                var nxt = b.getAttribute('data-cur') === 'aktif' ? 'nonaktif' : 'aktif';
                SI.T('soal.setStatus', { ids: [b.getAttribute('data-tog-soal')], status_aktif: nxt }).then(function () {
                  SI.Toast.ok('Soal ' + (nxt === 'aktif' ? 'diaktifkan.' : 'dinonaktifkan.')); SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            });

            var chkAll = document.getElementById('chkPilihSemua');
            if (chkAll) {
              chkAll.addEventListener('change', function () {
                var on = chkAll.checked;
                ctx.el.querySelectorAll('[data-chk-soal]').forEach(function (c) {
                  c.checked = on;
                  var sid = c.getAttribute('data-chk-soal');
                  terpilih[sid] = on;
                  var wrap = ctx.el.querySelector('[data-soal-wrap="' + sid + '"]');
                  if (wrap) wrap.classList.toggle('dipilih', on);
                });
                perbaruiBulk();
              });
            }
            ctx.el.querySelectorAll('[data-chk-soal]').forEach(function (c) {
              c.addEventListener('change', function () {
                var sid = c.getAttribute('data-chk-soal');
                terpilih[sid] = c.checked;
                var wrap = ctx.el.querySelector('[data-soal-wrap="' + sid + '"]');
                if (wrap) wrap.classList.toggle('dipilih', c.checked);
                perbaruiBulk();
              });
            });

            ctx.el.querySelectorAll('[data-edit-soal]').forEach(function (b) {
              b.addEventListener('click', function () {
                var obj = soals.items.find(function (x) { return x.id === b.getAttribute('data-edit-soal'); });
                if (obj) bukaModalFormSoal(pakets, obj, pidAktif);
              });
            });

            function konfirmasiHapus(judul, pesan, onConfirm) {
              SI.Modal.buka({
                judul: judul,
                html: '<p style="margin:0;color:var(--muted)">' + esc(pesan) + '</p>',
                footer: '<button type="button" class="btn btn-secondary" onclick="SI.Modal.tutup()">Batal</button><button type="button" class="btn btn-danger" id="btnKonfDel">' + Ikon('trash', 14) + '<span>Ya, Hapus Permanen</span></button>',
                onReady: function () { document.getElementById('btnKonfDel').addEventListener('click', function () { SI.Modal.tutup(); onConfirm(); }); }
              });
            }

            ctx.el.querySelectorAll('[data-hapus-soal]').forEach(function (b) {
              b.addEventListener('click', function () {
                var sid = b.getAttribute('data-hapus-soal');
                konfirmasiHapus('Hapus Butir Soal?', 'Soal ini akan dihapus permanen dari Bank Soal.', function () {
                  SI.T('soal.hapus', { ids: [sid] }).then(function () { SI.Toast.ok('Soal berhasil dihapus.'); SI.Router.muatUlang(); }).catch(function (ex) { SI.Toast.err(ex.message); });
                });
              });
            });

            var btnBulkDel = document.getElementById('btnHapusTerpilih');
            if (btnBulkDel) {
              btnBulkDel.addEventListener('click', function () {
                var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
                if (!ids.length) return;
                konfirmasiHapus('Hapus ' + ids.length + ' Soal Terpilih?', 'Sebanyak ' + ids.length + ' soal yang dicentang akan dihapus permanen.', function () {
                  SI.T('soal.hapus', { ids: ids }).then(function (r) { SI.Toast.ok((r.terhapus || ids.length) + ' soal berhasil dihapus.'); SI.Router.muatUlang(); }).catch(function (ex) { SI.Toast.err(ex.message); });
                });
              });
            }

            document.getElementById('btnHapusSemua').addEventListener('click', function () {
              konfirmasiHapus('Hapus SEMUA Soal di Paket Ini?', 'Seluruh butir soal pada paket "' + pkObj.nama_paket + '" akan dihapus permanen dan tidak bisa dikembalikan.', function () {
                SI.T('soal.hapusPaket', { paket_id: pidAktif }).then(function (r) { SI.Toast.ok('Seluruh ' + (r.terhapus || 0) + ' soal di paket ini telah dihapus.'); SI.Router.muatUlang(); }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            });
          });
        });
      }

      // MODE A: GRID CARD BANK SOAL RINGKAS & ELEGAN (Tampilan Utama)
      var page = ctx.st.page || 1, pp = ctx.st.perPage || 10, q = ctx.st.q || '', tipe = ctx.st.tipe || '', diff = ctx.st.diff || '', fokus = ctx.st.fokus || '';
      return Promise.all([
        SI.Q('soal.ringkasan', { page: page, perPage: pp, q: q, tipe: tipe, tingkat_kesulitan: diff, fokus_tka: fokus }),
        paketsPromise
      ]).then(function (res) {
        if (ctx.basi()) return;
        var ringkasan = res[0], pakets = res[1].items || [];

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Bank Soal & Impor Template Word / Google Docs</h1><p>Pilih kartu paket untuk mengelola soal <b>Literasi</b>, <b>Numerasi</b>, atau <b>Simulasi Mix</b> serta mengaktifkan/menonaktifkan soal.</p></div>' +
            '<div class="page-actions">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnTambahSoal">' + Ikon('plus', 15) + '<span>Tambah Satuan</span></button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnImporDocs">' + Ikon('upload', 15) + '<span>Impor Template Word / Docs</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariBank" value="' + esc(q) + '" placeholder="Filter nama paket, mapel, atau isi soal...">' +
            '<select class="select select-inline" id="fltFokusBank">' +
              '<option value="">Semua Fokus TKA</option>' +
              '<option value="Literasi"' + (fokus === 'Literasi' ? ' selected' : '') + '>Literasi</option>' +
              '<option value="Numerasi"' + (fokus === 'Numerasi' ? ' selected' : '') + '>Numerasi</option>' +
              '<option value="Mix"' + (fokus === 'Mix' ? ' selected' : '') + '>Mix (Simulasi)</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltTipeBank">' +
              '<option value="">Semua Akses</option>' +
              '<option value="Gratis"' + (tipe === 'Gratis' ? ' selected' : '') + '>Gratis</option>' +
              '<option value="Premium"' + (tipe === 'Premium' ? ' selected' : '') + '>Premium</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltDiffBank">' +
              '<option value="">Semua Kesulitan</option>' +
              ['Mudah', 'Sedang', 'Sulit'].map(function (d) { return '<option value="' + d + '"' + (diff === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') +
            '</select>' +
          '</div></div>' +
          (ringkasan.items.length
            ? '<div class="grid-cards">' + ringkasan.items.map(function (c, idx) {
                var isPrem = c.tipe_akses === 'Premium';
                var fkBadge = c.fokus_tka === 'Literasi' ? '<span class="badge badge-info">Literasi</span>' : (c.fokus_tka === 'Numerasi' ? '<span class="badge badge-warn">Numerasi</span>' : '<span class="badge badge-neutral">Simulasi Mix</span>');
                var jmlAktif = c.jumlah_aktif !== undefined ? c.jumlah_aktif : c.jumlah_soal;
                return '<article class="bank-card anim-card anim-d' + ((idx % 4) + 1) + (isPrem ? ' premium' : '') + '" data-buka-bank="' + esc(c.paket_id) + '" tabindex="0" role="button" aria-label="Kelola bank soal ' + esc(c.nama_paket) + '">' +
                  '<div class="card-head" style="margin-bottom:0"><h3 class="card-title" title="' + esc(c.nama_paket) + '">' + esc(c.nama_paket) + '</h3>' +
                    '<span class="badge ' + (isPrem ? 'badge-premium' : 'badge-free') + '">' + esc(c.tipe_akses) + '</span></div>' +
                  '<div style="display:flex;gap:6px;flex-wrap:wrap">' + fkBadge + '<span class="meta-chip">' + Ikon('book-open', 13) + '<span>' + esc(c.mata_pelajaran) + '</span></span></div>' +
                  '<div class="bank-card-count">' +
                    '<div><div class="bank-card-num">' + jmlAktif + '<span style="font-size:14px;font-weight:600;color:var(--muted)">/' + c.jumlah_soal + '</span></div><div style="font-size:12px;color:var(--muted)">Aktif / Total Soal</div></div>' +
                    '<div style="text-align:right;font-size:12px;color:var(--muted)"><div>' + c.jumlah_section + ' Bagian</div><div>Jeda ' + ((c.jeda_transisi_menit === undefined || c.jeda_transisi_menit === '') ? 1 : c.jeda_transisi_menit) + ' mnt</div></div>' +
                  '</div>' +
                  '<div class="bank-card-pills">' +
                    '<span class="meta-chip">Lit: ' + (c.jumlah_literasi || 0) + '</span>' +
                    '<span class="meta-chip">Num: ' + (c.jumlah_numerasi || 0) + '</span>' +
                    '<span class="meta-chip">Aktif: ' + jmlAktif + '</span>' +
                  '</div>' +
                  '<div class="card-foot" style="margin-top:auto">' +
                    '<span class="field-hint">' + (c.sumber_docs ? (c.sumber_docs + ' impor Word/Docs') : 'Input manual') + '</span>' +
                    '<span style="font-size:13px;font-weight:700;color:var(--primary);display:inline-flex;align-items:center;gap:4px;white-space:nowrap">Kelola Soal ' + Ikon('arrow-right', 14) + '</span>' +
                  '</div>' +
                '</article>';
              }).join('') + '</div>' + SI.renderPagination(ringkasan.meta, 'bank')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('file-text', 24) + '</div><h3>Bank Soal Tidak Ditemukan</h3><p>Ubah kata kunci atau filter pencarian Anda.</p></div>');

        ctx.nanti(function () {
          document.getElementById('btnTambahSoal').addEventListener('click', function () { bukaModalFormSoal(pakets, null, ''); });
          document.getElementById('btnImporDocs').addEventListener('click', function () { bukaModalImporDocs(pakets, ''); });
          document.getElementById('cariBank').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltFokusBank').addEventListener('change', function (e) { ctx.st.fokus = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltTipeBank').addEventListener('change', function (e) { ctx.st.tipe = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltDiffBank').addEventListener('change', function (e) { ctx.st.diff = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ctx.el.querySelectorAll('[data-perpage]').forEach(function (sel) {
            sel.addEventListener('change', function (e) { ctx.st.perPage = e.target.value === 'all' ? 'all' : Number(e.target.value); ctx.st.page = 1; SI.Router.muatUlang(); });
          });
          ctx.el.querySelectorAll('[data-buka-bank]').forEach(function (card) {
            var buka = function () {
              ctx.st.paketAktif = card.getAttribute('data-buka-bank');
              ctx.st.pgDet = 1;
              ctx.st.qDet = ctx.st.q || '';
              ctx.st.diffDet = ctx.st.diff || '';
              SI.Router.muatUlang();
            };
            card.addEventListener('click', buka);
            card.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); buka(); } });
          });
        });
      });
    }
  });

  // ---------- 3. PAKET UJIAN & PENGATURAN JEDA 60 MENIT (FILTER + PILIH & HAPUS MASSAL) ----------
  SI.Router.daftar('admin-paket', {
    judul: 'Paket Ujian & Jeda TKA',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['paket.list', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, pp = ctx.st.perPage || 10, q = ctx.st.q || '', tipe = ctx.st.tipe || '', status = ctx.st.status || '', jeda = ctx.st.jeda || '', mapel = ctx.st.mapel || '', fokus = ctx.st.fokus || '';
      return SI.Q('paket.list', { page: page, perPage: pp, q: q, tipe: tipe, status: status, jeda: jeda, mapel: mapel, fokus_tka: fokus }).then(function (res) {
        if (ctx.basi()) return;
        var terpilih = {};

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Paket Latihan & Pengaturan Jeda Transisi</h1><p>Atur paket khusus <b>Literasi</b>, <b>Numerasi</b>, atau <b>Simulasi Mix</b> beserta jeda antar-section.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnTambahPaket">' + Ikon('plus', 15) + '<span>Buat Paket Baru</span></button></div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariPkAdm" value="' + esc(q) + '" placeholder="Cari nama paket atau mata pelajaran...">' +
            '<select class="select select-inline" id="fltFokusPkAdm">' +
              '<option value="">Semua Fokus TKA</option>' +
              '<option value="Literasi"' + (fokus === 'Literasi' ? ' selected' : '') + '>Literasi</option>' +
              '<option value="Numerasi"' + (fokus === 'Numerasi' ? ' selected' : '') + '>Numerasi</option>' +
              '<option value="Mix"' + (fokus === 'Mix' ? ' selected' : '') + '>Simulasi Mix</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltMapelPkAdm">' +
              SI.renderOpsiKategori(mapel, 'Semua Kategori/Mapel') +
            '</select>' +
            '<select class="select select-inline" id="fltTipePk">' +
              '<option value="">Semua Akses</option>' +
              '<option value="Gratis"' + (tipe === 'Gratis' ? ' selected' : '') + '>Gratis</option>' +
              '<option value="Premium"' + (tipe === 'Premium' ? ' selected' : '') + '>Premium</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltStatusPk">' +
              '<option value="">Semua Status</option>' +
              '<option value="aktif"' + (status === 'aktif' ? ' selected' : '') + '>Aktif</option>' +
              '<option value="arsip"' + (status === 'arsip' ? ' selected' : '') + '>Arsip</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltJedaPk">' +
              '<option value="">Semua Jeda</option>' +
              '<option value="ada"' + (jeda === 'ada' ? ' selected' : '') + '>Dengan Jeda Transisi</option>' +
              '<option value="tanpa"' + (jeda === 'tanpa' ? ' selected' : '') + '>Tanpa Jeda (0 mnt)</option>' +
            '</select>' +
          '</div></div>' +
          (res.items.length ? (
            '<div class="bulk-bar">' +
              '<label style="display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;cursor:pointer">' +
                '<input type="checkbox" class="soal-chk" id="chkAllPk" style="margin:0"> <span>Pilih semua di halaman ini (' + res.items.length + ')</span>' +
              '</label>' +
              '<div style="display:flex;align-items:center;gap:8px">' +
                '<span class="badge badge-info" id="lblPkTerpilih">0 dipilih</span>' +
                '<button type="button" class="btn btn-danger btn-sm" id="btnHapusPkMassal" disabled>' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:38px"></th><th>Nama Paket</th><th>Fokus TKA</th><th>Akses</th><th>Harga</th><th>Soal</th><th>Jeda Transisi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              res.items.map(function (pk) {
                var fk = pk.fokus_tka || 'Mix';
                var fkCls = fk === 'Literasi' ? 'badge-info' : (fk === 'Numerasi' ? 'badge-warn' : 'badge-neutral');
                return '<tr><td><input type="checkbox" class="soal-chk" data-chk-pk="' + esc(pk.id) + '" aria-label="Pilih paket ' + esc(pk.nama_paket) + '"></td>' +
                  '<td class="td-trunc"><strong>' + esc(pk.nama_paket) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(pk.mata_pelajaran) + '</div></td>' +
                  '<td><span class="badge ' + fkCls + '">' + esc(fk) + '</span></td>' +
                  '<td><span class="badge ' + (pk.tipe_akses === 'Premium' ? 'badge-premium' : 'badge-free') + '">' + esc(pk.tipe_akses) + '</span></td>' +
                  '<td class="mono">' + (pk.tipe_akses === 'Premium' ? SI.formatRupiah(pk.harga_dasar) : 'Gratis') + '</td>' +
                  '<td class="mono">' + (pk.jumlah_soal || 0) + (pk.jumlah_total_soal && pk.jumlah_total_soal !== pk.jumlah_soal ? '/' + pk.jumlah_total_soal : '') + '</td>' +
                  '<td><span class="badge badge-info">' + (pk.jeda_transisi_menit || 0) + ' mnt (' + esc(pk.cakupan_jeda || 'antar_section') + ')</span></td>' +
                  '<td><span class="badge ' + (pk.status === 'aktif' ? 'badge-ok' : 'badge-neutral') + '">' + esc(pk.status || 'aktif') + '</span></td>' +
                  '<td style="white-space:nowrap"><div style="display:inline-flex;gap:6px">' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-edit-pk="' + esc(pk.id) + '">' + Ikon('edit', 14) + '<span>Edit</span></button>' +
                    '<button type="button" class="btn btn-danger-outline btn-sm" data-hapus-pk="' + esc(pk.id) + '">' + Ikon('trash', 14) + '<span>Hapus</span></button>' +
                  '</div></td></tr>';
              }).join('') +
            '</tbody></table></div>' + SI.renderPagination(res.meta, 'admpk')
          ) : '<div class="empty-state"><div class="empty-ico">' + Ikon('layers', 24) + '</div><h3>Paket Tidak Ditemukan</h3><p>Ubah filter pencarian atau buat paket baru.</p></div>');

        function konfirmasiHapusPaket(ids, judul) {
          SI.Modal.buka({
            judul: judul,
            html:
              '<p style="margin:0 0 12px;color:var(--muted)">Paket yang dihapus tidak dapat dikembalikan.</p>' +
              '<label style="display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;cursor:pointer"><input type="checkbox" class="soal-chk" id="chkIkutSoal" checked style="margin:0"> Sekaligus hapus semua butir soal di dalam paket tersebut</label>',
            footer: '<button type="button" class="btn btn-secondary" onclick="SI.Modal.tutup()">Batal</button><button type="button" class="btn btn-danger" id="btnKonfDelPk">' + Ikon('trash', 14) + '<span>Ya, Hapus Paket</span></button>',
            onReady: function () {
              document.getElementById('btnKonfDelPk').addEventListener('click', function () {
                var hapusSoal = document.getElementById('chkIkutSoal').checked;
                SI.Modal.tutup();
                SI.T('paket.hapus', { ids: ids, hapus_soal: hapusSoal }).then(function (r) {
                  SI.Toast.ok((r.terhapus || ids.length) + ' paket berhasil dihapus.');
                  SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        function bukaFormPaket(pk) {
          var defKat = (SI.kategoriList()[0] && SI.kategoriList()[0].nama_kategori) || 'Simulasi TKA Lengkap';
          var jedaDef = (SI.Sesi.boot && SI.Sesi.boot.pengaturan && SI.Sesi.boot.pengaturan.JEDA_DEFAULT_MENIT !== undefined && SI.Sesi.boot.pengaturan.JEDA_DEFAULT_MENIT !== '') ? Number(SI.Sesi.boot.pengaturan.JEDA_DEFAULT_MENIT) : 1;
          var cakDef = (SI.Sesi.boot && SI.Sesi.boot.pengaturan && SI.Sesi.boot.pengaturan.CAKUPAN_JEDA_DEFAULT) || 'antar_section';
          pk = pk || { nama_paket: '', mata_pelajaran: defKat, deskripsi: '', tipe_akses: 'Premium', harga_dasar: 50000, durasi_total_menit: 120, jeda_transisi_menit: jedaDef, cakupan_jeda: cakDef, status: 'aktif' };
          var jedaVal = (pk.jeda_transisi_menit === undefined || pk.jeda_transisi_menit === '') ? jedaDef : Number(pk.jeda_transisi_menit);
          SI.Modal.buka({
            judul: pk.id ? 'Edit Paket Latihan' : 'Buat Paket Latihan / Simulasi TKA',
            besar: true,
            html:
              '<form id="formPaket">' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Nama Paket</label><input class="input" id="pkNama" value="' + esc(pk.nama_paket) + '" required></div>' +
                  '<div class="form-row-2" style="gap:8px">' +
                    '<div class="field"><label>Fokus TKA (Standar Ujian)</label><select class="select" id="pkFokus"><option value="Literasi"' + (pk.fokus_tka === 'Literasi' ? ' selected' : '') + '>Literasi</option><option value="Numerasi"' + (pk.fokus_tka === 'Numerasi' ? ' selected' : '') + '>Numerasi</option><option value="Mix"' + ((!pk.fokus_tka || pk.fokus_tka === 'Mix') ? ' selected' : '') + '>Mix / Simulasi Lengkap</option></select></div>' +
                    '<div class="field"><label>Mata Pelajaran / Kategori</label><select class="select" id="pkMapel">' + SI.renderOpsiKategori(pk.mata_pelajaran) + '</select></div>' +
                  '</div>' +
                '</div>' +
                '<div class="field"><label>Deskripsi Ringkas</label><textarea class="textarea" id="pkDesk">' + esc(pk.deskripsi) + '</textarea></div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Tipe Akses</label><select class="select" id="pkTipe"><option value="Gratis"' + (pk.tipe_akses === 'Gratis' ? ' selected' : '') + '>Gratis (Terbuka)</option><option value="Premium"' + (pk.tipe_akses === 'Premium' ? ' selected' : '') + '>Premium (Terkunci Gembok)</option></select></div>' +
                  '<div class="field"><label>Harga Dasar (Rp)</label><input class="input" id="pkHarga" type="number" value="' + (pk.harga_dasar || 0) + '"></div>' +
                '</div>' +
                '<div class="card" style="background:var(--primary-soft);border-color:#BFDBFE;margin-bottom:14px;padding:14px">' +
                  '<strong style="display:block;margin-bottom:8px">Pengaturan Ujian TKA Asli & Jeda Transisi</strong>' +
                  '<div class="form-row-2">' +
                    '<div class="field" style="margin-bottom:0"><label>Durasi Total (Menit)</label><input class="input" id="pkDurasi" type="number" value="' + (pk.durasi_total_menit || 90) + '"></div>' +
                    '<div class="field" style="margin-bottom:0"><label>Jeda Transisi (Menit — 1 = 60 detik)</label><input class="input" id="pkJeda" type="number" step="any" min="0" value="' + jedaVal + '"><span class="field-hint">Default: 1 menit (60 detik). Ketik 0 tanpa jeda, atau 0.5 = 30 detik.</span></div>' +
                  '</div>' +
                  '<div class="form-row-2" style="margin-top:10px">' +
                    '<div class="field" style="margin-bottom:0"><label>Cakupan Jeda Waktu</label><select class="select" id="pkCakupan"><option value="antar_section"' + (pk.cakupan_jeda === 'antar_section' ? ' selected' : '') + '>Antar Section / Bagian</option><option value="antar_soal"' + (pk.cakupan_jeda === 'antar_soal' ? ' selected' : '') + '>Antar Soal</option><option value="keduanya"' + (pk.cakupan_jeda === 'keduanya' ? ' selected' : '') + '>Keduanya</option></select></div>' +
                    '<div class="field" style="margin-bottom:0"><label>Status Paket</label><select class="select" id="pkStatus"><option value="aktif"' + (pk.status !== 'arsip' ? ' selected' : '') + '>Aktif (Tampil di Murid)</option><option value="arsip"' + (pk.status === 'arsip' ? ' selected' : '') + '>Arsip (Disembunyikan)</option></select></div>' +
                  '</div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary">Simpan Paket</button>' +
              '</form>',
            onReady: function () {
              document.getElementById('formPaket').addEventListener('submit', function (e) {
                e.preventDefault();
                SI.T('paket.simpan', {
                  id: pk.id || '', nama_paket: document.getElementById('pkNama').value, mata_pelajaran: document.getElementById('pkMapel').value,
                  fokus_tka: document.getElementById('pkFokus').value,
                  deskripsi: document.getElementById('pkDesk').value, tipe_akses: document.getElementById('pkTipe').value,
                  harga_dasar: Number(document.getElementById('pkHarga').value), durasi_total_menit: Number(document.getElementById('pkDurasi').value),
                  jeda_transisi_menit: Number(document.getElementById('pkJeda').value), cakupan_jeda: document.getElementById('pkCakupan').value,
                  status: document.getElementById('pkStatus').value
                }, { sesudah: [['auth.boot', {}]] }).then(function () {
                  SI.Data.hapusSemua();
                  SI.Toast.ok('Paket latihan & jeda disimpan — langsung berlaku untuk murid.');
                  SI.Modal.tutup();
                  SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        ctx.nanti(function () {
          document.getElementById('btnTambahPaket').addEventListener('click', function () { bukaFormPaket(); });
          document.getElementById('cariPkAdm').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltFokusPkAdm').addEventListener('change', function (e) { ctx.st.fokus = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltMapelPkAdm').addEventListener('change', function (e) { ctx.st.mapel = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltTipePk').addEventListener('change', function (e) { ctx.st.tipe = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltStatusPk').addEventListener('change', function (e) { ctx.st.status = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltJedaPk').addEventListener('change', function (e) { ctx.st.jeda = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });

          function updateBulkPk() {
            var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
            var lbl = document.getElementById('lblPkTerpilih'), btn = document.getElementById('btnHapusPkMassal');
            if (lbl) lbl.textContent = ids.length + ' dipilih';
            if (btn) { btn.disabled = !ids.length; btn.innerHTML = Ikon('trash', 14) + '<span>Hapus Terpilih (' + ids.length + ')</span>'; }
          }
          var chkAll = document.getElementById('chkAllPk');
          if (chkAll) {
            chkAll.addEventListener('change', function () {
              ctx.el.querySelectorAll('[data-chk-pk]').forEach(function (c) { c.checked = chkAll.checked; terpilih[c.getAttribute('data-chk-pk')] = chkAll.checked; });
              updateBulkPk();
            });
          }
          ctx.el.querySelectorAll('[data-chk-pk]').forEach(function (c) {
            c.addEventListener('change', function () { terpilih[c.getAttribute('data-chk-pk')] = c.checked; updateBulkPk(); });
          });
          var btnMass = document.getElementById('btnHapusPkMassal');
          if (btnMass) btnMass.addEventListener('click', function () {
            var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
            if (ids.length) konfirmasiHapusPaket(ids, 'Hapus ' + ids.length + ' Paket Terpilih?');
          });

          ctx.el.querySelectorAll('[data-edit-pk]').forEach(function (b) {
            b.addEventListener('click', function () {
              var pk = res.items.find(function (x) { return x.id === b.getAttribute('data-edit-pk'); });
              bukaFormPaket(pk);
            });
          });
          ctx.el.querySelectorAll('[data-hapus-pk]').forEach(function (b) {
            b.addEventListener('click', function () {
              var pid = b.getAttribute('data-hapus-pk');
              var pk = res.items.find(function (x) { return x.id === pid; });
              konfirmasiHapusPaket([pid], 'Hapus Paket "' + ((pk && pk.nama_paket) || pid) + '"?');
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ikatPerPage(ctx);
        });
      });
    }
  });

  // ---------- 4. QRIS, METODE BAYAR (E-WALLET & BANK) & CRUD KODE AKSES ----------
  SI.Router.daftar('admin-bayar', {
    judul: 'QRIS, Metode Bayar & Kode Akses',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['bayar.listAdmin', { page: 1, perPage: 10 }], ['bayar.metodeGet', {}]]; },
    render: function (ctx) {
      var modeTab = ctx.st.modeTab || 'transaksi'; // 'transaksi' | 'metode'
      var page = ctx.st.page || 1, pp = ctx.st.perPage || 10, status = ctx.st.status || '', q = ctx.st.q || '';

      return Promise.all([
        SI.Q('bayar.listAdmin', { page: page, perPage: pp, status: status, q: q }),
        SI.Q('bayar.metodeGet', {}),
        SI.Q('admin.users', { page: 1, perPage: 100, role: 'murid' }),
        SI.Q('paket.list', { page: 1, perPage: 50, tipe: 'Premium' }),
        SI.Q('notif.status', { page: 1 })
      ]).then(function (all) {
        if (ctx.basi()) return;
        var res = all[0], metode = all[1] || { ewallet: [], bank: [] }, muridList = all[2].items || [], paketPrem = all[3].items || [], notifSt = all[4] || {};

        var headerHtml =
          '<div class="page-head"><div><h1>QRIS, Metode Pembayaran & Kode Akses</h1><p>Kelola transaksi & Kode Khusus (CRUD), unggah QRIS Statis utama, serta tambahkan E-Wallet & Rekening Bank.</p></div>' +
            '<div class="page-actions">' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnBuatTrxManual">' + Ikon('plus', 15) + '<span>Buat Transaksi / Kode</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="tabs">' +
            '<button type="button" class="tab-btn ' + (modeTab === 'transaksi' ? 'aktif' : '') + '" data-mtab="transaksi">Transaksi & Kode Akses (CRUD)</button>' +
            '<button type="button" class="tab-btn ' + (modeTab === 'metode' ? 'aktif' : '') + '" data-mtab="metode">Pengaturan QRIS Statis, E-Wallet & Bank</button>' +
          '</div>';

        // Helper Modal CRUD Transaksi/Kode Manual
        function bukaModalTrx(trxEdit) {
          var t = trxEdit || { id: '', user_id: (muridList[0] && muridList[0].id) || '', paket_id: (paketPrem[0] && paketPrem[0].id) || '', nominal_tagihan: 50000, qris_label: '', status_bayar: 'Kode_Diterbitkan', kode_khusus: '', catatan_admin: '' };
          SI.Modal.buka({
            judul: t.id ? 'Edit Transaksi & Kode Akses' : 'Buat Transaksi / Terbitkan Kode Khusus Manual',
            besar: true,
            html:
              '<form id="formTrxAdm">' +
                (!t.id ? (
                  '<div class="form-row-2">' +
                    '<div class="field"><label>Pilih Murid</label><select class="select" id="txUsr" required>' +
                      muridList.map(function (u) { return '<option value="' + esc(u.id) + '">' + esc(u.nama_lengkap) + ' (' + esc(u.email) + ')</option>'; }).join('') +
                    '</select></div>' +
                    '<div class="field"><label>Pilih Paket Premium</label><select class="select" id="txPkt" required>' +
                      paketPrem.map(function (pk) { return '<option value="' + esc(pk.id) + '">' + esc(pk.nama_paket) + ' (' + SI.formatRupiah(pk.harga_dasar) + ')</option>'; }).join('') +
                    '</select></div>' +
                  '</div>'
                ) : '') +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Nominal Tagihan (Rp)</label><input class="input mono" id="txNom" type="number" value="' + (t.nominal_tagihan || 50000) + '"></div>' +
                  '<div class="field"><label>Status Akses</label><select class="select" id="txSt">' +
                    ['Menunggu_Bayar', 'Menunggu_Verifikasi', 'Kode_Diterbitkan', 'Terbuka', 'Ditolak'].map(function (st) {
                      return '<option value="' + st + '"' + (t.status_bayar === st ? ' selected' : '') + '>' + st.replace(/_/g, ' ') + '</option>';
                    }).join('') +
                  '</select></div>' +
                '</div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Kode Khusus (kosongkan agar otomatis)</label><input class="input mono" id="txKode" value="' + esc(t.kode_khusus || '') + '" placeholder="TKA-XXXX-XXXX"></div>' +
                  '<div class="field"><label>Label QRIS Anak (opsional)</label><input class="input" id="txLbl" value="' + esc(t.qris_label || '') + '" placeholder="Misal: QRIS-Aisyah"></div>' +
                '</div>' +
                '<div class="field"><label>Unggah QRIS Khusus Anak Ini (opsional)</label><input type="file" class="input" id="txQrisFile" accept="image/*"></div>' +
                '<div class="field"><label>Catatan Admin</label><input class="input" id="txCat" value="' + esc(t.catatan_admin || '') + '" placeholder="Catatan untuk murid..."></div>' +
                '<button type="submit" class="btn btn-primary">' + (t.id ? 'Simpan Perubahan' : 'Simpan & Terbitkan') + '</button>' +
              '</form>',
            onReady: function () {
              document.getElementById('formTrxAdm').addEventListener('submit', function (e) {
                e.preventDefault();
                var f = document.getElementById('txQrisFile').files[0];
                var basePl = {
                  id: t.id || '',
                  user_id: t.id ? t.user_id : (document.getElementById('txUsr') && document.getElementById('txUsr').value),
                  paket_id: t.id ? t.paket_id : (document.getElementById('txPkt') && document.getElementById('txPkt').value),
                  nominal_tagihan: Number(document.getElementById('txNom').value),
                  status_bayar: document.getElementById('txSt').value,
                  kode_khusus: document.getElementById('txKode').value.trim(),
                  qris_label: document.getElementById('txLbl').value.trim(),
                  catatan_admin: document.getElementById('txCat').value.trim()
                };
                (f ? SI.bacaFileBase64(f).then(function (r) { basePl.qris_base64 = r.base64; basePl.qris_mime = r.type; return basePl; }) : Promise.resolve(basePl))
                  .then(function (pl) { return SI.T('bayar.simpanAdmin', pl, { sesudah: [['auth.boot', {}]] }); })
                  .then(function () { SI.Toast.ok('Data transaksi & kode akses disimpan.'); SI.Modal.tutup(); window.Shell.terpasang = false; SI.Router.muatUlang(); })
                  .catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        // TAB 2: PENGATURAN QRIS STATIS UTAMA, E-WALLET & REKENING BANK
        if (modeTab === 'metode') {
          var ewList = (metode.ewallet || []).map(function (x) { return Object.assign({}, x); });
          var bankList = (metode.bank || []).map(function (x) { return Object.assign({}, x); });
          var qrisNamaVal = metode.qris_nama || 'QRIS Resmi SI-TKA';
          var catBayarVal = metode.catatan || '';
          var newQrisBase64 = '', newQrisMime = '', newQrisFileName = '', hapusQrisFlag = false, belumDisimpan = false;

          function simpanSemuaMetode(btnList) {
            (btnList || []).forEach(function (b) { if (b) { b.disabled = true; b.innerHTML = '<span>Menyimpan ke server...</span>'; } });
            SI.T('bayar.metodeSimpan', {
              qris_base64: newQrisBase64 || undefined,
              qris_mime: newQrisMime || undefined,
              qris_nama_file: newQrisFileName || undefined,
              hapus_qris: hapusQrisFlag,
              qris_nama: qrisNamaVal.trim() || 'QRIS Resmi SI-TKA',
              catatan: catBayarVal.trim(),
              ewallet: ewList.filter(function (x) { return x.nama && x.nomor; }),
              bank: bankList.filter(function (x) { return x.nama && x.nomor; })
            }, { sesudah: [['bayar.metodeGet', {}]] }).then(function () {
              belumDisimpan = false;
              newQrisBase64 = '';
              hapusQrisFlag = false;
              SI.Toast.ok('QRIS Statis & Metode Pembayaran berhasil disimpan permanen!');
              SI.Router.muatUlang();
            }).catch(function (ex) {
              SI.Toast.err(ex.message || 'Gagal menyimpan metode pembayaran. Pastikan backend Pembayaran.gs sudah diperbarui.');
              renderMetodeBody();
            });
          }

          function renderMetodeBody() {
            var qPreview = newQrisBase64 || (!hapusQrisFlag && metode.qris_url) || '';
            var headerMetode =
              '<div class="page-head"><div><h1>QRIS, Metode Pembayaran & Kode Akses</h1><p>Unggah QRIS Statis utama, tambahkan E-Wallet & Rekening Bank, lalu klik Simpan agar langsung tampil di murid.</p></div>' +
                '<div class="page-actions">' +
                  '<button type="button" class="btn btn-success btn-sm" id="btnSimpanMetodeTop">' + Ikon('check', 15) + '<span>Simpan QRIS & Metode</span></button>' +
                  '<button type="button" class="btn btn-secondary btn-sm" id="btnBuatTrxManual">' + Ikon('plus', 15) + '<span>Buat Transaksi / Kode</span></button>' +
                '</div>' +
              '</div>' +
              '<div class="tabs">' +
                '<button type="button" class="tab-btn" data-mtab="transaksi">Transaksi & Kode Akses (CRUD)</button>' +
                '<button type="button" class="tab-btn aktif" data-mtab="metode">Pengaturan QRIS Statis, E-Wallet & Bank</button>' +
              '</div>';

            var bannerBelum = belumDisimpan
              ? '<div class="card" style="background:#FFFBEB;border-color:#F59E0B;margin-bottom:14px;padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
                  '<span style="font-size:13.5px;font-weight:600;color:#92400E">Ada perubahan QRIS / metode pembayaran yang belum disimpan ke server.</span>' +
                  '<button type="button" class="btn btn-primary btn-sm" id="btnSimpanBanner">' + Ikon('check', 14) + '<span>Simpan Sekarang</span></button>' +
                '</div>'
              : '';

            ctx.el.innerHTML =
              headerMetode +
              bannerBelum +
              '<div class="grid-2">' +
                '<div class="card">' +
                  '<div class="card-head"><h3 class="card-title">1. QRIS Statis Utama (Default Murid)</h3><span class="badge ' + (belumDisimpan && newQrisBase64 ? 'badge-warn' : (qPreview ? 'badge-ok' : 'badge-neutral')) + '">' + (belumDisimpan && newQrisBase64 ? 'Belum Disimpan' : (qPreview ? 'Tersimpan' : 'Belum Unggah')) + '</span></div>' +
                  '<p class="field-hint" style="margin-top:0">Gambar QRIS Statis ini otomatis ditampilkan ke setiap murid saat membuka paket Premium (tetap dapat diganti per anak di tab Transaksi).</p>' +
                  '<div class="qris-frame" style="margin-bottom:12px">' +
                    (qPreview ? '<img src="' + esc(qPreview) + '" alt="QRIS Statis Utama" style="max-height:220px;margin:0 auto 10px;border-radius:10px">' : '<div style="padding:36px 12px;color:var(--muted);font-size:13px">Belum ada gambar QRIS Statis yang diunggah</div>') +
                    '<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">' +
                      '<label class="btn btn-secondary btn-sm" style="cursor:pointer">' + Ikon('upload', 14) + '<span>Pilih Gambar QRIS</span><input type="file" id="inQrisMaster" accept="image/*" style="display:none"></label>' +
                      (qPreview ? '<button type="button" class="btn btn-danger-outline btn-sm" id="btnHapusQrisMaster">Hapus Gambar</button>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div class="field"><label>Nama Merchant / Label QRIS</label><input class="input" id="inQrisNama" value="' + esc(qrisNamaVal) + '"></div>' +
                  '<div class="field"><label>Catatan / Instruksi Pembayaran untuk Murid</label><textarea class="textarea" id="inCatBayar">' + esc(catBayarVal) + '</textarea></div>' +
                  '<button type="button" class="btn btn-primary btn-block" id="btnSimpanQrisKiri">' + Ikon('check', 16) + '<span>Simpan QRIS Statis</span></button>' +
                '</div>' +
                '<div>' +
                  '<div class="card" style="margin-bottom:16px">' +
                    '<div class="card-head"><h3 class="card-title">2. Pembayaran E-Wallet (Opsional)</h3><button type="button" class="btn btn-secondary btn-sm" id="btnAddEw">' + Ikon('plus', 14) + '<span>Tambah E-Wallet</span></button></div>' +
                    (ewList.length ? ewList.map(function (w, i) {
                      return '<div class="form-row-2" style="gap:8px;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--border)">' +
                        '<input class="input" data-ew-f="nama" data-i="' + i + '" value="' + esc(w.nama || '') + '" placeholder="DANA / GoPay / OVO">' +
                        '<div style="display:flex;gap:6px"><input class="input mono" data-ew-f="nomor" data-i="' + i + '" value="' + esc(w.nomor || '') + '" placeholder="08xxxxxxxxxx"><button type="button" class="btn btn-danger-outline btn-icon" data-del-ew="' + i + '" aria-label="Hapus">' + Ikon('trash', 14) + '</button></div>' +
                        '<input class="input" style="grid-column:1/-1" data-ew-f="atas_nama" data-i="' + i + '" value="' + esc(w.atas_nama || '') + '" placeholder="Atas nama pemilik akun">' +
                      '</div>';
                    }).join('') : '<p class="field-hint" style="margin:0">Belum ada E-Wallet ditambahkan (opsional).</p>') +
                  '</div>' +
                  '<div class="card" style="margin-bottom:16px">' +
                    '<div class="card-head"><h3 class="card-title">3. Transfer Rekening Bank (Opsional)</h3><button type="button" class="btn btn-secondary btn-sm" id="btnAddBank">' + Ikon('plus', 14) + '<span>Tambah Rekening</span></button></div>' +
                    (bankList.length ? bankList.map(function (b, i) {
                      return '<div class="form-row-2" style="gap:8px;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid var(--border)">' +
                        '<input class="input" data-bk-f="nama" data-i="' + i + '" value="' + esc(b.nama || '') + '" placeholder="Nama Bank (BRI / BCA / BSI)">' +
                        '<div style="display:flex;gap:6px"><input class="input mono" data-bk-f="nomor" data-i="' + i + '" value="' + esc(b.nomor || '') + '" placeholder="Nomor Rekening"><button type="button" class="btn btn-danger-outline btn-icon" data-del-bk="' + i + '" aria-label="Hapus">' + Ikon('trash', 14) + '</button></div>' +
                        '<input class="input" style="grid-column:1/-1" data-bk-f="atas_nama" data-i="' + i + '" value="' + esc(b.atas_nama || '') + '" placeholder="Atas nama pemilik rekening">' +
                      '</div>';
                    }).join('') : '<p class="field-hint" style="margin:0">Belum ada nomor rekening ditambahkan (opsional).</p>') +
                  '</div>' +
                  '<button type="button" class="btn btn-primary btn-block" id="btnSimpanMetode">' + Ikon('check', 16) + '<span>Simpan Semua Metode Pembayaran</span></button>' +
                '</div>' +
              '</div>';

            ikatTabHeader();
            document.getElementById('inQrisNama').addEventListener('input', function (e) { qrisNamaVal = e.target.value; belumDisimpan = true; });
            document.getElementById('inCatBayar').addEventListener('input', function (e) { catBayarVal = e.target.value; belumDisimpan = true; });
            document.getElementById('inQrisMaster').addEventListener('change', function (e) {
              var f = e.target.files[0]; if (!f) return;
              SI.kompresGambar(f, 560, 40000).then(function (r) {
                newQrisBase64 = r.base64; newQrisMime = r.type; newQrisFileName = r.name;
                hapusQrisFlag = false; belumDisimpan = true;
                renderMetodeBody();
                SI.Toast.ok('Pratinjau QRIS siap — klik "Simpan QRIS Statis" untuk menyimpan permanen.');
              });
            });
            var btnH = document.getElementById('btnHapusQrisMaster');
            if (btnH) btnH.addEventListener('click', function () { newQrisBase64 = ''; hapusQrisFlag = true; belumDisimpan = true; renderMetodeBody(); });
            document.getElementById('btnAddEw').addEventListener('click', function () { ewList.push({ nama: 'DANA', nomor: '', atas_nama: '' }); belumDisimpan = true; renderMetodeBody(); });
            document.getElementById('btnAddBank').addEventListener('click', function () { bankList.push({ nama: 'Bank BSI', nomor: '', atas_nama: '' }); belumDisimpan = true; renderMetodeBody(); });
            ctx.el.querySelectorAll('[data-del-ew]').forEach(function (b) { b.addEventListener('click', function () { ewList.splice(Number(b.getAttribute('data-del-ew')), 1); belumDisimpan = true; renderMetodeBody(); }); });
            ctx.el.querySelectorAll('[data-del-bk]').forEach(function (b) { b.addEventListener('click', function () { bankList.splice(Number(b.getAttribute('data-del-bk')), 1); belumDisimpan = true; renderMetodeBody(); }); });
            ctx.el.querySelectorAll('[data-ew-f]').forEach(function (inp) { inp.addEventListener('input', function () { ewList[Number(inp.getAttribute('data-i'))][inp.getAttribute('data-ew-f')] = inp.value; belumDisimpan = true; }); });
            ctx.el.querySelectorAll('[data-bk-f]').forEach(function (inp) { inp.addEventListener('input', function () { bankList[Number(inp.getAttribute('data-i'))][inp.getAttribute('data-bk-f')] = inp.value; belumDisimpan = true; }); });

            var semuaBtnSimpan = [
              document.getElementById('btnSimpanMetodeTop'),
              document.getElementById('btnSimpanBanner'),
              document.getElementById('btnSimpanQrisKiri'),
              document.getElementById('btnSimpanMetode')
            ];
            semuaBtnSimpan.forEach(function (b) {
              if (b) b.addEventListener('click', function () { simpanSemuaMetode(semuaBtnSimpan); });
            });
          }

          function ikatTabHeader() {
            ctx.el.querySelectorAll('[data-mtab]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.modeTab = b.getAttribute('data-mtab'); SI.Router.muatUlang(); }); });
            var bNew = document.getElementById('btnBuatTrxManual');
            if (bNew) bNew.addEventListener('click', function () { bukaModalTrx(null); });
          }

          ctx.nanti(renderMetodeBody);
          return;
        }

        // TAB 1: TRANSAKSI & KODE AKSES (CRUD + SPLIT REVIEW + SETUJUI MASSAL + EMAIL BERTAHAP)
        var selId = ctx.st.selId || (res.items[0] && res.items[0].id) || '';
        var sel = res.items.find(function (x) { return x.id === selId; }) || res.items[0] || null;
        var terpilihTrx = {};
        var rkAnt = notifSt.ringkasan || {};
        var kuotaInfo = (notifSt.sisa_kuota_email !== null && notifSt.sisa_kuota_email !== undefined) ? (' • Sisa kuota email harian Google: ' + notifSt.sisa_kuota_email) : '';

        ctx.el.innerHTML =
          headerHtml +
          '<div class="card" style="background:var(--primary-soft);border-color:#BFDBFE;padding:10px 14px;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
            '<div style="font-size:13px;color:var(--ink)"><strong>Pengiriman Email Kode Bertahap (Aman Kebijakan Google):</strong> Antri: <strong class="mono">' + (rkAnt.antri || 0) + '</strong> • Terkirim: <strong class="mono">' + (rkAnt.terkirim || 0) + '</strong>' + esc(kuotaInfo) + ' <span class="field-hint">(otomatis maks. 5 email/menit)</span></div>' +
            '<button type="button" class="btn btn-secondary btn-xs" id="btnKirimBatchEmail">' + Ikon('send', 13) + '<span>Kirim Batch Antrean (Maks 5)</span></button>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariTrx" value="' + esc(q) + '" placeholder="Cari murid, paket, atau kode akses...">' +
            '<select class="select select-inline" id="fltStTrx">' +
              '<option value="">Semua Status</option>' +
              ['Menunggu_Bayar', 'Menunggu_Verifikasi', 'Kode_Diterbitkan', 'Terbuka', 'Ditolak'].map(function (st) {
                return '<option value="' + st + '"' + (status === st ? ' selected' : '') + '>' + st.replace(/_/g, ' ') + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
            '<div class="act-row">' +
              '<button type="button" class="btn btn-success btn-sm" id="btnSetujuiTrxMassal" disabled>' + Ikon('check', 14) + '<span>Setujui Massal</span></button>' +
              '<button type="button" class="btn btn-danger-outline btn-sm" id="btnHapusTrxMassal" disabled>' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-split">' +
            '<div>' +
              '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:36px"><input type="checkbox" class="soal-chk" id="chkAllTrx" aria-label="Pilih semua"></th><th>Murid</th><th>Paket</th><th>Nominal</th><th>Status</th></tr></thead><tbody>' +
                (res.items.length ? res.items.map(function (t) {
                  var stCls = t.status_bayar === 'Terbuka' ? 'badge-ok' : (t.status_bayar === 'Kode_Diterbitkan' ? 'badge-info' : (t.status_bayar === 'Ditolak' ? 'badge-danger' : 'badge-warn'));
                  return '<tr data-sel-trx="' + esc(t.id) + '" style="cursor:pointer;' + (sel && sel.id === t.id ? 'background:var(--primary-soft)' : '') + '">' +
                    '<td onclick="event.stopPropagation()"><input type="checkbox" class="soal-chk" data-chk-trx="' + esc(t.id) + '"></td>' +
                    '<td><strong>' + esc(t.nama_murid) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(t.asal_sekolah) + '</div></td>' +
                    '<td class="td-trunc">' + esc(t.nama_paket) + '</td>' +
                    '<td class="mono">' + SI.formatRupiah(t.nominal_tagihan) + '</td>' +
                    '<td><span class="badge ' + stCls + '">' + esc(t.status_bayar.replace(/_/g, ' ')) + '</span></td></tr>';
                }).join('') : '<tr><td colspan="5" style="text-align:center;color:var(--muted)">Belum ada transaksi.</td></tr>') +
              '</tbody></table></div>' + SI.renderPagination(res.meta, 'trx') +
            '</div>' +
            '<div>' +
              (sel ? (
                '<div class="card">' +
                  '<div class="card-head"><h3 class="card-title">Panel Tinjauan: ' + esc(sel.nama_murid) + '</h3>' +
                    '<div style="display:flex;gap:6px"><button type="button" class="btn btn-secondary btn-sm" id="btnEditTrx">' + Ikon('edit', 14) + '<span>Edit</span></button>' +
                    '<button type="button" class="btn btn-danger-outline btn-sm" id="btnHapusTrxSatu">' + Ikon('trash', 14) + '</button></div></div>' +
                  '<div class="grid-2" style="margin-bottom:14px">' +
                    '<div class="qris-frame"><div style="font-size:12px;font-weight:700;margin-bottom:6px">QRIS Anak / Default</div>' +
                      '<img src="' + (sel.qris_url || metode.qris_url || SI.buatQrisSvgDataUrl(sel.qris_label, sel.nominal_tagihan, sel.nama_murid)) + '" alt="QRIS Anak" style="width:140px;margin:0 auto 8px;border-radius:8px">' +
                      '<label class="btn btn-secondary btn-sm" style="cursor:pointer">Ganti QRIS Anak<input type="file" id="upQrisAnak" accept="image/*" style="display:none"></label>' +
                    '</div>' +
                    '<div class="qris-frame"><div style="font-size:12px;font-weight:700;margin-bottom:6px">Bukti Transfer Murid</div>' +
                      (sel.bukti_url ? '<img src="' + esc(sel.bukti_url) + '" alt="Bukti bayar" style="max-height:155px;margin:0 auto;border-radius:8px">' : '<div style="padding:36px 8px;color:var(--muted);font-size:12.5px">Belum ada unggahan bukti</div>') +
                    '</div>' +
                  '</div>' +
                  '<div style="font-size:13.5px;display:grid;gap:5px;margin-bottom:14px;padding:12px;background:var(--bg);border-radius:10px">' +
                    '<div><strong>Paket:</strong> ' + esc(sel.nama_paket) + '</div>' +
                    '<div><strong>Nominal Unik:</strong> <span class="mono" style="color:var(--primary);font-weight:700">' + SI.formatRupiah(sel.nominal_tagihan) + '</span></div>' +
                    '<div><strong>Email / WA:</strong> ' + esc(sel.email_murid) + ' • ' + esc(sel.no_wa || '-') + '</div>' +
                  '</div>' +
                  '<div class="field"><label>Kode Khusus Pembuka Gembok (otomatis jika dikosongkan)</label>' +
                    '<div style="display:flex;gap:8px"><input class="input mono" id="inKodeTerbit" value="' + esc(sel.kode_khusus || '') + '" placeholder="TKA-XXXX-XXXX"><button type="button" class="btn btn-secondary btn-sm" id="btnGenKode">Acak</button></div>' +
                  '</div>' +
                  '<div class="field"><label>Catatan Admin (dikirim ke murid)</label><input class="input" id="inCatVerif" value="' + esc(sel.catatan_admin || '') + '" placeholder="Opsional..."></div>' +
                  '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
                    '<button type="button" class="btn btn-success" id="btnSetujuiTrx">' + Ikon('check', 15) + '<span>Setujui & Kirim Kode</span></button>' +
                    '<button type="button" class="btn btn-danger-outline" id="btnTolakTrx">' + Ikon('x', 15) + '<span>Tolak</span></button>' +
                  '</div>' +
                '</div>'
              ) : '<div class="empty-state"><p>Pilih baris transaksi di kiri untuk meninjau, atau klik "+ Buat Transaksi / Kode".</p></div>') +
            '</div>' +
          '</div>';

        ctx.nanti(function () {
          ctx.el.querySelectorAll('[data-mtab]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.modeTab = b.getAttribute('data-mtab'); SI.Router.muatUlang(); }); });
          document.getElementById('btnBuatTrxManual').addEventListener('click', function () { bukaModalTrx(null); });
          document.getElementById('cariTrx').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltStTrx').addEventListener('change', function (e) { ctx.st.status = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          ctx.el.querySelectorAll('[data-sel-trx]').forEach(function (tr) { tr.addEventListener('click', function () { ctx.st.selId = tr.getAttribute('data-sel-trx'); SI.Router.muatUlang(); }); });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ikatPerPage(ctx);

          function updateBulkTrx() {
            var ids = Object.keys(terpilihTrx).filter(function (k) { return terpilihTrx[k]; });
            var btn = document.getElementById('btnHapusTrxMassal');
            if (btn) { btn.disabled = !ids.length; btn.innerHTML = Ikon('trash', 14) + '<span>Hapus (' + ids.length + ')</span>'; }
            var btnSet = document.getElementById('btnSetujuiTrxMassal');
            if (btnSet) { btnSet.disabled = !ids.length; btnSet.innerHTML = Ikon('check', 14) + '<span>Setujui Massal (' + ids.length + ')</span>'; }
          }
          var bBatch = document.getElementById('btnKirimBatchEmail');
          if (bBatch) bBatch.addEventListener('click', function () {
            bBatch.disabled = true;
            SI.T('notif.kirimBatchSekarang', {}, { sesudah: [['notif.status', { page: 1 }]] }).then(function (r) {
              SI.Toast.ok('Batch selesai: ' + (r.diproses || 0) + ' notifikasi diproses bertahap.');
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); bBatch.disabled = false; });
          });
          var chkAllT = document.getElementById('chkAllTrx');
          if (chkAllT) chkAllT.addEventListener('change', function () {
            ctx.el.querySelectorAll('[data-chk-trx]').forEach(function (c) { c.checked = chkAllT.checked; terpilihTrx[c.getAttribute('data-chk-trx')] = chkAllT.checked; });
            updateBulkTrx();
          });
          ctx.el.querySelectorAll('[data-chk-trx]').forEach(function (c) {
            c.addEventListener('change', function () { terpilihTrx[c.getAttribute('data-chk-trx')] = c.checked; updateBulkTrx(); });
          });
          var bSetMass = document.getElementById('btnSetujuiTrxMassal');
          if (bSetMass) bSetMass.addEventListener('click', function () {
            var ids = Object.keys(terpilihTrx).filter(function (k) { return terpilihTrx[k]; });
            if (!ids.length) return;
            SI.Modal.buka({
              judul: 'Setujui Massal ' + ids.length + ' Transaksi & Terbitkan Kode?',
              html: '<p style="margin:0 0 10px;color:var(--muted)">Setiap transaksi terpilih akan diterbitkan Kode Khusus unik, muncul di menu & lonceng Murid, serta pengiriman Email/WA dimasukkan ke antrean bertahap (maks. 5 email/menit agar aman dari batas kuota Google).</p>' +
                '<div class="field"><label>Catatan Admin (opsional)</label><input class="input" id="inCatMassal" value="Pembayaran terverifikasi. Gunakan Kode Khusus untuk membuka gembok."></div>',
              footer: '<button type="button" class="btn btn-secondary" onclick="SI.Modal.tutup()">Batal</button><button type="button" class="btn btn-success" id="btnKonfSetujuiMassal">' + Ikon('check', 14) + '<span>Ya, Setujui Massal</span></button>',
              onReady: function () {
                document.getElementById('btnKonfSetujuiMassal').addEventListener('click', function () {
                  var cat = document.getElementById('inCatMassal').value.trim();
                  SI.Modal.tutup();
                  SI.T('bayar.verifikasiMassal', { ids: ids, keputusan: 'setujui', catatan: cat }, { sesudah: [['auth.boot', {}]] }).then(function (r) {
                    SI.Toast.ok((r.diproses || ids.length) + ' transaksi disetujui! Kode masuk ke Notifikasi Murid & Antrean Email bertahap.');
                    window.Shell.terpasang = false;
                    SI.Router.muatUlang();
                  }).catch(function (ex) { SI.Toast.err(ex.message); });
                });
              }
            });
          });
          function hapusTrxIds(ids) {
            SI.Modal.buka({
              judul: 'Hapus ' + ids.length + ' Data Transaksi?',
              html: '<p style="margin:0;color:var(--muted)">Data transaksi dan kode akses terkait akan dihapus permanen.</p>',
              footer: '<button type="button" class="btn btn-secondary" onclick="SI.Modal.tutup()">Batal</button><button type="button" class="btn btn-danger" id="btnKonfDelTrx">Ya, Hapus</button>',
              onReady: function () {
                document.getElementById('btnKonfDelTrx').addEventListener('click', function () {
                  SI.Modal.tutup();
                  SI.T('bayar.hapus', { ids: ids }).then(function (r) { SI.Toast.ok((r.terhapus || ids.length) + ' transaksi dihapus.'); ctx.st.selId = ''; SI.Router.muatUlang(); }).catch(function (ex) { SI.Toast.err(ex.message); });
                });
              }
            });
          }
          document.getElementById('btnHapusTrxMassal').addEventListener('click', function () {
            var ids = Object.keys(terpilihTrx).filter(function (k) { return terpilihTrx[k]; });
            if (ids.length) hapusTrxIds(ids);
          });

          if (!sel) return;
          document.getElementById('btnEditTrx').addEventListener('click', function () { bukaModalTrx(sel); });
          document.getElementById('btnHapusTrxSatu').addEventListener('click', function () { hapusTrxIds([sel.id]); });
          document.getElementById('btnGenKode').addEventListener('click', function () {
            document.getElementById('inKodeTerbit').value = 'TKA-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
          });
          document.getElementById('upQrisAnak').addEventListener('change', function (e) {
            var f = e.target.files[0]; if (!f) return;
            SI.kompresGambar(f, 560, 40000).then(function (r) {
              return SI.T('bayar.tetapkanQris', { transaksi_id: sel.id, qris_base64: r.base64, qris_mime: r.type });
            }).then(function () { SI.Toast.ok('QRIS unik untuk murid ini berhasil disimpan!'); SI.Router.muatUlang(); })
              .catch(function (ex) { SI.Toast.err(ex.message); });
          });
          document.getElementById('btnSetujuiTrx').addEventListener('click', function () {
            SI.T('bayar.verifikasi', {
              transaksi_id: sel.id, keputusan: 'setujui',
              kode_khusus: document.getElementById('inKodeTerbit').value.trim(),
              catatan: document.getElementById('inCatVerif').value.trim()
            }, { sesudah: [['auth.boot', {}]] }).then(function (r) {
              SI.Toast.ok('Kode Khusus ' + r.kode_khusus + ' diterbitkan ke Notifikasi Murid & Antrean WA!');
              window.Shell.terpasang = false;
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });
          document.getElementById('btnTolakTrx').addEventListener('click', function () {
            SI.T('bayar.verifikasi', { transaksi_id: sel.id, keputusan: 'tolak', catatan: document.getElementById('inCatVerif').value.trim() || 'Bukti transfer perlu diunggah ulang.' })
              .then(function () { SI.Toast.warn('Transaksi ditolak dan murid telah diberi notifikasi.'); SI.Router.muatUlang(); })
              .catch(function (ex) { SI.Toast.err(ex.message); });
          });
        });
      });
    }
  });

  // ---------- 5. LAPORAN LENGKAP + HISTOGRAM + FILTER + EKSPOR EXCEL/CSV & PDF ----------
  SI.Router.daftar('admin-laporan', {
    judul: 'Laporan Nilai & Ekspor Data',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['admin.laporan', { page: 1, perPage: 15 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, pp = ctx.st.perPage || 10, q = ctx.st.q || '';
      return SI.Q('admin.laporan', { page: page, perPage: pp, q: q }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Laporan Statistik & Rekap Nilai Lengkap</h1><p>Filter, pantau distribusi nilai seluruh murid, serta unduh ke Excel/CSV atau cetak PDF.</p></div>' +
            '<div class="page-actions">' +
              '<button type="button" class="btn btn-success btn-sm" id="btnEksporExcel">' + Ikon('download', 15) + '<span>Unduh Excel (.csv)</span></button>' +
              '<button type="button" class="btn btn-primary btn-sm" onclick="window.print()">' + Ikon('printer', 15) + '<span>Unduh / Cetak PDF</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="card" style="margin-bottom:18px"><h3 class="card-title" style="margin-bottom:10px">Distribusi Skor Simulasi Murid</h3>' +
            SI.Charts.bar((res.distribusi || []).map(function (d) { return { label: d.label, val: d.count }; })) +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group"><input class="input input-search" id="cariLap" value="' + esc(q) + '" placeholder="Cari nama murid, sekolah, atau paket..."></div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Nama Murid</th><th>Sekolah / Kelas</th><th>Paket Ujian</th><th>Benar/Salah</th><th>Skor</th></tr></thead><tbody>' +
            (res.items.length ? res.items.map(function (r) {
              return '<tr><td>' + SI.formatTgl(r.waktu_selesai) + '</td><td><strong>' + esc(r.nama_murid) + '</strong></td><td>' + esc(r.asal_sekolah) + ' (' + esc(r.kelas) + ')</td>' +
                '<td class="td-trunc">' + esc(r.nama_paket) + '</td><td class="mono">' + r.jumlah_benar + ' / ' + r.jumlah_salah + '</td>' +
                '<td><span class="badge ' + (r.skor_akhir >= 75 ? 'badge-ok' : 'badge-warn') + '">' + r.skor_akhir + '</span></td></tr>';
            }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--muted)">Belum ada data nilai selesai.</td></tr>') +
          '</tbody></table></div>' + SI.renderPagination(res.meta, 'lap');

        ctx.nanti(function () {
          document.getElementById('cariLap').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ikatPerPage(ctx);
          document.getElementById('btnEksporExcel').addEventListener('click', function () {
            SI.Q('admin.laporan', { q: q, exportAll: true }, { paksa: true }).then(function (allRes) {
              var rows = (allRes.all_for_export || allRes.items || []).map(function (r) {
                return [SI.formatTgl(r.waktu_selesai), r.nama_murid, r.email, r.asal_sekolah, r.kelas, r.nama_paket, r.jumlah_benar, r.jumlah_salah, r.jumlah_kosong, r.skor_akhir];
              });
              SI.eksporCSV('Laporan-Nilai-SI-TKA', ['Tanggal', 'Nama Murid', 'Email', 'Sekolah', 'Kelas', 'Paket', 'Benar', 'Salah', 'Kosong', 'Skor Akhir'], rows);
            });
          });
        });
      });
    }
  });

  // ---------- 6. MATERI BELAJAR (ADMIN — CRUD LENGKAP, MULTI-LINK, BULK DELETE, PAGINATION) ----------
  SI.Router.daftar('admin-materi', {
    judul: 'Kelola Materi Belajar',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['materi.list', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      var pp = ctx.st.perPage || 10;
      var q = ctx.st.q || '';
      var mapel = ctx.st.mapel || '';
      var status = ctx.st.status || '';
      var tipe = ctx.st.tipe || '';
      var terpilih = {};

      return SI.Q('materi.list', { page: page, perPage: pp, q: q, mapel: mapel, status: status, tipe_lampiran: tipe }).then(function (res) {
        if (ctx.basi()) return;

        function bukaModalMateri(item) {
          var isEdit = !!(item && item.id);
          var links = (item && Array.isArray(item.sumber_links)) ? item.sumber_links.slice() : [];
          if (!links.length) links = [{ judul: '', kategori: 'Sumber', url: '' }];
          var pdfBase64 = '', pdfNama = '', hapusPdf = false;

          function renderLinkRows(arr) {
            return arr.map(function (lk, idx) {
              return '<div class="dyn-row" data-link-idx="' + idx + '">' +
                '<input class="input" data-lk-judul value="' + esc(lk.judul || '') + '" placeholder="Judul sumber (mis. Video Pembahasan)" style="flex:1.2;min-width:140px">' +
                '<input class="input" data-lk-kat value="' + esc(lk.kategori || 'Tautan') + '" placeholder="Kategori" style="flex:0.7;min-width:95px">' +
                '<input class="input" data-lk-url value="' + esc(lk.url || '') + '" placeholder="https://..." style="flex:1.6;min-width:170px">' +
                '<button type="button" class="btn btn-ghost btn-icon" data-del-link="' + idx + '" title="Hapus tautan">' + Ikon('x', 15) + '</button>' +
              '</div>';
            }).join('');
          }

          SI.Modal.buka({
            judul: isEdit ? 'Edit Materi Belajar' : 'Tambah Materi Belajar Baru',
            html:
              '<form id="formMat">' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Mata Pelajaran / Kategori</label><select class="select" id="mtMapel">' +
                    SI.renderOpsiKategori(item && item.mata_pelajaran) +
                  '</select></div>' +
                  '<div class="form-row-2" style="gap:8px">' +
                    '<div class="field"><label>Urutan</label><input class="input" id="mtUrutan" type="number" min="1" value="' + esc((item && item.urutan) || 1) + '"></div>' +
                    '<div class="field"><label>Status</label><select class="select" id="mtStatus"><option value="publish"' + ((!item || item.status === 'publish') ? ' selected' : '') + '>Publish</option><option value="draft"' + ((item && item.status === 'draft') ? ' selected' : '') + '>Draft</option></select></div>' +
                  '</div>' +
                '</div>' +
                '<div class="field"><label>Judul Materi</label><input class="input" id="mtJudul" value="' + esc((item && item.judul_materi) || '') + '" required placeholder="Contoh: Strategi Cepat Aljabar TKA"></div>' +
                '<div class="field"><label>Ringkasan Singkat</label><input class="input" id="mtRingkas" value="' + esc((item && item.ringkasan) || '') + '" required placeholder="Deskripsi ringkas untuk kartu materi"></div>' +
                '<div class="field"><label>Konten Teks Pembelajaran</label><textarea class="textarea" id="mtKonten" placeholder="Ringkasan rumus, poin penting, atau catatan belajar...">' + esc((item && item.konten_teks) || '') + '</textarea></div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Unggah Berkas PDF (Opsional, maks. 4 MB)</label><input class="input" id="mtPdfFile" type="file" accept="application/pdf"><div class="field-hint" id="mtPdfInfo">' +
                    ((item && item.file_pdf_drive_id) ? 'PDF Drive tersimpan. <button type="button" class="btn btn-ghost btn-sm" id="btnHapusPdf" style="padding:2px 6px;min-height:24px;color:var(--danger)">Lepas PDF</button>' : 'Belum ada PDF terunggah.') +
                  '</div></div>' +
                  '<div class="field"><label>atau Tautan PDF Eksternal / Drive URL</label><input class="input" id="mtPdfUrl" value="' + esc((item && item.pdf_external_url) || '') + '" placeholder="https://drive.google.com/file/d/.../view"></div>' +
                '</div>' +
                '<div class="field"><label>URL Video Pembelajaran (YouTube / Google Drive / MP4)</label><input class="input" id="mtVidUrl" value="' + esc((item && item.video_url) || '') + '" placeholder="https://www.youtube.com/watch?v=..."></div>' +
                '<div class="field">' +
                  '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px"><label style="margin:0">Tautan Sumber Belajar Tambahan</label><button type="button" class="btn btn-secondary btn-sm" id="btnTambahLinkMat">' + Ikon('plus', 14) + '<span>Tambah Link</span></button></div>' +
                  '<div id="wrapLinkMat">' + renderLinkRows(links) + '</div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary btn-block">' + (isEdit ? 'Simpan Perubahan Materi' : 'Simpan Materi Baru') + '</button>' +
              '</form>',
            onReady: function () {
              var wrapLinks = document.getElementById('wrapLinkMat');
              function bacaBarisLinks() {
                var out = [];
                wrapLinks.querySelectorAll('.dyn-row').forEach(function (row) {
                  out.push({
                    judul: row.querySelector('[data-lk-judul]').value.trim(),
                    kategori: row.querySelector('[data-lk-kat]').value.trim() || 'Tautan',
                    url: row.querySelector('[data-lk-url]').value.trim()
                  });
                });
                return out;
              }
              function ikatHapusLink() {
                wrapLinks.querySelectorAll('[data-del-link]').forEach(function (btn) {
                  btn.addEventListener('click', function () {
                    var arr = bacaBarisLinks();
                    arr.splice(Number(btn.getAttribute('data-del-link')), 1);
                    wrapLinks.innerHTML = renderLinkRows(arr);
                    ikatHapusLink();
                  });
                });
              }
              ikatHapusLink();

              document.getElementById('btnTambahLinkMat').addEventListener('click', function () {
                var arr = bacaBarisLinks();
                arr.push({ judul: '', kategori: 'Sumber', url: '' });
                wrapLinks.innerHTML = renderLinkRows(arr);
                ikatHapusLink();
              });

              var btnHpPdf = document.getElementById('btnHapusPdf');
              if (btnHpPdf) {
                btnHpPdf.addEventListener('click', function () {
                  hapusPdf = true;
                  document.getElementById('mtPdfInfo').textContent = 'PDF Drive akan dilepas setelah disimpan.';
                });
              }

              document.getElementById('mtPdfFile').addEventListener('change', function (ev) {
                var f = ev.target.files && ev.target.files[0];
                if (!f) return;
                if (f.size > 4.5 * 1024 * 1024) { SI.Toast.warn('Ukuran PDF maksimal 4.5 MB.'); ev.target.value = ''; return; }
                SI.bacaFileBase64(f).then(function (resFile) {
                  pdfBase64 = resFile.base64;
                  pdfNama = resFile.nama;
                  hapusPdf = false;
                  document.getElementById('mtPdfInfo').textContent = 'Siap diunggah: ' + f.name;
                });
              });

              document.getElementById('formMat').addEventListener('submit', function (e) {
                e.preventDefault();
                var payload = {
                  id: item ? item.id : undefined,
                  mata_pelajaran: document.getElementById('mtMapel').value,
                  urutan: Number(document.getElementById('mtUrutan').value) || 1,
                  status: document.getElementById('mtStatus').value,
                  judul_materi: document.getElementById('mtJudul').value.trim(),
                  ringkasan: document.getElementById('mtRingkas').value.trim(),
                  konten_teks: document.getElementById('mtKonten').value.trim(),
                  file_pdf_drive_id: (item && item.file_pdf_drive_id) || '',
                  pdf_external_url: document.getElementById('mtPdfUrl').value.trim(),
                  video_url: document.getElementById('mtVidUrl').value.trim(),
                  sumber_links: bacaBarisLinks().filter(function (x) { return x.url; }),
                  hapus_pdf: hapusPdf
                };
                if (pdfBase64) { payload.pdf_base64 = pdfBase64; payload.pdf_nama = pdfNama; }
                SI.T('materi.simpan', payload).then(function () {
                  SI.Toast.ok(isEdit ? 'Materi berhasil diperbarui.' : 'Materi berhasil ditambahkan.');
                  SI.Modal.tutup();
                  SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Kelola Materi Belajar TKA</h1><p>Atur modul PDF, video pembelajaran, serta berbagai tautan sumber belajar untuk murid.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnNewMateri">' + Ikon('plus', 15) + '<span>Tambah Materi</span></button></div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariAdmMat" value="' + esc(q) + '" placeholder="Cari judul atau ringkasan...">' +
            '<select class="select select-inline" id="fltAdmMapel">' +
              SI.renderOpsiKategori(mapel, 'Semua Kategori/Mapel') +
            '</select>' +
            '<select class="select select-inline" id="fltAdmMatStatus">' +
              '<option value="">Semua Status</option>' +
              '<option value="publish"' + (status === 'publish' ? ' selected' : '') + '>Publish</option>' +
              '<option value="draft"' + (status === 'draft' ? ' selected' : '') + '>Draft</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltAdmMatTipe">' +
              '<option value="">Semua Format</option>' +
              '<option value="pdf"' + (tipe === 'pdf' ? ' selected' : '') + '>Ada PDF</option>' +
              '<option value="video"' + (tipe === 'video' ? ' selected' : '') + '>Ada Video</option>' +
              '<option value="link"' + (tipe === 'link' ? ' selected' : '') + '>Ada Tautan</option>' +
            '</select>' +
          '</div></div>' +
          '<div class="bulk-bar" id="bulkBarMat" hidden>' +
            '<span id="bulkTxtMat" style="font-weight:600;font-size:13.5px">0 materi dipilih</span>' +
            '<div style="display:flex;gap:8px">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnBatalMat">Batal Pilih</button>' +
              '<button type="button" class="btn btn-danger btn-sm" id="btnHapusMassalMat">' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button>' +
            '</div>' +
          '</div>' +
          (res.items.length
            ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
                '<th style="width:42px"><input type="checkbox" id="chkAllMat" aria-label="Pilih semua materi"></th>' +
                '<th>Mapel & Urutan</th><th>Judul & Ringkasan</th><th>Lampiran</th><th>Status</th><th>Aksi</th>' +
              '</tr></thead><tbody>' +
              res.items.map(function (m) {
                var links = Array.isArray(m.sumber_links) ? m.sumber_links : [];
                var chips = [];
                if (m.pdf_url) chips.push('<span class="badge badge-info">PDF</span>');
                if (m.video_url) chips.push('<span class="badge badge-warn">Video</span>');
                if (links.length) chips.push('<span class="badge badge-ok">' + links.length + ' Link</span>');
                if (!chips.length) chips.push('<span class="badge badge-neutral">Teks</span>');
                return '<tr>' +
                  '<td><input type="checkbox" data-chk-mat="' + esc(m.id) + '" aria-label="Pilih materi ' + esc(m.judul_materi) + '"></td>' +
                  '<td><span class="badge badge-info">' + esc(m.mata_pelajaran) + '</span><div style="font-size:11.5px;color:var(--muted);margin-top:4px">Urutan #' + esc(m.urutan || 1) + '</div></td>' +
                  '<td><strong>' + esc(m.judul_materi) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(m.ringkasan) + '</div></td>' +
                  '<td><div style="display:flex;gap:4px;flex-wrap:wrap">' + chips.join('') + '</div></td>' +
                  '<td><span class="badge ' + (m.status === 'publish' ? 'badge-ok' : 'badge-neutral') + '">' + esc(m.status) + '</span></td>' +
                  '<td><div style="display:flex;gap:6px;flex-wrap:nowrap">' +
                    '<button type="button" class="btn btn-secondary btn-sm" data-edit-mat="' + esc(m.id) + '">' + Ikon('edit', 14) + '<span>Edit</span></button>' +
                    '<button type="button" class="btn btn-danger btn-sm" data-del-mat="' + esc(m.id) + '" aria-label="Hapus materi">' + Ikon('trash', 14) + '</button>' +
                  '</div></td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' + SI.renderPagination(res.meta, 'amat')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('book-open', 24) + '</div><h3>Belum Ada Materi</h3><p>Klik Tambah Materi atau ubah filter untuk melihat data.</p></div>');

        ctx.nanti(function () {
          function segarkanBulkMat() {
            var ids = Object.keys(terpilih);
            var bar = document.getElementById('bulkBarMat');
            if (!bar) return;
            bar.hidden = ids.length === 0;
            document.getElementById('bulkTxtMat').textContent = ids.length + ' materi dipilih';
          }
          var chkAll = document.getElementById('chkAllMat');
          if (chkAll) {
            chkAll.addEventListener('change', function () {
              ctx.el.querySelectorAll('[data-chk-mat]').forEach(function (c) {
                c.checked = chkAll.checked;
                var id = c.getAttribute('data-chk-mat');
                if (chkAll.checked) terpilih[id] = 1; else delete terpilih[id];
              });
              segarkanBulkMat();
            });
          }
          ctx.el.querySelectorAll('[data-chk-mat]').forEach(function (c) {
            c.addEventListener('change', function () {
              var id = c.getAttribute('data-chk-mat');
              if (c.checked) terpilih[id] = 1; else delete terpilih[id];
              segarkanBulkMat();
            });
          });
          document.getElementById('btnBatalMat').addEventListener('click', function () {
            terpilih = {};
            ctx.el.querySelectorAll('[data-chk-mat], #chkAllMat').forEach(function (c) { c.checked = false; });
            segarkanBulkMat();
          });
          document.getElementById('btnHapusMassalMat').addEventListener('click', function () {
            var ids = Object.keys(terpilih);
            if (!ids.length) return;
            if (!confirm('Hapus ' + ids.length + ' materi belajar terpilih secara permanen?')) return;
            SI.T('materi.hapus', { ids: ids }).then(function (r) {
              SI.Toast.ok(r.dihapus + ' materi berhasil dihapus.');
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });

          document.getElementById('cariAdmMat').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltAdmMapel').addEventListener('change', function (e) { ctx.st.mapel = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltAdmMatStatus').addEventListener('change', function (e) { ctx.st.status = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltAdmMatTipe').addEventListener('change', function (e) { ctx.st.tipe = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });

          document.getElementById('btnNewMateri').addEventListener('click', function () { bukaModalMateri(null); });
          ctx.el.querySelectorAll('[data-edit-mat]').forEach(function (b) {
            b.addEventListener('click', function () {
              var m = res.items.find(function (x) { return x.id === b.getAttribute('data-edit-mat'); });
              if (m) bukaModalMateri(m);
            });
          });
          ctx.el.querySelectorAll('[data-del-mat]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = b.getAttribute('data-del-mat');
              if (!confirm('Hapus materi belajar ini?')) return;
              SI.T('materi.hapus', { id: id }).then(function () {
                SI.Toast.ok('Materi berhasil dihapus.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ikatPerPage(ctx);
        });
      });
    }
  });

  // ---------- 7. AKUN MURID (CRUD, FILTER, PAGINATION, IMPOR MASSAL, RESET SANDI) ----------
  SI.Router.daftar('admin-murid', {
    judul: 'Manajemen Akun Murid',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['admin.users', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      var pp = ctx.st.perPage || 10;
      var q = ctx.st.q || '';
      var kelas = ctx.st.kelas || '';
      var status = ctx.st.status || '';
      var provider = ctx.st.provider || '';
      var roleFlt = ctx.st.role || '';
      var me = SI.Sesi.me || {};
      var terpilih = {};

      return SI.Q('admin.users', {
        page: page, perPage: pp, q: q, kelas: kelas, status_aktif: status, auth_provider: provider, role: roleFlt
      }).then(function (res) {
        if (ctx.basi()) return;
        var rk = res.ringkasan || {};

        function bukaModalUser(u) {
          var isEdit = !!(u && u.id);
          SI.Modal.buka({
            judul: isEdit ? 'Edit Akun Pengguna' : 'Tambah Akun Murid / Pengguna Manual',
            html:
              '<form id="formUsr">' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Nama Lengkap</label><input class="input" id="usNama" value="' + esc((u && u.nama_lengkap) || '') + '" required placeholder="Nama lengkap murid"></div>' +
                  '<div class="field"><label>Email</label><input class="input" id="usEmail" type="email" value="' + esc((u && u.email) || '') + '" required placeholder="murid@sekolah.sch.id"></div>' +
                '</div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>No. WhatsApp</label><input class="input" id="usWa" value="' + esc((u && u.no_wa) || '') + '" placeholder="08xxxxxxxxxx"></div>' +
                  '<div class="field"><label>Asal Sekolah</label><input class="input" id="usSekolah" value="' + esc((u && u.asal_sekolah) || 'SMP/MTs') + '"></div>' +
                '</div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Kelas</label><input class="input" id="usKelas" value="' + esc((u && u.kelas) || '9') + '" placeholder="7 / 8 / 9A"></div>' +
                  '<div class="form-row-2" style="gap:8px">' +
                    '<div class="field"><label>Peran</label><select class="select" id="usRole"><option value="murid"' + ((!u || u.role === 'murid') ? ' selected' : '') + '>Murid</option><option value="admin"' + ((u && u.role === 'admin') ? ' selected' : '') + '>Admin</option></select></div>' +
                    '<div class="field"><label>Status</label><select class="select" id="usStatus"><option value="aktif"' + ((!u || u.status_aktif === 'aktif') ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + ((u && u.status_aktif === 'nonaktif') ? ' selected' : '') + '>Nonaktif</option></select></div>' +
                  '</div>' +
                '</div>' +
                '<div class="field"><label>' + (isEdit ? 'Ubah Kata Sandi (Opsional, kosongkan jika tetap)' : 'Kata Sandi Awal (Opsional — acak otomatis bila kosong)') + '</label>' +
                  '<input class="input mono" id="usPass" type="text" placeholder="Minimal 8 karakter">' +
                '</div>' +
                (!isEdit ? '<div class="field"><label><input type="checkbox" id="usKirimNotif" checked> Kirim detail akun & sandi via antrean WA / Email</label></div>' : '') +
                '<button type="submit" class="btn btn-primary btn-block">' + (isEdit ? 'Simpan Perubahan Akun' : 'Buat Akun Sekarang') + '</button>' +
              '</form>',
            onReady: function () {
              document.getElementById('formUsr').addEventListener('submit', function (e) {
                e.preventDefault();
                SI.T('admin.userSimpan', {
                  id: u ? u.id : undefined,
                  nama_lengkap: document.getElementById('usNama').value.trim(),
                  email: document.getElementById('usEmail').value.trim(),
                  no_wa: document.getElementById('usWa').value.trim(),
                  asal_sekolah: document.getElementById('usSekolah').value.trim(),
                  kelas: document.getElementById('usKelas').value.trim(),
                  role: document.getElementById('usRole').value,
                  status_aktif: document.getElementById('usStatus').value,
                  password: document.getElementById('usPass').value.trim(),
                  kirim_notif: document.getElementById('usKirimNotif') ? document.getElementById('usKirimNotif').checked : false
                }).then(function (r) {
                  SI.Modal.tutup();
                  if (!isEdit && r.sandi_awal) {
                    SI.Modal.buka({
                      judul: 'Akun Berhasil Dibuat',
                      html: '<p style="margin-top:0">Catat atau salin kredensial login untuk murid ini:</p>' +
                        '<div class="card" style="background:var(--bg)">' +
                          '<div><strong>Email:</strong> <span class="mono">' + esc(r.user.email) + '</span></div>' +
                          '<div style="margin-top:6px"><strong>Kata Sandi:</strong> <span class="mono" style="font-size:16px;font-weight:700;color:var(--primary)">' + esc(r.sandi_awal) + '</span></div>' +
                        '</div>',
                      footer: '<button type="button" class="btn btn-primary" id="btnSalinAkunBaru">' + Ikon('copy', 15) + '<span>Salin Info Login</span></button>',
                      onReady: function () {
                        document.getElementById('btnSalinAkunBaru').addEventListener('click', function () {
                          SI.salinTeks('Login SI-TKA\nEmail: ' + r.user.email + '\nKata Sandi: ' + r.sandi_awal, 'Info Login');
                        });
                      }
                    });
                  } else {
                    SI.Toast.ok('Data akun berhasil diperbarui.');
                  }
                  SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        function bukaModalResetSandi(u) {
          SI.Modal.buka({
            judul: 'Reset Kata Sandi & Pulihkan Akun',
            html:
              '<p style="margin-top:0;color:var(--muted)">Gunakan fitur ini jika murid lupa sandi, gagal masuk lewat Google, atau akunnya bermasalah. Akun otomatis diaktifkan kembali dan seluruh sesi lama dicabut.</p>' +
              '<div class="card" style="background:var(--bg);margin-bottom:14px">' +
                '<strong>' + esc(u.nama_lengkap) + '</strong> <span class="badge badge-neutral">' + esc(u.auth_provider) + '</span>' +
                '<div class="mono" style="font-size:12.5px;color:var(--muted);margin-top:2px">' + esc(u.email) + '</div>' +
              '</div>' +
              '<form id="formResetPass">' +
                '<div class="field"><label>Kata Sandi Baru (kosongkan untuk acak otomatis yang aman)</label><input class="input mono" id="rsPassBaru" placeholder="Contoh: Sitka2026! (min. 8 karakter)"></div>' +
                '<div class="field"><label><input type="checkbox" id="rsKirimNotif" checked> Kirim pemberitahuan kata sandi baru ke WA / Email murid</label></div>' +
                '<button type="submit" class="btn btn-primary btn-block">' + Ikon('rotate-ccw', 15) + '<span>Reset Sandi & Pulihkan Akun</span></button>' +
              '</form>' +
              '<div id="hasilResetSandi" style="margin-top:14px"></div>',
            onReady: function () {
              document.getElementById('formResetPass').addEventListener('submit', function (e) {
                e.preventDefault();
                SI.T('admin.userResetPass', {
                  id: u.id,
                  password: document.getElementById('rsPassBaru').value.trim(),
                  kirim_notif: document.getElementById('rsKirimNotif').checked
                }).then(function (r) {
                  SI.Toast.ok('Kata sandi direset & akun dipulihkan.');
                  document.getElementById('hasilResetSandi').innerHTML =
                    '<div class="card" style="background:#ECFDF5;border-color:#A7F3D0">' +
                      '<strong style="color:#065F46">Akun Siap Digunakan Kembali</strong>' +
                      '<div style="margin-top:6px;font-size:13.5px">Email: <span class="mono">' + esc(r.user.email) + '</span></div>' +
                      '<div style="margin-top:4px;font-size:14px">Sandi Baru: <span class="mono" style="font-weight:700">' + esc(r.password_baru) + '</span></div>' +
                      '<button type="button" class="btn btn-primary btn-sm" id="btnCopyReset" style="margin-top:10px">' + Ikon('copy', 14) + '<span>Salin Info Login</span></button>' +
                    '</div>';
                  document.getElementById('btnCopyReset').addEventListener('click', function () {
                    SI.salinTeks('Akun SI-TKA Anda sudah dipulihkan.\nEmail: ' + r.user.email + '\nKata Sandi Baru: ' + r.password_baru, 'Kredensial Baru');
                  });
                  SI.Router.segarkanDiam();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        function parseCsvMurid(teks) {
          var baris = String(teks || '').split(/\r?\n/).map(function (b) { return b.trim(); }).filter(Boolean);
          if (!baris.length) return [];
          var sep = baris[0].indexOf(';') > -1 ? ';' : (baris[0].indexOf('\t') > -1 ? '\t' : ',');
          var startIdx = /email/i.test(baris[0]) ? 1 : 0;
          var out = [];
          for (var i = startIdx; i < baris.length; i++) {
            var kol = baris[i].split(sep).map(function (x) { return x.replace(/^"|"$/g, '').trim(); });
            if (kol.length < 2) continue;
            out.push({
              nama_lengkap: kol[0] || '',
              email: kol[1] || '',
              no_wa: kol[2] || '',
              asal_sekolah: kol[3] || 'SMP/MTs',
              kelas: kol[4] || '9',
              password: kol[5] || ''
            });
          }
          return out;
        }

        function bukaModalImporMurid() {
          SI.Modal.buka({
            judul: 'Impor Massal Akun Murid (CSV)',
            html:
              '<p style="margin-top:0;color:var(--muted)">Unggah file <code>.csv</code> atau tempel daftar dari Excel dengan urutan kolom: <strong>Nama, Email, No_WA, Asal_Sekolah, Kelas, Password_Opsional</strong>.</p>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Pilih Berkas CSV</label><input class="input" id="impCsvFile" type="file" accept=".csv,text/csv"></div>' +
                '<div class="field"><label>Kata Sandi Bawaan (jika kolom password kosong)</label><input class="input mono" id="impDefPass" value="Sitka12345"></div>' +
              '</div>' +
              '<div class="field"><label>Atau Tempel Data Baris di Sini</label><textarea class="textarea mono" id="impCsvText" placeholder="Budi Santoso,budi@smpn1.sch.id,081234567890,SMPN 1 Nusantara,9A,"></textarea></div>' +
              '<div class="field"><label><input type="checkbox" id="impTimpa"> Perbarui data (Nama/WA/Sekolah/Kelas) jika email sudah terdaftar</label></div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">' +
                '<button type="button" class="btn btn-secondary" id="btnImpDry">' + Ikon('search', 15) + '<span>Pratinjau Data</span></button>' +
                '<button type="button" class="btn btn-primary" id="btnImpRun">' + Ikon('upload', 15) + '<span>Impor Akun Sekarang</span></button>' +
              '</div>' +
              '<div id="hasilImpMurid"></div>',
            onReady: function () {
              document.getElementById('impCsvFile').addEventListener('change', function (ev) {
                var f = ev.target.files && ev.target.files[0];
                if (!f) return;
                var rd = new FileReader();
                rd.onload = function () { document.getElementById('impCsvText').value = String(rd.result || ''); };
                rd.readAsText(f);
              });
              function jalankanImpor(dryRun) {
                var items = parseCsvMurid(document.getElementById('impCsvText').value);
                if (!items.length) { SI.Toast.warn('Isi atau unggah data murid minimal 1 baris valid.'); return; }
                SI.T('admin.userImpor', {
                  items: items,
                  default_password: document.getElementById('impDefPass').value.trim() || 'Sitka12345',
                  timpa_duplikat: document.getElementById('impTimpa').checked,
                  dryRun: dryRun
                }).then(function (r) {
                  var box = document.getElementById('hasilImpMurid');
                  var ringkas = '<div class="badge badge-info" style="margin-bottom:8px">' +
                    (r.dryRun ? 'Pratinjau' : 'Impor Selesai') + ': +' + r.ditambah + ' baru, ' + r.diperbarui + ' diperbarui, ' + r.dilewati + ' dilewati</div>';
                  var tabel = (r.pratinjau && r.pratinjau.length)
                    ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>#</th><th>Nama</th><th>Email</th><th>Status</th></tr></thead><tbody>' +
                        r.pratinjau.map(function (x) {
                          return '<tr><td class="mono">' + x.baris + '</td><td>' + esc(x.nama) + '</td><td class="mono">' + esc(x.email) + '</td><td><span class="badge ' + (x.status === 'Baru' ? 'badge-ok' : 'badge-neutral') + '">' + esc(x.status) + '</span></td></tr>';
                        }).join('') + '</tbody></table></div>'
                    : '';
                  box.innerHTML = ringkas + tabel;
                  if (!r.dryRun) {
                    SI.Toast.ok('Impor selesai: ' + r.ditambah + ' akun murid ditambahkan!');
                    SI.Router.muatUlang();
                  }
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              }
              document.getElementById('btnImpDry').addEventListener('click', function () { jalankanImpor(true); });
              document.getElementById('btnImpRun').addEventListener('click', function () { jalankanImpor(false); });
            }
          });
        }

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Manajemen Akun Murid & Pengguna</h1><p>Tambah manual/massal, filter akun, reset kata sandi untuk pemulihan login, dan kelola status aktif.</p></div>' +
            '<div class="page-actions">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnTplMurid">' + Ikon('download', 15) + '<span>Template CSV</span></button>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnImporMurid">' + Ikon('upload', 15) + '<span>Impor Massal</span></button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnTambahMurid">' + Ikon('user-plus', 15) + '<span>Tambah Akun</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-kpi">' +
            '<div class="kpi-card kpi-tone-blue"><div class="kpi-ico">' + Ikon('users', 20) + '</div><div class="kpi-body"><div class="kpi-label">Total Akun</div><div class="kpi-val">' + (rk.total || res.meta.total || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-tone-teal"><div class="kpi-ico teal">' + Ikon('book-open', 20) + '</div><div class="kpi-body"><div class="kpi-label">Akun Murid</div><div class="kpi-val">' + (rk.murid || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-tone-green"><div class="kpi-ico green">' + Ikon('check', 20) + '</div><div class="kpi-body"><div class="kpi-label">Status Aktif</div><div class="kpi-val">' + (rk.aktif || 0) + '</div></div></div>' +
            '<div class="kpi-card kpi-tone-amber"><div class="kpi-ico amber">' + Ikon('lock', 20) + '</div><div class="kpi-body"><div class="kpi-label">Nonaktif</div><div class="kpi-val">' + (rk.nonaktif || 0) + '</div></div></div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariUsr" value="' + esc(q) + '" placeholder="Cari nama, email, WA, atau sekolah...">' +
            '<select class="select select-inline" id="fltUsrKelas">' +
              '<option value="">Semua Kelas</option>' +
              '<option value="7"' + (kelas === '7' ? ' selected' : '') + '>Kelas 7</option>' +
              '<option value="8"' + (kelas === '8' ? ' selected' : '') + '>Kelas 8</option>' +
              '<option value="9"' + (kelas === '9' ? ' selected' : '') + '>Kelas 9</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltUsrStatus">' +
              '<option value="">Semua Status</option>' +
              '<option value="aktif"' + (status === 'aktif' ? ' selected' : '') + '>Aktif</option>' +
              '<option value="nonaktif"' + (status === 'nonaktif' ? ' selected' : '') + '>Nonaktif</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltUsrProv">' +
              '<option value="">Semua Metode</option>' +
              '<option value="email"' + (provider === 'email' ? ' selected' : '') + '>Email & Sandi</option>' +
              '<option value="google"' + (provider === 'google' ? ' selected' : '') + '>Google Sign-In</option>' +
            '</select>' +
            '<select class="select select-inline" id="fltUsrRole">' +
              '<option value="">Semua Peran</option>' +
              '<option value="murid"' + (roleFlt === 'murid' ? ' selected' : '') + '>Murid</option>' +
              '<option value="admin"' + (roleFlt === 'admin' ? ' selected' : '') + '>Admin</option>' +
            '</select>' +
          '</div></div>' +
          '<div class="bulk-bar" id="bulkBarUsr" hidden>' +
            '<span id="bulkTxtUsr" style="font-weight:600;font-size:13.5px">0 akun dipilih</span>' +
            '<div style="display:flex;gap:8px">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnBatalUsr">Batal Pilih</button>' +
              '<button type="button" class="btn btn-danger btn-sm" id="btnHapusMassalUsr">' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button>' +
            '</div>' +
          '</div>' +
          (res.items.length
            ? '<div class="table-wrap"><table class="data-table"><thead><tr>' +
                '<th style="width:42px"><input type="checkbox" id="chkAllUsr" aria-label="Pilih semua akun"></th>' +
                '<th>Nama & Email</th><th>Sekolah / Kelas</th><th>Metode</th><th>Peran</th><th>Status</th><th>Aksi</th>' +
              '</tr></thead><tbody>' +
              res.items.map(function (u) {
                var isSelf = u.id === me.id;
                return '<tr>' +
                  '<td><input type="checkbox" data-chk-usr="' + esc(u.id) + '"' + (isSelf ? ' disabled title="Akun sendiri tidak dapat dihapus"' : '') + '></td>' +
                  '<td class="td-user-cell"><strong title="' + esc(u.nama_lengkap) + '">' + esc(u.nama_lengkap) + '</strong><div class="td-sub" style="font-size:12px;color:var(--muted)" title="' + esc(u.email) + '">' + esc(u.email) + (u.no_wa ? ' • ' + esc(u.no_wa) : '') + '</div></td>' +
                  '<td style="white-space:nowrap">' + esc(u.asal_sekolah) + ' <span class="badge badge-neutral">' + esc(u.kelas || '-') + '</span></td>' +
                  '<td><span class="badge badge-neutral">' + esc(u.auth_provider) + '</span></td>' +
                  '<td><span class="badge ' + (u.role === 'admin' ? 'badge-info' : 'badge-ok') + '">' + esc(u.role) + '</span></td>' +
                  '<td><span class="badge ' + (u.status_aktif === 'aktif' ? 'badge-ok' : 'badge-danger') + '">' + esc(u.status_aktif) + '</span></td>' +
                  '<td class="td-actions"><div class="act-row">' +
                    '<button type="button" class="btn btn-secondary btn-xs" data-edit-usr="' + esc(u.id) + '" title="Edit akun">' + Ikon('edit', 13) + '<span>Edit</span></button>' +
                    '<button type="button" class="btn btn-secondary btn-xs" data-reset-usr="' + esc(u.id) + '" title="Reset Kata Sandi & Pulihkan">' + Ikon('rotate-ccw', 13) + '<span>Reset</span></button>' +
                    '<button type="button" class="btn btn-ghost btn-xs" data-toggle-usr="' + esc(u.id) + '" data-cur="' + esc(u.status_aktif) + '" title="' + (u.status_aktif === 'aktif' ? 'Nonaktifkan akun' : 'Aktifkan akun') + '">' + (u.status_aktif === 'aktif' ? 'Nonaktif' : 'Aktifkan') + '</button>' +
                    (!isSelf ? '<button type="button" class="btn btn-danger btn-xs" data-del-usr="' + esc(u.id) + '" title="Hapus akun">' + Ikon('trash', 13) + '</button>' : '') +
                  '</div></td>' +
                '</tr>';
              }).join('') +
            '</tbody></table></div>' + SI.renderPagination(res.meta, 'usr')
            : '<div class="empty-state"><div class="empty-ico">' + Ikon('users', 24) + '</div><h3>Akun Tidak Ditemukan</h3><p>Ubah filter pencarian atau tambahkan akun murid baru.</p></div>');

        ctx.nanti(function () {
          function segarkanBulkUsr() {
            var ids = Object.keys(terpilih);
            var bar = document.getElementById('bulkBarUsr');
            if (!bar) return;
            bar.hidden = ids.length === 0;
            document.getElementById('bulkTxtUsr').textContent = ids.length + ' akun dipilih';
          }
          var chkAll = document.getElementById('chkAllUsr');
          if (chkAll) {
            chkAll.addEventListener('change', function () {
              ctx.el.querySelectorAll('[data-chk-usr]:not(:disabled)').forEach(function (c) {
                c.checked = chkAll.checked;
                var id = c.getAttribute('data-chk-usr');
                if (chkAll.checked) terpilih[id] = 1; else delete terpilih[id];
              });
              segarkanBulkUsr();
            });
          }
          ctx.el.querySelectorAll('[data-chk-usr]').forEach(function (c) {
            c.addEventListener('change', function () {
              var id = c.getAttribute('data-chk-usr');
              if (c.checked) terpilih[id] = 1; else delete terpilih[id];
              segarkanBulkUsr();
            });
          });
          document.getElementById('btnBatalUsr').addEventListener('click', function () {
            terpilih = {};
            ctx.el.querySelectorAll('[data-chk-usr], #chkAllUsr').forEach(function (c) { c.checked = false; });
            segarkanBulkUsr();
          });
          document.getElementById('btnHapusMassalUsr').addEventListener('click', function () {
            var ids = Object.keys(terpilih);
            if (!ids.length) return;
            if (!confirm('Hapus ' + ids.length + ' akun terpilih secara permanen?')) return;
            SI.T('admin.userHapus', { ids: ids }).then(function (r) {
              SI.Toast.ok(r.dihapus + ' akun berhasil dihapus.');
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });

          document.getElementById('cariUsr').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          document.getElementById('fltUsrKelas').addEventListener('change', function (e) { ctx.st.kelas = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltUsrStatus').addEventListener('change', function (e) { ctx.st.status = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltUsrProv').addEventListener('change', function (e) { ctx.st.provider = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltUsrRole').addEventListener('change', function (e) { ctx.st.role = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });

          document.getElementById('btnTplMurid').addEventListener('click', function () {
            SI.eksporCSV('Template-Impor-Murid-SITKA',
              ['nama_lengkap', 'email', 'no_wa', 'asal_sekolah', 'kelas', 'password'],
              [
                ['Raka Pratama', 'raka.9a@smpn1.sch.id', '081234567801', 'SMPN 1 Nusantara', '9A', 'Sitka12345'],
                ['Nadia Salsabila', 'nadia.9b@mtsn2.sch.id', '085678901202', 'MTsN 2 Cendekia', '9B', '']
              ]);
          });
          document.getElementById('btnTambahMurid').addEventListener('click', function () { bukaModalUser(null); });
          document.getElementById('btnImporMurid').addEventListener('click', bukaModalImporMurid);

          ctx.el.querySelectorAll('[data-edit-usr]').forEach(function (b) {
            b.addEventListener('click', function () {
              var u = res.items.find(function (x) { return x.id === b.getAttribute('data-edit-usr'); });
              if (u) bukaModalUser(u);
            });
          });
          ctx.el.querySelectorAll('[data-reset-usr]').forEach(function (b) {
            b.addEventListener('click', function () {
              var u = res.items.find(function (x) { return x.id === b.getAttribute('data-reset-usr'); });
              if (u) bukaModalResetSandi(u);
            });
          });
          ctx.el.querySelectorAll('[data-toggle-usr]').forEach(function (b) {
            b.addEventListener('click', function () {
              var next = b.getAttribute('data-cur') === 'aktif' ? 'nonaktif' : 'aktif';
              SI.T('admin.userUpdate', { id: b.getAttribute('data-toggle-usr'), status_aktif: next }).then(function () {
                SI.Toast.ok('Status akun diperbarui.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-del-usr]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = b.getAttribute('data-del-usr');
              if (!confirm('Hapus akun pengguna ini secara permanen?')) return;
              SI.T('admin.userHapus', { id: id }).then(function () {
                SI.Toast.ok('Akun berhasil dihapus.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          ikatPerPage(ctx);
        });
      });
    }
  });

  // ---------- 8. WA FONNTE & CRM KONTAK (gas-notifikasi-wa-crm) ----------
  SI.Router.daftar('admin-wa', {
    judul: 'Notifikasi WA Fonnte & CRM',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['notif.status', { page: 1 }], ['crm.list', { page: 1 }]]; },
    render: function (ctx) {
      return Promise.all([SI.Q('notif.status', { page: ctx.st.pgAnt || 1 }), SI.Q('crm.list', { page: ctx.st.pgCrm || 1 })]).then(function (res) {
        if (ctx.basi()) return;
        var st = res[0], crm = res[1];
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Notifikasi WhatsApp (Fonnte) & CRM Kontak</h1><p>Pengiriman non-blocking via antrean 1 menit, validasi nomor WA, dan broadcast ber-batch.</p></div>' +
            '<div class="page-actions">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnSyncCrm">' + Ikon('refresh-cw', 15) + '<span>Sinkron CRM</span></button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnBlastWA">' + Ikon('send', 15) + '<span>Blast WA Massal</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-kpi">' +
            '<div class="kpi-card"><div class="kpi-ico teal">' + Ikon('message-circle', 20) + '</div><div class="kpi-body"><div class="kpi-label">Fonnte Token</div><div class="kpi-val" style="font-size:15px">' + (st.fonnte_terpasang ? esc(st.fonnte_tersamar) : 'Belum Diatur') + '</div></div></div>' +
            '<div class="kpi-card"><div class="kpi-ico amber">' + Ikon('clock', 20) + '</div><div class="kpi-body"><div class="kpi-label">Antrean Menunggu</div><div class="kpi-val">' + ((st.ringkasan && st.ringkasan.antri) || 0) + '</div></div></div>' +
            '<div class="kpi-card"><div class="kpi-ico">' + Ikon('check', 20) + '</div><div class="kpi-body"><div class="kpi-label">Pesan Terkirim</div><div class="kpi-val">' + ((st.ringkasan && st.ringkasan.terkirim) || 0) + '</div></div></div>' +
            '<div class="kpi-card"><div class="kpi-ico slate">' + Ikon('users', 20) + '</div><div class="kpi-body"><div class="kpi-label">Total Kontak CRM</div><div class="kpi-val">' + (crm.meta ? crm.meta.total : 0) + '</div></div></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama Kontak</th><th>No. WhatsApp</th><th>Info Sekolah</th><th>Status WA</th><th>Opt-Out</th></tr></thead><tbody>' +
            crm.items.map(function (k) {
              return '<tr><td><strong>' + esc(k.Nama) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(k.Email) + '</div></td><td class="mono">' + esc(k.NoWA || '-') + '</td><td>' + esc(k.Info || '-') + '</td>' +
                '<td><span class="badge ' + (k.StatusWA === 'Terdaftar' ? 'badge-ok' : 'badge-neutral') + '">' + esc(k.StatusWA || 'Belum Dicek') + '</span></td>' +
                '<td><span class="badge ' + (k.OptOut === 'YA' ? 'badge-danger' : 'badge-ok') + '">' + esc(k.OptOut || 'TIDAK') + '</span></td></tr>';
            }).join('') +
          '</tbody></table></div>' + SI.renderPagination(crm.meta, 'crm');

        ctx.nanti(function () {
          document.getElementById('btnSyncCrm').addEventListener('click', function () {
            SI.T('crm.sync', {}).then(function (r) { SI.Toast.ok('CRM tersinkron: +' + r.ditambah + ' baru, ' + r.diperbarui + ' diperbarui.'); SI.Router.muatUlang(); });
          });
          document.getElementById('btnBlastWA').addEventListener('click', function () {
            SI.Modal.buka({
              judul: 'Buat Broadcast / Blast WhatsApp Ber-Batch',
              html:
                '<form id="formBlast">' +
                  '<div class="field"><label>Judul Kampanye</label><input class="input" id="blJudul" value="Pengingat Simulasi TKA" required></div>' +
                  '<div class="field"><label>Isi Pesan (variabel: {nama}, {institusi}, {link})</label><textarea class="textarea" id="blPesan" required>Halo {nama}, jangan lupa ikuti latihan persiapan TKA minggu ini di {link}. — {institusi}</textarea></div>' +
                  '<button type="submit" class="btn btn-primary">Masukkan ke Antrean Blast</button>' +
                '</form>',
              onReady: function () {
                document.getElementById('formBlast').addEventListener('submit', function (e) {
                  e.preventDefault();
                  SI.T('crm.blast', { judul: document.getElementById('blJudul').value, pesan: document.getElementById('blPesan').value })
                    .then(function (r) { SI.Toast.ok('Blast untuk ' + r.total + ' kontak masuk antrean non-blocking!'); SI.Modal.tutup(); SI.Router.muatUlang(); })
                    .catch(function (ex) { SI.Toast.err(ex.message); });
                });
              }
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.pgCrm = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 9. GAS DOC ENGINE (SERTIFIKAT / RAPOR RESMI BER-QR) ----------
  SI.Router.daftar('admin-doc', {
    judul: 'Doc Engine — Sertifikat & Rapor QR',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['de.list', { page: 1 }]]; },
    render: function (ctx) {
      return SI.Q('de.list', { page: ctx.st.page || 1 }).then(function (res) {
        if (ctx.basi()) return;
        var tpls = res.templates || [], pjbs = res.pejabat || [], doks = res.dokumen || { items: [], meta: {} };
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>GAS Doc Engine — Dokumen Resmi Ber-QR</h1><p>Terbitkan Sertifikat atau Rapor Resmi Hasil TKA ber-QR dengan verifikasi publik HMAC & persetujuan PIN 6 digit.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnTerbitDok">' + Ikon('award', 15) + '<span>Terbitkan Dokumen QR</span></button></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nomor Dokumen</th><th>Penerima</th><th>Kode Verifikasi QR</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            doks.items.map(function (d) {
              var isian = {}; try { isian = JSON.parse(d.dataIsian || '{}'); } catch (e) {}
              return '<tr><td class="mono"><strong>' + esc(d.nomor) + '</strong></td><td>' + esc(isian.NAMA_MURID || '-') + '</td>' +
                '<td class="mono" style="font-size:12.5px">' + esc(d.kodeVerifikasi) + '</td>' +
                '<td><span class="badge badge-ok">' + esc(d.status) + '</span></td>' +
                '<td><a href="#/verifikasi/' + esc(d.kodeVerifikasi) + '" class="btn btn-secondary btn-sm">Cek QR</a></td></tr>';
            }).join('') +
          '</tbody></table></div>' + SI.renderPagination(doks.meta, 'doc');

        ctx.nanti(function () {
          document.getElementById('btnTerbitDok').addEventListener('click', function () {
            SI.Modal.buka({
              judul: 'Terbitkan Sertifikat / Rapor Resmi Ber-QR',
              html:
                '<form id="formDoc">' +
                  '<div class="field"><label>Template Dokumen</label><select class="select" id="deTpl">' + tpls.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.nama) + '</option>'; }).join('') + '</select></div>' +
                  '<div class="form-row-2">' +
                    '<div class="field"><label>Nama Murid</label><input class="input" id="deMurid" required placeholder="Nama penerima"></div>' +
                    '<div class="field"><label>Asal Sekolah</label><input class="input" id="deSekolah" value="SMPN 1 Nusantara"></div>' +
                  '</div>' +
                  '<div class="form-row-2">' +
                    '<div class="field"><label>Nama Paket Simulasi</label><input class="input" id="dePaket" value="Simulasi Intensif TKA Nasional — Paket A"></div>' +
                    '<div class="field"><label>Skor & Predikat</label><input class="input" id="deSkor" value="92 — Sangat Baik"></div>' +
                  '</div>' +
                  '<div class="form-row-2">' +
                    '<div class="field"><label>Pejabat Penanda Tangan</label><select class="select" id="dePjb">' + (pjbs.length ? pjbs.map(function (p) { return '<option value="' + esc(p.id) + '">' + esc(p.nama) + ' (' + esc(p.jabatan) + ')</option>'; }).join('') : '<option value="">Bypass Admin</option>') + '</select></div>' +
                    '<div class="field"><label>PIN 6 Digit (atau centang Bypass)</label><input class="input mono" id="dePin" type="password" placeholder="123456"></div>' +
                  '</div>' +
                  '<div class="field"><label><input type="checkbox" id="deBypass"> Gunakan Bypass Superadmin (catat audit)</label><input class="input" id="deAlasan" placeholder="Alasan bypass bila dicentang..." style="margin-top:6px"></div>' +
                  '<button type="submit" class="btn btn-primary">Terbitkan Dokumen Ber-QR</button>' +
                '</form>',
              onReady: function () {
                document.getElementById('formDoc').addEventListener('submit', function (e) {
                  e.preventDefault();
                  var bypass = document.getElementById('deBypass').checked;
                  SI.T('de.terbitkan', {
                    templateId: document.getElementById('deTpl').value,
                    pejabatId: document.getElementById('dePjb').value,
                    pin: document.getElementById('dePin').value,
                    bypass: bypass, alasan_bypass: document.getElementById('deAlasan').value,
                    dataIsian: {
                      NAMA_MURID: document.getElementById('deMurid').value,
                      ASAL_SEKOLAH: document.getElementById('deSekolah').value,
                      NAMA_PAKET: document.getElementById('dePaket').value,
                      SKOR_AKHIR: document.getElementById('deSkor').value
                    }
                  }).then(function (r) { SI.Toast.ok('Dokumen resmi ' + r.nomor + ' terbit!'); SI.Modal.tutup(); SI.Router.muatUlang(); })
                    .catch(function (ex) { SI.Toast.err(ex.message); });
                });
              }
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 9B. PROFIL ADMIN, GANTI/RESET SANDI & MANAJEMEN ADMIN ----------
  SI.Router.daftar('admin-profil', {
    judul: 'Profil & Manajemen Admin',
    role: 'admin',
    muat: function () { return [['admin.users', { page: 1, perPage: 10, role: 'admin' }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      var q = ctx.st.q || '';
      var me = SI.Sesi.me || {};
      var boot = SI.Sesi.boot || {};
      var isDarurat = !!(boot.darurat || me.id === 'ADM-DARURAT' || me.auth_provider === 'darurat');

      return SI.Q('admin.users', { page: page, perPage: 10, role: 'admin', q: q }).then(function (res) {
        if (ctx.basi()) return;

        function bukaModalAdmin(adm) {
          var isEdit = !!(adm && adm.id);
          SI.Modal.buka({
            judul: isEdit ? 'Edit Data Administrator' : 'Tambah Administrator Baru',
            html:
              '<form id="formAdmUser">' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Nama Lengkap</label><input class="input" id="amNama" value="' + esc((adm && adm.nama_lengkap) || '') + '" required placeholder="Nama Administrator"></div>' +
                  '<div class="field"><label>Email Login</label><input class="input" id="amEmail" type="email" value="' + esc((adm && adm.email) || '') + '" required placeholder="admin@sekolah.sch.id"></div>' +
                '</div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>No. WhatsApp</label><input class="input" id="amWa" value="' + esc((adm && adm.no_wa) || '') + '" placeholder="08xxxxxxxxxx"></div>' +
                  '<div class="field"><label>Unit / Jabatan / Sekolah</label><input class="input" id="amUnit" value="' + esc((adm && adm.asal_sekolah) || 'Koordinator TKA') + '"></div>' +
                '</div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Status Akun</label><select class="select" id="amStatus"><option value="aktif"' + ((!adm || adm.status_aktif === 'aktif') ? ' selected' : '') + '>Aktif</option><option value="nonaktif"' + ((adm && adm.status_aktif === 'nonaktif') ? ' selected' : '') + '>Nonaktif</option></select></div>' +
                  '<div class="field"><label>' + (isEdit ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi Awal (Opsional, acak jika kosong)') + '</label><input class="input mono" id="amPass" placeholder="Min. 8 karakter"></div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary btn-block">' + (isEdit ? 'Simpan Perubahan Admin' : 'Daftarkan Admin Baru') + '</button>' +
              '</form>',
            onReady: function () {
              document.getElementById('formAdmUser').addEventListener('submit', function (e) {
                e.preventDefault();
                SI.T('admin.userSimpan', {
                  id: adm ? adm.id : undefined,
                  nama_lengkap: document.getElementById('amNama').value.trim(),
                  email: document.getElementById('amEmail').value.trim(),
                  no_wa: document.getElementById('amWa').value.trim(),
                  asal_sekolah: document.getElementById('amUnit').value.trim(),
                  kelas: '-',
                  role: 'admin',
                  status_aktif: document.getElementById('amStatus').value,
                  password: document.getElementById('amPass').value.trim()
                }).then(function (r) {
                  SI.Modal.tutup();
                  if (!isEdit && r.sandi_awal) {
                    SI.Modal.buka({
                      judul: 'Admin Baru Siap Digunakan',
                      html: '<p style="margin-top:0">Catat atau salin kredensial login Administrator berikut:</p>' +
                        '<div class="card" style="background:var(--bg)">' +
                          '<div><strong>Email:</strong> <span class="mono">' + esc(r.user.email) + '</span></div>' +
                          '<div style="margin-top:6px"><strong>Kata Sandi:</strong> <span class="mono" style="font-weight:700;color:var(--primary)">' + esc(r.sandi_awal) + '</span></div>' +
                        '</div>',
                      footer: '<button type="button" class="btn btn-primary" id="btnCopyAdmNew">' + Ikon('copy', 14) + '<span>Salin Info Login</span></button>',
                      onReady: function () {
                        document.getElementById('btnCopyAdmNew').addEventListener('click', function () {
                          SI.salinTeks('Admin SI-TKA\nEmail: ' + r.user.email + '\nKata Sandi: ' + r.sandi_awal, 'Kredensial Admin');
                        });
                      }
                    });
                  } else {
                    SI.Toast.ok('Data Administrator diperbarui.');
                  }
                  SI.Router.muatUlang();
                }).catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Profil Admin, Reset Sandi & Manajemen Administrator</h1><p>Kelola identitas Anda sendiri, ganti kata sandi, reset akses darurat, dan atur tim Administrator.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnTambahAdmin">' + Ikon('user-plus', 15) + '<span>Tambah Admin</span></button></div>' +
          '</div>' +
          '<div class="grid-2" style="margin-bottom:18px">' +
            '<form class="card" id="formProfilAdm">' +
              '<div class="card-head"><h3 class="card-title">Identitas Admin Saya</h3><span class="badge ' + (isDarurat ? 'badge-warn' : 'badge-info') + '">' + (isDarurat ? 'Mode Darurat' : esc(me.role || 'admin')) + '</span></div>' +
              (isDarurat
                ? '<div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:12.5px;color:#92400E">' +
                    '<strong>Anda sedang login menggunakan Mode Darurat (akun pemulihan sementara).</strong><br>' +
                    '• Untuk keluar dari Mode Darurat dan mengubah identitas Anda, isi nama, email pribadi, & kata sandi baru di bawah lalu klik <b>Aktifkan Akun Admin Permanen</b> (sesi langsung berpindah dalam 1 klik).<br>' +
                    '• Jika Anda sudah pernah membuat Admin di Daftar Administrator bawah, cukup klik <b>Keluar Akun</b> lalu masuk lewat halaman Masuk standar memakai email Admin tersebut.' +
                  '</div>'
                : '') +
              '<div class="field"><label>Nama Lengkap</label><input class="input" id="prNama" value="' + esc(isDarurat ? 'Administrator SI-TKA' : (me.nama_lengkap || '')) + '" required></div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Email Login</label><input class="input" id="prEmail" type="email" value="' + esc(isDarurat ? '' : (me.email || '')) + '" placeholder="admin@sekolah.sch.id" required></div>' +
                '<div class="field"><label>No. WhatsApp</label><input class="input" id="prWa" value="' + esc(me.no_wa || '') + '" placeholder="08xxxxxxxxxx"></div>' +
              '</div>' +
              '<div class="field"><label>Unit / Jabatan / Asal Sekolah</label><input class="input" id="prUnit" value="' + esc(isDarurat ? 'Koordinator TKA' : (me.asal_sekolah || '')) + '"></div>' +
              (isDarurat ? '<div class="field"><label>Kata Sandi Akun Admin Permanen (min. 8 karakter)</label><input class="input" id="prPassAktivasi" type="password" required placeholder="Minimal 8 karakter untuk login selanjutnya"></div>' : '') +
              '<button type="submit" class="btn btn-primary">' + Ikon('check', 15) + '<span>' + (isDarurat ? 'Aktifkan & Pindah ke Akun Admin Permanen' : 'Simpan Identitas Saya') + '</span></button>' +
            '</form>' +
            '<div style="display:flex;flex-direction:column;gap:14px">' +
              '<form class="card" id="formUbahSandiAdm">' +
                '<h3 class="card-title" style="margin-bottom:10px">Ganti / Reset Kata Sandi Saya</h3>' +
                '<div class="field"><label>Kata Sandi Saat Ini</label><input class="input" id="pwLama" type="password" placeholder="Masukkan sandi yang sedang dipakai" required></div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Kata Sandi Baru</label><input class="input" id="pwBaru" type="password" placeholder="Minimal 8 karakter" required></div>' +
                  '<div class="field"><label>Ulangi Sandi Baru</label><input class="input" id="pwKonf" type="password" placeholder="Harus sama persis" required></div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary">' + Ikon('key', 15) + '<span>Perbarui Kata Sandi Saya</span></button>' +
              '</form>' +
              '<div class="card">' +
                '<div class="card-head" style="margin-bottom:6px"><h3 class="card-title">Akses Darurat Sistem (darurat)</h3><button type="button" class="btn btn-secondary btn-sm" id="btnResetDarurat">' + Ikon('rotate-ccw', 14) + '<span>Reset Sandi Darurat</span></button></div>' +
                '<p style="font-size:12.5px;color:var(--muted);margin:0">Gunakan jika perlu membangkitkan ulang kata sandi akses darurat via dashboard tanpa membuka Apps Script.</p>' +
                '<div id="hasilDaruratReset" style="margin-top:10px"></div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="page-head" style="margin-bottom:12px"><div><h3 class="card-title" style="margin:0">Daftar Akun Administrator (' + (res.meta ? res.meta.total : res.items.length) + ')</h3></div>' +
              '<input class="input input-search" id="cariAdmList" value="' + esc(q) + '" placeholder="Cari nama atau email admin...">' +
            '</div>' +
            (res.items.length
              ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Administrator</th><th>Unit / No. WA</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
                  res.items.map(function (a) {
                    var isSelf = a.id === me.id;
                    return '<tr>' +
                      '<td><strong>' + esc(a.nama_lengkap) + (isSelf ? ' <span class="badge badge-info">Anda</span>' : '') + '</strong><div class="mono" style="font-size:12px;color:var(--muted)">' + esc(a.email) + '</div></td>' +
                      '<td>' + esc(a.asal_sekolah || '-') + '<div class="mono" style="font-size:12px;color:var(--muted)">' + esc(a.no_wa || '-') + '</div></td>' +
                      '<td><span class="badge ' + (a.status_aktif === 'aktif' ? 'badge-ok' : 'badge-danger') + '">' + esc(a.status_aktif) + '</span></td>' +
                      '<td class="td-actions"><div class="act-row">' +
                        '<button type="button" class="btn btn-secondary btn-xs" data-edit-adm="' + esc(a.id) + '">' + Ikon('edit', 13) + '<span>Edit</span></button>' +
                        '<button type="button" class="btn btn-secondary btn-xs" data-reset-adm="' + esc(a.id) + '">' + Ikon('rotate-ccw', 13) + '<span>Reset</span></button>' +
                        (!isSelf ? '<button type="button" class="btn btn-danger btn-xs" data-del-adm="' + esc(a.id) + '" title="Hapus admin">' + Ikon('trash', 13) + '</button>' : '') +
                      '</div></td>' +
                    '</tr>';
                  }).join('') +
                '</tbody></table></div>' + SI.renderPagination(res.meta, 'adml')
              : '<p style="margin:0;color:var(--muted)">Belum ada akun Admin di sheet Users.</p>') +
          '</div>';

        ctx.nanti(function () {
          document.getElementById('btnTambahAdmin').addEventListener('click', function () { bukaModalAdmin(null); });
          document.getElementById('cariAdmList').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));

          document.getElementById('formProfilAdm').addEventListener('submit', function (e) {
            e.preventDefault();
            var aksiProfil = isDarurat ? 'auth.aktivasiAdminPermanen' : 'auth.updateProfil';
            var payloadProfil = {
              nama_lengkap: document.getElementById('prNama').value.trim(),
              email: document.getElementById('prEmail').value.trim(),
              no_wa: document.getElementById('prWa').value.trim(),
              asal_sekolah: document.getElementById('prUnit').value.trim()
            };
            if (isDarurat) {
              var passAkt = document.getElementById('prPassAktivasi').value.trim();
              if (passAkt.length < 8) { SI.Toast.warn('Kata sandi akun admin permanen minimal 8 karakter.'); return; }
              payloadProfil.password = passAkt;
            }
            SI.T(aksiProfil, payloadProfil, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
              var d = r.data || r;
              var usr = d.user || d;
              if (d.token) SI.Sesi.simpan(d.token, usr);
              else SI.Sesi.simpan(SI.Sesi.token, usr);
              if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
              window.Shell.perbaruiMenu();
              SI.Data.hapusSemua();
              SI.Toast.ok(isDarurat ? 'Akun Admin permanen aktif! Anda telah keluar dari Mode Darurat.' : 'Identitas Admin berhasil diperbarui.');
              SI.Router.muatUlang();
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });

          document.getElementById('formUbahSandiAdm').addEventListener('submit', function (e) {
            e.preventDefault();
            var b = document.getElementById('pwBaru').value;
            var k = document.getElementById('pwKonf').value;
            if (b !== k) { SI.Toast.warn('Konfirmasi kata sandi baru tidak cocok.'); return; }
            SI.T('auth.ubahSandi', {
              password_lama: document.getElementById('pwLama').value,
              password_baru: b
            }).then(function (r) {
              if (r.token) SI.Sesi.simpanToken(r.token);
              document.getElementById('formUbahSandiAdm').reset();
              SI.Toast.ok('Kata sandi Anda berhasil diperbarui.');
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });

          document.getElementById('btnResetDarurat').addEventListener('click', function () {
            if (!confirm('Bangkitkan ulang kata sandi akses darurat sistem (username: darurat)? Sandi darurat lama tidak akan berlaku lagi.')) return;
            SI.T('admin.daruratReset', {}).then(function (r) {
              if (r.token) SI.Sesi.simpanToken(r.token);
              document.getElementById('hasilDaruratReset').innerHTML =
                '<div class="card" style="background:#ECFDF5;border-color:#A7F3D0;padding:10px">' +
                  '<div style="font-size:13px"><strong>Username:</strong> <span class="mono">' + esc(r.username) + '</span></div>' +
                  '<div style="font-size:13.5px;margin-top:4px"><strong>Sandi Baru:</strong> <span class="mono" style="font-weight:700">' + esc(r.password_baru) + '</span></div>' +
                  '<button type="button" class="btn btn-primary btn-sm" id="btnCopyDrBaru" style="margin-top:8px">' + Ikon('copy', 14) + '<span>Salin Kredensial Darurat</span></button>' +
                '</div>';
              document.getElementById('btnCopyDrBaru').addEventListener('click', function () {
                SI.salinTeks('Akses Darurat SI-TKA\nUsername: ' + r.username + '\nPassword: ' + r.password_baru, 'Kredensial Darurat');
              });
              SI.Toast.ok('Kata sandi akses darurat berhasil direset.');
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          });

          ctx.el.querySelectorAll('[data-edit-adm]').forEach(function (b) {
            b.addEventListener('click', function () {
              var a = res.items.find(function (x) { return x.id === b.getAttribute('data-edit-adm'); });
              if (a) bukaModalAdmin(a);
            });
          });
          ctx.el.querySelectorAll('[data-reset-adm]').forEach(function (b) {
            b.addEventListener('click', function () {
              var a = res.items.find(function (x) { return x.id === b.getAttribute('data-reset-adm'); });
              if (!a) return;
              var pb = prompt('Masukkan kata sandi baru untuk Admin "' + a.nama_lengkap + '" (min. 8 karakter, atau kosongkan untuk acak otomatis):', '');
              if (pb === null) return;
              SI.T('admin.userResetPass', { id: a.id, password: pb.trim(), kirim_notif: true }).then(function (r) {
                SI.Modal.buka({
                  judul: 'Kata Sandi Admin Direset',
                  html: '<div class="card" style="background:var(--bg)"><div><strong>Email:</strong> <span class="mono">' + esc(r.user.email) + '</span></div><div style="margin-top:6px"><strong>Sandi Baru:</strong> <span class="mono" style="font-weight:700;color:var(--primary)">' + esc(r.password_baru) + '</span></div></div>',
                  footer: '<button type="button" class="btn btn-primary" id="btnCpAdmRs">' + Ikon('copy', 14) + '<span>Salin Info</span></button>',
                  onReady: function () {
                    document.getElementById('btnCpAdmRs').addEventListener('click', function () {
                      SI.salinTeks('Admin SI-TKA\nEmail: ' + r.user.email + '\nSandi Baru: ' + r.password_baru, 'Sandi Admin');
                    });
                  }
                });
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-del-adm]').forEach(function (b) {
            b.addEventListener('click', function () {
              var id = b.getAttribute('data-del-adm');
              if (!confirm('Hapus akun Administrator ini secara permanen?')) return;
              SI.T('admin.userHapus', { id: id }).then(function () {
                SI.Toast.ok('Akun Administrator dihapus.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 10. PENGATURAN APLIKASI LENGKAP (UMUM, UJIAN, NOTIFIKASI, KEAMANAN & MIGRASI) ----------
  SI.Router.daftar('admin-pengaturan', {
    judul: 'Pengaturan Aplikasi',
    role: 'admin',
    muat: function () { return [['admin.rahasiaGet', {}], ['notif.status', { page: 1 }]]; },
    render: function (ctx) {
      var tab = ctx.st.tab || 'umum';
      return Promise.all([SI.Q('admin.rahasiaGet', {}), SI.Q('notif.status', { page: 1 })]).then(function (all) {
        if (ctx.basi()) return;
        var res = all[0] || {}, stNotif = all[1] || {};
        var rList = res.rahasia || [], p = res.pengaturan || {}, matriks = stNotif.matriks || {};

        var tabHtml = '';
        var logoSaatIni = String(p.APP_LOGO_URL || '');
        if (tab === 'umum') {
          var prevLogoSrc = logoSaatIni || './icons/icon-192x192.png';
          var urlInpVal = /^data:/i.test(logoSaatIni) ? '' : logoSaatIni;
          tabHtml =
            '<form class="card" id="formSetUmum">' +
              '<h3 class="card-title" style="margin-bottom:12px">Identitas Aplikasi, Logo & Akses Pendaftaran</h3>' +
              '<div class="logo-upload-box">' +
                '<div class="logo-preview-wrap"><img id="prevLogoApp" src="' + esc(prevLogoSrc) + '" alt="Pratinjau Logo Aplikasi"></div>' +
                '<div style="flex:1;min-width:220px">' +
                  '<strong style="display:block;font-size:13.5px;margin-bottom:4px">Logo Aplikasi (Sidebar, Halaman Masuk & Ikon Tab)</strong>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:6px">' +
                    '<input type="file" id="inFileLogo" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>' +
                    '<button type="button" class="btn btn-secondary btn-sm" id="btnPilihLogo">' + Ikon('upload', 14) + '<span>Unggah Logo</span></button>' +
                    '<button type="button" class="btn btn-ghost btn-sm" id="btnResetLogo">' + Ikon('rotate-ccw', 14) + '<span>Reset Default</span></button>' +
                    '<span class="field-hint" id="lblStatusLogo">' + (logoSaatIni ? (/^data:/i.test(logoSaatIni) ? 'Logo kustom terunggah' : 'Menggunakan URL kustom') : 'Logo bawaan SI-TKA') + '</span>' +
                  '</div>' +
                  '<input class="input" id="stLogoUrl" value="' + esc(urlInpVal) + '" placeholder="Atau tempel URL logo eksternal (https://.../logo.png)">' +
                '</div>' +
              '</div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Nama Institusi / Judul Aplikasi</label><input class="input" id="stNama" value="' + esc(p.NAMA_INSTITUSI || 'SI-TKA SMP/MTs') + '" required></div>' +
                '<div class="field"><label>Subjudul Aplikasi</label><input class="input" id="stSubjudul" value="' + esc(p.SUBJUDUL_APP || '') + '" placeholder="Sistem Interaktif Persiapan Tes Kemampuan Akademik"></div>' +
              '</div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>URL Frontend Publik (untuk tautan WA & Email)</label><input class="input" id="stUrl" value="' + esc(p.APP_URL || '') + '" placeholder="https://sitka.ruanghanif.web.id"></div>' +
                '<div class="field"><label>No. WhatsApp Kontak Admin</label><input class="input" id="stWaAdm" value="' + esc(p.WA_ADMIN_KONTAK || '') + '" placeholder="08xxxxxxxxxx"></div>' +
              '</div>' +
              '<div class="switch-row">' +
                '<div><strong>Izinkan Pendaftaran Murid Baru Mandiri</strong><span>Jika dimatikan, tombol daftar mandiri (Email & Google) baru ditolak server. Akun lama tetap bisa masuk.</span></div>' +
                '<select class="select select-inline" id="stRegBuka"><option value="YA"' + ((p.PENDAFTARAN_BUKA || 'YA') !== 'TIDAK' ? ' selected' : '') + '>Dibuka (YA)</option><option value="TIDAK"' + (p.PENDAFTARAN_BUKA === 'TIDAK' ? ' selected' : '') + '>Ditutup Sementara</option></select>' +
              '</div>' +
              '<div class="field"><label>Teks Informasi Pembayaran Default</label><textarea class="textarea" id="stInfoBayar">' + esc(p.INFO_PEMBAYARAN || '') + '</textarea></div>' +
              '<button type="submit" class="btn btn-primary">' + Ikon('check', 15) + '<span>Simpan Pengaturan Umum</span></button>' +
            '</form>';
        } else if (tab === 'ujian') {
          var defJedaVal = (p.JEDA_DEFAULT_MENIT !== undefined && p.JEDA_DEFAULT_MENIT !== '') ? p.JEDA_DEFAULT_MENIT : '1';
          tabHtml =
            '<form class="card" id="formSetUjian">' +
              '<h3 class="card-title" style="margin-bottom:12px">Standar Default Ujian & Simulasi TKA</h3>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Jeda Transisi Default (Menit — 1 = 60 detik)</label><input class="input" id="stJeda" type="number" step="any" min="0" max="180" value="' + esc(defJedaVal) + '"><span class="field-hint">Standar default: 1 menit (60 detik) tiap pindah section. Ketik 0 tanpa jeda, atau 0.5 = 30 detik.</span></div>' +
                '<div class="field"><label>Cakupan Jeda Default</label><select class="select" id="stCakupanJeda"><option value="antar_section"' + ((p.CAKUPAN_JEDA_DEFAULT || 'antar_section') === 'antar_section' ? ' selected' : '') + '>Antar Section / Bagian</option><option value="antar_soal"' + (p.CAKUPAN_JEDA_DEFAULT === 'antar_soal' ? ' selected' : '') + '>Setiap Pindah Soal</option><option value="keduanya"' + (p.CAKUPAN_JEDA_DEFAULT === 'keduanya' ? ' selected' : '') + '>Keduanya</option></select></div>' +
              '</div>' +
              '<div class="switch-row">' +
                '<div><strong>Acak Urutan Soal Default</strong><span>Acak nomor soal untuk paket baru agar tiap murid mendapat urutan berbeda.</span></div>' +
                '<select class="select select-inline" id="stAcakSoal"><option value="FALSE"' + ((p.ACAK_SOAL_DEFAULT || 'FALSE') !== 'TRUE' ? ' selected' : '') + '>Berurutan (FALSE)</option><option value="TRUE"' + (p.ACAK_SOAL_DEFAULT === 'TRUE' ? ' selected' : '') + '>Acak (TRUE)</option></select>' +
              '</div>' +
              '<div class="switch-row">' +
                '<div><strong>Tampilkan Pembahasan Setelah Selesai</strong><span>Izinkan murid melihat kunci dan pembahasan lengkap pada menu Riwayat & Analisis.</span></div>' +
                '<select class="select select-inline" id="stBahas"><option value="YA"' + ((p.TAMPIL_PEMBAHASAN || 'YA') !== 'TIDAK' ? ' selected' : '') + '>Tampilkan (YA)</option><option value="TIDAK"' + (p.TAMPIL_PEMBAHASAN === 'TIDAK' ? ' selected' : '') + '>Sembunyikan</option></select>' +
              '</div>' +
              '<div class="field" style="margin-top:8px"><label><input type="checkbox" id="stTerapkanSemua" checked> Sinkronkan & terapkan waktu serta cakupan jeda ini ke seluruh Paket Latihan yang sudah ada (agar langsung berubah di portal Murid)</label></div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
                '<button type="submit" class="btn btn-primary">' + Ikon('check', 15) + '<span>Simpan & Sinkronkan Jeda</span></button>' +
                '<a href="#/admin-paket" class="btn btn-secondary">' + Ikon('layers', 15) + '<span>Atur Per Paket TKA</span></a>' +
              '</div>' +
            '</form>';
        } else if (tab === 'notifikasi') {
          var evKeys = Object.keys(matriks);
          tabHtml =
            '<form class="card" id="formSetNotif">' +
              '<h3 class="card-title" style="margin-bottom:12px">Kanal Notifikasi & Matriks Kejadian Otomatis</h3>' +
              '<div class="form-row-2">' +
                '<div class="switch-row"><div><strong>WhatsApp Fonnte</strong><span>Kirim notifikasi WA otomatis via antrean</span></div><input type="checkbox" id="stWaOn"' + (stNotif.wa_aktif !== false ? ' checked' : '') + '></div>' +
                '<div class="switch-row"><div><strong>Email (MailApp)</strong><span>Kirim salinan email resmi aplikasi</span></div><input type="checkbox" id="stEmOn"' + (stNotif.email_aktif !== false ? ' checked' : '') + '></div>' +
              '</div>' +
              '<div class="table-wrap" style="margin:12px 0"><table class="data-table"><thead><tr><th>Kejadian (Event)</th><th>WA</th><th>Email</th><th>Subjek Email</th></tr></thead><tbody>' +
                evKeys.map(function (k) {
                  var m = matriks[k] || {};
                  return '<tr data-ev="' + esc(k) + '">' +
                    '<td><strong>' + esc(m.label || k) + '</strong><div class="mono" style="font-size:11px;color:var(--muted)">' + esc(k) + '</div></td>' +
                    '<td><input type="checkbox" data-ev-wa="' + esc(k) + '"' + (m.wa ? ' checked' : '') + '></td>' +
                    '<td><input type="checkbox" data-ev-em="' + esc(k) + '"' + (m.email ? ' checked' : '') + '></td>' +
                    '<td><input class="input" data-ev-sub="' + esc(k) + '" value="' + esc(m.subjek || '') + '"></td>' +
                  '</tr>';
                }).join('') +
              '</tbody></table></div>' +
              '<button type="submit" class="btn btn-primary">' + Ikon('check', 15) + '<span>Simpan Matriks Notifikasi</span></button>' +
            '</form>';
        } else {
          tabHtml =
            '<div class="grid-2">' +
              '<form class="card" id="formRahasia">' +
                '<h3 class="card-title" style="margin-bottom:12px">Rahasia & Kunci API (Script Properties)</h3>' +
                '<p style="font-size:13px;color:var(--muted);margin-top:0">Seluruh kredensial disimpan aman di Script Properties Google Apps Script (tidak pernah bocor ke browser/Sheets).</p>' +
                rList.map(function (r) {
                  return '<div class="field"><label>' + esc(r.label) + ' ' + (r.ada ? '<span class="badge badge-ok">Tersimpan: ' + esc(r.tersamar) + '</span>' : '<span class="badge badge-neutral">Kosong</span>') + '</label>' +
                    '<input class="input mono" data-rahasia="' + esc(r.kunci) + '" type="' + (r.publik ? 'text' : 'password') + '" placeholder="Kosongkan jika tidak mengubah (atau isi __HAPUS__)"></div>';
                }).join('') +
                '<button type="submit" class="btn btn-primary">' + Ikon('shield', 15) + '<span>Simpan ke Script Properties</span></button>' +
              '</form>' +
              '<div style="display:flex;flex-direction:column;gap:16px">' +
                '<div class="card">' +
                  '<h3 class="card-title" style="margin-bottom:8px">Pemeliharaan Cache & Performa</h3>' +
                  '<p style="font-size:13px;color:var(--muted);margin-top:0">Bersihkan cache server Google Apps Script atau cache browser jika Anda baru mengubah Spreadsheet secara manual.</p>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
                    '<button type="button" class="btn btn-secondary btn-sm" id="btnClrServerCache">' + Ikon('refresh-cw', 14) + '<span>Bersihkan Cache Server</span></button>' +
                    '<button type="button" class="btn btn-secondary btn-sm" id="btnClrLocalCache">' + Ikon('trash', 14) + '<span>Bersihkan Cache Browser</span></button>' +
                  '</div>' +
                '</div>' +
                '<div class="card">' +
                  '<h3 class="card-title" style="margin-bottom:10px">Migrasi & Delta-Sync Spreadsheet</h3>' +
                  '<p style="font-size:13px;color:var(--muted);margin-top:0">Impor data dari spreadsheet SI-TKA versi lama secara aman (baca-saja pada sumber, upsert berbasis header, idempoten).</p>' +
                  '<div class="field"><label>URL atau ID Spreadsheet Sumber (Lama)</label><input class="input" id="migSrc" placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
                  '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
                    '<button type="button" class="btn btn-secondary" id="btnMigDry">' + Ikon('search', 15) + '<span>Pindai (Dry-Run)</span></button>' +
                    '<button type="button" class="btn btn-primary" id="btnMigRun">' + Ikon('refresh-cw', 15) + '<span>Jalankan Delta-Sync</span></button>' +
                  '</div>' +
                  '<div id="hasilMig"></div>' +
                '</div>' +
              '</div>' +
            '</div>';
        }

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Pengaturan Aplikasi SI-TKA</h1><p>Pusat kendali penuh identitas LMS, pendaftaran, standar ujian TKA, notifikasi otomatis, keamanan API, & migrasi.</p></div></div>' +
          '<div class="tabs" style="margin-bottom:16px">' +
            '<button type="button" class="tab-btn ' + (tab === 'umum' ? 'aktif' : '') + '" data-set-tab="umum">Umum & Pendaftaran</button>' +
            '<button type="button" class="tab-btn ' + (tab === 'ujian' ? 'aktif' : '') + '" data-set-tab="ujian">Ujian TKA & Jeda</button>' +
            '<button type="button" class="tab-btn ' + (tab === 'notifikasi' ? 'aktif' : '') + '" data-set-tab="notifikasi">Notifikasi & Matriks</button>' +
            '<button type="button" class="tab-btn ' + (tab === 'keamanan' ? 'aktif' : '') + '" data-set-tab="keamanan">Keamanan, Cache & Migrasi</button>' +
          '</div>' +
          tabHtml;

        ctx.nanti(function () {
          ctx.el.querySelectorAll('[data-set-tab]').forEach(function (b) {
            b.addEventListener('click', function () {
              ctx.st.tab = b.getAttribute('data-set-tab');
              SI.Router.muatUlang();
            });
          });

          var fUmum = document.getElementById('formSetUmum');
          if (fUmum) {
            var logoDraft = logoSaatIni;
            var prevImg = document.getElementById('prevLogoApp');
            var lblLogo = document.getElementById('lblStatusLogo');
            var inFileLogo = document.getElementById('inFileLogo');
            var inUrlLogo = document.getElementById('stLogoUrl');

            document.getElementById('btnPilihLogo').addEventListener('click', function () { inFileLogo.click(); });
            inFileLogo.addEventListener('change', function (e) {
              var f = e.target.files && e.target.files[0];
              if (!f) return;
              SI.kompresGambar(f, 256, 30000, true).then(function (hasil) {
                logoDraft = hasil.base64;
                if (prevImg) prevImg.src = logoDraft;
                if (inUrlLogo) inUrlLogo.value = '';
                if (lblLogo) lblLogo.textContent = 'Siap disimpan: ' + f.name;
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
            document.getElementById('btnResetLogo').addEventListener('click', function () {
              logoDraft = '';
              if (inUrlLogo) inUrlLogo.value = '';
              if (inFileLogo) inFileLogo.value = '';
              if (prevImg) prevImg.src = './icons/icon-192x192.png';
              if (lblLogo) lblLogo.textContent = 'Akan dikembalikan ke logo bawaan SI-TKA';
            });
            inUrlLogo.addEventListener('input', function () {
              var v = inUrlLogo.value.trim();
              logoDraft = v;
              if (prevImg) prevImg.src = v || './icons/icon-192x192.png';
              if (lblLogo) lblLogo.textContent = v ? 'Menggunakan URL kustom' : 'Logo bawaan SI-TKA';
            });

            fUmum.addEventListener('submit', function (e) {
              e.preventDefault();
              var urlKetik = inUrlLogo ? inUrlLogo.value.trim() : '';
              var logoFinal = urlKetik ? urlKetik : (/^data:/i.test(logoDraft) ? logoDraft : '');
              var namaBaru = document.getElementById('stNama').value.trim();
              var subBaru = document.getElementById('stSubjudul').value.trim();
              SI.T('admin.rahasiaSimpan', {
                pengaturan: {
                  NAMA_INSTITUSI: namaBaru,
                  SUBJUDUL_APP: subBaru,
                  APP_LOGO_URL: logoFinal,
                  APP_URL: document.getElementById('stUrl').value.trim(),
                  WA_ADMIN_KONTAK: document.getElementById('stWaAdm').value.trim(),
                  PENDAFTARAN_BUKA: document.getElementById('stRegBuka').value,
                  INFO_PEMBAYARAN: document.getElementById('stInfoBayar').value.trim()
                }
              }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
                if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
                SI.terapkanBranding({ nama: namaBaru, subjudul: subBaru, logo: logoFinal });
                SI.Toast.ok('Identitas, logo & pengaturan umum disimpan.');
                SI.Data.hapusSemua();
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          }

          var fUjian = document.getElementById('formSetUjian');
          if (fUjian) {
            fUjian.addEventListener('submit', function (e) {
              e.preventDefault();
              var syncAll = document.getElementById('stTerapkanSemua') && document.getElementById('stTerapkanSemua').checked;
              SI.T('admin.rahasiaSimpan', {
                terapkan_jeda_semua: !!syncAll,
                pengaturan: {
                  JEDA_DEFAULT_MENIT: document.getElementById('stJeda').value,
                  CAKUPAN_JEDA_DEFAULT: document.getElementById('stCakupanJeda').value,
                  ACAK_SOAL_DEFAULT: document.getElementById('stAcakSoal').value,
                  TAMPIL_PEMBAHASAN: document.getElementById('stBahas').value
                }
              }, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (r) {
                if (r.sesudah && r.sesudah[0] && r.sesudah[0].ok) SI.Sesi.terapkanBoot(r.sesudah[0].data);
                SI.Data.hapusSemua();
                SI.Toast.ok(syncAll ? 'Pengaturan ujian & waktu jeda seluruh paket berhasil disinkronkan!' : 'Pengaturan standar ujian TKA disimpan.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          }

          var fNotif = document.getElementById('formSetNotif');
          if (fNotif) {
            fNotif.addEventListener('submit', function (e) {
              e.preventDefault();
              var nextMat = {};
              fNotif.querySelectorAll('[data-ev]').forEach(function (tr) {
                var k = tr.getAttribute('data-ev');
                nextMat[k] = Object.assign({}, matriks[k] || {}, {
                  wa: tr.querySelector('[data-ev-wa]').checked,
                  email: tr.querySelector('[data-ev-em]').checked,
                  subjek: tr.querySelector('[data-ev-sub]').value.trim()
                });
              });
              SI.T('notif.simpanMatriks', {
                wa_aktif: document.getElementById('stWaOn').checked,
                email_aktif: document.getElementById('stEmOn').checked,
                matriks: nextMat
              }).then(function () {
                SI.Toast.ok('Konfigurasi notifikasi & matriks tersimpan.');
                SI.Router.muatUlang();
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          }

          var fRah = document.getElementById('formRahasia');
          if (fRah) {
            fRah.addEventListener('submit', function (e) {
              e.preventDefault();
              var rahasia = {};
              document.querySelectorAll('[data-rahasia]').forEach(function (inp) {
                if (inp.value.trim()) rahasia[inp.getAttribute('data-rahasia')] = inp.value.trim();
              });
              SI.T('admin.rahasiaSimpan', { rahasia: rahasia })
                .then(function () { SI.Toast.ok('Kredensial tersimpan aman di Script Properties.'); SI.Router.muatUlang(); })
                .catch(function (ex) { SI.Toast.err(ex.message); });
            });
          }

          var bSrv = document.getElementById('btnClrServerCache');
          if (bSrv) {
            bSrv.addEventListener('click', function () {
              SI.T('admin.bersihkanCache', {}).then(function () {
                SI.Data.hapusSemua();
                SI.Toast.ok('Cache server & browser berhasil dibersihkan.');
              }).catch(function (ex) { SI.Toast.err(ex.message); });
            });
          }
          var bLoc = document.getElementById('btnClrLocalCache');
          if (bLoc) {
            bLoc.addEventListener('click', function () {
              SI.Data.hapusSemua();
              SI.Toast.ok('Cache lokal browser dibersihkan.');
              SI.Router.muatUlang();
            });
          }

          function runMig(dryRun) {
            var src = document.getElementById('migSrc').value.trim();
            SI.T('migrasi.jalankan', { source_id: src, dryRun: dryRun }).then(function (r) {
              document.getElementById('hasilMig').innerHTML =
                '<div class="badge badge-info" style="margin-bottom:8px">' + (r.dryRun ? 'Mode Pindai (Tidak Menulis)' : 'Sinkronisasi Selesai') + ' — ' + esc(r.sumber) + '</div>' +
                '<div class="table-wrap"><table class="data-table"><thead><tr><th>Sheet</th><th>Tambah</th><th>Ubah</th><th>Lewati</th></tr></thead><tbody>' +
                r.laporan.map(function (x) {
                  return '<tr><td>' + esc(x.target) + '</td><td class="mono">' + x.inserted + '</td><td class="mono">' + x.updated + '</td><td class="mono">' + x.skipped + '</td></tr>';
                }).join('') + '</tbody></table></div>';
            }).catch(function (ex) { SI.Toast.err(ex.message); });
          }
          var bDry = document.getElementById('btnMigDry');
          var bRun = document.getElementById('btnMigRun');
          if (bDry) bDry.addEventListener('click', function () { runMig(true); });
          if (bRun) bRun.addEventListener('click', function () { runMig(false); });
        });
      });
    }
  });
})();
