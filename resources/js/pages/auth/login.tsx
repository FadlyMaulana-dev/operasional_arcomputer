import { Form, Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CheckCircle2,
    Info,
    Lock,
    Shield,
    ShoppingBag,
    Store,
    UserCheck,
    Wrench,
} from 'lucide-react';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type {KeyboardEvent, ReactNode} from 'react';
import { createPortal } from 'react-dom';
import AppLogoIcon from '@/components/app-logo-icon';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
};

type Role = 'admin' | 'pemilik' | 'gudang' | 'service' | 'penjualan';

const roleList = [
    { id: 'admin' as Role, label: 'Admin', desc: 'Kelola operasional, pengguna, dan laporan seluruh cabang.', icon: Store },
    {
        id: 'pemilik' as Role,
        label: 'Pemilik',
        desc: 'Ringkasan usaha dan persetujuan pembelian, transfer, serta opname.',
        icon: Shield,
    },
    {
        id: 'gudang' as Role,
        label: 'Gudang',
        desc: 'Katalog barang, stok cabang Anda, transfer, dan opname.',
        icon: Store,
    },
    {
        id: 'penjualan' as Role,
        label: 'Kasir',
        desc: 'Penjualan kasir (POS) dan data pelanggan.',
        icon: ShoppingBag,
    },
    {
        id: 'service' as Role,
        label: 'Teknisi',
        desc: 'Penerimaan unit servis, diagnosa, dan sparepart.',
        icon: Wrench,
    },
];

