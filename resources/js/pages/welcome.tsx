import { Head, Link, usePage } from '@inertiajs/react';
import { dashboard, login } from '@/routes';
import { ArrowRight, Box, Package, Users, Wrench, BarChart3, ShieldCheck, Zap } from 'lucide-react';

export default function Welcome() {
    const { auth } = usePage().props;

    const features = [
        {
            icon: <Package size={20} />,
            iconColor: '#6366f1',
            iconBg: 'rgba(99,102,241,0.15)',
            title: 'Manajemen Inventori',
            desc: 'Pantau stok real-time di semua lokasi, notifikasi barang menipis, dan kelola transfer antar gudang.',
        },
        {
            icon: <BarChart3 size={20} />,
            iconColor: '#3b82f6',
            iconBg: 'rgba(59,130,246,0.15)',
            title: 'Kasir & Penjualan',
            desc: 'Proses transaksi cepat, riwayat penjualan lengkap, dan laporan pendapatan harian.',
        },
        {
            icon: <Wrench size={20} />,
            iconColor: '#14b8a6',
            iconBg: 'rgba(20,184,166,0.15)',
            title: 'Manajemen Servis',
            desc: 'Lacak status perbaikan, assign teknisi, dan kirim notifikasi otomatis ke pelanggan.',
        },
        {
            icon: <Users size={20} />,
            iconColor: '#f59e0b',
            iconBg: 'rgba(245,158,11,0.15)',
            title: 'Data Pelanggan',
            desc: 'Simpan riwayat pembelian dan servis, kelola kontak, pantau loyalitas pelanggan.',
        },
        {
            icon: <ShieldCheck size={20} />,
            iconColor: '#10b981',
            iconBg: 'rgba(16,185,129,0.15)',
            title: 'Kontrol Akses Peran',
            desc: 'Pemilik, Gudang, Kasir, Teknisi — setiap peran punya akses yang sesuai.',
        },
        {
            icon: <Zap size={20} />,
            iconColor: '#a855f7',
            iconBg: 'rgba(168,85,247,0.15)',
            title: 'Laporan & Analitik',
            desc: 'Dashboard real-time dengan grafik stok, penjualan harian, dan ringkasan operasional.',
        },
    ];

    const stats = [
        { num: '4', label: 'Peran Pengguna' },
        { num: '∞', label: 'Produk Tercatat' },
        { num: '24/7', label: 'Akses Sistem' },
        { num: '100%', label: 'Data Aman' },
    ];

    return (
        <>
            <Head title="AR Computer — Sistem Operasional" />
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

                .wl-root {
                    font-family: 'Inter', sans-serif;
                    min-height: 100vh;
                    background: linear-gradient(135deg, #050d1a 0%, #0a1628 35%, #0d1b3e 65%, #080f20 100%);
                    color: #fff;
                    overflow-x: hidden;
                    position: relative;
                }
                .wl-grid {
                    position: fixed;
                    inset: 0;
                    background-image:
                        linear-gradient(rgba(99,102,241,0.06) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(99,102,241,0.06) 1px, transparent 1px);
                    background-size: 60px 60px;
                    animation: gridMove 25s linear infinite;
                    pointer-events: none;
                }
                @keyframes gridMove {
                    0% { transform: translate(0,0); }
                    100% { transform: translate(60px,60px); }
                }
                .wl-orb1 {
                    position: fixed; pointer-events: none;
                    width: 700px; height: 700px; border-radius: 50%;
                    background: radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 65%);
                    top: -200px; left: -150px;
                    animation: orb1 9s ease-in-out infinite;
                }
                .wl-orb2 {
                    position: fixed; pointer-events: none;
                    width: 500px; height: 500px; border-radius: 50%;
                    background: radial-gradient(circle, rgba(59,130,246,0.14) 0%, transparent 65%);
                    bottom: -100px; right: -100px;
                    animation: orb2 11s ease-in-out infinite;
                }
                .wl-orb3 {
                    position: fixed; pointer-events: none;
                    width: 350px; height: 350px; border-radius: 50%;
                    background: radial-gradient(circle, rgba(168,85,247,0.1) 0%, transparent 65%);
                    top: 40%; right: 15%;
                    animation: orb3 13s ease-in-out infinite;
                }
                @keyframes orb1 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(30px,40px) scale(1.05)} }
                @keyframes orb2 { 0%,100%{transform:translate(0,0) scale(1)} 50%{transform:translate(-30px,-30px) scale(1.08)} }
                @keyframes orb3 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(20px,-20px)} }

                .wl-header {
                    position: relative; z-index: 20;
                    display: flex; align-items: center; justify-content: space-between;
                    padding: 1.25rem 3rem;
                    border-bottom: 1px solid rgba(255,255,255,0.06);
                    backdrop-filter: blur(16px);
                    background: rgba(5,13,26,0.7);
                    position: sticky; top: 0;
                }
                .wl-logo {
                    display: flex; align-items: center; gap: 0.65rem;
                    font-size: 1.2rem; font-weight: 800; letter-spacing: -0.03em;
                    color: #fff; text-decoration: none;
                }
                .wl-logo-box {
                    width: 36px; height: 36px; border-radius: 10px;
                    background: linear-gradient(135deg, #6366f1, #3b82f6);
                    display: flex; align-items: center; justify-content: center;
                    box-shadow: 0 0 24px rgba(99,102,241,0.55);
                }
                .wl-btn {
                    display: inline-flex; align-items: center; gap: 0.4rem;
                    padding: 0.55rem 1.4rem; border-radius: 8px;
                    font-size: 0.875rem; font-weight: 600; text-decoration: none;
                    background: linear-gradient(135deg, #6366f1, #3b82f6);
                    color: #fff; transition: all 0.2s;
                    box-shadow: 0 0 24px rgba(99,102,241,0.45);
                    letter-spacing: -0.01em;
                }
                .wl-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 30px rgba(99,102,241,0.65); }

                .wl-hero {
                    position: relative; z-index: 10;
                    display: flex; flex-direction: column; align-items: center;
                    text-align: center; padding: 5rem 1.5rem 2.5rem;
                    max-width: 860px; margin: 0 auto;
                }
                .wl-badge {
                    display: inline-flex; align-items: center; gap: 0.5rem;
                    padding: 0.35rem 1rem; border-radius: 100px;
                    border: 1px solid rgba(99,102,241,0.4);
                    background: rgba(99,102,241,0.1);
                    backdrop-filter: blur(10px);
                    font-size: 0.8rem; font-weight: 500; color: #a5b4fc;
                    margin-bottom: 2rem;
                    animation: fadeUp 0.6s ease both;
                }
                .wl-dot {
                    width: 7px; height: 7px; border-radius: 50%;
                    background: #6366f1; box-shadow: 0 0 8px rgba(99,102,241,0.9);
                    animation: blink 2s ease-in-out infinite;
                }
                @keyframes blink { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.4)} }

                .wl-h1 {
                    font-size: clamp(2.8rem, 7vw, 5.5rem);
                    font-weight: 900; line-height: 1.05; letter-spacing: -0.04em;
                    margin-bottom: 1.25rem;
                    background: linear-gradient(135deg, #fff 0%, #c7d2fe 55%, #818cf8 100%);
                    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
                    background-clip: text;
                    animation: fadeUp 0.7s ease 0.1s both;
                }
                .wl-sub {
                    font-size: 1.1rem; color: rgba(165,180,252,0.65);
                    line-height: 1.75; max-width: 560px;
                    margin-bottom: 2.5rem;
                    animation: fadeUp 0.7s ease 0.2s both;
                }
                .wl-cta {
                    display: inline-flex; align-items: center; gap: 0.5rem;
                    padding: 0.9rem 2.2rem; border-radius: 12px;
                    font-size: 0.95rem; font-weight: 700; text-decoration: none;
                    background: linear-gradient(135deg, #6366f1, #3b82f6);
                    color: #fff;
                    box-shadow: 0 0 50px rgba(99,102,241,0.5), 0 4px 20px rgba(0,0,0,0.35);
                    transition: all 0.25s; letter-spacing: -0.01em;
                    animation: fadeUp 0.7s ease 0.3s both;
                }
                .wl-cta:hover { transform: translateY(-2px); box-shadow: 0 0 70px rgba(99,102,241,0.7), 0 8px 30px rgba(0,0,0,0.4); }

                .wl-stats {
                    position: relative; z-index: 10;
                    display: flex; justify-content: center; gap: 1rem; flex-wrap: wrap;
                    padding: 1rem 2rem 3rem;
                }
                .wl-stat {
                    display: flex; flex-direction: column; align-items: center; gap: 0.2rem;
                    padding: 1rem 1.6rem; min-width: 110px;
                    background: rgba(255,255,255,0.03);
                    border: 1px solid rgba(255,255,255,0.07);
                    border-radius: 14px; backdrop-filter: blur(10px);
                    transition: all 0.25s;
                    animation: fadeUp 0.7s ease 0.4s both;
                }
                .wl-stat:hover { background: rgba(99,102,241,0.1); border-color: rgba(99,102,241,0.3); transform: translateY(-4px); }
                .wl-stat-n { font-size: 1.8rem; font-weight: 900; color: #fff; letter-spacing: -0.04em; }
                .wl-stat-l { font-size: 0.72rem; color: rgba(165,180,252,0.55); font-weight: 500; text-align: center; }

                .wl-feat-grid {
                    position: relative; z-index: 10;
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                    gap: 1rem; padding: 0 3rem 4rem;
                    max-width: 1200px; margin: 0 auto; width: 100%;
                }
                .wl-feat {
                    padding: 1.5rem;
                    background: rgba(255,255,255,0.03);
                    border: 1px solid rgba(255,255,255,0.07);
                    border-radius: 16px; backdrop-filter: blur(12px);
                    transition: all 0.25s;
                    animation: fadeUp 0.7s ease both;
                }
                .wl-feat:hover {
                    background: rgba(99,102,241,0.07);
                    border-color: rgba(99,102,241,0.22);
                    transform: translateY(-5px);
                    box-shadow: 0 20px 40px rgba(0,0,0,0.35);
                }
                .wl-feat-icon {
                    width: 42px; height: 42px; border-radius: 10px;
                    display: flex; align-items: center; justify-content: center;
                    margin-bottom: 1rem;
                }
                .wl-feat-title { font-size: 0.92rem; font-weight: 700; color: #fff; margin-bottom: 0.35rem; }
                .wl-feat-desc { font-size: 0.8rem; color: rgba(165,180,252,0.55); line-height: 1.6; }

                .wl-footer {
                    position: relative; z-index: 10;
                    text-align: center; padding: 1.5rem;
                    border-top: 1px solid rgba(255,255,255,0.05);
                    font-size: 0.78rem; color: rgba(165,180,252,0.3);
                }

                @keyframes fadeUp {
                    from { opacity: 0; transform: translateY(22px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>

            <div className="wl-root">
                <div className="wl-grid" />
                <div className="wl-orb1" />
                <div className="wl-orb2" />
                <div className="wl-orb3" />

                {/* Header */}
                <header className="wl-header">
                    <div className="wl-logo">
                        <div className="wl-logo-box">
                            <Box size={18} color="#fff" />
                        </div>
                        AR Computer
                    </div>
                    {auth.user ? (
                        <Link href={dashboard()} className="wl-btn">
                            Dashboard <ArrowRight size={14} />
                        </Link>
                    ) : (
                        <Link href={login()} className="wl-btn">
                            Masuk <ArrowRight size={14} />
                        </Link>
                    )}
                </header>

                {/* Hero */}
                <section className="wl-hero">
                    <div className="wl-badge">
                        <span className="wl-dot" />
                        Sistem Operasional Aktif & Siap Pakai
                    </div>
                    <h1 className="wl-h1">
                        Kelola Toko<br />Komputer Lebih Cerdas
                    </h1>
                    <p className="wl-sub">
                        Sistem operasional terpadu untuk AR Computer — stok, kasir, servis, dan laporan dalam satu platform yang powerful.
                    </p>
                    {auth.user ? (
                        <Link href={dashboard()} className="wl-cta">
                            Buka Dashboard <ArrowRight size={16} />
                        </Link>
                    ) : (
                        <Link href={login()} className="wl-cta">
                            Mulai Sekarang <ArrowRight size={16} />
                        </Link>
                    )}
                </section>

                {/* Stats */}
                <div className="wl-stats">
                    {stats.map((s, i) => (
                        <div key={i} className="wl-stat" style={{ animationDelay: `${0.5 + i * 0.08}s` }}>
                            <span className="wl-stat-n">{s.num}</span>
                            <span className="wl-stat-l">{s.label}</span>
                        </div>
                    ))}
                </div>

                {/* Feature Grid */}
                <div className="wl-feat-grid">
                    {features.map((f, i) => (
                        <div key={i} className="wl-feat" style={{ animationDelay: `${0.55 + i * 0.08}s` }}>
                            <div className="wl-feat-icon" style={{ background: f.iconBg, color: f.iconColor }}>
                                {f.icon}
                            </div>
                            <div className="wl-feat-title">{f.title}</div>
                            <div className="wl-feat-desc">{f.desc}</div>
                        </div>
                    ))}
                </div>

                <footer className="wl-footer">
                    &copy; {new Date().getFullYear()} AR Computer. All rights reserved.
                </footer>
            </div>
        </>
    );
}
