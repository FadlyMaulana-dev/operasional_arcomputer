/**
 * ui.js - Dynamic Interface Elements (Modals & Toasts)
 * Updated: Full CRUD with Edit pre-fill, integrated with crud.js
 */

const UI = {
    _onSaveCallback: null,

    init() {
        // Inject modal.css
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'modal.css';
        document.head.appendChild(link);

        // Create containers
        this.overlay = document.createElement('div');
        this.overlay.className = 'modal-overlay';
        this.overlay.onclick = (e) => {
            if (e.target === this.overlay) this.closeModal();
        };

        this.toastContainer = document.createElement('div');
        this.toastContainer.className = 'toast-container';

        document.body.appendChild(this.overlay);
        document.body.appendChild(this.toastContainer);
    },

    /* ─────────────── MODAL ENGINE ─────────────── */
    showModal(title, bodyHtml, onSaveText = 'Simpan Data', onSave = null) {
        this.currentModalTitle = title;
        this._onSaveCallback = onSave;

        const modalBox = document.createElement('div');
        modalBox.className = 'modal-box';

        modalBox.innerHTML = `
            <div class="modal-header">
                <div class="modal-title">${title}</div>
                <div class="modal-close" onclick="UI.closeModal()">✕</div>
            </div>
            <div class="modal-body">
                ${bodyHtml}
            </div>
            <div class="modal-footer">
                <button class="btn btn-secondary" onclick="UI.closeModal()">Batal</button>
                <button class="btn btn-primary" onclick="UI.doSave(this)" id="btnSaveModal">${onSaveText}</button>
            </div>
        `;

        this.overlay.innerHTML = '';
        this.overlay.appendChild(modalBox);

        setTimeout(() => {
            this.overlay.classList.add('active');
        }, 10);
    },

    closeModal() {
        this.overlay.classList.remove('active');
        this._onSaveCallback = null;
    },

    doSave(btn) {
        if (this._onSaveCallback) {
            // Use custom callback if provided
            const result = this._onSaveCallback();
            if (result === false) return; // validation failed

            const initialText = btn.innerText;
            btn.innerHTML = '⏳ Menyimpan...';
            btn.style.opacity = '0.7';
            btn.disabled = true;
            setTimeout(() => {
                this.closeModal();
                this.showToast('Data berhasil disimpan!', 'success');
            }, 600);
        } else {
            // Legacy fallback
            const initialText = btn.innerText;
            btn.innerHTML = '⏳ Menyimpan...';
            btn.style.opacity = '0.7';
            btn.disabled = true;
            setTimeout(() => {
                this.closeModal();
                this.showToast('Data berhasil disimpan!', 'success');
            }, 600);
        }
    },

    doDelete(btn) {
        btn.innerHTML = '⏳ Menghapus...';
        btn.style.opacity = '0.7';
        btn.disabled = true;
        setTimeout(() => {
            this.closeModal();
            this.showToast('Data berhasil dihapus!', 'success');
        }, 600);
    },

    /* ─────────────── CONFIRM DELETE DIALOG ─────────────── */
    showConfirm(message, onConfirm) {
        this.showModal('⚠️ Konfirmasi Hapus', `
            <p style="color:var(--text-secondary);margin:0">${message}</p>
        `, 'Ya, Hapus', () => {
            onConfirm();
            return true;
        });
        setTimeout(() => {
            const btn = document.getElementById('btnSaveModal');
            if (btn) {
                btn.style.background = 'var(--rose)';
                btn.style.boxShadow = '0 4px 12px rgba(244,63,94,0.35)';
            }
        }, 50);
    },

    /* ─────────────── TOAST ─────────────── */
    showToast(msg, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        let icon = type === 'success' ? '✅' : '❌';
        if (type === 'info') icon = 'ℹ️';
        toast.innerHTML = `<span class="toast-icon">${icon}</span><span class="toast-msg">${msg}</span>`;
        this.toastContainer.appendChild(toast);
        setTimeout(() => toast.classList.add('active'), 10);
        setTimeout(() => {
            toast.classList.remove('active');
            setTimeout(() => toast.remove(), 400);
        }, 3000);
    },

    /* ─────────────── FORM HELPERS ─────────────── */
    formGroup(label, inputHtml) {
        return `<div class="form-group"><label class="form-label">${label}</label>${inputHtml}</div>`;
    },
    input(type, name, placeholder, value = '') {
        return `<input type="${type}" class="form-control" name="${name}" placeholder="${placeholder}" value="${value.toString().replace(/"/g, '&quot;')}">`;
    },
    textarea(name, placeholder, value = '') {
        return `<textarea class="form-control" name="${name}" rows="3" placeholder="${placeholder}">${value}</textarea>`;
    },
    select(name, options, selected = '') {
        const opts = options.map(o =>
            `<option value="${o.value}" ${o.value === selected ? 'selected' : ''}>${o.label}</option>`
        ).join('');
        return `<select class="form-control" name="${name}">${opts}</select>`;
    },
    getFormData(selector = '.modal-body') {
        const el = document.querySelector(selector);
        if (!el) return {};
        const out = {};
        el.querySelectorAll('input, select, textarea').forEach(f => {
            if (f.name) out[f.name] = f.value;
        });
        return out;
    },
    required(...fields) {
        for (const f of fields) {
            if (!f || f.trim() === '') return false;
        }
        return true;
    }
};

// Automatis panggil init saat script dimuat
document.addEventListener('DOMContentLoaded', () => UI.init());
// Jika DOM sudah lewat loaded (e.g dimasukkan pada footer)
if (document.readyState === 'interactive' || document.readyState === 'complete') {
    UI.init();
}
