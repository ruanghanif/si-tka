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

      // Helper bersama: Modal Tambah / Edit Soal lengkap (PG, PGK, Benar-Salah + Toolbar Simbol Matematika & Pratinjau)
      function bukaModalFormSoal(pakets, soalEdit, defaultPaketId) {
        var s = soalEdit || {
          id: '', paket_id: defaultPaketId || (pakets[0] && pakets[0].id) || '',
          section_nama: 'Bagian 1 — Penalaran Numerasi', tipe_soal: 'PG', pertanyaan_teks: '',
          opsi_a: '', opsi_b: '', opsi_c: '', opsi_d: '', opsi_e: '',
          kunci_jawaban: 'A', tingkat_kesulitan: 'Sedang', pembahasan: ''
        };
        var tipeAwal = String(s.tipe_soal || 'PG').toUpperCase();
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
                '<div class="field"><label>Tingkat Kesulitan</label><select class="select" id="slDiff">' + ['Mudah', 'Sedang', 'Sulit'].map(function (d) { return '<option' + (s.tingkat_kesulitan === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></div>' +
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
                tipe_soal: tipe,
                pertanyaan_teks: document.getElementById('slTanya').value,
                opsi_a: opsiVals[0], opsi_b: opsiVals[1], opsi_c: opsiVals[2], opsi_d: opsiVals[3], opsi_e: opsiVals[4],
                kunci_jawaban: kunci,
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
                var tp = String(s.tipe_soal || 'PG').toUpperCase();
                var tpLabel = tp === 'PGK' ? 'PG Kompleks' : (tp === 'BS' ? 'Benar–Salah' : 'PG');
                var kunciArr = String(s.kunci_jawaban || '').toUpperCase().split(',').map(function (x) { return x.trim(); });
                var opsiRingkas = ['A', 'B', 'C', 'D', 'E'].filter(function (k) { return !!s['opsi_' + k.toLowerCase()]; }).map(function (k, idx) {
                  var isKey = tp === 'BS' ? (kunciArr[idx] === 'B') : (kunciArr.indexOf(k) > -1);
                  var tagBs = tp === 'BS' ? (' <span class="badge ' + (kunciArr[idx] === 'S' ? 'badge-danger' : 'badge-ok') + '" style="margin-left:6px">' + (kunciArr[idx] === 'S' ? 'Salah' : 'Benar') + '</span>') : '';
                  return '<div style="padding:6px 10px;border-radius:7px;font-size:13px;border:1px solid ' + (isKey ? '#99F6E4' : 'var(--border)') + ';background:' + (isKey ? '#F0FDFA' : 'var(--bg)') + '">' +
                    '<strong>' + (tp === 'BS' ? (idx + 1) : k) + '.</strong> <span class="math-body">' + SI.formatMath(s['opsi_' + k.toLowerCase()]) + '</span>' + tagBs + '</div>';
                }).join('');
                return '<div class="soal-item-card" data-soal-wrap="' + esc(s.id) + '">' +
                  '<input type="checkbox" class="soal-chk" data-chk-soal="' + esc(s.id) + '" aria-label="Pilih soal ' + s.nomor_urut + '">' +
                  '<div style="min-width:0">' +
                    '<div class="card-head" style="margin-bottom:8px;flex-wrap:wrap">' +
                      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
                        '<span class="badge badge-info">No. ' + s.nomor_urut + '</span>' +
                        '<span class="badge ' + (tp === 'PG' ? 'badge-neutral' : 'badge-premium') + '">' + tpLabel + '</span>' +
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

  // ---------- 3. PAKET UJIAN & PENGATURAN JEDA 60 MENIT (FILTER + PILIH & HAPUS MASSAL) ----------
  SI.Router.daftar('admin-paket', {
    judul: 'Paket Ujian & Jeda TKA',
    role: 'admin',
    kerangka: 'tabel',
    muat: function () { return [['paket.list', { page: 1, perPage: 10 }]]; },
    render: function (ctx) {
      var page = ctx.st.page || 1, q = ctx.st.q || '', tipe = ctx.st.tipe || '', status = ctx.st.status || '', jeda = ctx.st.jeda || '';
      return SI.Q('paket.list', { page: page, perPage: 10, q: q, tipe: tipe, status: status, jeda: jeda }).then(function (res) {
        if (ctx.basi()) return;
        var terpilih = {};

        ctx.el.innerHTML =
          '<div class="page-head"><div><h1>Paket Latihan & Pengaturan Jeda 60 Menit</h1><p>Atur akses Gratis/Premium, harga dasar, durasi ujian, jeda transisi, serta kelola paket secara massal.</p></div>' +
            '<div class="page-actions"><button type="button" class="btn btn-primary btn-sm" id="btnTambahPaket">' + Ikon('plus', 15) + '<span>Buat Paket Baru</span></button></div>' +
          '</div>' +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariPkAdm" value="' + esc(q) + '" placeholder="Cari nama paket atau mata pelajaran...">' +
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
            '<div class="table-wrap"><table class="data-table"><thead><tr><th style="width:38px"></th><th>Nama Paket</th><th>Akses</th><th>Harga</th><th>Soal</th><th>Jeda Transisi</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
              res.items.map(function (pk) {
                return '<tr><td><input type="checkbox" class="soal-chk" data-chk-pk="' + esc(pk.id) + '" aria-label="Pilih paket ' + esc(pk.nama_paket) + '"></td>' +
                  '<td class="td-trunc"><strong>' + esc(pk.nama_paket) + '</strong><div style="font-size:12px;color:var(--muted)">' + esc(pk.mata_pelajaran) + '</div></td>' +
                  '<td><span class="badge ' + (pk.tipe_akses === 'Premium' ? 'badge-premium' : 'badge-free') + '">' + esc(pk.tipe_akses) + '</span></td>' +
                  '<td class="mono">' + (pk.tipe_akses === 'Premium' ? SI.formatRupiah(pk.harga_dasar) : 'Gratis') + '</td>' +
                  '<td class="mono">' + (pk.jumlah_soal || 0) + '</td>' +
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
          pk = pk || { nama_paket: '', mata_pelajaran: 'Simulasi TKA Lengkap', deskripsi: '', tipe_akses: 'Premium', harga_dasar: 50000, durasi_total_menit: 120, jeda_transisi_menit: 60, cakupan_jeda: 'antar_section', status: 'aktif' };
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
                  deskripsi: document.getElementById('pkDesk').value, tipe_akses: document.getElementById('pkTipe').value,
                  harga_dasar: Number(document.getElementById('pkHarga').value), durasi_total_menit: Number(document.getElementById('pkDurasi').value),
                  jeda_transisi_menit: Number(document.getElementById('pkJeda').value), cakupan_jeda: document.getElementById('pkCakupan').value,
                  status: document.getElementById('pkStatus').value
                }).then(function () { SI.Toast.ok('Paket latihan disimpan.'); SI.Modal.tutup(); SI.Router.muatUlang(); })
                  .catch(function (ex) { SI.Toast.err(ex.message); });
              });
            }
          });
        }

        ctx.nanti(function () {
          document.getElementById('btnTambahPaket').addEventListener('click', function () { bukaFormPaket(); });
          document.getElementById('cariPkAdm').addEventListener('input', SI.debounce(function (e) { ctx.st.q = e.target.value; ctx.st.page = 1; SI.Router.muatUlang(); }, 300));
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
      var page = ctx.st.page || 1, status = ctx.st.status || '', q = ctx.st.q || '';

      return Promise.all([
        SI.Q('bayar.listAdmin', { page: page, perPage: 10, status: status, q: q }),
        SI.Q('bayar.metodeGet', {}),
        SI.Q('admin.users', { page: 1, perPage: 100, role: 'murid' }),
        SI.Q('paket.list', { page: 1, perPage: 50, tipe: 'Premium' })
      ]).then(function (all) {
        if (ctx.basi()) return;
        var res = all[0], metode = all[1] || { ewallet: [], bank: [] }, muridList = all[2].items || [], paketPrem = all[3].items || [];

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

        // TAB 1: TRANSAKSI & KODE AKSES (CRUD + SPLIT REVIEW + BULK DELETE)
        var selId = ctx.st.selId || (res.items[0] && res.items[0].id) || '';
        var sel = res.items.find(function (x) { return x.id === selId; }) || res.items[0] || null;
        var terpilihTrx = {};

        ctx.el.innerHTML =
          headerHtml +
          '<div class="toolbar"><div class="toolbar-group">' +
            '<input class="input input-search" id="cariTrx" value="' + esc(q) + '" placeholder="Cari murid, paket, atau kode akses...">' +
            '<select class="select select-inline" id="fltStTrx">' +
              '<option value="">Semua Status</option>' +
              ['Menunggu_Bayar', 'Menunggu_Verifikasi', 'Kode_Diterbitkan', 'Terbuka', 'Ditolak'].map(function (st) {
                return '<option value="' + st + '"' + (status === st ? ' selected' : '') + '>' + st.replace(/_/g, ' ') + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
            '<div style="display:flex;align-items:center;gap:8px"><button type="button" class="btn btn-danger-outline btn-sm" id="btnHapusTrxMassal" disabled>' + Ikon('trash', 14) + '<span>Hapus Terpilih</span></button></div>' +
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

          function updateBulkTrx() {
            var ids = Object.keys(terpilihTrx).filter(function (k) { return terpilihTrx[k]; });
            var btn = document.getElementById('btnHapusTrxMassal');
            if (btn) { btn.disabled = !ids.length; btn.innerHTML = Ikon('trash', 14) + '<span>Hapus Terpilih (' + ids.length + ')</span>'; }
          }
          var chkAllT = document.getElementById('chkAllTrx');
          if (chkAllT) chkAllT.addEventListener('change', function () {
            ctx.el.querySelectorAll('[data-chk-trx]').forEach(function (c) { c.checked = chkAllT.checked; terpilihTrx[c.getAttribute('data-chk-trx')] = chkAllT.checked; });
            updateBulkTrx();
          });
          ctx.el.querySelectorAll('[data-chk-trx]').forEach(function (c) {
            c.addEventListener('change', function () { terpilihTrx[c.getAttribute('data-chk-trx')] = c.checked; updateBulkTrx(); });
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
