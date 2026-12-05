import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo({ className = '' }: { className?: string }) {
    return (
        <div className={`flex items-center gap-2.5 ${className}`}>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl shadow-md shadow-blue-500/20">
                <AppLogoIcon className="size-9" />
            </div>
            <div className="grid flex-1 text-left">
                <span className="truncate text-sm font-black tracking-tight text-slate-900 dark:text-white leading-none">
                    AR COMPUTER
                </span>
                <span className="truncate text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mt-0.5">
                    Integrated System
                </span>
            </div>
        </div>
    );
}
