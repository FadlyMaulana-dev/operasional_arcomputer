import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    ChartColumn,
    Package,
    ReceiptText,
    ShieldCheck,
    Users,
    Wrench,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { dashboard, login } from '@/routes';

const features = [
    {
        icon: Package,
        title: 'Persediaan',
        text: 'Cek stok tiap cabang, batas minimum, dan transfer barang.',
        color: 'bg-blue-100 text-blue-700',
    },
    {
        icon: ReceiptText,
        title: 'Kasir & penjualan',
        text: 'Catat penjualan dan terima pembayaran tagihan servis.',
        color: 'bg-emerald-100 text-emerald-700',
    },
    {
        icon: Wrench,
        title: 'Servis',
        text: 'Ikuti proses perbaikan dari antrean sampai perangkat diserahkan.',
        color: 'bg-orange-100 text-orange-700',
    },
    {
        icon: Users,
        title: 'Pelanggan',
        text: 'Temukan kontak, perangkat, dan riwayat transaksi pelanggan.',
        color: 'bg-violet-100 text-violet-700',
    },
    {
        icon: ChartColumn,
        title: 'Laporan',
        text: 'Tinjau penjualan, pembelian, servis, dan nilai persediaan.',
        color: 'bg-cyan-100 text-cyan-700',
    },
    {
        icon: ShieldCheck,
        title: 'Hak akses',
        text: 'Setiap anggota tim melihat menu sesuai peran dan cabangnya.',
        color: 'bg-rose-100 text-rose-700',
    },
];

