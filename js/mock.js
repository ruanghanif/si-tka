/**
 * mock.js — Simulator backend SI-TKA di browser untuk pratinjau/demo lokal
 * (aktif otomatis bila GAS_API_URL masih placeholder).
 * Meniru kontrak REST API Turbo2 secara penuh tanpa menyimpan rahasia nyata.
 */
window.SITKA_MOCK = (function () {
  var KEY = 'sitka_mock_db_v1';

  function seed() {
    var now = new Date().toISOString();
    return {
      pengaturan: {
        NAMA_INSTITUSI: 'SI-TKA SMP/MTs',
        SUBJUDUL_APP: 'Sistem Interaktif Persiapan Tes Kemampuan Akademik',
        APP_LOGO_URL: '',
        APP_URL: location.origin + location.pathname,
        WA_ADMIN_KONTAK: '081234567890',
        INFO_PEMBAYARAN: 'Pindai QRIS unik Anda sesuai nominal tertera, lalu unggah tangkapan layar bukti transfer.',
        JEDA_DEFAULT_MENIT: '1',
        NOTIF_WA_AKTIF: 'YA',
        NOTIF_EMAIL_AKTIF: 'YA',
        PENDAFTARAN_BUKA: 'YA',
        TAMPIL_PEMBAHASAN: 'YA',
        ACAK_SOAL_DEFAULT: 'FALSE',
        CAKUPAN_JEDA_DEFAULT: 'antar_section'
      },
      metode_bayar: {
        qris_url: '',
        qris_nama: 'QRIS Resmi SI-TKA',
        ewallet: [
          { nama: 'DANA', nomor: '081234567890', atas_nama: 'Admin SI-TKA' },
          { nama: 'GoPay', nomor: '081234567890', atas_nama: 'Admin SI-TKA' }
        ],
        bank: [
          { nama: 'Bank BSI', nomor: '7123456789', atas_nama: 'Koordinator SI-TKA' }
        ],
        catatan: 'Transfer tepat sesuai nominal unik atau pindai QRIS Statis lalu unggah bukti bayar.'
      },
      rahasia: {
        FONNTE_TOKEN: '',
        GOOGLE_CLIENT_ID: '',
        DOC_VERIFY_URL: '',
        DOC_VERIFY_SECRET: ''
      },
      users: [
        { id: 'ADM-001', nama_lengkap: 'Admin SI-TKA', email: 'admin@sitka.sch.id', no_wa: '081234567890', asal_sekolah: 'Koordinator TKA', kelas: '-', auth_provider: 'email', password: 'Admin123!', role: 'admin', status_aktif: 'aktif', created_at: '2026-11-01T08:00:00Z' },
        { id: 'USR-001', nama_lengkap: 'Aisyah Putri Rahma', email: 'aisyah@smpn1.sch.id', no_wa: '081298765432', asal_sekolah: 'SMPN 1 Nusantara', kelas: '9A', auth_provider: 'email', password: 'Murid123!', role: 'murid', status_aktif: 'aktif', created_at: '2026-11-12T08:30:00Z' },
        { id: 'USR-002', nama_lengkap: 'Bagas Pratama', email: 'bagas@mtsn2.sch.id', no_wa: '085611223344', asal_sekolah: 'MTsN 2 Cendekia', kelas: '9B', auth_provider: 'google', password: '', role: 'murid', status_aktif: 'aktif', created_at: '2026-11-18T10:15:00Z' }
      ],
      kategori: [
        { id: 'KAT-NUM', nama_kategori: 'Penalaran Numerasi', kode_singkat: 'NUM', kelompok: 'Mata Pelajaran', deskripsi: 'Matematika, aljabar, geometri, perbandingan, dan analisis data TKA.', warna: '#1E3A8A', urutan: 1, status: 'aktif', updated_at: now },
        { id: 'KAT-LIT', nama_kategori: 'Literasi Membaca', kode_singkat: 'LIT', kelompok: 'Mata Pelajaran', deskripsi: 'Pemahaman bacaan teks informasi, sastra, dan inferensi logis.', warna: '#0F766E', urutan: 2, status: 'aktif', updated_at: now },
        { id: 'KAT-IPA', nama_kategori: 'Literasi Sains', kode_singkat: 'IPA', kelompok: 'Mata Pelajaran', deskripsi: 'Penalaran fisika, energi, biologi, dan eksperimen IPA SMP/MTs.', warna: '#0369A1', urutan: 3, status: 'aktif', updated_at: now },
        { id: 'KAT-SIM', nama_kategori: 'Simulasi TKA Lengkap', kode_singkat: 'SIM', kelompok: 'Program Ujian', deskripsi: 'Paket simulasi TKA gabungan multi-section ber-jeda resmi.', warna: '#B45309', urutan: 4, status: 'aktif', updated_at: now }
      ],
      materi: [
        {
          id: 'MAT-001', mata_pelajaran: 'Penalaran Numerasi', judul_materi: 'Strategi Cepat Aljabar & Perbandingan Bertingkat',
          ringkasan: 'Ringkasan rumus inti persamaan linear, rasio senilai/berbalik nilai, dan pola bilangan TKA SMP/MTs.',
          konten_teks: '1. Pahami perbedaan perbandingan senilai (a/b = c/d) dan berbalik nilai (a×b = c×d).\n2. Uji pola barisan dengan mencari selisih tingkat pertama dan kedua.\n3. Selalu periksa kembali satuan akhir yang ditanyakan pada soal cerita.',
          pdf_url: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
          pdf_external_url: 'https://drive.google.com/file/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/view',
          video_url: 'https://www.youtube.com/watch?v=M7lc1UVf-VE',
          sumber_links: [
            { judul: 'Rangkuman Rumah Belajar Kemdikbud', kategori: 'Artikel', url: 'https://belajar.kemdikbud.go.id' },
            { judul: 'Bank Soal Aljabar Tambahan', kategori: 'Latihan', url: 'https://guru.kemdikbud.go.id' }
          ],
          urutan: 1, status: 'publish', updated_at: now
        },
        {
          id: 'MAT-002', mata_pelajaran: 'Literasi Membaca', judul_materi: 'Menemukan Ide Pokok & Inferensi Teks Informasi',
          ringkasan: 'Teknik membaca cepat teks panjang TKA, membedakan fakta vs opini, serta menarik simpulan logis.',
          konten_teks: '1. Baca pertanyaan terlebih dahulu untuk mengetahui kata kunci.\n2. Perhatikan kalimat utama di awal atau akhir paragraf.\n3. Hindari pilihan jawaban yang melampaui data teks.',
          pdf_url: '', pdf_external_url: '', video_url: '',
          sumber_links: [{ judul: 'Panduan Literasi Membaca SMP', kategori: 'PDF Sumber', url: 'https://kurikulum.kemdikbud.go.id' }],
          urutan: 2, status: 'publish', updated_at: now
        },
        { id: 'MAT-003', mata_pelajaran: 'Literasi Sains', judul_materi: 'Analisis Grafik Gerak, Energi & Ekosistem', ringkasan: 'Panduan membaca tabel eksperimen IPA, grafik jarak-waktu, dan prinsip perpindahan kalor.', konten_teks: '1. Identifikasi sumbu X (variabel bebas) dan sumbu Y (variabel terikat).\n2. Luas daerah di bawah kurva v-t menyatakan jarak tempuh.\n3. Energi mekanik = Energi potensial + Energi kinetik.', pdf_url: '', pdf_external_url: '', video_url: '', sumber_links: [], urutan: 3, status: 'publish', updated_at: now },
        { id: 'MAT-004', mata_pelajaran: 'Penalaran Numerasi', judul_materi: 'Geometri Datar, Ruang & Peluang Kejadian', ringkasan: 'Pembahasan terarah konsep kesebangunan segitiga, volume bangun ruang sisi lengkung, dan peluang.', konten_teks: '1. Dua segitiga sebangun memiliki sudut bersesuaian sama besar dan sisi bersesuaian sebanding.\n2. Peluang P(A) = n(A) / n(S), selalu bernilai antara 0 hingga 1.', pdf_url: '', pdf_external_url: '', video_url: '', sumber_links: [], urutan: 4, status: 'publish', updated_at: now }
      ],
      paket: [
        {
          id: 'PKT-GRATIS01', nama_paket: 'Latihan Reguler Numerasi & Literasi #1', mata_pelajaran: 'Penalaran Numerasi',
          deskripsi: 'Paket latihan gratis berformat ujian TKA asli untuk melatih ketepatan hitung dan pemahaman bacaan.',
          tipe_akses: 'Gratis', fokus_tka: 'Mix', harga_dasar: 0, mode_ujian: 'Latihan', durasi_total_menit: 45,
          sections: [{ nama: 'Bagian 1 — Penalaran Numerasi', durasi: 25 }, { nama: 'Bagian 2 — Literasi Informasi', durasi: 20 }],
          jeda_transisi_menit: 1, cakupan_jeda: 'antar_section', acak_soal: 'FALSE', status: 'aktif'
        },
        {
          id: 'PKT-GRATIS02', nama_paket: 'Latihan Reguler Literasi Sains SMP #2', mata_pelajaran: 'Literasi Sains',
          deskripsi: 'Soal pilihan ganda penalaran IPA berbasis data eksperimen dan grafik untuk kelas 8–9 SMP/MTs.',
          tipe_akses: 'Gratis', fokus_tka: 'Literasi', harga_dasar: 0, mode_ujian: 'Latihan', durasi_total_menit: 40,
          sections: [{ nama: 'Bagian 1 — Fisika & Energi', durasi: 20 }, { nama: 'Bagian 2 — Biologi & Ekosistem', durasi: 20 }],
          jeda_transisi_menit: 1, cakupan_jeda: 'antar_section', acak_soal: 'FALSE', status: 'aktif'
        },
        {
          id: 'PKT-PREM01', nama_paket: 'Simulasi Intensif TKA Nasional — Paket A', mata_pelajaran: 'Simulasi TKA Lengkap',
          deskripsi: 'Simulasi penuh layaknya ujian TKA asli dengan 2 section intensif, penguncian jeda 1 menit (60 detik), dan analisis skor lengkap.',
          tipe_akses: 'Premium', fokus_tka: 'Mix', harga_dasar: 50000, mode_ujian: 'Simulasi_TKA', durasi_total_menit: 120,
          sections: [{ nama: 'Bagian 1 — Penalaran Matematika & Logika', durasi: 60 }, { nama: 'Bagian 2 — Literasi Sains & Bahasa', durasi: 60 }],
          jeda_transisi_menit: 1, cakupan_jeda: 'antar_section', acak_soal: 'FALSE', status: 'aktif'
        },
        {
          id: 'PKT-PREM02', nama_paket: 'Simulasi Intensif TKA Prediksi — Paket B', mata_pelajaran: 'Simulasi TKA Lengkap',
          deskripsi: 'Paket prediksi HOTS tingkat lanjut untuk pemantapan akhir menghadapi ujian TKA SMP/MTs.',
          tipe_akses: 'Premium', fokus_tka: 'Mix', harga_dasar: 65000, mode_ujian: 'Simulasi_TKA', durasi_total_menit: 120,
          sections: [{ nama: 'Bagian 1 — Numerasi HOTS', durasi: 60 }, { nama: 'Bagian 2 — Literasi Kritis', durasi: 60 }],
          jeda_transisi_menit: 1, cakupan_jeda: 'antar_section', acak_soal: 'FALSE', status: 'aktif'
        }
      ],
      soal: [
        { id: 'SOL-001', paket_id: 'PKT-GRATIS01', section_nama: 'Bagian 1 — Penalaran Numerasi', nomor_urut: 1, pertanyaan_teks: 'Sebuah perpustakaan menata 180 buku Matematika dan 120 buku IPA ke dalam beberapa rak dengan jumlah tiap jenis buku sama banyak di setiap rak. Berapa jumlah rak terbanyak yang dapat digunakan?', gambar_url: '', opsi_a: '30 rak', opsi_b: '45 rak', opsi_c: '60 rak', opsi_d: '90 rak', opsi_e: '', kunci_jawaban: 'C', pembahasan: 'FPB dari 180 dan 120 adalah 60. Jadi maksimal 60 rak (masing-masing 3 buku Matematika dan 2 buku IPA).', tingkat_kesulitan: 'Mudah', sumber_impor: 'Manual' },
        { id: 'SOL-002', paket_id: 'PKT-GRATIS01', section_nama: 'Bagian 1 — Penalaran Numerasi', nomor_urut: 2, tipe_soal: 'PG', pertanyaan_teks: 'Hasil dari $\\frac{3}{4} + \\frac{2}{5} \\times \\sqrt{25} - 2^2$ adalah...', gambar_url: '', opsi_a: '$\\frac{-5}{4}$', opsi_b: '$\\frac{-1}{4}$', opsi_c: '$\\frac{3}{4}$', opsi_d: '$\\frac{11}{4}$', opsi_e: '', kunci_jawaban: 'A', pembahasan: '$\\frac{2}{5} \\times 5 = 2$, maka $\\frac{3}{4} + 2 - 4 = -\\frac{5}{4}$.', tingkat_kesulitan: 'Sedang', sumber_impor: 'Manual' },
        { id: 'SOL-003', paket_id: 'PKT-GRATIS01', section_nama: 'Bagian 1 — Penalaran Numerasi', nomor_urut: 3, tipe_soal: 'PGK', pertanyaan_teks: 'Diketahui bilangan bulat $x$ memenuhi $-3 < x \\le 4$. Pernyataan berikut yang BENAR adalah... (Pilih lebih dari satu)', gambar_url: '', opsi_a: 'Bilangan $-2$ termasuk nilai $x$', opsi_b: 'Bilangan $-3$ termasuk nilai $x$', opsi_c: 'Bilangan $4$ termasuk nilai $x$', opsi_d: 'Banyaknya bilangan bulat $x$ adalah 7', opsi_e: '', kunci_jawaban: 'A,C,D', pembahasan: 'Himpunan nilai $x = \\{-2, -1, 0, 1, 2, 3, 4\\}$ berjumlah 7 bilangan. Jadi pernyataan A, C, dan D benar.', tingkat_kesulitan: 'Sedang', sumber_impor: 'Manual' },
        { id: 'SOL-003B', paket_id: 'PKT-GRATIS01', section_nama: 'Bagian 2 — Literasi Informasi', nomor_urut: 4, tipe_soal: 'BS', pertanyaan_teks: 'Berdasarkan sifat-sifat bangun datar segitiga dan lingkaran dengan $\\pi \\approx \\frac{22}{7}$, tentukan Benar atau Salah untuk setiap pernyataan berikut:', gambar_url: '', opsi_a: 'Jumlah besar ketiga sudut dalam segitiga selalu $180^\\circ$', opsi_b: 'Keliling lingkaran berjari-jari 7 cm adalah 22 cm', opsi_c: 'Luas segitiga dengan alas 10 cm dan tinggi 6 cm adalah 30 cm²', opsi_d: 'Segitiga sama sisi memiliki dua sudut sebesar $90^\\circ$', opsi_e: '', kunci_jawaban: 'B,S,B,S', pembahasan: 'Keliling lingkaran $2\\pi r = 2 \\times \\frac{22}{7} \\times 7 = 44$ cm (Salah), sudut segitiga sama sisi masing-masing $60^\\circ$ (Salah).', tingkat_kesulitan: 'Sedang', sumber_impor: 'Manual' },
        { id: 'SOL-004', paket_id: 'PKT-GRATIS02', section_nama: 'Bagian 1 — Fisika & Energi', nomor_urut: 1, pertanyaan_teks: 'Sebuah benda bermassa 2 kg bergerak lurus dengan kecepatan tetap 4 m/s. Besar energi kinetik benda tersebut adalah...', gambar_url: '', opsi_a: '8 Joule', opsi_b: '16 Joule', opsi_c: '24 Joule', opsi_d: '32 Joule', opsi_e: '', kunci_jawaban: 'B', pembahasan: 'Ek = 1/2 × m × v² = 1/2 × 2 × 16 = 16 Joule.', tingkat_kesulitan: 'Mudah', sumber_impor: 'Manual' },
        { id: 'SOL-005', paket_id: 'PKT-GRATIS02', section_nama: 'Bagian 2 — Biologi & Ekosistem', nomor_urut: 2, pertanyaan_teks: 'Pada rantai makanan sawah (Padi → Tikus → Ular → Elang), apabila populasi ular menurun drastis akibat perburuan, dampak langsung yang paling mungkin terjadi adalah...', gambar_url: '', opsi_a: 'Populasi padi meningkat pesat.', opsi_b: 'Populasi tikus meningkat dan produksi padi menurun.', opsi_c: 'Populasi elang meningkat drastis.', opsi_d: 'Tidak ada perubahan keseimbangan ekosistem.', opsi_e: '', kunci_jawaban: 'B', pembahasan: 'Berkurangnya predator (ular) menyebabkan populasi tikus melonjak sehingga merusak tanaman padi.', tingkat_kesulitan: 'Sedang', sumber_impor: 'Word_Docs' },
        { id: 'SOL-006', paket_id: 'PKT-PREM01', section_nama: 'Bagian 1 — Penalaran Matematika & Logika', nomor_urut: 1, pertanyaan_teks: 'Diketahui barisan bilangan 3, 7, 15, 31, 63, .... Bilangan berikutnya pada pola tersebut adalah...', gambar_url: '', opsi_a: '95', opsi_b: '119', opsi_c: '127', opsi_d: '129', opsi_e: '', kunci_jawaban: 'C', pembahasan: 'Pola suku berikutnya 2n + 1: 2(63) + 1 = 127.', tingkat_kesulitan: 'Sedang', sumber_impor: 'Word_Docs' },
        { id: 'SOL-007', paket_id: 'PKT-PREM01', section_nama: 'Bagian 2 — Literasi Sains & Bahasa', nomor_urut: 2, pertanyaan_teks: 'Sebuah balok kayu ditarik dengan gaya 25 N sejauh 6 meter searah perpindahan. Usaha yang dilakukan gaya tersebut adalah...', gambar_url: '', opsi_a: '100 Joule', opsi_b: '125 Joule', opsi_c: '150 Joule', opsi_d: '175 Joule', opsi_e: '', kunci_jawaban: 'C', pembahasan: 'W = F × s = 25 × 6 = 150 Joule.', tingkat_kesulitan: 'Sedang', sumber_impor: 'Word_Docs' },
        { id: 'SOL-008', paket_id: 'PKT-PREM02', section_nama: 'Bagian 1 — Numerasi HOTS', nomor_urut: 1, pertanyaan_teks: 'Rata-rata nilai 5 siswa adalah 82. Setelah nilai Dika dimasukkan, rata-rata menjadi 84. Berapakah nilai Dika?', gambar_url: '', opsi_a: '88', opsi_b: '90', opsi_c: '92', opsi_d: '94', opsi_e: '', kunci_jawaban: 'D', pembahasan: 'Total 5 siswa = 410. Total 6 siswa = 6 × 84 = 504. Nilai Dika = 504 − 410 = 94.', tingkat_kesulitan: 'Sulit', sumber_impor: 'Word_Docs' }
      ],
      transaksi: [
        {
          id: 'TRX-DEMO01', user_id: 'USR-001', paket_id: 'PKT-PREM01', nominal_tagihan: 50247,
          qris_label: 'QRIS-001-247', qris_url: '', bukti_url: '',
          status_bayar: 'Kode_Diterbitkan', kode_khusus: 'TKA-8492-PRO',
          catatan_admin: 'Pembayaran QRIS terverifikasi. Silakan klaim Kode Khusus Anda.',
          created_at: '2026-12-20T09:15:00Z', verified_at: '2026-12-20T09:30:00Z', unlocked_at: ''
        },
        {
          id: 'TRX-DEMO02', user_id: 'USR-002', paket_id: 'PKT-PREM02', nominal_tagihan: 65418,
          qris_label: 'QRIS-002-418', qris_url: '', bukti_url: '',
          status_bayar: 'Menunggu_Verifikasi', kode_khusus: '',
          catatan_admin: '',
          created_at: '2026-12-22T14:20:00Z', verified_at: '', unlocked_at: ''
        }
      ],
      notifikasi: [
        {
          id: 'NTF-DEMO01', user_id: 'USR-001',
          judul: 'Kode Khusus Siap: Simulasi Intensif TKA Nasional — Paket A',
          pesan: 'Pembayaran QRIS Anda telah diverifikasi Admin. Gunakan Kode Khusus TKA-8492-PRO untuk membuka gembok Simulasi Intensif.',
          tipe: 'kode_akses', kode_khusus_terkait: 'TKA-8492-PRO', paket_id_terkait: 'PKT-PREM01',
          sudah_dibaca: 'false', created_at: '2026-12-20T09:30:00Z'
        }
      ],
      riwayat: [
        {
          id: 'RIW-DEMO01', user_id: 'USR-001', paket_id: 'PKT-GRATIS01',
          waktu_mulai: '2026-12-14T15:00:00Z', waktu_selesai: '2026-12-14T15:28:00Z',
          status_pengerjaan: 'Selesai', section_aktif: 1, waktu_jeda_berakhir: '',
          skor_akhir: 66.7, jumlah_benar: 2, jumlah_salah: 1, jumlah_kosong: 0,
          jawaban: { 'SOL-001': 'C', 'SOL-002': 'B', 'SOL-003': 'A' }, ragu: {},
          analisis: [{ section: 'Bagian 1 — Penalaran Numerasi', total: 2, benar: 2, persen: 100 }, { section: 'Bagian 2 — Literasi Informasi', total: 1, benar: 0, persen: 0 }]
        },
        {
          id: 'RIW-DEMO02', user_id: 'USR-001', paket_id: 'PKT-GRATIS02',
          waktu_mulai: '2026-12-19T16:10:00Z', waktu_selesai: '2026-12-19T16:34:00Z',
          status_pengerjaan: 'Selesai', section_aktif: 1, waktu_jeda_berakhir: '',
          skor_akhir: 100, jumlah_benar: 2, jumlah_salah: 0, jumlah_kosong: 0,
          jawaban: { 'SOL-004': 'B', 'SOL-005': 'B' }, ragu: {},
          analisis: [{ section: 'Bagian 1 — Fisika & Energi', total: 1, benar: 1, persen: 100 }, { section: 'Bagian 2 — Biologi & Ekosistem', total: 1, benar: 1, persen: 100 }]
        }
      ],
      antrean: [
        { id: 'ANT-001', Kanal: 'WA', Tujuan: '6281298765432', NamaPenerima: 'Aisyah Putri Rahma', Event: 'KODE_AKSES_TERBIT', Status: 'Terkirim', DibuatPada: '2026-12-20T09:30:00Z', Respon: 'Demo OK' }
      ],
      blast: [],
      crm: [
        { id: 'KTK-001', Nama: 'Aisyah Putri Rahma', Email: 'aisyah@smpn1.sch.id', NoWA: '081298765432', Segmen: 'Murid', Tag: 'TKA,Premium', StatusWA: 'Terdaftar', OptOut: 'TIDAK', Info: 'SMPN 1 Nusantara • Kelas 9A' },
        { id: 'KTK-002', Nama: 'Bagas Pratama', Email: 'bagas@mtsn2.sch.id', NoWA: '085611223344', Segmen: 'Murid', Tag: 'TKA', StatusWA: 'Belum Dicek', OptOut: 'TIDAK', Info: 'MTsN 2 Cendekia • Kelas 9B' }
      ],
      de_templates: [
        {
          id: 'DET-RAPOR01', kode: 'SRT-TKA', nama: 'Sertifikat & Rapor Resmi Simulasi TKA',
          engine: 'docs', versi: 1, aktif: 'YA',
          bidang_list: [
            { kunci: 'NAMA_MURID', label: 'Nama Murid', tipe: 'text' },
            { kunci: 'ASAL_SEKOLAH', label: 'Asal Sekolah', tipe: 'text' },
            { kunci: 'NAMA_PAKET', label: 'Nama Paket Simulasi', tipe: 'text' },
            { kunci: 'SKOR_AKHIR', label: 'Skor Akhir', tipe: 'number' },
            { kunci: 'PREDIKAT', label: 'Predikat Capaian', tipe: 'text' }
          ]
        }
      ],
      de_pejabat: [
        { id: 'PJB-001', nama: 'Drs. Ahmad Hidayat', gelar: 'M.Pd', nip: '197501012000031001', jabatan: 'Kepala Program TKA', email: 'kepala@sitka.sch.id', pin: '123456', aktif: 'YA' }
      ],
      de_dokumen: [
        {
          id: 'DOK-DEMO01', templateId: 'DET-RAPOR01', nomor: '001/SRT-TKA/XII/2026', status: 'TERBIT',
          dataIsian: JSON.stringify({ NAMA_MURID: 'Aisyah Putri Rahma', ASAL_SEKOLAH: 'SMPN 1 Nusantara', NAMA_PAKET: 'Latihan Reguler Literasi Sains SMP #2', SKOR_AKHIR: 100, PREDIKAT: 'Sangat Baik' }),
          penandatangan: JSON.stringify([{ nama: 'Drs. Ahmad Hidayat, M.Pd', jabatan: 'Kepala Program TKA' }]),
          kodeVerifikasi: 'SITKA2026VERIF88412A', hashPdf: '9f4a8c12e7b0d341a5f289bc',
          terbit: '2026-12-19T17:00:00Z', dibuat: '2026-12-19T17:00:00Z'
        }
      ]
    };
  }

  function load() {
    try {
      var raw = sessionStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    var s = seed();
    save(s);
    return s;
  }
  function save(db) {
    try { sessionStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
  }

  function pag(arr, page, perPage) {
    var showAll = String(perPage || '').toLowerCase() === 'all' || Number(perPage) >= 9999;
    var p = showAll ? 1 : Math.max(1, Number(page) || 1);
    var pp = showAll ? (arr.length || 1) : Math.min(5000, Math.max(1, Number(perPage) || 10));
    var tp = showAll ? 1 : Math.max(1, Math.ceil(arr.length / pp));
    if (p > tp) p = tp;
    return {
      items: showAll ? arr.slice() : arr.slice((p - 1) * pp, p * pp),
      meta: { page: p, perPage: showAll ? 'all' : pp, total: arr.length, totalPages: tp, showAll: showAll }
    };
  }

  function menu(role) {
    if (role === 'admin') {
      return [
        { id: 'admin-dashboard', label: 'Ringkasan', ikon: 'layout-dashboard', grup: 'Utama' },
        { id: 'admin-kategori', label: 'Kategori & Mapel', ikon: 'tag', grup: 'Akademik & Konten' },
        { id: 'admin-materi', label: 'Materi Belajar', ikon: 'book-open', grup: 'Akademik & Konten' },
        { id: 'admin-soal', label: 'Bank Soal & Impor', ikon: 'file-text', grup: 'Akademik & Konten' },
        { id: 'admin-paket', label: 'Paket & Jeda TKA', ikon: 'layers', grup: 'Akademik & Konten' },
        { id: 'admin-bayar', label: 'QRIS & Kode Akses', ikon: 'credit-card', grup: 'Transaksi & Rapor' },
        { id: 'admin-laporan', label: 'Laporan & Ekspor', ikon: 'bar-chart-2', grup: 'Transaksi & Rapor' },
        { id: 'admin-doc', label: 'Doc Engine QR', ikon: 'award', grup: 'Transaksi & Rapor' },
        { id: 'admin-murid', label: 'Akun Murid', ikon: 'users', grup: 'Pengguna & Layanan' },
        { id: 'admin-wa', label: 'WA Fonnte & CRM', ikon: 'message-circle', grup: 'Pengguna & Layanan' },
        { id: 'admin-profil', label: 'Profil & Admin', ikon: 'user-check', grup: 'Akun & Sistem' },
        { id: 'admin-pengaturan', label: 'Pengaturan', ikon: 'settings', grup: 'Akun & Sistem' }
      ];
    }
    return [
      { id: 'murid-dashboard', label: 'Beranda', ikon: 'home', grup: 'Utama' },
      { id: 'murid-materi', label: 'Materi Belajar', ikon: 'book-open', grup: 'Belajar & Ujian' },
      { id: 'murid-paket', label: 'Latihan & Simulasi', ikon: 'clipboard-check', grup: 'Belajar & Ujian' },
      { id: 'murid-riwayat', label: 'Riwayat & Nilai', ikon: 'trending-up', grup: 'Belajar & Ujian' },
      { id: 'murid-kode', label: 'Kode Akses Saya', ikon: 'key', grup: 'Akses Premium' },
      { id: 'murid-bantuan', label: 'Hubungi Admin', ikon: 'message-circle', grup: 'Bantuan & Akun' }
    ];
  }

  function execOne(req, db) {
    var a = req.action, p = req.payload || {};
    var user = null;
    if (req.token && req.token.indexOf('demo.') === 0) {
      var uid = req.token.slice(5);
      user = db.users.find(function (u) { return u.id === uid; }) || null;
    }

    if (a === 'auth.config') {
      return {
        ok: true,
        data: {
          appName: 'SI-TKA SMP/MTs',
          versi: '1.0.0',
          googleClientId: db.rahasia.GOOGLE_CLIENT_ID || '',
          logoUrl: db.pengaturan.APP_LOGO_URL || '',
          branding: {
            nama: db.pengaturan.NAMA_INSTITUSI || 'SI-TKA SMP/MTs',
            subjudul: db.pengaturan.SUBJUDUL_APP || '',
            logo: db.pengaturan.APP_LOGO_URL || '',
            versi: '1.0.0'
          },
          pengaturan: db.pengaturan
        }
      };
    }
    if (a === 'auth.login') {
      var idn = String(p.email || p.username || '').trim().toLowerCase();
      var pwd = String(p.password || '');
      if (idn === 'darurat' && pwd === 'Admin123!') {
        var adm = db.users[0];
        return { ok: true, data: { token: 'demo.' + adm.id, me: adm } };
      }
      var u = db.users.find(function (x) { return x.email.toLowerCase() === idn && (x.password === pwd || pwd === 'demo'); });
      if (!u) return { ok: false, error: { code: 'AUTH_FAILED', message: 'Email atau kata sandi salah. Di Mode Demo gunakan tombol Masuk Cepat di bawah.' } };
      return { ok: true, data: { token: 'demo.' + u.id, me: u } };
    }
    if (a === 'auth.register') {
      if (db.pengaturan.PENDAFTARAN_BUKA === 'TIDAK') {
        return { ok: false, error: { code: 'FORBIDDEN', message: 'Pendaftaran akun baru saat ini ditutup sementara oleh Admin.' } };
      }
      var em = String(p.email || '').trim().toLowerCase();
      if (!p.nama_lengkap || !em || String(p.password || '').length < 8) {
        return { ok: false, error: { code: 'VALIDATION', message: 'Lengkapi nama, email valid, dan kata sandi min. 8 karakter.' } };
      }
      if (db.users.some(function (x) { return x.email.toLowerCase() === em; })) {
        return { ok: false, error: { code: 'DUPLICATE', message: 'Email sudah terdaftar.' } };
      }
      var baru = {
        id: 'USR-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        nama_lengkap: p.nama_lengkap, email: em, no_wa: p.no_wa || '',
        asal_sekolah: p.asal_sekolah || 'SMP/MTs', kelas: p.kelas || '9',
        auth_provider: 'email', password: p.password, role: 'murid', status_aktif: 'aktif', created_at: new Date().toISOString()
      };
      db.users.push(baru);
      save(db);
      return { ok: true, data: { token: 'demo.' + baru.id, me: baru } };
    }
    if (a === 'auth.google') {
      var gUser = db.users[1];
      return { ok: true, data: { token: 'demo.' + gUser.id, me: gUser } };
    }
    if (a === 'de.verifikasiPublik') {
      var dok = db.de_dokumen.find(function (d) { return d.kodeVerifikasi.toUpperCase() === String(p.kode || '').trim().toUpperCase(); });
      if (!dok) return { ok: true, data: { sah: false, pesan: 'Dokumen tidak ditemukan.' } };
      var isian = JSON.parse(dok.dataIsian || '{}');
      return { ok: true, data: { sah: true, nomor: dok.nomor, status: dok.status, terbit: dok.terbit, hashPdf: dok.hashPdf, penerima: isian.NAMA_MURID, perihal: isian.NAMA_PAKET, penandatangan: JSON.parse(dok.penandatangan || '[]') } };
    }

    if (!user) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Silakan masuk terlebih dahulu.' } };

    if (a === 'auth.boot') {
      var badge = {};
      var notifBelum = 0;
      if (user.role === 'admin') {
        badge['admin-bayar'] = db.transaksi.filter(function (t) { return t.status_bayar === 'Menunggu_Verifikasi'; }).length;
        notifBelum = db.notifikasi.filter(function (n) { return n.user_id === 'ADMIN' && n.sudah_dibaca !== 'true'; }).length;
      } else {
        notifBelum = db.notifikasi.filter(function (n) { return n.user_id === user.id && n.sudah_dibaca !== 'true'; }).length;
        badge['murid-kode'] = db.transaksi.filter(function (t) { return t.user_id === user.id && t.status_bayar === 'Kode_Diterbitkan'; }).length;
      }
      var katsAktif = (db.kategori || []).filter(function (k) { return k.status === 'aktif'; }).sort(function (x, y) { return (x.urutan || 99) - (y.urutan || 99); });
      return { ok: true, data: { me: user, darurat: false, menu: menu(user.role), badge: badge, notif_belum: notifBelum, kategori_mapel: katsAktif, branding: { nama: db.pengaturan.NAMA_INSTITUSI, subjudul: db.pengaturan.SUBJUDUL_APP, logo: db.pengaturan.APP_LOGO_URL || '', versi: '1.0.0' }, pengaturan: db.pengaturan } };
    }
    if (a === 'auth.aktivasiAdminPermanen') {
      var emAdm = String(p.email || '').trim().toLowerCase();
      if (!p.nama_lengkap || !emAdm || String(p.password || '').length < 8) {
        return { ok: false, error: { code: 'VALIDATION', message: 'Lengkapi nama, email valid, dan kata sandi min. 8 karakter.' } };
      }
      if (db.users.some(function (x) { return x.email.toLowerCase() === emAdm; })) {
        return { ok: false, error: { code: 'DUPLICATE', message: 'Email tersebut sudah terdaftar.' } };
      }
      var admBaru = {
        id: 'USR-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        nama_lengkap: p.nama_lengkap, email: emAdm, no_wa: p.no_wa || '',
        asal_sekolah: p.asal_sekolah || 'Koordinator TKA', kelas: '-',
        auth_provider: 'email', password: p.password, role: 'admin', status_aktif: 'aktif',
        created_at: new Date().toISOString()
      };
      db.users.unshift(admBaru);
      save(db);
      return { ok: true, data: { user: admBaru, token: 'demo.' + admBaru.id } };
    }
    if (a === 'auth.updateProfil') {
      var uPr = db.users.find(function (x) { return x.id === user.id; });
      if (!uPr) return { ok: false, error: { code: 'NOT_FOUND', message: 'Akun tidak ditemukan.' } };
      if (p.email && db.users.some(function (x) { return x.email.toLowerCase() === String(p.email).toLowerCase() && x.id !== uPr.id; })) {
        return { ok: false, error: { code: 'DUPLICATE', message: 'Email sudah dipakai akun lain.' } };
      }
      if (p.nama_lengkap) uPr.nama_lengkap = p.nama_lengkap;
      if (p.email) uPr.email = String(p.email).toLowerCase();
      if (p.no_wa !== undefined) uPr.no_wa = p.no_wa;
      if (p.asal_sekolah !== undefined) uPr.asal_sekolah = p.asal_sekolah;
      if (p.kelas !== undefined) uPr.kelas = p.kelas;
      save(db);
      return { ok: true, data: { user: uPr, token: 'demo.' + uPr.id } };
    }
    if (a === 'auth.ubahSandi') {
      var uPw = db.users.find(function (x) { return x.id === user.id; });
      if (!uPw) return { ok: false, error: { code: 'NOT_FOUND', message: 'Akun tidak ditemukan.' } };
      if (uPw.password && p.password_lama !== uPw.password) return { ok: false, error: { code: 'AUTH_FAILED', message: 'Kata sandi lama tidak cocok.' } };
      uPw.password = p.password_baru;
      save(db);
      return { ok: true, data: { berhasil: true, token: 'demo.' + uPw.id } };
    }
    if (a === 'admin.daruratReset') {
      return { ok: true, data: { username: 'darurat', password_baru: 'DemoDr' + Math.floor(100000 + Math.random() * 900000) } };
    }
    if (a === 'kategori.list') {
      var kq = String(p.q || '').toLowerCase();
      var kAll = (db.kategori || []).slice().sort(function (x, y) { return (x.urutan || 99) - (y.urutan || 99); });
      var kRows = kAll.filter(function (k) {
        if (user.role === 'murid' && k.status !== 'aktif') return false;
        if (p.kelompok && k.kelompok !== p.kelompok) return false;
        if (user.role === 'admin' && p.status && k.status !== p.status) return false;
        if (kq && (k.nama_kategori + ' ' + k.kode_singkat + ' ' + k.kelompok + ' ' + (k.deskripsi || '')).toLowerCase().indexOf(kq) === -1) return false;
        return true;
      }).map(function (k) {
        var jm = db.materi.filter(function (m) { return m.mata_pelajaran === k.nama_kategori; }).length;
        var jp = db.paket.filter(function (pk) { return pk.mata_pelajaran === k.nama_kategori; }).length;
        return Object.assign({}, k, { jumlah_materi: jm, jumlah_paket: jp, total_dipakai: jm + jp });
      });
      var kRes = pag(kRows, p.page, p.perPage || 10);
      kRes.ringkasan = {
        total: kAll.length,
        aktif: kAll.filter(function (k) { return k.status === 'aktif'; }).length,
        nonaktif: kAll.filter(function (k) { return k.status !== 'aktif'; }).length,
        dipakai: kRows.filter(function (k) { return k.total_dipakai > 0; }).length
      };
      return { ok: true, data: kRes };
    }
    if (a === 'kategori.simpan') {
      var kIdx = (db.kategori || []).findIndex(function (k) { return k.id === p.id; });
      if (kIdx > -1) {
        var namaLama = db.kategori[kIdx].nama_kategori;
        Object.assign(db.kategori[kIdx], p, { updated_at: new Date().toISOString() });
        if (p.sinkronkan !== false && namaLama && p.nama_kategori && namaLama !== p.nama_kategori) {
          db.materi.forEach(function (m) { if (m.mata_pelajaran === namaLama) m.mata_pelajaran = p.nama_kategori; });
          db.paket.forEach(function (pk) { if (pk.mata_pelajaran === namaLama) pk.mata_pelajaran = p.nama_kategori; });
        }
        save(db);
        return { ok: true, data: db.kategori[kIdx] };
      }
      var kNew = Object.assign({ id: 'KAT-' + Date.now().toString().slice(-4), status: 'aktif', warna: '#1E3A8A', kelompok: 'Mata Pelajaran', urutan: (db.kategori || []).length + 1, updated_at: new Date().toISOString() }, p);
      db.kategori.push(kNew);
      save(db);
      return { ok: true, data: kNew };
    }
    if (a === 'kategori.hapus') {
      var kIds = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var k0 = db.kategori.length;
      db.kategori = db.kategori.filter(function (k) { return kIds.indexOf(k.id) === -1; });
      save(db);
      return { ok: true, data: { dihapus: k0 - db.kategori.length } };
    }
    if (a === 'murid.dashboard') {
      var riw = db.riwayat.filter(function (r) { return r.user_id === user.id && r.status_pengerjaan === 'Selesai'; });
      var rata = riw.length ? Math.round((riw.reduce(function (s, r) { return s + r.skor_akhir; }, 0) / riw.length) * 10) / 10 : 0;
      return {
        ok: true,
        data: {
          kpi: {
            total_materi: db.materi.length,
            rata_skor: rata,
            total_simulasi: riw.length,
            premium_terbuka: db.transaksi.filter(function (t) { return t.user_id === user.id && t.status_bayar === 'Terbuka'; }).length,
            kode_siap: db.transaksi.filter(function (t) { return t.user_id === user.id && t.status_bayar === 'Kode_Diterbitkan'; }).length
          },
          grafik_tren: riw.map(function (r, idx) { return { label: '#' + (idx + 1), tanggal: r.waktu_mulai.slice(0, 10), skor: r.skor_akhir }; }),
          grafik_mapel: [{ label: 'Numerasi', skor: 78 }, { label: 'Literasi', skor: 84 }, { label: 'Sains', skor: 92 }]
        }
      };
    }
    if (a === 'materi.list') {
      var mq = String(p.q || '').toLowerCase();
      var mm = db.materi.filter(function (m) {
        if (user.role === 'murid' && m.status !== 'publish') return false;
        if (user.role === 'admin' && p.status && m.status !== p.status) return false;
        if (p.mapel && m.mata_pelajaran !== p.mapel) return false;
        var hasPdf = !!(m.pdf_url || m.pdf_external_url);
        var hasVid = !!m.video_url;
        var hasLk = Array.isArray(m.sumber_links) && m.sumber_links.length > 0;
        if (p.tipe_lampiran === 'pdf' && !hasPdf) return false;
        if (p.tipe_lampiran === 'video' && !hasVid) return false;
        if (p.tipe_lampiran === 'link' && !hasLk) return false;
        if (mq && (m.judul_materi + ' ' + m.ringkasan + ' ' + m.mata_pelajaran).toLowerCase().indexOf(mq) === -1) return false;
        return true;
      }).sort(function (x, y) { return (Number(x.urutan) || 999) - (Number(y.urutan) || 999); });
      return { ok: true, data: pag(mm, p.page, p.perPage || 6) };
    }
    if (a === 'materi.simpan') {
      var pdfFinal = p.pdf_external_url || (p.pdf_base64 ? ('data:application/pdf;base64,' + p.pdf_base64) : '');
      var item = Object.assign({
        id: 'MAT-' + Date.now().toString().slice(-4),
        status: 'publish',
        urutan: db.materi.length + 1,
        sumber_links: Array.isArray(p.sumber_links) ? p.sumber_links : [],
        updated_at: new Date().toISOString()
      }, p, {
        pdf_url: p.hapus_pdf ? (p.pdf_external_url || '') : (pdfFinal || (p.id ? ((db.materi.find(function (m) { return m.id === p.id; }) || {}).pdf_url || '') : ''))
      });
      var idx = db.materi.findIndex(function (m) { return m.id === p.id; });
      if (idx > -1) db.materi[idx] = Object.assign(db.materi[idx], item); else db.materi.push(item);
      save(db);
      return { ok: true, data: item };
    }
    if (a === 'materi.hapus') {
      var mIds = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var m0 = db.materi.length;
      db.materi = db.materi.filter(function (m) { return mIds.indexOf(m.id) === -1; });
      save(db);
      return { ok: true, data: { dihapus: m0 - db.materi.length } };
    }
    if (a === 'paket.list') {
      var pq = String(p.q || '').toLowerCase();
      var pkList = db.paket.filter(function (pk) {
        if (p.status && pk.status !== p.status) return false;
        if (p.tipe && pk.tipe_akses !== p.tipe) return false;
        if (p.fokus_tka && (pk.fokus_tka || 'Mix') !== p.fokus_tka) return false;
        if (p.mapel && pk.mata_pelajaran !== p.mapel) return false;
        if (p.jeda === 'ada' && (Number(pk.jeda_transisi_menit) || 0) <= 0) return false;
        if (p.jeda === 'tanpa' && (Number(pk.jeda_transisi_menit) || 0) > 0) return false;
        if (pq && (pk.nama_paket + ' ' + pk.mata_pelajaran).toLowerCase().indexOf(pq) === -1) return false;
        return true;
      }).map(function (pk) {
        var trx = db.transaksi.find(function (t) { return t.user_id === user.id && t.paket_id === pk.id && t.status_bayar !== 'Ditolak'; });
        var terbuka = user.role === 'admin' || pk.tipe_akses !== 'Premium' || (trx && trx.status_bayar === 'Terbuka');
        var allSoal = db.soal.filter(function (s) { return s.paket_id === pk.id; });
        var aktifSoal = allSoal.filter(function (s) { return s.status_aktif !== 'nonaktif'; });
        var litN = 0, numN = 0;
        aktifSoal.forEach(function (s) { if ((s.bidang_soal || '').toLowerCase() === 'literasi') litN++; else numN++; });
        return Object.assign({}, pk, {
          fokus_tka: pk.fokus_tka || 'Mix',
          jumlah_soal: aktifSoal.length,
          jumlah_soal_total: allSoal.length,
          jumlah_literasi: litN,
          jumlah_numerasi: numN,
          terbuka: terbuka,
          status_transaksi: trx ? trx.status_bayar : (pk.tipe_akses === 'Premium' ? 'Terkunci' : 'Gratis'),
          transaksi_id: trx ? trx.id : ''
        });
      });
      return { ok: true, data: pag(pkList, p.page, p.perPage || 6) };
    }
    if (a === 'paket.simpan') {
      var pkNew = Object.assign({ id: 'PKT-' + Date.now().toString().slice(-4), fokus_tka: 'Mix', status: 'aktif', sections: p.sections || [{ nama: 'Bagian 1', durasi: 45 }] }, p);
      var pidx = db.paket.findIndex(function (x) { return x.id === p.id; });
      if (pidx > -1) db.paket[pidx] = Object.assign(db.paket[pidx], pkNew); else db.paket.push(pkNew);
      save(db);
      return { ok: true, data: pkNew };
    }
    if (a === 'paket.hapus') {
      var pids = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var a0 = db.paket.length;
      db.paket = db.paket.filter(function (x) { return pids.indexOf(x.id) === -1; });
      if (p.hapus_soal !== false) db.soal = db.soal.filter(function (s) { return pids.indexOf(s.paket_id) === -1; });
      save(db);
      return { ok: true, data: { terhapus: a0 - db.paket.length } };
    }
    if (a === 'bayar.metodeGet') {
      return { ok: true, data: db.metode_bayar || { qris_url: '', qris_nama: 'QRIS SI-TKA', ewallet: [], bank: [], catatan: '' } };
    }
    if (a === 'bayar.metodeSimpan') {
      db.metode_bayar = Object.assign(db.metode_bayar || {}, {
        qris_url: p.hapus_qris ? '' : (p.qris_base64 || (db.metode_bayar && db.metode_bayar.qris_url) || ''),
        qris_nama: p.qris_nama || 'QRIS Resmi SI-TKA',
        ewallet: Array.isArray(p.ewallet) ? p.ewallet : [],
        bank: Array.isArray(p.bank) ? p.bank : [],
        catatan: p.catatan || ''
      });
      save(db);
      return { ok: true, data: db.metode_bayar };
    }
    if (a === 'bayar.simpanAdmin') {
      if (p.id) {
        var trE = db.transaksi.find(function (t) { return t.id === p.id; });
        if (trE) Object.assign(trE, p);
        save(db);
        return { ok: true, data: trE };
      }
      var pkT = db.paket.find(function (x) { return x.id === p.paket_id; }) || {};
      var kd = p.kode_khusus || ('TKA-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-PRO');
      var trN = { id: 'TRX-' + Date.now().toString().slice(-5), user_id: p.user_id, paket_id: p.paket_id, nominal_tagihan: Number(p.nominal_tagihan) || pkT.harga_dasar || 50000, qris_label: p.qris_label || 'QRIS-ADM', qris_url: p.qris_base64 || (db.metode_bayar && db.metode_bayar.qris_url) || '', bukti_url: '', status_bayar: p.status_bayar || 'Kode_Diterbitkan', kode_khusus: kd, catatan_admin: p.catatan_admin || '', created_at: new Date().toISOString() };
      db.transaksi.unshift(trN);
      save(db);
      return { ok: true, data: trN };
    }
    if (a === 'bayar.hapus') {
      var tids = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var t0 = db.transaksi.length;
      db.transaksi = db.transaksi.filter(function (t) { return tids.indexOf(t.id) === -1; });
      save(db);
      return { ok: true, data: { terhapus: t0 - db.transaksi.length } };
    }
    if (a === 'bayar.ajukan') {
      var pk = db.paket.find(function (x) { return x.id === p.paket_id; });
      var ada = db.transaksi.find(function (t) { return t.user_id === user.id && t.paket_id === p.paket_id && t.status_bayar !== 'Ditolak'; });
      if (ada) return { ok: true, data: Object.assign({}, ada, { metode_bayar: db.metode_bayar }) };
      var nom = (Number(pk.harga_dasar) || 50000) + ((Math.abs(window.SI.hashData(user.id + pk.id)) % 899) + 101);
      var trx = {
        id: 'TRX-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        user_id: user.id, paket_id: pk.id, nominal_tagihan: nom,
        qris_label: 'QRIS-' + user.id.slice(-3) + '-' + String(nom).slice(-3),
        qris_url: (db.metode_bayar && db.metode_bayar.qris_url) || '', bukti_url: '', status_bayar: 'Menunggu_Bayar', kode_khusus: '', catatan_admin: '',
        created_at: new Date().toISOString()
      };
      db.transaksi.unshift(trx);
      db.notifikasi.unshift({
        id: 'NTF-' + Date.now(), user_id: 'ADMIN',
        judul: 'Pengajuan Paket Premium: ' + user.nama_lengkap,
        pesan: 'Mengajukan aktivasi paket ' + pk.nama_paket + ' senilai Rp ' + Number(nom).toLocaleString('id-ID') + '.',
        tipe: 'pengajuan_bayar', kode_khusus_terkait: trx.id, paket_id_terkait: pk.id,
        sudah_dibaca: 'false', created_at: new Date().toISOString()
      });
      save(db);
      return { ok: true, data: Object.assign({}, trx, { metode_bayar: db.metode_bayar }) };
    }
    if (a === 'bayar.unggahBukti') {
      var tr = db.transaksi.find(function (t) { return t.id === p.transaksi_id; });
      if (!tr) return { ok: false, error: { code: 'NOT_FOUND', message: 'Transaksi tidak ditemukan.' } };
      tr.bukti_url = p.bukti_base64 || '';
      tr.status_bayar = 'Menunggu_Verifikasi';
      db.notifikasi.unshift({
        id: 'NTF-' + Date.now(), user_id: 'ADMIN',
        judul: 'Bukti Bayar QRIS Baru: ' + user.nama_lengkap,
        pesan: 'Telah mengunggah bukti transfer. Siap diverifikasi & diberi Kode Khusus.',
        tipe: 'verifikasi_bayar', kode_khusus_terkait: tr.id, paket_id_terkait: tr.paket_id,
        sudah_dibaca: 'false', created_at: new Date().toISOString()
      });
      save(db);
      return { ok: true, data: tr };
    }
    if (a === 'bayar.listMurid') {
      var tl = db.transaksi.filter(function (t) { return t.user_id === user.id; }).map(function (t) {
        var pk = db.paket.find(function (x) { return x.id === t.paket_id; }) || {};
        return Object.assign({}, t, { nama_paket: pk.nama_paket || t.paket_id });
      });
      var nl = db.notifikasi.filter(function (n) { return n.user_id === user.id; });
      return { ok: true, data: { transaksi: tl, notifikasi: pag(nl, p.page, p.perPage || 8) } };
    }
    if (a === 'notif.bacaSemua') {
      db.notifikasi.forEach(function (n) { if (n.user_id === user.id) n.sudah_dibaca = 'true'; });
      save(db);
      return { ok: true, data: { ok: true } };
    }
    if (a === 'notif.adminList') {
      var admList = db.notifikasi.filter(function (n) { return n.user_id === 'ADMIN'; });
      return {
        ok: true,
        data: {
          notifikasi: pag(admList, p.page, p.perPage || 10),
          pending_verifikasi: db.transaksi.filter(function (t) { return t.status_bayar === 'Menunggu_Verifikasi'; }).length,
          pending_bayar: db.transaksi.filter(function (t) { return t.status_bayar === 'Menunggu_Bayar'; }).length
        }
      };
    }
    if (a === 'notif.bacaSemuaAdmin') {
      db.notifikasi.forEach(function (n) { if (n.user_id === 'ADMIN') n.sudah_dibaca = 'true'; });
      save(db);
      return { ok: true, data: { ok: true } };
    }
    if (a === 'bantuan.riwayat') {
      return {
        ok: true,
        data: {
          wa_admin: db.pengaturan.WA_ADMIN_KONTAK,
          institusi: db.pengaturan.NAMA_INSTITUSI,
          transaksi: db.transaksi.filter(function (t) { return t.user_id === user.id; }).map(function (t) {
            var pk = db.paket.find(function (x) { return x.id === t.paket_id; }) || {};
            return { id: t.id, paket_id: t.paket_id, nama_paket: pk.nama_paket || t.paket_id, status_bayar: t.status_bayar, nominal_tagihan: t.nominal_tagihan };
          }),
          riwayat: db.notifikasi.filter(function (n) { return n.user_id === user.id && n.tipe === 'tiket_bantuan'; })
        }
      };
    }
    if (a === 'bantuan.kirim') {
      db.notifikasi.unshift({
        id: 'NTF-ADM-' + Date.now(), user_id: 'ADMIN',
        judul: 'Kendala Murid (' + (p.kategori || 'Bantuan') + '): ' + user.nama_lengkap,
        pesan: 'Pengirim: ' + user.nama_lengkap + ' (' + user.email + '). Pesan: ' + p.pesan,
        tipe: 'bantuan_murid', kode_khusus_terkait: '', paket_id_terkait: p.paket_id || '',
        sudah_dibaca: 'false', created_at: new Date().toISOString()
      });
      var tk = {
        id: 'NTF-' + Date.now(), user_id: user.id,
        judul: 'Laporan Terkirim: ' + (p.kategori || 'Bantuan'),
        pesan: p.pesan, tipe: 'tiket_bantuan', kode_khusus_terkait: '', paket_id_terkait: p.paket_id || '',
        sudah_dibaca: 'true', created_at: new Date().toISOString()
      };
      db.notifikasi.unshift(tk);
      save(db);
      return { ok: true, data: tk };
    }
    if (a === 'bayar.verifikasiMassal') {
      var vIds = Array.isArray(p.ids) ? p.ids : [];
      var dp = 0, hs = [];
      vIds.forEach(function (id) {
        var tr = db.transaksi.find(function (t) { return t.id === id; });
        if (!tr || tr.status_bayar === 'Terbuka') return;
        var pk = db.paket.find(function (x) { return x.id === tr.paket_id; }) || {};
        var kode = String(tr.kode_khusus || '').trim().toUpperCase() || ('TKA-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-PRO');
        tr.status_bayar = 'Kode_Diterbitkan';
        tr.kode_khusus = kode;
        tr.catatan_admin = p.catatan || 'Disetujui massal oleh Admin.';
        db.notifikasi.unshift({
          id: 'NTF-' + Date.now() + dp, user_id: tr.user_id,
          judul: 'Kode Khusus Siap: ' + (pk.nama_paket || tr.paket_id),
          pesan: 'Pembayaran QRIS Anda disetujui. Gunakan Kode Khusus ' + kode + ' untuk membuka gembok paket.',
          tipe: 'kode_akses', kode_khusus_terkait: kode, paket_id_terkait: tr.paket_id,
          sudah_dibaca: 'false', created_at: new Date().toISOString()
        });
        hs.push({ id: tr.id, kode_khusus: kode });
        dp++;
      });
      save(db);
      return { ok: true, data: { diproses: dp, keputusan: p.keputusan || 'setujui', hasil: hs } };
    }
    if (a === 'bayar.klaimKode') {
      var kd = String(p.kode_khusus || '').trim().toUpperCase();
      var tr = db.transaksi.find(function (t) { return t.user_id === user.id && String(t.kode_khusus || '').toUpperCase() === kd; });
      if (!tr) return { ok: false, error: { code: 'INVALID_CODE', message: 'Kode Khusus tidak cocok untuk akun Anda.' } };
      tr.status_bayar = 'Terbuka';
      tr.unlocked_at = new Date().toISOString();
      db.notifikasi.forEach(function (n) { if (n.kode_khusus_terkait === tr.kode_khusus) n.sudah_dibaca = 'true'; });
      save(db);
      return { ok: true, data: { terbuka: true, paket_id: tr.paket_id } };
    }
    if (a === 'bayar.listAdmin') {
      var list = db.transaksi.map(function (t) {
        var u = db.users.find(function (x) { return x.id === t.user_id; }) || {};
        var pk = db.paket.find(function (x) { return x.id === t.paket_id; }) || {};
        return Object.assign({}, t, { nama_murid: u.nama_lengkap, email_murid: u.email, asal_sekolah: u.asal_sekolah, no_wa: u.no_wa, nama_paket: pk.nama_paket });
      }).filter(function (t) { return !p.status || t.status_bayar === p.status; });
      return { ok: true, data: pag(list, p.page, p.perPage || 10) };
    }
    if (a === 'bayar.tetapkanQris') {
      var tr = db.transaksi.find(function (t) { return t.id === p.transaksi_id; });
      if (tr) { tr.qris_url = p.qris_base64; if (p.qris_label) tr.qris_label = p.qris_label; save(db); }
      return { ok: true, data: tr };
    }
    if (a === 'bayar.verifikasi') {
      var tr = db.transaksi.find(function (t) { return t.id === p.transaksi_id; });
      var pk = db.paket.find(function (x) { return x.id === tr.paket_id; }) || {};
      if (p.keputusan === 'setujui') {
        var kode = String(p.kode_khusus || '').trim().toUpperCase() || ('TKA-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-PRO');
        tr.status_bayar = 'Kode_Diterbitkan';
        tr.kode_khusus = kode;
        tr.catatan_admin = p.catatan || 'Pembayaran terverifikasi.';
        db.notifikasi.unshift({
          id: 'NTF-' + Date.now(), user_id: tr.user_id,
          judul: 'Kode Khusus Siap: ' + (pk.nama_paket || tr.paket_id),
          pesan: 'Pembayaran QRIS Anda disetujui. Gunakan Kode Khusus ' + kode + ' untuk membuka gembok paket.',
          tipe: 'kode_akses', kode_khusus_terkait: kode, paket_id_terkait: tr.paket_id,
          sudah_dibaca: 'false', created_at: new Date().toISOString()
        });
      } else {
        tr.status_bayar = 'Ditolak';
        tr.catatan_admin = p.catatan || 'Bukti transfer belum sesuai.';
      }
      save(db);
      return { ok: true, data: tr };
    }
    if (a === 'ujian.mulai') {
      var pk = db.paket.find(function (x) { return x.id === p.paket_id; });
      var soal = db.soal.filter(function (s) { return s.paket_id === p.paket_id && s.status_aktif !== 'nonaktif'; }).map(function (s) {
        return { id: s.id, section_nama: s.section_nama, nomor_urut: s.nomor_urut, bidang_soal: s.bidang_soal || ((pk && pk.fokus_tka === 'Literasi') ? 'Literasi' : 'Numerasi'), tipe_soal: s.tipe_soal || 'PG', pertanyaan_teks: s.pertanyaan_teks, gambar_url: s.gambar_url, opsi_a: s.opsi_a, opsi_b: s.opsi_b, opsi_c: s.opsi_c, opsi_d: s.opsi_d, opsi_e: s.opsi_e };
      });
      var sesi = !p.mulaiBaru && db.riwayat.find(function (r) { return r.user_id === user.id && r.paket_id === p.paket_id && r.status_pengerjaan !== 'Selesai'; });
      if (!sesi) {
        sesi = { id: 'RIW-' + Date.now().toString().slice(-5), user_id: user.id, paket_id: p.paket_id, waktu_mulai: new Date().toISOString(), status_pengerjaan: 'Sedang_Berjalan', section_aktif: 0, waktu_jeda_berakhir: '', jawaban: {}, ragu: {} };
        db.riwayat.unshift(sesi);
        save(db);
      }
      return { ok: true, data: { sesi: sesi, paket: pk, soal: soal, jawaban: sesi.jawaban || {}, ragu: sesi.ragu || {}, server_now: new Date().toISOString() } };
    }
    if (a === 'ujian.simpanProgres') {
      var s = db.riwayat.find(function (r) { return r.id === p.riwayat_id; });
      if (s) { s.jawaban = p.jawaban || {}; s.ragu = p.ragu || {}; save(db); }
      return { ok: true, data: { tersimpan: true } };
    }
    if (a === 'ujian.masukJeda') {
      var s = db.riwayat.find(function (r) { return r.id === p.riwayat_id; });
      var pk = db.paket.find(function (x) { return x.id === s.paket_id; });
      var rawJ = pk && pk.jeda_transisi_menit;
      var mnt = (rawJ === undefined || rawJ === null || rawJ === '') ? (Number(db.pengaturan.JEDA_DEFAULT_MENIT) || 1) : Math.max(0, Number(rawJ) || 0);
      s.status_pengerjaan = mnt > 0 ? 'Dalam_Jeda' : 'Sedang_Berjalan';
      s.section_aktif = p.next_section || 0;
      s.waktu_jeda_berakhir = mnt > 0 ? new Date(Date.now() + Math.round(mnt * 60000)).toISOString() : '';
      s.jawaban = p.jawaban || {}; s.ragu = p.ragu || {};
      save(db);
      return { ok: true, data: { sesi: s, jeda_menit: mnt, waktu_jeda_berakhir: s.waktu_jeda_berakhir } };
    }
    if (a === 'ujian.lanjutSetelahJeda') {
      var s = db.riwayat.find(function (r) { return r.id === p.riwayat_id; });
      if (s) { s.status_pengerjaan = 'Sedang_Berjalan'; s.waktu_jeda_berakhir = ''; save(db); }
      return { ok: true, data: { sesi: s } };
    }
    if (a === 'ujian.selesai') {
      var s = db.riwayat.find(function (r) { return r.id === p.riwayat_id; });
      var soal = db.soal.filter(function (x) { return x.paket_id === s.paket_id && x.status_aktif !== 'nonaktif'; });
      var jaw = p.jawaban || {}, benar = 0, salah = 0, kosong = 0, perSec = {};
      soal.forEach(function (q) {
        if (!perSec[q.section_nama]) perSec[q.section_nama] = { section: q.section_nama, total: 0, benar: 0 };
        perSec[q.section_nama].total++;
        var j = String(jaw[q.id] || '').toUpperCase();
        if (!j) kosong++; else if (j === q.kunci_jawaban) { benar++; perSec[q.section_nama].benar++; } else salah++;
      });
      s.status_pengerjaan = 'Selesai';
      s.waktu_selesai = new Date().toISOString();
      s.skor_akhir = soal.length ? Math.round((benar / soal.length) * 1000) / 10 : 0;
      s.jumlah_benar = benar; s.jumlah_salah = salah; s.jumlah_kosong = kosong;
      s.jawaban = jaw;
      s.analisis = Object.keys(perSec).map(function (k) { var o = perSec[k]; o.persen = Math.round((o.benar / o.total) * 100); return o; });
      save(db);
      return { ok: true, data: { riwayat: s, analisis: s.analisis } };
    }
    if (a === 'ujian.riwayat') {
      var list = db.riwayat.filter(function (r) { return user.role === 'admin' || r.user_id === user.id; }).map(function (r) {
        var pk = db.paket.find(function (x) { return x.id === r.paket_id; }) || {};
        return Object.assign({}, r, { nama_paket: pk.nama_paket || r.paket_id, mata_pelajaran: pk.mata_pelajaran || '' });
      });
      return { ok: true, data: pag(list, p.page, p.perPage || 10) };
    }
    if (a === 'ujian.detail') {
      var s = db.riwayat.find(function (r) { return r.id === p.riwayat_id; });
      var pk = db.paket.find(function (x) { return x.id === s.paket_id; }) || {};
      var soal = db.soal.filter(function (x) { return x.paket_id === s.paket_id; }).map(function (q) {
        var j = String((s.jawaban || {})[q.id] || '').toUpperCase();
        return Object.assign({}, q, { jawaban_murid: j, benar: j === q.kunci_jawaban });
      });
      return { ok: true, data: { riwayat: s, paket: pk, analisis: s.analisis || [], pembahasan: pag(soal, p.page, p.perPage || 10) } };
    }
    if (a === 'admin.dashboard') {
      var pend = db.transaksi.filter(function (t) { return t.status_bayar === 'Menunggu_Verifikasi'; }).map(function (t) {
        var u = db.users.find(function (x) { return x.id === t.user_id; }) || {};
        var pk = db.paket.find(function (x) { return x.id === t.paket_id; }) || {};
        return Object.assign({}, t, { nama_murid: u.nama_lengkap, email_murid: u.email, nama_paket: pk.nama_paket });
      });
      return {
        ok: true,
        data: {
          kpi: {
            total_murid: db.users.filter(function (u) { return u.role === 'murid'; }).length,
            total_soal: db.soal.length,
            verifikasi_menunggu: pend.length,
            premium_terbuka: db.transaksi.filter(function (t) { return t.status_bayar === 'Terbuka'; }).length,
            rata_skor_global: 83.4
          },
          grafik_harian: [{ label: '12-16', rata: 74 }, { label: '12-18', rata: 79 }, { label: '12-20', rata: 83 }, { label: '12-22', rata: 87 }],
          grafik_mapel: [{ label: 'Numerasi', skor: 78 }, { label: 'Literasi', skor: 85 }, { label: 'Sains', skor: 89 }],
          antrean_bayar: pend
        }
      };
    }
    if (a === 'soal.ringkasan') {
      var rq = String(p.q || '').toLowerCase();
      var rdiff = String(p.tingkat_kesulitan || '');
      var rtipe = String(p.tipe || '');
      var rfokus = String(p.fokus_tka || '');
      var rbidang = String(p.bidang_soal || '');
      var rstat = String(p.status_aktif || '');
      var cards = db.paket.filter(function (pk) {
        if (rtipe && pk.tipe_akses !== rtipe) return false;
        if (rfokus && (pk.fokus_tka || 'Mix') !== rfokus) return false;
        return true;
      }).map(function (pk) {
        var fk = pk.fokus_tka || 'Mix';
        var defB = fk === 'Literasi' ? 'Literasi' : 'Numerasi';
        var list = db.soal.filter(function (s) { return s.paket_id === pk.id; });
        var filtered = list.filter(function (s) {
          var bdg = s.bidang_soal || defB;
          var st = s.status_aktif === 'nonaktif' ? 'nonaktif' : 'aktif';
          if (rdiff && s.tingkat_kesulitan !== rdiff) return false;
          if (rbidang && bdg !== rbidang) return false;
          if (rstat && st !== rstat) return false;
          if (rq && (s.pertanyaan_teks + ' ' + s.section_nama + ' ' + pk.nama_paket + ' ' + pk.mata_pelajaran).toLowerCase().indexOf(rq) === -1) return false;
          return true;
        });
        var mudah = 0, sedang = 0, sulit = 0, docs = 0, aktif = 0, nonaktif = 0, lit = 0, num = 0, sec = {};
        list.forEach(function (s) {
          var bdg = s.bidang_soal || defB;
          if (s.tingkat_kesulitan === 'Mudah') mudah++; else if (s.tingkat_kesulitan === 'Sulit') sulit++; else sedang++;
          if (s.sumber_impor === 'Word_Docs') docs++;
          if (s.status_aktif === 'nonaktif') nonaktif++; else aktif++;
          if (bdg === 'Literasi') lit++; else num++;
          if (s.section_nama) sec[s.section_nama] = 1;
        });
        return { paket_id: pk.id, nama_paket: pk.nama_paket, mata_pelajaran: pk.mata_pelajaran, tipe_akses: pk.tipe_akses, fokus_tka: fk, durasi_total_menit: pk.durasi_total_menit, jeda_transisi_menit: pk.jeda_transisi_menit, jumlah_soal: list.length, jumlah_cocok: filtered.length, mudah: mudah, sedang: sedang, sulit: sulit, aktif: aktif, nonaktif: nonaktif, literasi: lit, numerasi: num, sumber_docs: docs, jumlah_section: Object.keys(sec).length || 1 };
      }).filter(function (c) {
        if (!rq && !rdiff && !rbidang && !rstat) return true;
        return c.jumlah_cocok > 0 || (rq && !rdiff && !rbidang && !rstat && (c.nama_paket + ' ' + c.mata_pelajaran).toLowerCase().indexOf(rq) > -1);
      });
      return { ok: true, data: pag(cards, p.page, p.perPage || 9) };
    }
    if (a === 'soal.list') {
      var sq = String(p.q || '').toLowerCase();
      var sl = db.soal.filter(function (s) {
        var pk0 = db.paket.find(function (x) { return x.id === s.paket_id; }) || {};
        var bdg = s.bidang_soal || (pk0.fokus_tka === 'Literasi' ? 'Literasi' : 'Numerasi');
        var st = s.status_aktif === 'nonaktif' ? 'nonaktif' : 'aktif';
        if (p.paket_id && s.paket_id !== p.paket_id) return false;
        if (p.tingkat_kesulitan && s.tingkat_kesulitan !== p.tingkat_kesulitan) return false;
        if (p.bidang_soal && bdg !== p.bidang_soal) return false;
        if (p.status_aktif && st !== p.status_aktif) return false;
        if (sq && (s.pertanyaan_teks + ' ' + s.section_nama).toLowerCase().indexOf(sq) === -1) return false;
        return true;
      }).map(function (s) {
        var pk = db.paket.find(function (x) { return x.id === s.paket_id; }) || {};
        var bdg = s.bidang_soal || (pk.fokus_tka === 'Literasi' ? 'Literasi' : 'Numerasi');
        return Object.assign({}, s, { nama_paket: pk.nama_paket || s.paket_id, bidang_soal: bdg, status_aktif: s.status_aktif === 'nonaktif' ? 'nonaktif' : 'aktif' });
      });
      return { ok: true, data: pag(sl, p.page, p.perPage || 10) };
    }
    if (a === 'soal.setStatus') {
      var idsS = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var nextSt = p.status_aktif === 'nonaktif' ? 'nonaktif' : 'aktif';
      var updatedS = 0;
      db.soal.forEach(function (s) {
        if (idsS.indexOf(s.id) > -1) { s.status_aktif = nextSt; updatedS++; }
      });
      save(db);
      return { ok: true, data: { updated: updatedS, status_aktif: nextSt } };
    }
    if (a === 'soal.simpan') {
      if (p.id) {
        var sIdx = db.soal.findIndex(function (x) { return x.id === p.id; });
        if (sIdx > -1) { Object.assign(db.soal[sIdx], p); save(db); return { ok: true, data: db.soal[sIdx] }; }
      }
      var sNew = Object.assign({ id: 'SOL-' + Date.now().toString().slice(-4), nomor_urut: db.soal.filter(function (x) { return x.paket_id === p.paket_id; }).length + 1, sumber_impor: 'Manual', bidang_soal: p.bidang_soal || 'Numerasi', status_aktif: p.status_aktif === 'nonaktif' ? 'nonaktif' : 'aktif' }, p);
      db.soal.push(sNew);
      save(db);
      return { ok: true, data: sNew };
    }
    if (a === 'soal.hapus') {
      var ids = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var awal = db.soal.length;
      db.soal = db.soal.filter(function (s) { return ids.indexOf(s.id) === -1; });
      save(db);
      return { ok: true, data: { terhapus: awal - db.soal.length } };
    }
    if (a === 'soal.hapusPaket') {
      var awalP = db.soal.length;
      db.soal = db.soal.filter(function (s) { return s.paket_id !== p.paket_id; });
      save(db);
      return { ok: true, data: { terhapus: awalP - db.soal.length } };
    }
    if (a === 'soal.imporDocs') {
      var txt = p.teks_template || '[SECTION] Bagian 1\n[SOAL] Contoh soal hasil ekstraksi dari Word/Google Docs: Nilai dari 15 × 4 adalah...\n[A] 45\n[B] 60\n[C] 75\n[D] 90\n[KUNCI] B\n[PEMBAHASAN] 15 dikali 4 sama dengan 60.';
      var parsed = [];
      var cur = null, sec = 'Bagian 1';
      txt.split(/\r?\n/).forEach(function (raw) {
        var l = raw.trim();
        var m;
        if ((m = l.match(/^\[SECTION\]\s*(.+)$/i))) { sec = m[1]; return; }
        if ((m = l.match(/^\[SOAL\]\s*(.*)$/i))) { if (cur) parsed.push(cur); cur = { section_nama: sec, pertanyaan_teks: m[1], opsi_a: '', opsi_b: '', opsi_c: '', opsi_d: '', kunci_jawaban: 'A', pembahasan: '', tingkat_kesulitan: 'Sedang', valid: true }; return; }
        if (!cur) return;
        if ((m = l.match(/^\[([A-E])\]\s*(.*)$/i))) cur['opsi_' + m[1].toLowerCase()] = m[2];
        if ((m = l.match(/^\[KUNCI\]\s*([A-E])/i))) cur.kunci_jawaban = m[1].toUpperCase();
        if ((m = l.match(/^\[PEMBAHASAN\]\s*(.*)$/i))) cur.pembahasan = m[1];
      });
      if (cur) parsed.push(cur);
      if (!p.simpan) return { ok: true, data: { mode: 'pratinjau', total: parsed.length, items: parsed } };
      parsed.forEach(function (it, i) {
        db.soal.push(Object.assign({ id: 'SOL-IMP-' + Date.now() + i, paket_id: p.paket_id, nomor_urut: db.soal.length + 1, sumber_impor: 'Word_Docs', gambar_url: '' }, it));
      });
      save(db);
      return { ok: true, data: { mode: 'tersimpan', total: parsed.length } };
    }
    if (a === 'admin.laporan') {
      var rows = db.riwayat.filter(function (r) { return r.status_pengerjaan === 'Selesai'; }).map(function (r) {
        var u = db.users.find(function (x) { return x.id === r.user_id; }) || {};
        var pk = db.paket.find(function (x) { return x.id === r.paket_id; }) || {};
        return { id: r.id, waktu_selesai: r.waktu_selesai, nama_murid: u.nama_lengkap, email: u.email, asal_sekolah: u.asal_sekolah, kelas: u.kelas, nama_paket: pk.nama_paket, skor_akhir: r.skor_akhir, jumlah_benar: r.jumlah_benar, jumlah_salah: r.jumlah_salah, jumlah_kosong: r.jumlah_kosong };
      });
      var res = pag(rows, p.page, p.perPage || 10);
      res.distribusi = [{ label: '<60', count: 0 }, { label: '60-74', count: 1 }, { label: '75-89', count: 0 }, { label: '90-100', count: 1 }];
      if (p.exportAll) res.all_for_export = rows;
      return { ok: true, data: res };
    }
    if (a === 'admin.users') {
      var uq = String(p.q || '').toLowerCase();
      var uFlt = db.users.filter(function (x) {
        if (p.role && x.role !== p.role) return false;
        if (p.kelas && String(x.kelas || '').toUpperCase().indexOf(String(p.kelas).toUpperCase()) !== 0) return false;
        if (p.status_aktif && x.status_aktif !== p.status_aktif) return false;
        if (p.auth_provider && x.auth_provider !== p.auth_provider) return false;
        if (uq && (x.nama_lengkap + ' ' + x.email + ' ' + x.asal_sekolah + ' ' + (x.no_wa || '')).toLowerCase().indexOf(uq) === -1) return false;
        return true;
      });
      var uRes = pag(uFlt, p.page, p.perPage || 10);
      uRes.ringkasan = {
        total: db.users.length,
        murid: db.users.filter(function (x) { return x.role === 'murid'; }).length,
        aktif: db.users.filter(function (x) { return x.status_aktif === 'aktif'; }).length,
        nonaktif: db.users.filter(function (x) { return x.status_aktif !== 'aktif'; }).length
      };
      return { ok: true, data: uRes };
    }
    if (a === 'admin.userUpdate') {
      var u = db.users.find(function (x) { return x.id === p.id; });
      if (u) Object.assign(u, p);
      save(db);
      return { ok: true, data: u };
    }
    if (a === 'admin.userSimpan') {
      var uEm = String(p.email || '').trim().toLowerCase();
      var dup = db.users.find(function (x) { return x.email.toLowerCase() === uEm && x.id !== p.id; });
      if (dup) return { ok: false, error: { code: 'DUPLICATE', message: 'Email sudah digunakan akun lain.' } };
      if (p.id) {
        var uOld = db.users.find(function (x) { return x.id === p.id; });
        if (uOld) {
          Object.assign(uOld, { nama_lengkap: p.nama_lengkap, email: uEm, no_wa: p.no_wa || '', asal_sekolah: p.asal_sekolah || 'SMP/MTs', kelas: p.kelas || '9', role: p.role || 'murid', status_aktif: p.status_aktif || 'aktif' });
          if (p.password) uOld.password = p.password;
          save(db);
          return { ok: true, data: { user: uOld } };
        }
      }
      var sandiA = p.password || ('Sitka' + Math.floor(1000 + Math.random() * 9000));
      var uNew = {
        id: 'USR-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
        nama_lengkap: p.nama_lengkap, email: uEm, no_wa: p.no_wa || '',
        asal_sekolah: p.asal_sekolah || 'SMP/MTs', kelas: p.kelas || '9',
        auth_provider: 'email', password: sandiA, role: p.role || 'murid', status_aktif: p.status_aktif || 'aktif',
        created_at: new Date().toISOString()
      };
      db.users.unshift(uNew);
      save(db);
      return { ok: true, data: { user: uNew, sandi_awal: sandiA } };
    }
    if (a === 'admin.userImpor') {
      var itemsImp = Array.isArray(p.items) ? p.items : [];
      var prat = [], plus = 0, upd = 0, skip = 0;
      itemsImp.forEach(function (it, idx) {
        var emI = String(it.email || '').trim().toLowerCase();
        if (!it.nama_lengkap || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emI)) {
          skip++; prat.push({ baris: idx + 1, nama: it.nama_lengkap || '-', email: emI || '-', status: 'Tidak Valid' }); return;
        }
        var exU = db.users.find(function (x) { return x.email.toLowerCase() === emI; });
        if (exU) {
          if (!p.timpa_duplikat) { skip++; prat.push({ baris: idx + 1, nama: it.nama_lengkap, email: emI, status: 'Sudah Terdaftar' }); return; }
          if (!p.dryRun) Object.assign(exU, { nama_lengkap: it.nama_lengkap, no_wa: it.no_wa || exU.no_wa, asal_sekolah: it.asal_sekolah || exU.asal_sekolah, kelas: it.kelas || exU.kelas });
          upd++; prat.push({ baris: idx + 1, nama: it.nama_lengkap, email: emI, status: 'Perbarui Data' }); return;
        }
        if (!p.dryRun) {
          db.users.push({
            id: 'USR-' + Math.random().toString(36).slice(2, 7).toUpperCase(),
            nama_lengkap: it.nama_lengkap, email: emI, no_wa: it.no_wa || '', asal_sekolah: it.asal_sekolah || 'SMP/MTs', kelas: it.kelas || '9',
            auth_provider: 'email', password: it.password || p.default_password || 'Sitka12345', role: 'murid', status_aktif: 'aktif', created_at: new Date().toISOString()
          });
        }
        plus++; prat.push({ baris: idx + 1, nama: it.nama_lengkap, email: emI, status: 'Baru' });
      });
      if (!p.dryRun) save(db);
      return { ok: true, data: { dryRun: !!p.dryRun, total: itemsImp.length, ditambah: plus, diperbarui: upd, dilewati: skip, pratinjau: prat } };
    }
    if (a === 'admin.userHapus') {
      var uIds = Array.isArray(p.ids) ? p.ids : (p.id ? [p.id] : []);
      var u0 = db.users.length;
      db.users = db.users.filter(function (x) { return x.id === user.id || uIds.indexOf(x.id) === -1; });
      save(db);
      return { ok: true, data: { dihapus: u0 - db.users.length } };
    }
    if (a === 'admin.userResetPass') {
      var uR = db.users.find(function (x) { return x.id === p.id; });
      if (!uR) return { ok: false, error: { code: 'NOT_FOUND', message: 'Akun tidak ditemukan.' } };
      var pb = p.password || ('Sitka' + Math.floor(1000 + Math.random() * 9000) + '!');
      uR.password = pb;
      uR.status_aktif = 'aktif';
      save(db);
      return { ok: true, data: { user: uR, password_baru: pb } };
    }
    if (a === 'admin.bersihkanCache') {
      return { ok: true, data: { berhasil: true, waktu: new Date().toISOString() } };
    }
    if (a === 'admin.rahasiaGet') {
      return {
        ok: true,
        data: {
          rahasia: [
            { kunci: 'FONNTE_TOKEN', label: 'Token Fonnte WhatsApp Gateway', publik: false, ada: !!db.rahasia.FONNTE_TOKEN, tersamar: db.rahasia.FONNTE_TOKEN ? 'FNT••••••xyz' : '' },
            { kunci: 'GOOGLE_CLIENT_ID', label: 'Google OAuth Client ID (Sign-In)', publik: true, ada: !!db.rahasia.GOOGLE_CLIENT_ID, tersamar: db.rahasia.GOOGLE_CLIENT_ID },
            { kunci: 'DOC_VERIFY_URL', label: 'URL Portal Verifikasi Dokumen QR', publik: true, ada: !!db.rahasia.DOC_VERIFY_URL, tersamar: db.rahasia.DOC_VERIFY_URL },
            { kunci: 'DOC_VERIFY_SECRET', label: 'Secret HMAC Verifikasi Pusat Doc Engine', publik: false, ada: !!db.rahasia.DOC_VERIFY_SECRET, tersamar: db.rahasia.DOC_VERIFY_SECRET ? 'DOC••••••99a' : '' }
          ],
          pengaturan: db.pengaturan
        }
      };
    }
    if (a === 'admin.rahasiaSimpan') {
      Object.assign(db.rahasia, p.rahasia || {});
      Object.assign(db.pengaturan, p.pengaturan || {});
      if (p.terapkan_jeda_semua && p.pengaturan) {
        if (p.pengaturan.JEDA_DEFAULT_MENIT !== undefined) {
          var jb = Math.max(0, Number(p.pengaturan.JEDA_DEFAULT_MENIT) || 0);
          db.paket.forEach(function (pk) { pk.jeda_transisi_menit = jb; });
        }
        if (p.pengaturan.CAKUPAN_JEDA_DEFAULT) {
          db.paket.forEach(function (pk) { pk.cakupan_jeda = p.pengaturan.CAKUPAN_JEDA_DEFAULT; });
        }
      }
      save(db);
      return { ok: true, data: { berhasil: true } };
    }
    if (a === 'notif.simpanMatriks') {
      db.pengaturan.NOTIF_WA_AKTIF = p.wa_aktif ? 'YA' : 'TIDAK';
      db.pengaturan.NOTIF_EMAIL_AKTIF = p.email_aktif ? 'YA' : 'TIDAK';
      if (p.matriks) db.matriks = p.matriks;
      save(db);
      return { ok: true, data: { berhasil: true } };
    }
    if (a === 'notif.kirimBatchSekarang') {
      return { ok: true, data: { diproses: 0 } };
    }
    if (a === 'notif.status') {
      var defMat = db.matriks || {
        PENDAFTARAN_MASUK: { label: 'Pendaftaran murid baru berhasil', wa: true, email: true, subjek: 'Selamat Datang di SI-TKA SMP/MTs' },
        KODE_AKSES_TERBIT: { label: 'Kode Khusus Pembuka Gembok Premium diterbitkan', wa: true, email: true, subjek: 'Kode Khusus Paket Simulasi Intensif TKA Siap Digunakan' },
        HASIL_SIMULASI_TKA: { label: 'Hasil simulasi TKA selesai dinilai', wa: false, email: true, subjek: 'Hasil Simulasi TKA — {paket}' },
        RESET_SANDI_MURID: { label: 'Reset kata sandi / pemulihan akun murid oleh Admin', wa: true, email: true, subjek: 'Pemulihan Akun & Kata Sandi Baru SI-TKA' },
        KENDALA_MURID_ADMIN: { label: 'Laporan / permintaan bantuan murid ke Admin', wa: true, email: true, subjek: 'Permintaan Bantuan Murid — {kategori}' }
      };
      return { ok: true, data: { wa_aktif: db.pengaturan.NOTIF_WA_AKTIF === 'YA', email_aktif: db.pengaturan.NOTIF_EMAIL_AKTIF === 'YA', fonnte_terpasang: !!db.rahasia.FONNTE_TOKEN, fonnte_tersamar: db.rahasia.FONNTE_TOKEN ? 'FNT••••••xyz' : '', sisa_kuota_email: 100, matriks: defMat, ringkasan: { antri: 0, terkirim: db.antrean.length, gagal: 0 }, antrean: pag(db.antrean, p.page, 10), blast: db.blast } };
    }
    if (a === 'crm.list') return { ok: true, data: pag(db.crm, p.page, 10) };
    if (a === 'crm.sync') return { ok: true, data: { ditambah: 0, diperbarui: db.crm.length } };
    if (a === 'crm.blast') {
      db.blast.unshift({ id: 'BLW-' + Date.now(), Judul: p.judul, Total: db.crm.length, Status: 'Berjalan', Tanggal: new Date().toISOString() });
      save(db);
      return { ok: true, data: { total: db.crm.length } };
    }
    if (a === 'de.list') return { ok: true, data: { templates: db.de_templates, pejabat: db.de_pejabat, dokumen: pag(db.de_dokumen, p.page, 10) } };
    if (a === 'de.terbitkan') {
      var dok = {
        id: 'DOK-' + Date.now().toString().slice(-4), templateId: p.templateId,
        nomor: '00' + (db.de_dokumen.length + 1) + '/SRT-TKA/XII/2026', status: 'TERBIT',
        dataIsian: JSON.stringify(p.dataIsian || {}), penandatangan: JSON.stringify([{ nama: 'Drs. Ahmad Hidayat, M.Pd', jabatan: 'Kepala Program TKA' }]),
        kodeVerifikasi: 'SITKA' + Math.random().toString(36).slice(2, 12).toUpperCase(),
        hashPdf: 'sha256demo' + Date.now().toString(16), terbit: new Date().toISOString(), dibuat: new Date().toISOString()
      };
      db.de_dokumen.unshift(dok);
      save(db);
      return { ok: true, data: dok };
    }
    if (a === 'migrasi.jalankan') {
      return {
        ok: true,
        data: {
          dryRun: p.dryRun !== false,
          sumber: 'Spreadsheet Lama (Simulasi)',
          laporan: [
            { target: 'Users', status: p.dryRun !== false ? 'Hasil Pindai (Dry-Run)' : 'Tersinkronisasi', inserted: 12, updated: 2, skipped: 3 },
            { target: 'Bank_Soal', status: p.dryRun !== false ? 'Hasil Pindai (Dry-Run)' : 'Tersinkronisasi', inserted: 40, updated: 0, skipped: 5 }
          ]
        }
      };
    }
    return { ok: true, data: {} };
  }

  return {
    handle: function (req) {
      return new Promise(function (resolve) {
        var db = load();
        setTimeout(function () {
          if (req.action === 'batch') {
            var calls = (req.payload && req.payload.calls) || [];
            resolve({ ok: true, ms: 42, v: '1.0.0-demo', data: calls.map(function (c) { return execOne({ action: c.action, token: req.token, payload: c.payload }, db); }) });
            return;
          }
          var sesudah = req.payload && req.payload._sesudah;
          var res = execOne(req, db);
          if (res.ok && Array.isArray(sesudah)) {
            var tok = (res.data && res.data.token) || req.token;
            res.sesudah = sesudah.map(function (s) { return execOne({ action: s[0], token: tok, payload: s[1] || {} }, db); });
          }
          res.ms = 35; res.v = '1.0.0-demo';
          resolve(res);
        }, 45);
      });
    }
  };
})();
