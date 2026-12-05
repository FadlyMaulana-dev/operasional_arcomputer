/**
 * AR Computer - Role-Based Access Control (RBAC)
 * Shared utility for all pages.
 */

// Load UI components interactively
window.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('login.html')) return; // No UI needed for login
    const script = document.createElement('script');
    script.src = 'ui.js';
    script.onload = () => { if(window.UI) UI.init(); };
    document.body.appendChild(script);
});

const RBAC = {
    PEMILIK: 'pemilik',
    GUDANG: 'gudang',

    // Get saved role from login
    getRole() {
        return localStorage.getItem('arc_role') || 'gudang';
    },

    // Save role after login
    setRole(role) {
        localStorage.setItem('arc_role', role);
    },

    // Permissions map
    permissions: {
        pemilik: [
            'dashboard', 'pengguna', 'supplier', 'pelanggan',
            'kategori', 'barang', 'penjualan', 'pembelian', 'servis',
            'mutasi', 'stok', 'laporan-penjualan', 'laporan-pembelian',
            'laporan-servis', 'laporan-stok', 'pengaturan'
        ],
        gudang: [
            'dashboard', 'supplier', 'pelanggan',
            'kategori', 'barang', 'pembelian', 'servis',
            'mutasi', 'stok', 'laporan-stok'
        ]
    },

    // Check if current role can access a feature
    can(feature) {
        const role = this.getRole();
        return (this.permissions[role] || []).includes(feature);
    },

    // Redirect if no permission
    requirePermission(feature) {
        if (!this.can(feature)) {
            alert('Anda tidak memiliki akses ke halaman ini.');
            window.location.href = 'index.html';
            return false;
        }
        return true;
    },

    // Build and inject sidebar based on role
    buildSidebar() {
        const role = this.getRole();
        const isPemilik = role === this.PEMILIK;
        const currentPage = window.location.pathname.split('/').pop();

        const navItems = [
            { key: 'dashboard', icon: '📈', label: 'Dashboard', href: 'index.html' },

            // Master Data
            { section: 'MASTER DATA' },
            { key: 'pengguna', icon: '👥', label: 'Pengguna', href: 'pengguna.html', pemilikOnly: true },
            { key: 'supplier', icon: '🏢', label: 'Supplier', href: 'supplier.html' },
            { key: 'pelanggan', icon: '👤', label: 'Pelanggan', href: 'pelanggan.html' },
            { key: 'kategori', icon: '📁', label: 'Kategori Barang', href: 'kategori.html' },
            { key: 'barang', icon: '📦', label: 'Barang', href: 'barang.html' },

            // Transaksi
            { section: 'TRANSAKSI' },
            { key: 'penjualan', icon: '💰', label: 'Penjualan', href: 'penjualan.html', pemilikOnly: true },
            { key: 'pembelian', icon: '🛒', label: 'Pembelian', href: 'pembelian.html' },
            { key: 'servis', icon: '🔧', label: 'Servis', href: 'servis.html' },

            // Inventory
            { section: 'INVENTORY' },
            { key: 'mutasi', icon: '🔄', label: 'Mutasi Stok', href: 'mutasi.html' },
            { key: 'stok', icon: '🗂️', label: 'Stok Barang', href: 'stok.html' },

            // Laporan
            { section: 'LAPORAN' },
            { key: 'laporan-penjualan', icon: '📄', label: 'Lap. Penjualan', href: 'laporan-penjualan.html', pemilikOnly: true },
            { key: 'laporan-pembelian', icon: '📄', label: 'Lap. Pembelian', href: 'laporan-pembelian.html', pemilikOnly: true },
            { key: 'laporan-servis', icon: '📄', label: 'Lap. Servis', href: 'laporan-servis.html', pemilikOnly: true },
            { key: 'laporan-stok', icon: '📄', label: 'Lap. Stok', href: 'laporan-stok.html' },
        ];

        let html = '';
        for (const item of navItems) {
            // Skip pemilikOnly items if user is gudang
            if (item.pemilikOnly && !isPemilik) continue;

            if (item.section) {
                html += `<div class="nav-section-label">${item.section}</div>`;
                continue;
            }

            const hrefFile = item.href.split('#')[0];
            const isActive = hrefFile === currentPage || (currentPage === '' && item.href === 'index.html') ? 'active' : '';
            html += `
                <a href="${item.href}" class="nav-link ${isActive}">
                    <span class="nav-link-icon">${item.icon}</span> ${item.label}
                    ${item.href !== '#' && item.href !== 'index.html' ? '<span class="nav-link-arrow">›</span>' : ''}
                </a>`;
        }
        return html;
    },

    // Inject full sidebar into page
    injectSidebar(activeKey = '') {
        const role = this.getRole();
        const isPemilik = role === this.PEMILIK;
        const roleLabel = isPemilik ? 'Pemilik Sistem' : 'Staf Gudang';
        const avatarColor = isPemilik
            ? 'background:linear-gradient(135deg,#3B82F6,#6366F1)'
            : 'background:linear-gradient(135deg,#10B981,#0891b2)';

        const sidebar = document.getElementById('app-sidebar');
        if (!sidebar) return;

        sidebar.innerHTML = `
            <div class="sidebar-header">
                <div class="brand">
                    <div class="brand-icon">🖥️</div>
                    <div class="brand-text"><h2>AR COMPUTER</h2><span>Operational System</span></div>
                </div>
            </div>
            <div class="sidebar-user">
                <div class="sidebar-user-avatar" style="${avatarColor}">
                    ${isPemilik ? '👑' : '📦'}
                </div>
                <div class="sidebar-user-info">
                    <p>${isPemilik ? 'Admin Pemilik' : 'Admin Gudang'}</p>
                    <span>${roleLabel}</span>
                </div>
            </div>
            <nav class="sidebar-nav">${this.buildSidebar()}</nav>
            <div class="sidebar-footer">
                ${isPemilik ? `<a href="pengguna.html" class="nav-link"><span class="nav-link-icon">⚙️</span> Pengaturan</a>` : ''}
                <a href="login.html" class="nav-link" style="color:#f87171" onclick="RBAC.logout()">
                    <span class="nav-link-icon">🚪</span> Keluar
                </a>
            </div>`;
    },

    // Inject topbar user info
    injectTopbar() {
        const role = this.getRole();
        const isPemilik = role === this.PEMILIK;
        const el = document.getElementById('topbar-user-info');
        if (el) {
            el.innerHTML = `
                <p>${isPemilik ? 'Admin Pemilik' : 'Admin Gudang'}</p>
                <span>${isPemilik ? 'Pemilik' : 'Gudang'}</span>`;
        }
        const avatar = document.getElementById('topbar-avatar');
        if (avatar) {
            avatar.textContent = isPemilik ? '👑' : '📦';
            avatar.style.background = isPemilik
                ? 'linear-gradient(135deg,#3B82F6,#6366F1)'
                : 'linear-gradient(135deg,#10B981,#0891b2)';
        }
    },

    logout() {
        localStorage.removeItem('arc_role');
    }
};
