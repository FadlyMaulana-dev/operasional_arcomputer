/**
 * crud.js — AR Computer CRUD Engine (localStorage)
 * Handles all Create / Read / Update / Delete for every module.
 */
const ARC = {

    /* ──────────────────── STORAGE LAYER ──────────────────── */
    _save(key, data) {
        localStorage.setItem(key, JSON.stringify(data));
    },
    _load(key) {
        return JSON.parse(localStorage.getItem(key) || '[]');
    },

    /* ──────────────────── ID GENERATOR ──────────────────── */
    genId(prefix, key) {
        const all = this._load(key);
        const n   = (all.length + 1).toString().padStart(3, '0');
        return `${prefix}-${n}`;
    },

    /* ──────────────────── GENERIC CRUD ──────────────────── */
    getAll(key) { return this._load(key); },

    getById(key, id, idField = 'id') {
        return this._load(key).find(r => r[idField] === id) || null;
    },

    create(key, record) {
        const data = this._load(key);
        data.unshift(record);
        this._save(key, data);
        return record;
    },

    update(key, id, changes, idField = 'id') {
        const data = this._load(key);
        const idx  = data.findIndex(r => r[idField] === id);
        if (idx !== -1) { data[idx] = { ...data[idx], ...changes }; this._save(key, data); }
        return data[idx] || null;
    },

    delete(key, id, idField = 'id') {
        const data = this._load(key).filter(r => r[idField] !== id);
        this._save(key, data);
    },

    /* ──────────────────── TABLE RENDERER ──────────────────── */
    /**
     * renderTable(tbodyId, records, columns, rowActions)
     *
     * columns  = [{ key, label, format }]
     * rowActions = [{label, cls, handler(record)}]
     */
    renderTable(tbodyId, records, columns, rowActions = []) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;
        tbody.innerHTML = '';

        if (!records.length) {
            tbody.innerHTML = `<tr><td colspan="${columns.length + (rowActions.length ? 1 : 0)}"
                style="text-align:center;padding:24px;color:var(--text-tertiary)">
                Belum ada data. Silakan tambahkan.</td></tr>`;
            return;
        }

        records.forEach(rec => {
            const tr = document.createElement('tr');
            tr.dataset.id = rec.id || rec[Object.keys(rec)[0]];

            let cells = columns.map(col => {
                const val = rec[col.key] !== undefined ? rec[col.key] : '-';
                return `<td>${col.format ? col.format(val, rec) : val}</td>`;
            }).join('');

            if (rowActions.length) {
                const btns = rowActions.map(a =>
                    `<button class="btn-ghost arc-action" data-action="${a.action}"
                        data-id="${rec.id || rec[Object.keys(rec)[0]]}"
                        style="${a.style||''}">${a.label}</button>`
                ).join(' ');
                cells += `<td><div style="display:flex;gap:6px">${btns}</div></td>`;
            }

            tr.innerHTML = cells;
            tbody.appendChild(tr);
        });
    },

    /* ──────────────────── MODULES ──────────────────── */

    // ---- SUPPLIER ----
    supplierKey: 'arc_supplier2',
    loadSupplier() {
        // migrate old key if needed
        const old = JSON.parse(localStorage.getItem('arc_suppliers') || '[]');
        if (old.length && !this._load(this.supplierKey).length) {
            old.forEach(s => this.create(this.supplierKey, {
                id: this.genId('SUP', this.supplierKey),
                nama: s.name, hp: s.phone, alamat: s.address
            }));
        }
        return this.getAll(this.supplierKey);
    },
    saveSupplier(data)          { return this.create(this.supplierKey, data); },
    updateSupplier(id, changes) { return this.update(this.supplierKey, id, changes); },
    deleteSupplier(id)          { return this.delete(this.supplierKey, id); },

    // ---- PELANGGAN ----
    pelangganKey: 'arc_pelanggan2',
    loadPelanggan() {
        const old = JSON.parse(localStorage.getItem('arc_pelanggan') || '[]');
        if (old.length && !this._load(this.pelangganKey).length) {
            old.forEach(p => this.create(this.pelangganKey, {
                id: this.genId('PLG', this.pelangganKey),
                nama: p.name, hp: p.phone, alamat: '', email: ''
            }));
        }
        return this.getAll(this.pelangganKey);
    },
    savePelanggan(data)          { return this.create(this.pelangganKey, data); },
    updatePelanggan(id, changes) { return this.update(this.pelangganKey, id, changes); },
    deletePelanggan(id)          { return this.delete(this.pelangganKey, id); },

    // ---- PENGGUNA ----
    penggunaKey: 'arc_pengguna2',
    loadPengguna() {
        if (!this._load(this.penggunaKey).length) {
            // seed default accounts
            this._save(this.penggunaKey, [
                { id: 'USR-001', username: 'admin_ar',    role: 'pemilik', password: 'admin123' },
                { id: 'USR-002', username: 'gudang_atox', role: 'gudang',  password: 'gudang123' }
            ]);
        }
        return this.getAll(this.penggunaKey);
    },
    savePengguna(data)          { return this.create(this.penggunaKey, data); },
    updatePengguna(id, changes) { return this.update(this.penggunaKey, id, changes); },
    deletePengguna(id)          { return this.delete(this.penggunaKey, id); },

    // ---- BARANG / INVENTORY ----
    barangKey: 'arc_barang2',
    loadBarang() {
        if (!this._load(this.barangKey).length) {
            this._save(this.barangKey, [
                { id:'BRG-001', nama:'SSD Samsung 980', kategori:'Penyimpanan', harga_beli:800000, harga_jual:1050000, stok:2 }
            ]);
        }
        return this.getAll(this.barangKey);
    },
    saveBarang(data)          { return this.create(this.barangKey, data); },
    updateBarang(id, changes) { return this.update(this.barangKey, id, changes); },
    deleteBarang(id)          { return this.delete(this.barangKey, id); },

    // ---- KATEGORI ----
    kategoriKey: 'arc_kategori2',
    loadKategori() {
        if (!this._load(this.kategoriKey).length) {
            this._save(this.kategoriKey, [
                { id:'KAT-001', nama:'Peralatan Kantor' },
                { id:'KAT-002', nama:'Komponen PC' },
                { id:'KAT-003', nama:'Aksesoris TIK' }
            ]);
        }
        return this.getAll(this.kategoriKey);
    },
    saveKategori(data)          { return this.create(this.kategoriKey, data); },
    updateKategori(id, changes) { return this.update(this.kategoriKey, id, changes); },
    deleteKategori(id)          { return this.delete(this.kategoriKey, id); },

    // ---- SERVIS ----
    servisKey: 'arc_servis2',
    loadServis() {
        if (!this._load(this.servisKey).length) {
            this._save(this.servisKey, [
                { id:'SRV-001', pelanggan:'Andi Wijaya',    keluhan:'Laptop mati total', status:'Proses',         tanggal: new Date().toLocaleDateString('id-ID') },
                { id:'SRV-002', pelanggan:'Siti Nurhaliza', keluhan:'LCD bergaris',      status:'Menunggu Part',   tanggal: new Date().toLocaleDateString('id-ID') }
            ]);
        }
        return this.getAll(this.servisKey);
    },
    saveServis(data)          { return this.create(this.servisKey, data); },
    updateServis(id, changes) { return this.update(this.servisKey, id, changes); },
    deleteServis(id)          { return this.delete(this.servisKey, id); },

    // ---- PEMBELIAN ----
    pembelianKey: 'arc_pembelian2',
    loadPembelian() {
        if (!this._load(this.pembelianKey).length) {
            this._save(this.pembelianKey, [
                { id:'BELI-5001', supplier:'PT. Indodata Prima', tanggal:'05 Jun 2026', total:'Rp 15.400.000', barang:'SSD Samsung x5' },
                { id:'BELI-5002', supplier:'CV. Global Tech',    tanggal:'03 Jun 2026', total:'Rp 8.200.000',  barang:'RAM DDR4 x10'  }
            ]);
        }
        return this.getAll(this.pembelianKey);
    },
    savePembelian(data)   { return this.create(this.pembelianKey, data); },
    deletePembelian(id)   { return this.delete(this.pembelianKey, id); },

    // ---- PENJUALAN ----
    penjualanKey: 'arc_penjualan2',
    loadPenjualan() {
        if (!this._load(this.penjualanKey).length) {
            this._save(this.penjualanKey, [
                { id:'TRX-001', pelanggan:'Andi Wijaya',  tanggal:'10 Jun 2026', total:'Rp 2.850.000', status:'Lunas' },
                { id:'TRX-002', pelanggan:'Budi Santoso', tanggal:'10 Jun 2026', total:'Rp 1.250.000', status:'Lunas' }
            ]);
        }
        return this.getAll(this.penjualanKey);
    },
    savePenjualan(data)  { return this.create(this.penjualanKey, data); },
    deletePenjualan(id)  { return this.delete(this.penjualanKey, id); },

    /* ──────────────────── FORMAT HELPERS ──────────────────── */
    formatRupiah(n) {
        return 'Rp ' + parseInt(n || 0).toLocaleString('id-ID');
    },
    statusBadge(status) {
        const map = {
            'Proses':         'pill-warning',
            'Menunggu Part':  'pill-blue',
            'Selesai':        'pill-success',
            'Sudah Diambil':  'pill-success',
            'Menunggu Antrian': '',
            'Lunas':          'pill-success',
            'Belum Lunas':    'pill-danger'
        };
        const cls = map[status] || '';
        return `<span class="status-pill ${cls}">${status}</span>`;
    }
};
