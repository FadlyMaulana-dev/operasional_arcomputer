import { router } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface Notice {
    id: number;
    modul: string;
    pesan: string;
    pelaku: string;
    created_at: string;
    dibaca_at: string | null;
}

interface Inbox {
    items: Notice[];
    unread: number;
    more: boolean;
}

export function NotifikasiOperasional() {
    const [inbox, setInbox] = useState<Inbox>({
        items: [],
        unread: 0,
        more: false,
    });
    const [limit, setLimit] = useState(15);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const current = useRef<AbortController | null>(null);

    const refresh = useCallback(async () => {
        if (document.hidden) {
            return;
        }

        current.current?.abort();
        const controller = new AbortController();
        current.current = controller;

        try {
            const response = await fetch('/notifikasi?limit=' + limit, {
                headers: { Accept: 'application/json' },
                cache: 'no-store',
                signal: controller.signal,
            });

            if (!response.ok) {
                throw new Error();
            }

            const data: Inbox = await response.json();

            if (!controller.signal.aborted) {
                setInbox(data);
                setError('');
            }
        } catch {
            if (!controller.signal.aborted) {
                setError('Notifikasi belum dapat dimuat. Coba lagi.');
            }
        }
    }, [limit]);

    useEffect(() => {
        const initial = window.setTimeout(refresh, 0);
        const timer = window.setInterval(refresh, 15000);
        const off = router.on('success', () => {
            void refresh();
        });
        document.addEventListener('visibilitychange', refresh);

        return () => {
            off();
            window.clearTimeout(initial);
            window.clearInterval(timer);
            document.removeEventListener('visibilitychange', refresh);
            current.current?.abort();
        };
    }, [refresh]);

    async function mark(id: number, semua = false) {
        if (saving) {
            return;
        }

        setSaving(true);

        try {
            const token = document.cookie
                .split('; ')
                .find((v) => v.startsWith('XSRF-TOKEN='))
                ?.slice(11);
            const response = await fetch('/notifikasi/baca', {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(token || ''),
                },
                body: JSON.stringify({ id, semua }),
            });

            if (!response.ok) {
                throw new Error();
            }

            await refresh();
        } catch {
            setError('Status baca gagal disimpan. Muat ulang halaman.');
        } finally {
            setSaving(false);
        }
    }

    return (
        <DropdownMenu
            onOpenChange={(open) => {
                if (open) {
                    void refresh();
                }
            }}
        >
            <DropdownMenuTrigger
                aria-label={`Notifikasi, ${inbox.unread} belum dibaca`}
                className="relative rounded-full border border-slate-200 p-2 text-slate-600 shadow-sm hover:bg-slate-50"
            >
                <Bell className="size-5" />
                {inbox.unread > 0 && (
                    <span
                        aria-live="polite"
                        className="absolute -top-1 -right-1 min-w-5 rounded-full bg-red-600 px-1 text-center text-[10px] leading-5 font-bold text-white"
                    >
                        {inbox.unread > 99 ? '99+' : inbox.unread}
                    </span>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                collisionPadding={12}
                className="w-[min(24rem,calc(100vw-2rem))] rounded-2xl border-slate-200 bg-white p-0 text-slate-900 shadow-xl"
            >
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 p-4">
                    <div>
                        <h2 className="font-bold">Notifikasi</h2>
                        <p className="text-xs text-slate-500">
                            Semua cabang &middot; {inbox.unread} belum dibaca
                        </p>
                    </div>
                    {inbox.unread > 0 && inbox.items.length > 0 && (
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => mark(inbox.items[0].id, true)}
                            className="flex items-center gap-1 text-xs font-semibold text-blue-700"
                        >
                            <CheckCheck className="size-4" /> Tandai semua
                            dibaca
                        </button>
                    )}
                </div>
                {error && (
                    <p role="alert" className="px-4 py-2 text-xs text-rose-700">
                        {error}
                    </p>
                )}
                <div className="max-h-[min(60dvh,30rem)] divide-y divide-slate-100 overflow-y-auto">
                    {inbox.items.length === 0 && !error && (
                        <p className="p-6 text-center text-sm text-slate-500">
                            Belum ada notifikasi.
                        </p>
                    )}
                    {inbox.items.map((item) => (
                        <DropdownMenuItem
                            key={item.id}
                            onSelect={(event) => {
                                event.preventDefault();

                                if (!item.dibaca_at) {
                                    void mark(item.id);
                                }
                            }}
                            className={
                                'block rounded-none px-4 py-3 text-slate-900 focus:bg-blue-100 focus:text-slate-900 ' +
                                (item.dibaca_at
                                    ? 'bg-white'
                                    : 'cursor-pointer bg-blue-50/70')
                            }
                        >
                            <div className="flex items-center justify-between text-xs">
                                <strong className="text-blue-700">
                                    {item.modul}
                                </strong>
                                {!item.dibaca_at && (
                                    <span className="text-[11px] font-semibold text-blue-700">
                                        Belum dibaca
                                    </span>
                                )}
                            </div>
                            <p className="my-1 text-sm leading-5 break-words">
                                {item.pesan}
                            </p>
                            <p className="text-xs text-slate-500">
                                {item.pelaku} &middot; {item.created_at}
                            </p>
                        </DropdownMenuItem>
                    ))}
                    {inbox.more && limit < 100 && (
                        <button
                            type="button"
                            onClick={() => setLimit(Math.min(100, limit + 15))}
                            className="w-full p-3 text-sm font-semibold text-blue-700"
                        >
                            Tampilkan lebih banyak
                        </button>
                    )}
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
