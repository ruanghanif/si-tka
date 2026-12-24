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

  // ---------- 2. BANK SOAL (CARD RINGKAS & ELEGAN) & IMPOR WORD / GOOGLE DOCS ----------
  SI.Router.daftar('admin-soal', {
    judul: 'Bank Soal & Impor Word/Docs',
    role: 'admin',
    muat: function () { return [['soal.ringkasan', { page: 1, perPage: 9 }], ['paket.list', { page: 1, perPage: 50 }]]; },
    render: function (ctx) {
      var paketsPromise = SI.Q('paket.list', { page: 1, perPage: 50 });

      // Helper bersama: Modal Tambah / Edit Soal lengkap dengan Toolbar Simbol Matematika & Pratinjau Rumus
      function bukaModalFormSoal(pakets, soalEdit, defaultPaketId) {
        var s = soalEdit || {
          id: '', paket_id: defaultPaketId || (pakets[0] && pakets[0].id) || '',
          section_nama: 'Bagian 1 — Penalaran Numerasi', pertanyaan_teks: '',
          opsi_a: '', opsi_b: '', opsi_c: '', opsi_d: '', opsi_e: '',
          kunci_jawaban: 'A', tingkat_kesulitan: 'Sedang', pembahasan: ''
        };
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
          judul: s.id ? 'Edit Butir Soal #' + (s.nomor_urut || '') : 'Tambah Butir Soal Baru',
          besar: true,
          html:
            '<form id="formSoal">' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Paket Tujuan</label><select class="select" id="slPaket">' +
                  pakets.map(function (pk) { return '<option value="' + esc(pk.id) + '"' + (s.paket_id === pk.id ? ' selected' : '') + '>' + esc(pk.nama_paket) + '</option>'; }).join('') +
                '</select></div>' +
                '<div class="field"><label>Nama Section / Bagian</label><input class="input" id="slSec" value="' + esc(s.section_nama) + '"></div>' +
              '</div>' +
              '<div class="field"><label>Sisip Simbol & Rumus Matematika Cepat (klik untuk menyisipkan ke kolom aktif)</label>' +
                '<div class="math-toolbar" id="mathToolbar">' +
                  simbolList.map(function (it) { return '<button type="button" class="math-sym-btn" data-sym="' + esc(it.val) + '">' + esc(it.lbl) + '</button>'; }).join('') +
                '</div>' +
                '<label for="slTanya">Pertanyaan (mendukung simbol Unicode & LaTeX seperti <code>$\\frac{3}{4}$</code>, <code>$\\sqrt{16}$</code>, <code>x^2</code>)</label>' +
                '<textarea class="textarea" id="slTanya" required placeholder="Tulis naskah soal...">' + esc(s.pertanyaan_teks) + '</textarea>' +
                '<div class="math-preview-box math-body" id="slPrevBox"><strong>Pratinjau Rumus:</strong> <span id="slPrevTxt">' + SI.formatMath(s.pertanyaan_teks || 'Pratinjau soal & simbol matematika tampil otomatis di sini...') + '</span></div>' +
              '</div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Opsi A</label><input class="input" id="slA" value="' + esc(s.opsi_a) + '" required></div>' +
                '<div class="field"><label>Opsi B</label><input class="input" id="slB" value="' + esc(s.opsi_b) + '" required></div>' +
                '<div class="field"><label>Opsi C</label><input class="input" id="slC" value="' + esc(s.opsi_c) + '" required></div>' +
                '<div class="field"><label>Opsi D</label><input class="input" id="slD" value="' + esc(s.opsi_d) + '" required></div>' +
              '</div>' +
              '<div class="form-row-2">' +
                '<div class="field"><label>Opsi E (Opsional)</label><input class="input" id="slE" value="' + esc(s.opsi_e || '') + '" placeholder="Kosongkan jika 4 opsi (A-D)"></div>' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Kunci</label><select class="select" id="slKunci">' + ['A', 'B', 'C', 'D', 'E'].map(function (k) { return '<option' + (s.kunci_jawaban === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
                  '<div class="field"><label>Kesulitan</label><select class="select" id="slDiff">' + ['Mudah', 'Sedang', 'Sulit'].map(function (d) { return '<option' + (s.tingkat_kesulitan === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div>' +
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
              SI.T('soal.simpan', {
                id: s.id || '',
                paket_id: document.getElementById('slPaket').value,
                section_nama: document.getElementById('slSec').value,
                pertanyaan_teks: document.getElementById('slTanya').value,
                opsi_a: document.getElementById('slA').value,
                opsi_b: document.getElementById('slB').value,
                opsi_c: document.getElementById('slC').value,
                opsi_d: document.getElementById('slD').value,
                opsi_e: document.getElementById('slE').value,
                kunci_jawaban: document.getElementById('slKunci').value,
                tingkat_kesulitan: document.getElementById('slDiff').value,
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

      // Helper bersama: Modal Impor Template Word (.docx) / Google Docs
      function bukaModalImporDocs(pakets, defaultPaketId) {
        var contohTpl = '[SECTION] Bagian 1 — Penalaran Numerasi\n[SOAL] Hasil dari $\\frac{3}{4} + \\frac{1}{2} \\times \\sqrt{16}$ adalah...\n[A] $\\frac{7}{4}$\n[B] $\\frac{11}{4}$\n[C] $\\frac{13}{4}$\n[D] $\\frac{15}{4}$\n[KUNCI] B\n[PEMBAHASAN] $\\sqrt{16} = 4$, lalu $\\frac{1}{2} \\times 4 = 2$, sehingga $\\frac{3}{4} + 2 = \\frac{11}{4}$.\n[TINGKAT] Sedang\n';
        SI.Modal.buka({
          judul: 'Impor Soal Massal dari Template Word (.docx) / Google Docs',
          besar: true,
          html:
            '<div class="card" style="background:var(--primary-soft);border-color:#BFDBFE;margin-bottom:14px;padding:14px">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
                '<div><strong>Langkah 1: Gunakan Format Template Standar</strong><div style="font-size:12.5px;color:var(--muted)">Tag wajib: <code>[SECTION]</code> <code>[SOAL]</code> <code>[A]-[E]</code> <code>[KUNCI]</code> <code>[PEMBAHASAN]</code>. Mendukung simbol matematika (Unicode, Equation Docs, & LaTeX) serta ekstraksi gambar otomatis ke Drive.</div></div>' +
                '<button type="button" class="btn btn-secondary btn-sm" id="btnUnduhTplWord">' + Ikon('download', 14) + '<span>Unduh Template (.doc)</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="field"><label>Paket Tujuan Impor</label><select class="select" id="impPaket">' +
              pakets.map(function (pk) { return '<option value="' + esc(pk.id) + '"' + (defaultPaketId === pk.id ? ' selected' : '') + '>' + esc(pk.nama_paket) + '</option>'; }).join('') +
            '</select></div>' +
            '<div class="grid-2" style="margin-bottom:12px">' +
              '<div class="field"><label>Opsi A: Unggah File Word (.docx)</label><input type="file" class="input" id="impFileDocx" accept=".docx"></div>' +
              '<div class="field"><label>Opsi B: Tempel URL / ID Google Docs</label><input class="input" id="impDocsUrl" placeholder="https://docs.google.com/document/d/.../edit"></div>' +
            '</div>' +
            '<div class="field"><label>Opsi C: Atau Tempel Teks Template Langsung (Pratinjau Cepat)</label><textarea class="textarea mono" id="impTeks" style="font-size:12.5px">' + esc(contohTpl) + '</textarea></div>' +
            '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
              '<button type="button" class="btn btn-secondary" id="btnPratinjauImpor">' + Ikon('eye', 15) + '<span>Pindai & Pratinjau Soal</span></button>' +
              '<button type="button" class="btn btn-primary" id="btnSimpanImpor">' + Ikon('check', 15) + '<span>Simpan Semua ke Bank Soal</span></button>' +
            '</div>' +
            '<div id="hasilPratinjau"></div>',
          onReady: function () {
            document.getElementById('btnUnduhTplWord').addEventListener('click', function () {
              var htmlDoc = '<html><meta charset="utf-8"><body><pre style="font-family:Calibri,sans-serif;font-size:11pt">' + contohTpl + '</pre></body></html>';
              var blob = new Blob([htmlDoc], { type: 'application/msword' });
              var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Template-Impor-Soal-SI-TKA.doc';
              document.body.appendChild(a); a.click(); a.remove();
              SI.Toast.ok('Template Word berhasil diunduh.');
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
        return Promise.all([
          SI.Q('soal.list', { page: pgDet, perPage: 10, paket_id: pidAktif, q: qDet, tingkat_kesulitan: diffDet }),
          paketsPromise
        ]).then(function (res) {
          if (ctx.basi()) return;
          var soals = res[0], pakets = res[1].items || [];
          var pkObj = pakets.find(function (x) { return x.id === pidAktif; }) || { id: pidAktif, nama_paket: pidAktif, mata_pelajaran: '' };
          var terpilih = {};

          ctx.el.innerHTML =
            '<div class="page-head">' +
              '<div>' +
                '<div style="margin-bottom:6px"><button type="button" class="btn btn-secondary btn-sm" id="btnKembaliBank">' + Ikon('arrow-left', 15) + '<span>Kembali ke Daftar Card Bank Soal</span></button></div>' +
                '<h1>' + esc(pkObj.nama_paket) + '</h1>' +
                '<p>' + esc(pkObj.mata_pelajaran) + ' • Total <strong>' + (soals.meta ? soals.meta.total : 0) + '</strong> butir soal</p>' +
              '</div>' +
              '<div class="page-actions">' +
                '<button type="button" class="btn btn-secondary btn-sm" id="btnTambahSoalDet">' + Ikon('plus', 15) + '<span>Tambah Soal</span></button>' +
                '<button type="button" class="btn btn-primary btn-sm" id="btnImporDocsDet">' + Ikon('upload', 15) + '<span>Impor Word/Docs</span></button>' +
                '<button type="button" class="btn btn-danger-outline btn-sm" id="btnHapusSemua"' + (!(soals.meta && soals.meta.total) ? ' disabled' : '') + '>' + Ikon('trash', 15) + '<span>Hapus Semua Soal</span></button>' +
              '</div>' +
            '</div>' +
            '<div class="toolbar"><div class="toolbar-group">' +
              '<input class="input input-search" id="cariSoalDet" value="' + esc(qDet) + '" placeholder="Cari soal atau bagian dalam paket ini...">' +
              '<select class="select select-inline" id="fltDiffDet">' +
                '<option value="">Semua Kesulitan</option>' +
                ['Mudah', 'Sedang', 'Sulit'].map(function (d) { return '<option value="' + d + '"' + (diffDet === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') +
              '</select>' +
            '</div></div>' +
            (soals.items.length ? (
              '<div class="bulk-bar">' +
                '<label style="display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;cursor:pointer">' +
                  '<input type="checkbox" class="soal-chk" id="chkPilihSemua" style="margin:0"> <span>Pilih semua di halaman ini (' + soals.items.length + ')</span>' +
                '</label>' +
                '<div style="display:flex;align-items:center;gap:8px">' +
                  '<span class="badge badge-info" id="lblTerpilih">0 dipilih</span>' +
                  '<button type="button" class="btn btn-danger btn-sm" id="btnHapusTerpilih" disabled>' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button>' +
                '</div>' +
              '</div>' +
              soals.items.map(function (s) {
                var opsiRingkas = ['A', 'B', 'C', 'D', 'E'].filter(function (k) { return !!s['opsi_' + k.toLowerCase()]; }).map(function (k) {
                  var isKey = String(s.kunci_jawaban).toUpperCase() === k;
                  return '<div style="padding:6px 10px;border-radius:7px;font-size:13px;border:1px solid ' + (isKey ? '#99F6E4' : 'var(--border)') + ';background:' + (isKey ? '#F0FDFA' : 'var(--bg)') + '">' +
                    '<strong>' + k + '.</strong> <span class="math-body">' + SI.formatMath(s['opsi_' + k.toLowerCase()]) + '</span></div>';
                }).join('');
                return '<div class="soal-item-card" data-soal-wrap="' + esc(s.id) + '">' +
                  '<input type="checkbox" class="soal-chk" data-chk-soal="' + esc(s.id) + '" aria-label="Pilih soal ' + s.nomor_urut + '">' +
                  '<div style="min-width:0">' +
                    '<div class="card-head" style="margin-bottom:8px;flex-wrap:wrap">' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                        '<span class="badge badge-info">No. ' + s.nomor_urut + '</span>' +
                        '<span class="badge badge-neutral">' + esc(s.section_nama) + '</span>' +
                        '<span class="badge badge-warn">' + esc(s.tingkat_kesulitan || 'Sedang') + '</span>' +
                        '<span class="badge badge-ok">Kunci: ' + esc(s.kunci_jawaban) + '</span>' +
                      '</div>' +
                      '<div style="display:flex;gap:6px">' +
                        '<button type="button" class="btn btn-secondary btn-sm" data-edit-soal="' + esc(s.id) + '">' + Ikon('edit', 14) + '<span>Edit</span></button>' +
                        '<button type="button" class="btn btn-danger-outline btn-sm" data-hapus-soal="' + esc(s.id) + '">' + Ikon('trash', 14) + '<span>Hapus</span></button>' +
                      '</div>' +
                    '</div>' +
                    '<div class="math-body" style="font-size:15px;line-height:1.65;margin-bottom:10px;white-space:pre-line">' + SI.formatMath(s.pertanyaan_teks) + '</div>' +
                    '<div class="form-row-2" style="gap:8px;margin-bottom:10px">' + opsiRingkas + '</div>' +
                    (s.pembahasan ? '<div class="math-body" style="font-size:13px;color:var(--muted);background:var(--bg);padding:8px 10px;border-radius:7px"><strong>Pembahasan:</strong> ' + SI.formatMath(s.pembahasan) + '</div>' : '') +
                  '</div>' +
                '</div>';
              }).join('') + SI.renderPagination(soals.meta, 'soaldet')
            ) : '<div class="empty-state"><div class="empty-ico">' + Ikon('file-text', 24) + '</div><h3>Belum Ada Soal di Paket Ini</h3><p>Tambahkan soal satuan atau impor massal dari Word/Google Docs.</p></div>');

          ctx.nanti(function () {
            document.getElementById('btnKembaliBank').addEventListener('click', function () {
              ctx.st.paketAktif = ''; ctx.st.pgDet = 1; ctx.st.qDet = ''; ctx.st.diffDet = '';
              SI.Router.muatUlang();
            });
            document.getElementById('btnTambahSoalDet').addEventListener('click', function () { bukaModalFormSoal(pakets, null, pidAktif); });
            document.getElementById('btnImporDocsDet').addEventListener('click', function () { bukaModalImporDocs(pakets, pidAktif); });
            document.getElementById('cariSoalDet').addEventListener('input', SI.debounce(function (e) { ctx.st.qDet = e.target.value; ctx.st.pgDet = 1; SI.Router.muatUlang(); }, 300));
            document.getElementById('fltDiffDet').addEventListener('change', function (e) { ctx.st.diffDet = e.target.value; ctx.st.pgDet = 1; SI.Router.muatUlang(); });
            ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.pgDet = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });

            function perbaruiBulk() {
              var ids = Object.keys(terpilih).filter(function (k) { return terpilih[k]; });
              var lbl = document.getElementById('lblTerpilih'), btn = document.getElementById('btnHapusTerpilih');
              if (lbl) lbl.textContent = ids.length + ' dipilih';
              if (btn) { btn.disabled = !ids.length; btn.innerHTML = Ikon('trash', 14) + '<span>Hapus Terpilih (' + ids.length + ')</span>'; }
            }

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
      var page = ctx.st.page || 1, q = ctx.st.q || '', tipe = ctx.st.tipe || '', diff = ctx.st.diff || '';
      return Promise.all([
        SI.Q('soal.ringkasan', { page: page, perPage: 9, q: q, tipe: tipe, tingkat_kesulitan: diff }),
        paketsPromise
      ]).then(function (res) {
        if (ctx.basi()) return;
        var ringkasan = res[0], pakets = res[1].items || [];

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Bank Soal & Impor Template Word / Google Docs</h1><p>Pilih kartu paket bank soal di bawah untuk melihat, mengedit, atau menghapus soal secara satuan maupun massal.</p></div>' +
            '<div class="page-actions">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="btnTambahSoal">' + Ikon('plus', 15) + '<span>Tambah Satuan</span></button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="btnImporDocs">' + Ikon('upload', 15) + '<span>Impor Template Word / Docs</span></button>' +
            '</div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariBank" value="' + esc(q) + '" placeholder="Filter nama paket, mapel, atau isi soal...">' +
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
                return '<article class="bank-card anim-card anim-d' + ((idx % 4) + 1) + (isPrem ? ' premium' : '') + '" data-buka-bank="' + esc(c.paket_id) + '" tabindex="0" role="button" aria-label="Kelola bank soal ' + esc(c.nama_paket) + '">' +
                  '<div class="card-head" style="margin-bottom:0"><h3 class="card-title" title="' + esc(c.nama_paket) + '">' + esc(c.nama_paket) + '</h3>' +
                    '<span class="badge ' + (isPrem ? 'badge-premium' : 'badge-free') + '">' + esc(c.tipe_akses) + '</span></div>' +
                  '<div class="meta-chip" style="align-self:flex-start">' + Ikon('book-open', 13) + '<span>' + esc(c.mata_pelajaran) + '</span></div>' +
                  '<div class="bank-card-count">' +
                    '<div><div class="bank-card-num">' + c.jumlah_soal + '</div><div style="font-size:12px;color:var(--muted)">Butir Soal' + (q || diff ? (' (' + c.jumlah_cocok + ' cocok)') : '') + '</div></div>' +
                    '<div style="text-align:right;font-size:12px;color:var(--muted)"><div>' + c.jumlah_section + ' Bagian</div><div>Jeda ' + (c.jeda_transisi_menit || 60) + ' mnt</div></div>' +
                  '</div>' +
                  '<div class="bank-card-pills">' +
                    '<span class="meta-chip">Mudah: ' + c.mudah + '</span>' +
                    '<span class="meta-chip">Sedang: ' + c.sedang + '</span>' +
                    '<span class="meta-chip">Sulit: ' + c.sulit + '</span>' +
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
          document.getElementById('fltTipeBank').addEventListener('change', function (e) { ctx.st.tipe = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          document.getElementById('fltDiffBank').addEventListener('change', function (e) { ctx.st.diff = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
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

  // ---------- 3. PAKET UJIAN & PENGATURAN JEDA 60 MENIT ----------
  SI.Router.daftar('admin-paket', {
    judul: 'Paket Ujian & Jeda TKA',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['paket.list', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      return SI.Q('paket.list', { page: page, perPage: 10 }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Paket Latihan & Pengaturan Jeda 60 Menit</h1><p>Atur akses Gratis/Premium, harga dasar, durasi ujian, dan jeda transisi antar-bagian/soal.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnTambahPaket">' + Ikon('plus', 15) + '<span>Buat Paket Baru</span></button></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama Paket</th><th>Akses</th><th>Harga</th><th>Soal</th><th>Jeda Transisi</th><th>Aksi</th></tr></thead><tbody>' +
            res.items.map(function (pk) {
              return '<tr><td class="td-trunc"><strong>' + esc(pk.nama_paket) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(pk.mata_pelajaran) + '</div></td>' +
                '<td><span class="badge ' + (pk.tipe_akses === 'Premium' ? 'badge-premium' : 'badge-free') + '">' + esc(pk.tipe_akses) + '</span></td>' +
                '<td class="mono">' + (pk.tipe_akses === 'Premium' ? SI.formatRupiah(pk.harga_dasar) : 'Gratis') + '</td>' +
                '<td class="mono">' + (pk.jumlah_soal || 0) + '</td>' +
                '<td><span class="badge badge-info">' + (pk.jeda_transisi_menit || 60) + ' menit (' + esc(pk.cakupan_jeda || 'antar_section') + ')</span></td>' +
                '<td><button type="button" class="btn btn-secondary btn-sm" data-edit-pk="' + esc(pk.id) + '">Edit</button></td></tr>';
            }).join('') +
          '</tbody></table></div>' + SI.renderPagination(res.meta, 'admpk');

        function bukaFormPaket(pk) {
          pk = pk || { nama_paket: '', mata_pelajaran: 'Simulasi TKA Lengkap', deskripsi: '', tipe_akses: 'Premium', harga_dasar: 50000, durasi_total_menit: 120, jeda_transisi_menit: 60, cakupan_jeda: 'antar_section' };
          SI.Modal.buka({
            judul: pk.id ? 'Edit Paket Latihan' : 'Buat Paket Latihan / Simulasi TKA',
            besar: true,
            html:
              '<form id="formPaket">' +
                '<div class="form-row-2">' +
                  '<div class="field"><label>Nama Paket</label><input class="input" id="pkNama" value="' + esc(pk.nama_paket) + '" required></div>' +
                  '<div class="field"><label>Mata Pelajaran / Kategori</label><input class="input" id="pkMapel" value="' + esc(pk.mata_pelajaran) + '"></div>' +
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
                    '<div class="field" style="margin-bottom:0"><label>Jeda Transisi (Menit)</label><input class="input" id="pkJeda" type="number" value="' + (pk.jeda_transisi_menit === undefined ? 60 : pk.jeda_transisi_menit) + '"></div>' +
                  '</div>' +
                  '<div class="field" style="margin:10px 0 0"><label>Cakupan Jeda Waktu</label><select class="select" id="pkCakupan"><option value="antar_section"' + (pk.cakupan_jeda === 'antar_section' ? ' selected' : '') + '>Antar Section / Bagian</option><option value="antar_soal"' + (pk.cakupan_jeda === 'antar_soal' ? ' selected' : '') + '>Antar Soal</option><option value="keduanya"' + (pk.cakupan_jeda === 'keduanya' ? ' selected' : '') + '>Keduanya</option></select></div>' +
                '</div>' +
                '<button type="submit" class="btn btn-primary">Simpan Paket</button>' +
              '</form>',
            onReady: function () {
              document.getElementById('formPaket').addEventListener('submit', function (e) {
                e.preventDefault();
                SI.T('paket.simpan', {
                  id: pk.id || '', nama_paket: document.getElementById('pkNama').value, mata_pelajaran: document.getElementById('pkMapel').value,
                  deskripsi: document.getElementById('pkDesk').value, tipe_akses: document.getElementById('pkTipe').value,
                  harga_dasar: Number(document.getElementById('pkHarga').value), durasi_total_menit: Number(document.getElementById('pkDurasi').value),
                  jeda_transisi_menit: Number(document.getElementById('pkJeda').value), cakupan_jeda: document.getElementById('pkCakupan').value
                }).then(function () { SI.Toast.ok('Paket latihan disimpan.'); SI.Modal.tutup(); SI.Router.muatUlang(); })
                  .catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        ctx.nanti(function () {
          document.getElementById('btnTambahPaket').addEventListener('click', function () { bukaFormPaket(); });
          ctx.el.querySelectorAll('[data-edit-pk]').forEach(function (b) {
            b.addEventListener('click', function () {
              var pk = res.items.find(function (x) { return x.id === b.getAttribute('data-edit-pk'); });
              bukaFormPaket(pk);
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 4. VERIFIKASI QRIS UNIK PER ANAK (SPLIT LAYOUT 55/45) & KODE KHUSUS ----------
  SI.Router.daftar('admin-bayar', {
    judul: 'Verifikasi QRIS & Kode Khusus',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['bayar.listAdmin', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, status = ctx.st.status || '';
      return SI.Q('bayar.listAdmin', { page: page, perPage: 10, status: status }).then(function (res) {
        if (ctx.basi()) return;
        var selId = ctx.st.selId || (res.items[0] && res.items[0].id) || '';
        var sel = res.items.find(function (x) { return x.id === selId; }) || res.items[0] || null;

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Verifikasi QRIS Per Anak & Terbit Kode Khusus</h1><p>Atur QRIS khusus murid, periksa bukti bayar, lalu terbitkan Kode Khusus langsung ke notifikasi murid.</p></div></div>' +
          '<div class="tabs">' +
            '<button type="button" class="tab-btn ' + (status === '' ? 'aktif' : '') + '" data-st="">Semua</button>' +
            '<button type="button" class="tab-btn ' + (status === 'Menunggu_Verifikasi' ? 'aktif' : '') + '" data-st="Menunggu_Verifikasi">Menunggu Verifikasi</button>' +
            '<button type="button" class="tab-btn ' + (status === 'Kode_Diterbitkan' ? 'aktif' : '') + '" data-st="Kode_Diterbitkan">Kode Diterbitkan</button>' +
            '<button type="button" class="tab-btn ' + (status === 'Terbuka' ? 'aktif' : '') + '" data-st="Terbuka">Terbuka</button>' +
          '</div>' +
          '<div class="grid-split">' +
            '<div>' +
              '<div class="table-wrap"><table class="data-table"><thead><tr><th>Murid</th><th>Paket</th><th>Nominal</th><th>Status</th></tr></thead><tbody>' +
                (res.items.length ? res.items.map(function (t) {
                  var stCls = t.status_bayar === 'Terbuka' ? 'badge-ok' : (t.status_bayar === 'Kode_Diterbitkan' ? 'badge-info' : (t.status_bayar === 'Ditolak' ? 'badge-danger' : 'badge-warn'));
                  return '<tr data-sel-trx="' + esc(t.id) + '" style="cursor:pointer;' + (sel && sel.id === t.id ? 'background:var(--primary-soft)' : '') + '">' +
                    '<td><strong>' + esc(t.nama_murid) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(t.asal_sekolah) + '</div></td>' +
                    '<td class="td-trunc">' + esc(t.nama_paket) + '</td>' +
                    '<td class="mono">' + SI.formatRupiah(t.nominal_tagihan) + '</td>' +
                    '<td><span class="badge ' + stCls + '">' + esc(t.status_bayar.replace(/_/g, ' ')) + '</span></td></tr>';
                }).join('') : '<tr><td colspan="4" style="text-align:center;color:var(--muted)">Belum ada transaksi.</td></tr>') +
              '</tbody></table></div>' + SI.renderPagination(res.meta, 'trx') +
            '</div>' +
            '<div>' +
              (sel ? (
                '<div class="card">' +
                  '<div class="card-head"><h3 class="card-title">Panel Tinjauan: ' + esc(sel.nama_murid) + '</h3><span class="badge badge-info">' + esc(sel.qris_label || sel.id) + '</span></div>' +
                  '<div class="grid-2" style="margin-bottom:14px">' +
                    '<div class="qris-frame"><div style="font-size:12px;font-weight:700;margin-bottom:6px">QRIS Statis Anak Ini</div>' +
                      '<img src="' + (sel.qris_url || SI.buatQrisSvgDataUrl(sel.qris_label, sel.nominal_tagihan, sel.nama_murid)) + '" alt="QRIS Anak" style="width:140px;margin:0 auto 8px">' +
                      '<label class="btn btn-secondary btn-sm" style="cursor:pointer">Ganti Gambar QRIS<input type="file" id="upQrisAnak" accept="image/*" style="display:none"></label>' +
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
              ) : '<div class="empty-state"><p>Pilih baris transaksi di kiri untuk meninjau.</p></div>') +
            '</div>' +
          '</div>';

        ctx.nanti(function () {
          ctx.el.querySelectorAll('[data-st]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.status = b.getAttribute('data-st'); ctx.st.page = 1; SI.Router.muatUlang(); }); });
          ctx.el.querySelectorAll('[data-sel-trx]').forEach(function (tr) { tr.addEventListener('click', function () { ctx.st.selId = tr.getAttribute('data-sel-trx'); SI.Router.muatUlang(); }); });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
          if (!sel) return;
          document.getElementById('btnGenKode').addEventListener('click', function () {
            document.getElementById('inKodeTerbit').value = 'TKA-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
          });
          document.getElementById('upQrisAnak').addEventListener('change', function (e) {
            var f = e.target.files[0]; if (!f) return;
            SI.bacaFileBase64(f).then(function (r) {
              return SI.T('bayar.tetapkanQris', { transaksi_id: sel.id, qris_base64: r.base64, qris_mime: r.type });
            }).then(function () { SI.Toast.ok('QRIS unik untuk murid ini berhasil diperbarui.'); SI.Router.muatUlang(); })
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
      var page = ctx.st.page || 1, q = ctx.st.q || '';
      return SI.Q('admin.laporan', { page: page, perPage: 15, q: q }).then(function (res) {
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

  // ---------- 6. MATERI BELAJAR (ADMIN) ----------
  SI.Router.daftar('admin-materi', {
    judul: 'Kelola Materi Belajar',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['materi.list', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1;
      return SI.Q('materi.list', { page: page, perPage: 10 }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Kelola Materi Belajar TKA</h1><p>Tambahkan modul ringkasan dan materi PDF gratis untuk murid.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnNewMateri">' + Ikon('plus', 15) + '<span>Tambah Materi</span></button></div>' +
          '</div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Mapel</th><th>Judul Materi</th><th>Status</th></tr></thead><tbody>' +
            res.items.map(function (m) {
              return '<tr><td><span class="badge badge-info">' + esc(m.mata_pelajaran) + '</span></td><td><strong>' + esc(m.judul_materi) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(m.ringkasan) + '</div></td><td><span class="badge badge-ok">' + esc(m.status) + '</span></td></tr>';
            }).join('') +
          '</tbody></table></div>' + SI.renderPagination(res.meta, 'amat');

        ctx.nanti(function () {
          document.getElementById('btnNewMateri').addEventListener('click', function () {
            SI.Modal.buka({
              judul: 'Tambah Materi Belajar Baru',
              html:
                '<form id="formMat">' +
                  '<div class="field"><label>Mata Pelajaran</label><input class="input" id="mtMapel" value="Penalaran Numerasi" required></div>' +
                  '<div class="field"><label>Judul Materi</label><input class="input" id="mtJudul" required></div>' +
                  '<div class="field"><label>Ringkasan Singkat</label><input class="input" id="mtRingkas" required></div>' +
                  '<div class="field"><label>Konten Pembelajaran</label><textarea class="textarea" id="mtKonten"></textarea></div>' +
                  '<button type="submit" class="btn btn-primary">Simpan Materi</button>' +
                '</form>',
              onReady: function () {
                document.getElementById('formMat').addEventListener('submit', function (e) {
                  e.preventDefault();
                  SI.T('materi.simpan', {
                    mata_pelajaran: document.getElementById('mtMapel').value, judul_materi: document.getElementById('mtJudul').value,
                    ringkasan: document.getElementById('mtRingkas').value, konten_teks: document.getElementById('mtKonten').value
                  }).then(function () { SI.Toast.ok('Materi berhasil ditambahkan.'); SI.Modal.tutup(); SI.Router.muatUlang(); });
                });
              }
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
        });
      });
    }
  });

  // ---------- 7. AKUN MURID ----------
  SI.Router.daftar('admin-murid', {
    judul: 'Manajemen Akun Murid',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['admin.users', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, q = ctx.st.q || '';
      return SI.Q('admin.users', { page: page, perPage: 10, q: q }).then(function (res) {
        if (ctx.basi()) return;
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Manajemen Akun Pengguna</h1><p>Kelola akun murid & admin yang terdaftar melalui Email/Password maupun Google Sign-In.</p></div></div>' +
          '<div class="toolbar"><div class="toolbar-group"><input class="input input-search" id="cariUsr" value="' + esc(q) + '" placeholder="Cari nama, email, atau sekolah..."></div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>Nama & Email</th><th>Sekolah / Kelas</th><th>Metode</th><th>Peran</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
            res.items.map(function (u) {
              return '<tr><td><strong>' + esc(u.nama_lengkap) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(u.email) + '</div></td>' +
                '<td>' + esc(u.asal_sekolah) + ' (' + esc(u.kelas) + ')</td>' +
                '<td><span class="badge badge-neutral">' + esc(u.auth_provider) + '</span></td>' +
                '<td><span class="badge ' + (u.role === 'admin' ? 'badge-info' : 'badge-ok') + '">' + esc(u.role) + '</span></td>' +
                '<td><span class="badge ' + (u.status_aktif === 'aktif' ? 'badge-ok' : 'badge-danger') + '">' + esc(u.status_aktif) + '</span></td>' +
                '<td><button type="button" class="btn btn-secondary btn-sm" data-toggle-usr="' + esc(u.id) + '" data-cur="' + esc(u.status_aktif) + '">' + (u.status_aktif === 'aktif' ? 'Nonaktifkan' : 'Aktifkan') + '</button></td></tr>';
            }).join('') +
          '</tbody></table></div>' + SI.renderPagination(res.meta, 'usr');

        ctx.nanti(function () {
          document.getElementById('cariUsr').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
          ctx.el.querySelectorAll('[data-toggle-usr]').forEach(function (b) {
            b.addEventListener('click', function () {
              var next = b.getAttribute('data-cur') === 'aktif' ? 'nonaktif' : 'aktif';
              SI.T('admin.userUpdate', { id: b.getAttribute('data-toggle-usr'), status_aktif: next }).then(function () { SI.Toast.ok('Status akun diperbarui.'); SI.Router.muatUlang(); });
            });
          });
          ctx.el.querySelectorAll('[data-pg]').forEach(function (b) { b.addEventListener('click', function () { ctx.st.page = Number(b.getAttribute('data-pg')); SI.Router.muatUlang(); }); });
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

  // ---------- 10. KEAMANAN SCRIPT PROPERTIES & MIGRASI DATABASE ----------
  SI.Router.daftar('admin-pengaturan', {
    judul: 'Keamanan & Migrasi Database',
    role: 'admin',
    muat: function () { return [['admin.rahasiaGet', {}]]; },
    render: function (ctx) {
      return SI.Q('admin.rahasiaGet', {}).then(function (res) {
        if (ctx.basi()) return;
        var rList = res.rahasia || [], p = res.pengaturan || {};
        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Keamanan Script Properties & Migrasi Database</h1><p>Seluruh rahasia Kelas A disimpan terenkripsi di Script Properties (tidak pernah bocor ke Sheets/browser).</p></div></div>' +
          '<div class="grid-2">' +
            '<form class="card" id="formRahasia">' +
              '<h3 class="card-title" style="margin-bottom:12px">Rahasia & Konfigurasi Sistem</h3>' +
              '<div class="field"><label>Nama Institusi / LMS</label><input class="input" id="stNama" value="' + esc(p.NAMA_INSTITUSI || '') + '"></div>' +
              '<div class="field"><label>URL Frontend Aplikasi (untuk tautan WA/Email)</label><input class="input" id="stUrl" value="' + esc(p.APP_URL || '') + '" placeholder="https://username.github.io/si-tka"></div>' +
              rList.map(function (r) {
                return '<div class="field"><label>' + esc(r.label) + ' ' + (r.ada ? '<span class="badge badge-ok">Tersimpan: ' + esc(r.tersamar) + '</span>' : '<span class="badge badge-neutral">Kosong</span>') + '</label>' +
                  '<input class="input mono" data-rahasia="' + esc(r.kunci) + '" type="' + (r.publik ? 'text' : 'password') + '" placeholder="Kosongkan jika tidak mengubah (atau isi __HAPUS__)"></div>';
              }).join('') +
              '<button type="submit" class="btn btn-primary">' + Ikon('shield', 15) + '<span>Simpan ke Script Properties</span></button>' +
            '</form>' +
            '<div class="card">' +
              '<h3 class="card-title" style="margin-bottom:10px">Migrasi & Delta-Sync Spreadsheet</h3>' +
              '<p style="font-size:13.5px;color:var(--muted);margin-top:0">Impor data dari spreadsheet SI-TKA versi lama secara aman (baca-saja pada sumber, upsert berbasis header, idempoten).</p>' +
              '<div class="field"><label>URL atau ID Spreadsheet Sumber (Lama)</label><input class="input" id="migSrc" placeholder="https://docs.google.com/spreadsheets/d/..."></div>' +
              '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">' +
                '<button type="button" class="btn btn-secondary" id="btnMigDry">' + Ikon('search', 15) + '<span>Pindai (Dry-Run)</span></button>' +
                '<button type="button" class="btn btn-primary" id="btnMigRun">' + Ikon('refresh-cw', 15) + '<span>Jalankan Delta-Sync</span></button>' +
              '</div>' +
              '<div id="hasilMig"></div>' +
            '</div>' +
          '</div>';

        ctx.nanti(function () {
          document.getElementById('formRahasia').addEventListener('submit', function (e) {
            e.preventDefault();
            var rahasia = {};
            document.querySelectorAll('[data-rahasia]').forEach(function (inp) {
              if (inp.value.trim()) rahasia[inp.getAttribute('data-rahasia')] = inp.value.trim();
            });
            SI.T('admin.rahasiaSimpan', {
              rahasia: rahasia,
              pengaturan: { NAMA_INSTITUSI: document.getElementById('stNama').value, APP_URL: document.getElementById('stUrl').value }
            }).then(function () { SI.Toast.ok('Rahasia & pengaturan tersimpan aman.'); SI.Router.muatUlang(); })
              .catch(function (ex) { SI.Toast.err(ex.message); });
          });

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
          document.getElementById('btnMigDry').addEventListener('click', function () { runMig(true); });
          document.getElementById('btnMigRun').addEventListener('click', function () { runMig(false); });
        });
      });
    }
  });
})();
