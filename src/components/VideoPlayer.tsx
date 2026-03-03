"use client";

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, Maximize, Settings, Subtitles, Info } from 'lucide-react';
import { m3uService } from '@/services/m3u-service';
import styles from './VideoPlayer.module.css';

interface VideoPlayerProps {
    src: string;
    poster?: string;
    title?: string;
}

export default function VideoPlayer({ src, poster, title }: VideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [subtitles, setSubtitles] = useState<any[]>([]);
    const [showSubMenu, setShowSubMenu] = useState(false);
    const [isBuffering, setIsBuffering] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [bufferProgress, setBufferProgress] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [showControls, setShowControls] = useState(true);
    const [isTizen, setIsTizen] = useState(false);

    const displayName = m3uService.normalizeMediaName(title || '');

    useEffect(() => {
        const ua = navigator.userAgent.toLowerCase();
        setIsTizen(ua.includes('tizen') || ua.includes('smart-tv') || ua.includes('webos'));
    }, []);

    useEffect(() => {
        if (title) {
            m3uService.searchSubtitles('', title).then(data => {
                if (data && data.data) setSubtitles(data.data);
            }).catch(console.error);
        }
    }, [title]);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;

        const handleWaiting = () => setIsBuffering(true);
        const handlePlaying = () => {
            setIsBuffering(false);
            setIsLoading(false);
            setError(null);
            setIsPlaying(true);
        };
        const handlePause = () => setIsPlaying(false);
        const handleProgress = () => {
            if (video.buffered.length > 0) {
                const duration = video.duration || 1;
                const buffered = video.buffered.end(video.buffered.length - 1);
                setBufferProgress((buffered / duration) * 100);
            }
        };
        const handleError = () => {
            console.error('Video error:', video.error);
            setError('Erro no stream ou arquivo não encontrado. Tente outra lista ou canal.');
            setIsLoading(false);
            setIsBuffering(false);
        };
        const handleLoadedData = () => setIsLoading(false);

        video.addEventListener('waiting', handleWaiting);
        video.addEventListener('playing', handlePlaying);
        video.addEventListener('pause', handlePause);
        video.addEventListener('progress', handleProgress);
        video.addEventListener('error', handleError);
        video.addEventListener('loadeddata', handleLoadedData);

        return () => {
            video.removeEventListener('waiting', handleWaiting);
            video.removeEventListener('playing', handlePlaying);
            video.removeEventListener('pause', handlePause);
            video.removeEventListener('progress', handleProgress);
            video.removeEventListener('error', handleError);
            video.removeEventListener('loadeddata', handleLoadedData);
        };
    }, [src]);

    // Remote Control Keys
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const video = videoRef.current;
            if (!video) return;

            setShowControls(true);

            switch (e.key) {
                case 'Enter':
                case 'mediaPlayPause':
                case ' ':
                    if (video.paused) video.play();
                    else video.pause();
                    break;
                case 'ArrowLeft':
                case 'mediaRewind':
                    video.currentTime -= 10;
                    break;
                case 'ArrowRight':
                case 'mediaFastForward':
                    video.currentTime += 10;
                    break;
                case 'ArrowUp':
                    // Could implement volume or channel up
                    break;
                case 'ArrowDown':
                    // Could implement volume or channel down
                    break;
                case 'Backspace':
                case 'Escape':
                    // Navigate back or close player
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Auto-hide controls
    useEffect(() => {
        if (!showControls) return;
        const timer = setTimeout(() => setShowControls(false), 5000);
        return () => clearTimeout(timer);
    }, [showControls]);

    const handleSubSelect = async (sub: any) => {
        try {
            const data = await m3uService.downloadSubtitle(sub.attributes.files[0].file_id);
            if (data?.link && videoRef.current) {
                const existing = videoRef.current.querySelectorAll('track');
                existing.forEach(t => t.remove());

                const track = document.createElement('track');
                track.kind = 'subtitles';
                track.label = sub.attributes.language;
                track.srclang = sub.attributes.language;
                track.src = data.link;
                track.default = true;
                videoRef.current.appendChild(track);
                track.track.mode = 'showing';
                setShowSubMenu(false);
            }
        } catch (err) {
            console.error('Subtitle error:', err);
        }
    };

    return (
        <div
            ref={containerRef}
            className="group relative w-full aspect-video bg-black rounded-2xl overflow-hidden border border-zinc-800 shadow-2xl"
            onMouseMove={() => setShowControls(true)}
        >
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                className="w-full h-full object-contain"
                controls={false}
                autoPlay
                playsInline
            />

            {/* Header Info (Shown on hover/control) */}
            <div className={`absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
                <h1 className="text-xl font-bold text-white drop-shadow-md flex items-center gap-2">
                    <Info className="w-5 h-5 text-blue-400" />
                    {displayName}
                </h1>
            </div>

            {/* Buffering/Loading State */}
            {(isLoading || isBuffering) && !error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-[2px] z-10">
                    <div className="relative w-16 h-16">
                        <div className="absolute inset-0 border-4 border-blue-500/20 rounded-full"></div>
                        <div className="absolute inset-0 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                    <div className="mt-6 font-bold text-lg text-white tracking-wide animate-pulse">
                        {isLoading ? 'INICIANDO STREAM...' : 'BUFFERING...'}
                    </div>
                    <div className="mt-2 text-sm text-zinc-400 font-medium">
                        Carregado: {bufferProgress.toFixed(1)}%
                    </div>
                </div>
            )}

            {/* Error Message */}
            {error && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-900 z-20 p-8 text-center">
                    <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6">
                        <span className="text-4xl">⚠️</span>
                    </div>
                    <div className="text-xl font-bold text-white mb-4 max-w-md">{error}</div>
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-full transition-all transform hover:scale-105 active:scale-95 shadow-lg shadow-blue-900/20"
                    >
                        Tentar Novamente
                    </button>
                </div>
            )}

            {/* Controls */}
            <div className={`absolute inset-x-0 bottom-0 p-8 pt-20 bg-gradient-to-t from-black/95 via-black/60 to-transparent transition-opacity duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
                <div className="flex flex-col gap-6">
                    {/* Progress Bar */}
                    <div className="relative h-1.5 w-full bg-zinc-800 rounded-full cursor-pointer group/progress">
                        <div
                            className="absolute inset-y-0 left-0 bg-blue-500/30 rounded-full"
                            style={{ width: `${bufferProgress}%` }}
                        />
                        <div
                            className="absolute inset-y-0 left-0 bg-blue-600 rounded-full"
                            style={{ width: `${(videoRef.current?.currentTime || 0) / (videoRef.current?.duration || 1) * 100}%` }}
                        />
                        <div
                            className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-lg scale-0 group-hover/progress:scale-100 transition-transform"
                            style={{ left: `${(videoRef.current?.currentTime || 0) / (videoRef.current?.duration || 1) * 100}%` }}
                        />
                    </div>

                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-6">
                            <button
                                onClick={() => isPlaying ? videoRef.current?.pause() : videoRef.current?.play()}
                                className="text-white hover:text-blue-400 transition-colors p-2"
                            >
                                {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" />}
                            </button>

                            <div className="flex items-center gap-3 text-sm font-mono text-zinc-300 bg-zinc-900/50 px-3 py-1.5 rounded-lg border border-zinc-800">
                                <Volume2 size={18} />
                                <div className="w-20 h-1 bg-zinc-700 rounded-full relative overflow-hidden">
                                    <div className="absolute inset-y-0 left-0 bg-white" style={{ width: '80%' }} />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <button
                                    onClick={() => setShowSubMenu(!showSubMenu)}
                                    className={`p-2 transition-colors ${showSubMenu ? 'text-blue-400 bg-blue-500/10' : 'text-zinc-400 hover:text-white'} rounded-lg`}
                                >
                                    <Subtitles size={24} />
                                </button>
                                {showSubMenu && subtitles.length > 0 && (
                                    <div className="absolute bottom-full right-0 mb-4 bg-zinc-900 border border-zinc-800 rounded-xl p-2 min-w-[200px] shadow-2xl animate-in fade-in slide-in-from-bottom-2">
                                        <div className="px-3 py-2 text-xs font-bold text-zinc-500 uppercase tracking-widest border-b border-zinc-800 mb-1">Legendas</div>
                                        {subtitles.map(s => (
                                            <button
                                                key={s.id}
                                                onClick={() => handleSubSelect(s)}
                                                className="w-full text-left px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white rounded-lg transition-colors flex items-center justify-between"
                                            >
                                                {s.attributes.language.toUpperCase()}
                                                <span className="text-[10px] text-zinc-500">SRT</span>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <button className="text-zinc-400 hover:text-white p-2 transition-colors">
                                <Settings size={24} />
                            </button>

                            <button
                                onClick={() => videoRef.current?.requestFullscreen()}
                                className="text-zinc-400 hover:text-white p-2 transition-colors"
                            >
                                <Maximize size={24} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
