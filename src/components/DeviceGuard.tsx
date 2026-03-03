'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { getDeviceId } from '@/lib/device';
import { m3uService } from '@/services/m3u-service';

export default function DeviceGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        // Skip check for auth-related pages
        const authPaths = ['/login', '/register', '/forgot-password', '/reset-password'];
        if (authPaths.includes(pathname)) return;

        const checkDevice = async () => {
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                // Not logged in, but we only force redirect for protected routes
                // If there's a specific set of protected routes, check them here
                // For now, let's assume everything except /login is protected
                if (pathname !== '/login') {
                    router.push('/login');
                }
                return;
            }

            const currentDeviceId = getDeviceId();

            const settings = await m3uService.fetchUserSettings();
            const activeDeviceId = settings?.active_device_id;

            if (!settings || activeDeviceId !== currentDeviceId) {
                console.warn('Device mismatch or not set. Redirecting to login.');
                await supabase.auth.signOut();
                router.push('/login');
            }
        };

        checkDevice();

        // Optional: Periodically check device (every 5 minutes)
        const interval = setInterval(checkDevice, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [pathname, router]);

    return <>{children}</>;
}
