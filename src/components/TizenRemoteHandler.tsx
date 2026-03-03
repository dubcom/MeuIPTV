'use client';
import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

/**
 * TizenRemoteHandler
 * Handles Samsung Smart TV Remote Control button events.
 */
export default function TizenRemoteHandler() {
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const keyCode = e.keyCode;

            // Console log for debugging on remote device/emulator
            console.log(`[TizenRemote] KeyDown: ${keyCode} on path: ${pathname}`);

            switch (keyCode) {
                case 10009: // Tizen Return/Back button
                    e.preventDefault();
                    if (pathname === '/') {
                        // On home page, maybe ask to exit or do nothing
                        console.log('[Tizen] Home page back button - ignored or exit app');
                    } else {
                        router.back();
                    }
                    break;

                case 13: // Enter/OK
                    // Normal behavior usually works, but we can override if needed
                    break;

                case 415: // MediaPlay
                case 19:  // MediaPause
                case 10252: // MediaPlayPause
                    // Custom logic for playback if needed
                    break;

                // Add more keys as needed (Color keys: 403, 404, 405, 406)
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        // Register keys if we were using the Tizen API directly (WEBOS/TIZEN specific)
        // tizen.tvinputdevice.registerKey('MediaPlayPause');

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [router, pathname]);

    return null;
}
