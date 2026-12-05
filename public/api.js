/**
 * api.js — AR Computer API Helper
 * Menggantikan localStorage dengan fetch ke Laravel REST API
 */
const API = {
    BASE: '/api',

    async _req(method, path, body = null) {
        const opts = {
            method,
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
        };
        if (body) opts.body = JSON.stringify(body);
        const res = await fetch(this.BASE + path, opts);
        return res.json();
    },

    get:    (path)        => API._req('GET',    path),
    post:   (path, body)  => API._req('POST',   path, body),
    put:    (path, body)  => API._req('PUT',    path, body),
    delete: (path)        => API._req('DELETE', path),

    // -- Helpers format --
    formatRupiah(n) {
        return 'Rp ' + (parseInt(n) || 0).toLocaleString('id-ID');
    },

    statusBadge(status) {
        const map = {
            'Lunas':     'pill-success',
            'Menunggu':  'pill-warning',
            'Proses':    'pill-info',
            'Selesai':   'pill-success',
            'Batal':     'pill-danger',
            'Kitis':     'pill-danger',
        };
        const cls = map[status] || 'pill-info';
        return `<span class="status-pill ${cls}">${status}</span>`;
    },

    renderTable(tbodyId, data, columns, actions = []) {
        const tbody = document.getElementById(tbodyId);
        if (!tbody) return;
        if (!data || !data.length) {
            const cols = columns.length + (actions.length ? 1 : 0);
            tbody.innerHTML = `<tr><td colspan="${cols}" style="text-align:center;color:var(--text-tertiary);padding:24px">Belum ada data. Silakan tambahkan.</td></tr>`;
            return;
        }
        tbody.innerHTML = data.map(row => {
            const cells = columns.map(col => {
                const val = row[col.key] ?? '';
                const html = col.format ? col.format(val, row) : val;
                return `<td>${html}</td>`;
            }).join('');

            const pkCols = ['id_supplier','id_pelanggan','id_barang','id_kategori','id_servis','id_pembelian','id_penjualan','id_pengguna','id_mutasi'];
            let rowId = '';
            for (const pk of pkCols) if (row[pk]) { rowId = row[pk]; break; }

            const actionCells = actions.map(a =>
                `<button class="arc-action btn-ghost" data-action="${a.action}" data-id="${rowId}" style="font-size:0.8rem;padding:4px 12px;${a.style||''}">${a.label}</button>`
            ).join(' ');

            return `<tr>${cells}${actions.length ? `<td>${actionCells}</td>` : ''}</tr>`;
        }).join('');
    }
};
