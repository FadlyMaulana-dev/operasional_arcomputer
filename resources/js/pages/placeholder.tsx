import { Head, Link } from '@inertiajs/react';
import { LayoutGrid, AlertCircle } from 'lucide-react';
import { dashboard } from '@/routes';

export default function Placeholder({ title }: { title: string }) {
    return (
        <>
            <Head title={title} />
            <div className="flex flex-col items-center justify-center min-h-[80vh] p-8 text-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-6">
                    <AlertCircle className="w-8 h-8 text-blue-600" />
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 mb-2">
                    Fitur {title} Belum Tersedia
                </h1>
                <p className="text-slate-500 max-w-md mb-8">
                    Halaman untuk modul <strong>{title}</strong> ini masih dalam tahap pengembangan dan belum dapat diakses untuk saat ini.
                </p>
                <Link
                    href={dashboard()}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                    <LayoutGrid className="w-4 h-4" />
                    Kembali ke Dashboard
                </Link>
            </div>
        </>
    );
}

Placeholder.layout = {
    breadcrumbs: [
        {
            title: 'AR Computer',
            href: dashboard(),
        }
    ],
};