export default function Welcome() {
    const { auth } = usePage().props;
    const destination = auth.user ? dashboard() : login();

    const button =
        'inline-flex min-h-11 items-center justify-center gap-3 rounded-full bg-[#161923] px-6 text-sm font-semibold text-white shadow-lg shadow-slate-900/10 transition hover:bg-blue-700 motion-safe:hover:-translate-y-0.5';

    return (
        <div id="beranda" className="min-h-screen bg-white text-[#161923]">
            <Head title="AR Computer — Sistem Operasional" />
            <div className="overflow-hidden bg-[radial-gradient(ellipse_at_85%_90%,#d6f5ff,transparent_42%),linear-gradient(120deg,#eff7ff,white_46%,#fff9f2)]">
                <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-10 lg:py-7">
                    <div className="flex items-center gap-2 text-lg font-extrabold tracking-tight sm:text-xl">
                        <AppLogoIcon alt="" className="size-10" />
                        AR Computer
                    </div>
                    <nav
                        aria-label="Halaman utama"
                        className="hidden gap-10 text-sm font-medium md:flex"
                    >
                        <a
                            href="#beranda"
                            className="font-bold underline decoration-blue-600 decoration-2 underline-offset-8"
                        >
                            Beranda
                        </a>
                        <a href="#operasional" className="hover:text-blue-700">
                            Operasional
                        </a>
                        <a href="#fitur" className="hover:text-blue-700">
                            Fitur
                        </a>
                    </nav>
                    <Link href={destination} className={button}>
                        {auth.user ? 'Dashboard' : 'Masuk'}
                    </Link>
                </header>
                <main className="mx-auto grid max-w-6xl items-center gap-6 px-5 pt-7 sm:px-10 md:grid-cols-[1.15fr_1fr] md:pt-3">
                    <div className="relative z-10 text-center motion-safe:animate-in motion-safe:duration-700 motion-safe:slide-in-from-bottom-5 motion-safe:fade-in md:pb-12 md:text-left">
                        <h1 className="text-[clamp(2.5rem,5.2vw,4.65rem)] leading-[1.1] font-bold tracking-[-0.045em]">
                            Kelola toko
                            <svg
                                aria-hidden="true"
                                viewBox="0 0 80 55"
                                className="inline-block w-[1.1em] -translate-y-1/2 -rotate-6"
                                fill="none"
                                stroke="#28779a"
                                strokeLinecap="round"
                                strokeWidth="2.5"
                            >
                                <path d="M5 34Q38 0 47 36Q66 27 74 49M11 21 6 11M23 14 25 3M36 14 44 5" />
                            </svg>
                            <br />
                            lebih mudah
                            <br />
                            bersama{' '}
                            <span className="relative inline-block">
                                tim.
                                <svg
                                    aria-hidden="true"
                                    viewBox="0 0 140 16"
                                    className="absolute -bottom-2 -left-1 w-[110%]"
                                    fill="none"
                                    stroke="#ff8952"
                                    strokeWidth="4"
                                    strokeLinecap="round"
                                >
                                    <path d="M3 12 Q54 -3 137 8M25 13Q75 6 123 12" />
                                </svg>
                            </span>
                        </h1>
                        <p className="mx-auto mt-6 max-w-sm leading-relaxed text-slate-600 md:mx-0 lg:text-lg">
                            Pantau stok antarcabang, catat penjualan, dan ikuti
                            progres servis di satu tempat.
                        </p>
                        <Link
                            href={destination}
                            className={button + ' mt-7 min-h-13 px-7 text-base'}
                        >
                            {auth.user ? 'Buka dashboard' : 'Mulai sekarang'}{' '}
                            <ArrowRight size={18} />
                        </Link>
                    </div>
                    <div className="relative isolate motion-safe:animate-in motion-safe:duration-1000 motion-safe:slide-in-from-bottom-10 motion-safe:fade-in">
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 540 540"
                            className="absolute top-0 left-1/2 -z-10 h-full w-auto -translate-x-1/2"
                            fill="none"
                            stroke="#75aac2"
                            strokeWidth="1.5"
                        >
                            <path d="M380 40C545 152 502 263 265 335S41 544 298 491 537 492 498 550" />
                            <path
                                d="m420 88q8-7 15 5 9-10 19-5M459 113q8-6 13 3 9-9 16-5M70 244q8-7 15 5 9-10 19-5"
                                strokeWidth="3"
                            />
                        </svg>
                        <img
                            src="/dashboard-demo.png"
                            width="1024"
                            height="1536"
                            alt="Ilustrasi dashboard AR Computer dengan contoh data penjualan, stok, dan servis"
                            className="mx-auto h-auto w-[min(72%,23rem)]"
                        />
                    </div>
                </main>
            </div>
            <section
                id="operasional"
                aria-label="Bidang operasional"
                className="bg-[#105ed6] text-white"
            >
                <div className="mx-auto grid max-w-6xl grid-cols-2 gap-y-6 px-4 py-7 sm:py-10 md:grid-cols-4">
                    {[features[0], features[1], features[2], features[4]].map(
                        ({ icon: Icon, title }) => (
                            <div
                                key={title}
                                className="flex flex-col items-center justify-center gap-2 text-sm font-semibold even:border-l even:border-white/30 md:flex-row md:gap-3 md:border-l md:border-white/30 md:text-base md:first:border-0"
                            >
                                <Icon size={30} strokeWidth={1.6} />
                                {title}
                            </div>
                        ),
                    )}
                </div>
            </section>

            <section
                id="fitur"
                className="mx-auto max-w-7xl px-5 py-12 sm:px-10 lg:py-16"
            >
                <h2 className="text-3xl font-bold tracking-tight text-[#10234a]">
                    Fitur operasional toko
                </h2>
                <div className="mt-8 grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map(({ icon: Icon, title, text, color }) => (
                        <article key={title} className="flex gap-4">
                            <span
                                className={`grid size-12 shrink-0 place-items-center rounded-2xl ${color}`}
                            >
                                <Icon size={23} />
                            </span>
                            <div>
                                <h3 className="text-lg font-bold">{title}</h3>
                                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                                    {text}
                                </p>
                            </div>
                        </article>
                    ))}
                </div>
            </section>

            <footer className="bg-[#1048aa] py-7 text-center text-sm text-white">
                © {new Date().getFullYear()} AR Computer
            </footer>
        </div>
    );
}
