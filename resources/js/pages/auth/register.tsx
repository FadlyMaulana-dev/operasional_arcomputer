import { Head, Link } from '@inertiajs/react';
import { login } from '@/routes';
import { ShieldAlert } from 'lucide-react';

export default function Register() {
    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <Head title="Pendaftaran Dinonaktifkan" />
            <div className="max-w-md w-full bg-white rounded-2xl p-8 border border-slate-200 shadow-sm text-center">
                <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ShieldAlert className="w-6 h-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Pendaftaran Mandiri Dinonaktifkan</h2>
                <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                    Akun staf hanya dapat dibuat dan didaftarkan melalui Administrator / Pemilik Toko.
                </p>
                <Link
                    href={login()}
                    className="inline-flex w-full justify-center items-center py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                >
                    Kembali ke Halaman Login
                </Link>
            </div>
        </div>
    );
}