const css = `
.arl {
    --bg: #f3f6fc;
    --surface: #ffffff;
    --ink: #0b1220;
    --muted: #596478;
    --line: #dfe5f0;
    --field: #f6f8fc;
    --brand: #1f4bea;
    --brand-soft: #e9efff;
    --hero: #1536c4;
    --amber: #ffc53d;
    --amber-ink: #5c4200;
    --ok: #0f8a5f;
    --danger: #d92d20;
    position: fixed;
    inset: 0;
    z-index: 9999;
    overflow-x: hidden;
    overflow-y: auto;
    background: var(--bg);
    color: var(--ink);
    font-family: 'Figtree', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
}
.dark .arl {
    --bg: #0a0f1c;
    --surface: #0f1626;
    --ink: #eef2fa;
    --muted: #9aa6bd;
    --line: #202c44;
    --field: #131c30;
    --brand: #5b83ff;
    --brand-soft: #16254d;
    --hero: #0f2a9e;
}
.arl *, .arl *::before, .arl *::after { box-sizing: border-box; }
.arl h1, .arl h2, .arl p { margin: 0; }

.arl-wrap {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    width: 100%;
    min-height: 100%;
}

/* ---------- Panel kiri ---------- */
.arl-hero {
    position: relative;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 24px;
    padding: 24px 20px 28px;
    background: var(--hero);
    color: #fff;
}
.arl-traces {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    color: rgba(255, 255, 255, 0.14);
    pointer-events: none;
}
.arl-hero > *:not(.arl-traces) { position: relative; z-index: 1; }

.arl-brand { display: flex; align-items: center; gap: 12px; }
.arl-logo, .arl-logo img { width: 46px; height: 46px; }
.arl-brand-name { font-weight: 700; font-size: 18px; line-height: 1.1; letter-spacing: -0.01em; }
.arl-brand-sub { margin-top: 3px; font-size: 13px; color: rgba(255, 255, 255, 0.78); }

.arl-title {
    font-family: 'Bricolage Grotesque', 'Figtree', ui-sans-serif, system-ui, sans-serif;
    font-weight: 800;
    font-size: clamp(28px, 6vw, 40px);
    line-height: 1.08;
    letter-spacing: -0.03em;
    max-width: 14ch;
}
.arl-lead {
    display: none;
    margin-top: 18px;
    max-width: 46ch;
    font-size: 17px;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.84);
}
.arl-preview, .arl-foot { display: none; }

/* ---------- Kartu contoh tampilan ---------- */
.arl-card {
    background: var(--surface);
    color: var(--ink);
    border-radius: 18px;
    box-shadow: 0 24px 60px rgba(4, 12, 64, 0.38);
    padding: 16px 18px;
}
.arl-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 8px;
    font-weight: 700;
    font-size: 15px;
}
.arl-sample { font-weight: 500; font-size: 12px; color: var(--muted); }
.arl-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;
    padding: 11px 0;
    border-top: 1px solid var(--line);
}
.arl-row b { display: block; font-size: 14px; font-weight: 600; }
.arl-row small { display: block; margin-top: 2px; font-size: 12.5px; color: var(--muted); }
.arl-qty { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; font-variant-numeric: tabular-nums; }
.arl-bar { width: 72px; height: 6px; border-radius: 99px; background: var(--line); overflow: hidden; }
.arl-bar i { display: block; height: 100%; border-radius: 99px; background: var(--brand); }
.arl-low .arl-bar i { background: var(--amber); }
.arl-tag {
    padding: 3px 9px;
    border-radius: 99px;
    background: var(--amber);
    color: var(--amber-ink);
    font-size: 12px;
    font-weight: 700;
}
.arl-card-service { margin: -14px 0 0 48px; }
.arl-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; margin: 12px 0 8px; }
.arl-steps i { height: 6px; border-radius: 99px; background: var(--line); }
.arl-steps i.on { background: var(--ok); }
.arl-step-label { display: flex; justify-content: space-between; font-size: 12.5px; color: var(--muted); }
.arl-step-label strong { color: var(--ok); font-weight: 700; }

/* ---------- Panel kanan ---------- */
.arl-side {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 28px 20px 40px;
    background: var(--surface);
}
.arl-box { width: 100%; max-width: 420px; margin-block: auto; }
.arl-h2 {
    font-family: 'Bricolage Grotesque', 'Figtree', ui-sans-serif, system-ui, sans-serif;
    font-weight: 800;
    font-size: 34px;
    line-height: 1.1;
    letter-spacing: -0.03em;
}
.arl-sub { margin-top: 8px; font-size: 15px; line-height: 1.5; color: var(--muted); }
.arl-form { margin-top: 28px; display: grid; gap: 20px; }

.arl-label { display: block; margin-bottom: 8px; font-size: 14px; font-weight: 600; color: var(--ink); }
.arl-flash {
    margin-top: 20px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 14px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--ok) 35%, transparent);
    background: color-mix(in srgb, var(--ok) 10%, transparent);
    color: var(--ok);
    font-size: 14px;
    font-weight: 600;
}

.arl-roles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.arl-role {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
    padding: 12px;
    border-radius: 14px;
    border: 1.5px solid var(--line);
    background: var(--field);
    color: var(--ink);
    text-align: left;
    cursor: pointer;
    font: inherit;
    transition: border-color 0.15s, background 0.15s, transform 0.15s;
}
.arl-role:hover:not(:disabled) { border-color: color-mix(in srgb, var(--brand) 45%, var(--line)); }
.arl-role:active:not(:disabled) { transform: scale(0.98); }
.arl-role[aria-checked='true'] { border-color: var(--brand); background: var(--brand-soft); }
.arl-role-ico {
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 10px;
    background: var(--surface);
    border: 1px solid var(--line);
    color: var(--muted);
    transition: background 0.15s, color 0.15s, border-color 0.15s;
}
.arl-role[aria-checked='true'] .arl-role-ico { background: var(--brand); border-color: var(--brand); color: #fff; }
.arl-role-name { font-size: 14px; font-weight: 700; }
.arl-role-desc { margin-top: 10px; min-height: 40px; font-size: 14px; line-height: 1.45; color: var(--muted); }

.arl-field { position: relative; }
.arl-field > svg {
    position: absolute;
    z-index: 2;
    left: 14px;
    top: 24px;
    transform: translateY(-50%);
    width: 18px;
    height: 18px;
    color: var(--muted);
    pointer-events: none;
}
.arl .arl-input {
    display: block;
    width: 100%;
    min-width: 0;
    height: 48px;
    padding: 0 14px 0 44px;
    border-radius: 12px;
    border: 1.5px solid var(--line);
    background: var(--field);
    color: var(--ink);
    font-size: 15px;
    box-shadow: none;
    transition: border-color 0.15s, background 0.15s, box-shadow 0.15s;
}
.arl .arl-input::placeholder { color: color-mix(in srgb, var(--muted) 75%, transparent); }
.arl .arl-input:focus,
.arl .arl-input:focus-visible {
    outline: none;
    border-color: var(--brand);
    background: var(--surface);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--brand) 18%, transparent);
}
.arl .arl-input[aria-invalid='true'] { border-color: var(--danger); }
.arl .arl-input-pw { padding-right: 48px; }

.arl-row-between { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.arl-link { font-size: 14px; font-weight: 600; color: var(--brand); text-decoration: none; }
.arl-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.arl-remember { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--muted); cursor: pointer; user-select: none; }

.arl .arl-submit {
    width: 100%;
    height: 50px;
    border-radius: 12px;
    border: 0;
    background: var(--brand);
    color: #fff;
    font-size: 16px;
    font-weight: 700;
    box-shadow: 0 10px 24px color-mix(in srgb, var(--brand) 35%, transparent);
    transition: filter 0.15s, transform 0.15s, box-shadow 0.15s;
}
.arl .arl-submit:hover:not(:disabled) { filter: brightness(0.93); transform: translateY(-1px); }
.arl .arl-submit:active:not(:disabled) { transform: translateY(0); }
.arl .arl-submit:disabled { opacity: 0.75; }
.arl-submit-in { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }

.arl-note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 14px;
    border-radius: 12px;
    background: var(--field);
    border: 1px solid var(--line);
    font-size: 14px;
    line-height: 1.5;
    color: var(--muted);
}
.arl-note svg { flex: none; margin-top: 2px; width: 18px; height: 18px; color: var(--brand); }
.arl-note strong { color: var(--ink); }

.arl button:focus-visible, .arl a:focus-visible, .arl [role='checkbox']:focus-visible {
    outline: 2px solid var(--brand);
    outline-offset: 2px;
}

/* ---------- Desktop ---------- */
@media (min-width: 1024px) {
    .arl-wrap { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); }
    .arl-hero { padding: clamp(36px, 4.5vw, 72px); gap: 32px; }
    .arl-title { font-size: clamp(42px, 4.4vw, 68px); max-width: 12ch; }
    .arl-lead { display: block; }
    .arl-preview { display: block; width: 100%; max-width: 440px; }
    .arl-foot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 13px; color: rgba(255, 255, 255, 0.72); }
    .arl-side { padding: clamp(32px, 4vw, 72px); }
    .arl-preview .arl-card { animation: arl-rise 0.7s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
    .arl-preview .arl-card-service { animation-delay: 0.18s; }
}
@media (max-width: 479px) {
    .arl-role { flex-direction: row; align-items: center; padding: 9px; gap: 7px; }
    .arl-role:last-child { grid-column: 1 / -1; }
}
@media (min-width: 480px) {
    .arl-roles { grid-template-columns: repeat(5, minmax(0, 1fr)); }
    .arl-role { align-items: center; padding-inline: 4px; }
    .arl-role-name { font-size: 13px; }
}
@keyframes arl-rise {
    from { opacity: 0; transform: translateY(18px); }
    to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
    .arl *, .arl *::before, .arl *::after { animation: none !important; transition: none !important; }
}
`;

