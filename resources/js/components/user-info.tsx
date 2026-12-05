import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { User } from '@/types';

export function UserInfo({
    user,
    showEmail = false,
}: {
    user: User;
    showEmail?: boolean;
}) {
    const initials = (user.username as string)
        .split('_')
        .map((w) => w.charAt(0).toUpperCase())
        .join('')
        .slice(0, 2);

    return (
        <>
            <Avatar className="h-8 w-8 overflow-hidden rounded-full">
                <AvatarImage src={user.avatar as string} alt={user.username as string} />
                <AvatarFallback className="rounded-lg bg-neutral-200 text-black dark:bg-neutral-700 dark:text-white">
                    {initials}
                </AvatarFallback>
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">{user.username as string}</span>
                {showEmail && (
                    <span className="truncate text-xs text-muted-foreground">
                        {user.role as string}
                    </span>
                )}
            </div>
        </>
    );
}
