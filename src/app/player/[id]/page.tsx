'use client';

import { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, RotateCw, Languages, Subtitles, X, Loader2, Volume2, VolumeX, Maximize, Minimize, ArrowLeft } from 'lucide-react';
import styles from './player.module.css';
import Link from 'next/link';
import { m3uService } from '@/services/m3u-service';

export default function PlayerPage({ params }: { params: { id: string } }) {
    const [media, setMedia] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isPlaying, setIsPlaying] = useState(true);
    const [showControls, setShowControls] = useState(true);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [progress, setProgress] = useState(0);
    const [currentTime, setCurrentTime] = useState('0:00');
    const [durationText, setDurationText] = useState('0:00');
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [clock, setClock] = useState('');
    const [subtitles, setSubtitles] = useState<any[]>([]);
    const [showSubtitlesMenu, setShowSubtitlesMenu] = useState(false);
    const [activeSubtitle, setActiveSubtitle] = useState<string | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const controlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        async function loadMedia() {
            try {
                const data = await m3uService.fetchMediaById(params.id);
                setMedia(data);
                await m3uService.addToHistory(params.id);

                // Auto-search subtitles if [L] is present
                if (data && /\[L\]/i.test(data.name)) {
                    try {
                        const subsData = await m3uService.searchSubtitles(data.name);
                        if (subsData && subsData.data) {
                            setSubtitles(subsData.data);
                        }
                    } catch (err) {
                        console.error('Error searching subtitles:', err);
                    }
                }
            } catch (error) {
                console.error('Error loading media for player:', error);
            } finally {
                setLoading(false);
            }
        }
        loadMedia();

        const timer = setInterval(() => {
            const now = new Date();
            setClock(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }, 1000);

        // Auto-hide controls initial setup
        resetControlsTimeout();

        return () => {
            clearInterval(timer);
            if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
        };
    }, [params.id]);

    const resetControlsTimeout = () => {
        if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
        setShowControls(true);
        controlsTimeoutRef.current = setTimeout(() => {
            if (isPlaying) setShowControls(false);
        }, 3000);
    };

    const handleMouseMove = () => {
        resetControlsTimeout();
    };

    const formatTime = (seconds: number) => {
        const h = Math.floor(seconds / 3600);
        const m = Math.floor((seconds % 3600) / 60);
        const s = Math.floor(seconds % 60);
        if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    const togglePlay = () => {
        if (videoRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
                setShowControls(true);
                if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
            } else {
                videoRef.current.play();
                resetControlsTimeout();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleTimeUpdate = () => {
        if (videoRef.current) {
            const current = videoRef.current.currentTime;
            const duration = videoRef.current.duration;
            const prog = (current / duration) * 100;
            setProgress(prog);
            setCurrentTime(formatTime(current));
        }
    };

    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            setDurationText(formatTime(videoRef.current.duration));
        }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const seekTime = (parseFloat(e.target.value) / 100) * (videoRef.current?.duration || 0);
        if (videoRef.current) {
            videoRef.current.currentTime = seekTime;
            setProgress(parseFloat(e.target.value));
        }
    };

    const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = parseFloat(e.target.value);
        setVolume(val);
        if (videoRef.current) {
            videoRef.current.volume = val;
            setIsMuted(val === 0);
        }
    };

    const toggleMute = () => {
        if (videoRef.current) {
            const newMute = !isMuted;
            setIsMuted(newMute);
            videoRef.current.muted = newMute;
        }
    };

    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            containerRef.current?.requestFullscreen();
            setIsFullscreen(true);
        } else {
            document.exitFullscreen();
            setIsFullscreen(false);
        }
    };

    const handleSubtitleSelect = async (sub: any) => {
        try {
            const downloadData = await m3uService.downloadSubtitle(sub.attributes.files[0].file_id);
            if (downloadData && downloadData.link) {
                // Remove existing tracks
                if (videoRef.current) {
                    const tracks = videoRef.current.querySelectorAll('track');
                    tracks.forEach(t => t.remove());

                    const track = document.createElement('track');
                    track.kind = 'subtitles';
                    track.label = sub.attributes.language;
                    track.srclang = sub.attributes.language;
                    track.src = downloadData.link;
                    track.default = true;
                    videoRef.current.appendChild(track);

                    setActiveSubtitle(sub.id);
                    setShowSubtitlesMenu(false);

                    // Force the track to show
                    track.track.mode = 'showing';
                }
            }
        } catch (err) {
            console.error('Error downloading subtitle:', err);
        }
    };

    if (loading) {
        return (
            <div className={styles.playerContainer}>
                <div className={styles.loadingOverlay}>
                    <Loader2 className={styles.spinner} size={64} />
                    <p>Iniciando transmissão...</p>
                </div>
            </div>
        );
    }

    if (!media) {
        return (
            <div className={styles.playerContainer}>
                <div className={styles.loadingOverlay}>
                    <h2>Erro ao carregar vídeo</h2>
                    <Link href="/movies" className={styles.closeBtn}>Voltar</Link>
                </div>
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            className={`${styles.playerContainer} ${!showControls ? styles.hideCursor : ''}`}
            onMouseMove={handleMouseMove}
        >
            <video
                ref={videoRef}
                src={media.media_url}
                autoPlay
                className={styles.videoElement}
                onClick={togglePlay}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />

            {/* Top UI */}
            <header className={`${styles.topBar} ${!showControls ? styles.hidden : ''}`}>
                <div className={styles.topBarLeft}>
                    <Link href={`/media/${params.id}`} className={styles.backBtn}>
                        <ArrowLeft size={32} />
                    </Link>
                    <div className={styles.mediaInfo}>
                        <p className={styles.subtext}>Você está assistindo</p>
                        <h1 className={styles.title}>{media.name}</h1>
                    </div>
                </div>
                <div className={styles.clock}>{clock}</div>
                <Link href={`/media/${params.id}`} className={styles.closeBtn}>
                    <X size={32} />
                </Link>
            </header>

            {/* Center Play/Pause Overlay (Briefly shows on click) */}
            <div className={`${styles.centerOverlay} ${!isPlaying ? styles.visible : ''}`} onClick={togglePlay}>
                {isPlaying ? <Pause size={80} /> : <Play size={80} fill="currentColor" />}
            </div>

            {/* Bottom UI */}
            <footer className={`${styles.bottomBar} ${!showControls ? styles.hidden : ''}`}>
                <div className={styles.progressSection}>
                    <span className={styles.timeLabel}>{currentTime}</span>
                    <div className={styles.progressWrapper}>
                        <input
                            type="range"
                            min="0"
                            max="100"
                            step="0.1"
                            value={progress}
                            onChange={handleSeek}
                            className={styles.rangeInput}
                        />
                        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
                    </div>
                    <span className={styles.timeLabel}>{durationText}</span>
                </div>

                <div className={styles.controlsRow}>
                    <div className={styles.leftControls}>
                        <div className={styles.volumeWrapper}>
                            <button className={styles.controlBtn} onClick={toggleMute}>
                                {isMuted || volume === 0 ? <VolumeX size={28} /> : <Volume2 size={28} />}
                            </button>
                            <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.01"
                                value={isMuted ? 0 : volume}
                                onChange={handleVolumeChange}
                                className={styles.volumeSlider}
                            />
                        </div>
                    </div>

                    <div className={styles.centerControls}>
                        <button className={styles.controlBtn} onClick={() => videoRef.current && (videoRef.current.currentTime -= 10)}>
                            <RotateCcw size={32} />
                        </button>
                        <button className={styles.playPauseBtn} onClick={togglePlay}>
                            {isPlaying ? <Pause size={40} fill="currentColor" /> : <Play size={40} fill="currentColor" />}
                        </button>
                        <button className={styles.controlBtn} onClick={() => videoRef.current && (videoRef.current.currentTime += 10)}>
                            <RotateCw size={32} />
                        </button>
                    </div>

                    <div className={styles.rightControls}>
                        <button className={styles.settingBtn}>
                            <Languages size={24} />
                            Áudio
                        </button>
                        <div style={{ position: 'relative' }}>
                            <button className={styles.settingBtn} onClick={() => setShowSubtitlesMenu(!showSubtitlesMenu)}>
                                <Subtitles size={24} />
                                Legendas
                            </button>
                            {showSubtitlesMenu && subtitles.length > 0 && (
                                <div className={styles.subtitlesMenu}>
                                    <div className={styles.menuHeader}>Selecione a Legenda</div>
                                    <button
                                        className={`${styles.menuItem} ${!activeSubtitle ? styles.activeItem : ''}`}
                                        onClick={() => {
                                            if (videoRef.current) {
                                                const tracks = videoRef.current.textTracks;
                                                for (let i = 0; i < tracks.length; i++) {
                                                    tracks[i].mode = 'disabled';
                                                }
                                            }
                                            setActiveSubtitle(null);
                                            setShowSubtitlesMenu(false);
                                        }}
                                    >
                                        Nenhuma
                                    </button>
                                    {subtitles.map((sub) => (
                                        <button
                                            key={sub.id}
                                            className={`${styles.menuItem} ${activeSubtitle === sub.id ? styles.activeItem : ''}`}
                                            onClick={() => handleSubtitleSelect(sub)}
                                        >
                                            {sub.attributes.language.toUpperCase()} - {sub.attributes.release || 'Padrão'}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                        <button className={styles.controlBtn} onClick={toggleFullscreen}>
                            {isFullscreen ? <Minimize size={28} /> : <Maximize size={28} />}
                        </button>
                    </div>
                </div>
            </footer>
        </div>
    );
}