const subscribe = () => () => {};

export default function Login({ status, canResetPassword }: Props) {
    const [selectedRole, setSelectedRole] = useState<Role>('admin');
    const mounted = useSyncExternalStore(subscribe, () => true, () => false);
    const currentYear = new Date().getFullYear();
    const activeRole = roleList.find((r) => r.id === selectedRole) ?? roleList[0];

    // Dirender ke document.body agar tidak terpengaruh layout/CSS induk mana pun.
    useEffect(() => {
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.body.style.overflow = previous;
        };
    }, []);

    const onRoleKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        let next = index;

        if (event.key in step) {
            next = (index + step[event.key] + roleList.length) % roleList.length;
        } else if (event.key === 'Home') {
            next = 0;
        } else if (event.key === 'End') {
            next = roleList.length - 1;
        } else {
            return;
        }

        event.preventDefault();
        setSelectedRole(roleList[next].id);
        event.currentTarget.parentElement
            ?.querySelectorAll<HTMLButtonElement>('button[role=radio]')[next]
            ?.focus();
    };

    const page = (
        <div className="arl">
            <style>{css}</style>

            <div className="arl-wrap">
                {/* ============ Panel kiri: identitas & contoh tampilan ============ */}
                <section className="arl-hero">
                    <svg className="arl-traces" viewBox="0 0 800 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M-20 140 H180 L240 200 H420 L470 150 H820" />
                            <path d="M-20 260 H90 L150 320 H330 L380 370 H820" />
                            <path d="M-20 560 H140 L200 620 H360 L420 560 H620 L680 620 H820" />
                            <path d="M-20 700 H220 L280 760 H500 L560 700 H820" />
                            <path d="M120 -20 V70 L170 120 V300" />
                            <path d="M600 -20 V200 L650 250 V520 L700 570 V920" />
                        </g>
                        <g fill="currentColor">
                            <circle cx="180" cy="140" r="5" />
                            <circle cx="470" cy="150" r="5" />
                            <circle cx="330" cy="320" r="5" />
                            <circle cx="140" cy="560" r="5" />
                            <circle cx="620" cy="560" r="5" />
                            <circle cx="500" cy="760" r="5" />
                            <circle cx="170" cy="300" r="5" />
                            <circle cx="650" cy="520" r="5" />
                        </g>
                    </svg>

                    <div className="arl-brand">
                        <div className="arl-logo">
                            <AppLogoIcon alt="" />
                        </div>
                        <div>
                            <div className="arl-brand-name">AR Computer</div>
                            <div className="arl-brand-sub">Operasional & inventori terpadu</div>
                        </div>
                    </div>

                    <div>
                        <h1 className="arl-title">Stok, kasir, dan servis dalam satu layar.</h1>
                        <p className="arl-lead">
                            Pantau persediaan semua cabang, layani pelanggan di kasir, dan lacak pekerjaan teknisi
                            tanpa berpindah aplikasi.
                        </p>
                    </div>

                    <div className="arl-preview" aria-hidden="true">
                        <div className="arl-card">
                            <div className="arl-card-head">
                                <span>Stok cabang</span>
                                <span className="arl-sample">Contoh tampilan</span>
                            </div>
                            <div className="arl-row">
                                <div>
                                    <b>RAM DDR5 16 GB</b>
                                    <small>Gudang pusat</small>
                                </div>
                                <div className="arl-qty">
                                    <span className="arl-bar"><i style={{ width: '78%' }} /></span>
                                    24
                                </div>
                            </div>
                            <div className="arl-row arl-low">
                                <div>
                                    <b>SSD NVMe 512 GB</b>
                                    <small><span className="arl-tag">Menipis</span></small>
                                </div>
                                <div className="arl-qty">
                                    <span className="arl-bar"><i style={{ width: '16%' }} /></span>
                                    3
                                </div>
                            </div>
                            <div className="arl-row">
                                <div>
                                    <b>Charger laptop 65 W</b>
                                    <small>Etalase kasir</small>
                                </div>
                                <div className="arl-qty">
                                    <span className="arl-bar"><i style={{ width: '92%' }} /></span>
                                    41
                                </div>
                            </div>
                        </div>

                        <div className="arl-card arl-card-service">
                            <div className="arl-card-head">
                                <span>Servis laptop Asus A416</span>
                            </div>
                            <div className="arl-steps">
                                <i className="on" />
                                <i className="on" />
                                <i className="on" />
                                <i />
                            </div>
                            <div className="arl-step-label">
                                <span>Ganti SSD dan instal ulang</span>
                                <strong>Dikerjakan</strong>
                            </div>
                        </div>
                    </div>

                    <div className="arl-foot">
                        <span>© {currentYear} AR Computer System</span>
                        <span>Bantul • Kotagede</span>
                    </div>
                </section>

                {/* ============ Panel kanan: form masuk ============ */}
                <section className="arl-side">
                    <div className="arl-box">
                        <h2 className="arl-h2">Masuk</h2>
                        <p className="arl-sub">Pilih peran dan masuk dengan akun Anda. Cabang mengikuti penugasan akun.</p>

                        {status && (
                            <div role="status" className="arl-flash">
                                <CheckCircle2 size={18} />
                                <span>{status}</span>
                            </div>
                        )}

                        <Form
                            {...store.form()}
                            transform={data => ({ ...data, username: String(data.username ?? '').trim() })}
                            resetOnSuccess={['password']}
                            className="arl-form"
                            aria-label="Form masuk AR Computer"
                        >
                            {({ processing, errors }) => (
                                <>
                                    {/* Peran */}
                                    <div>
                                        <span className="arl-label" id="arl-role-label">Peran</span>
                                        <input type="hidden" name="role" value={selectedRole} />
                                        <div
                                            className="arl-roles"
                                            role="radiogroup"
                                            aria-labelledby="arl-role-label"
                                            aria-describedby={errors.role ? 'role-error' : undefined}
                                        >
                                            {roleList.map((role, index) => {
                                                const Icon = role.icon;
                                                const isSelected = selectedRole === role.id;

                                                return (
                                                    <button
                                                        key={role.id}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={isSelected}
                                                        tabIndex={isSelected ? 0 : -1}
                                                        disabled={processing}
                                                        className="arl-role"
                                                        onClick={() => setSelectedRole(role.id)}
                                                        onKeyDown={(event) => onRoleKey(event, index)}
                                                    >
                                                        <span className="arl-role-ico">
                                                            <Icon size={18} />
                                                        </span>
                                                        <span className="arl-role-name">{role.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <p className="arl-role-desc" aria-live="polite">{activeRole.desc}</p>
                                        <InputError id="role-error" message={errors.role} />
                                    </div>

                                    {/* Nama pengguna */}
                                    <div>
                                        <Label htmlFor="username" className="arl-label">Nama pengguna</Label>
                                        <div className="arl-field">
                                            <UserCheck aria-hidden="true" />
                                            <Input
                                                id="username"
                                                type="text"
                                                name="username"
                                                required
                                                readOnly={processing}
                                                autoComplete="username"
                                                autoCapitalize="none"
                                                spellCheck={false}
                                                placeholder="Masukkan nama pengguna"
                                                aria-invalid={Boolean(errors.username)}
                                                aria-describedby={errors.username ? 'username-error' : undefined}
                                                className="arl-input"
                                            />
                                        </div>
                                        <InputError id="username-error" message={errors.username === 'These credentials do not match our records.' ? 'Nama pengguna atau kata sandi tidak cocok. Periksa isian otomatis dan gunakan ikon mata untuk memeriksa kata sandi.' : errors.username} />
                                    </div>

                                    {/* Kata sandi */}
                                    <div>
                                        <div className="arl-row-between" style={{ marginBottom: 8 }}>
                                            <Label htmlFor="password" className="arl-label" style={{ marginBottom: 0 }}>
                                                Kata sandi
                                            </Label>
                                            {canResetPassword && (
                                                <Link href={request().url} className="arl-link">
                                                    Lupa kata sandi?
                                                </Link>
                                            )}
                                        </div>
                                        <div className="arl-field">
                                            <Lock aria-hidden="true" />
                                            <PasswordInput
                                                id="password"
                                                name="password"
                                                required
                                                readOnly={processing}
                                                autoComplete="current-password"
                                                placeholder="Masukkan kata sandi"
                                                aria-invalid={Boolean(errors.password)}
                                                aria-describedby={errors.password ? 'password-error' : undefined}
                                                className="arl-input arl-input-pw"
                                            />
                                        </div>
                                        <InputError id="password-error" message={errors.password} />
                                    </div>

                                    {/* Ingat saya */}
                                    <label className="arl-remember" htmlFor="remember">
                                        <Checkbox id="remember" name="remember" value="1" disabled={processing} />
                                        <span>Ingat saya di perangkat ini</span>
                                    </label>

                                    {/* Tombol */}
                                    <Button type="submit" disabled={processing} className="arl-submit">
                                        {processing ? (
                                            <span className="arl-submit-in">
                                                <Spinner />
                                                <span>Memeriksa akun...</span>
                                            </span>
                                        ) : (
                                            <span className="arl-submit-in">
                                                <span>Masuk</span>
                                                <ArrowRight size={18} />
                                            </span>
                                        )}
                                    </Button>

                                    {/* Info */}
                                    <div className="arl-note">
                                        <Info aria-hidden="true" />
                                        <p>
                                            Belum punya akun? Akun baru hanya bisa dibuat oleh <strong>Pemilik</strong>.
                                        </p>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>
                </section>
            </div>
        </div>
    );

    return (
        <>
            <Head title="Masuk - AR Computer System">
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    rel="stylesheet"
                    href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700..800&family=Figtree:wght@400..700&display=swap"
                />
            </Head>
            {mounted ? createPortal(page, document.body) : null}
        </>
    );
}

// Tanpa pembungkus layout bawaan.
Login.layout = (page: ReactNode) => page;
