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
                case 10182: // Exit button
                    e.preventDefault();
                    if (pathname === '/') {
                        // On home page, maybe ask to exit or do nothing
                    } else {
                        router.back();
                    }
                    break;

                case 415: // MediaPlay
                case 19:  // MediaPause
                case 10252: // MediaPlayPause
                    // Playback handling usually done in VideoPlayer.tsx via 'mediaPlayPause' key
                    break;

                case 427: // ChannelUp
                case 428: // ChannelDown
                    // Future implementation: cycle channels
                    break;

                case 37: // ArrowLeft
                case 38: // ArrowUp
                case 39: // ArrowRight
                case 40: // ArrowDown
                case 13: // Enter/OK
                    // D-pad navigation - already handled by browser focus in most cases
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        // Required for Tizen to receive these keys
        const tizen = (window as any).tizen;
        if (tizen && tizen.tvinputdevice) {
            try {
                tizen.tvinputdevice.registerKey('MediaPlay');
                tizen.tvinputdevice.registerKey('MediaPause');
                tizen.tvinputdevice.registerKey('MediaPlayPause');
                tizen.tvinputdevice.registerKey('MediaStop');
                tizen.tvinputdevice.registerKey('MediaRewind');
                tizen.tvinputdevice.registerKey('MediaFastForward');
            } catch (err) {
                console.error('Failed to register Tizen keys', err);
            }
        }

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [router, pathname]);

    return null;
}
