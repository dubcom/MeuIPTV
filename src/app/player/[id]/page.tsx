'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Play, Pause, RotateCcw, RotateCw, Languages, Subtitles, X, Loader2, Volume2, VolumeX, Maximize, Minimize, ArrowLeft, AlertCircle } from 'lucide-react';
import styles from './player.module.css';
import Link from 'next/link';
import { m3uService } from '@/services/m3u-service';

export default function PlayerPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [media, setMedia] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [isBuffering, setIsBuffering] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [bufferProgress, setBufferProgress] = useState(0);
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

    async function loadMedia() {
        setLoading(true);
        setError(null);
        try {
            const [mediaData, settings] = await Promise.all([
                m3uService.fetchMediaById(params.id),
                m3uService.fetchUserSettings()
            ]);

            if (!mediaData) {
                setError('Arquivo não encontrado no banco de dados.');
                setLoading(false);
                return;
            }

            // Apply stream format preference if applicable
            let finalUrl = mediaData.media_url;
            if (settings?.stream_format && settings.stream_format !== 'Default') {
                const requestedFormat = settings.stream_format.toLowerCase(); // 'ts' or 'm3u8'
                if (finalUrl.includes('.m3u8') && requestedFormat === 'ts') {
                    finalUrl = finalUrl.replace('.m3u8', '.ts');
                } else if (finalUrl.includes('.ts') && requestedFormat === 'm3u8') {
                    finalUrl = finalUrl.replace('.ts', '.m3u8');
                }
            }

            setMedia({ ...mediaData, media_url: finalUrl });
            await m3uService.addToHistory(params.id);

            // Auto-search subtitles if [L] or other tags are present
            if (mediaData) {
                try {
                    const subsData = await m3uService.searchSubtitles(mediaData.id, mediaData.name);
                    if (subsData && subsData.data) {
                        setSubtitles(subsData.data);
                    }
                } catch (err) {
                    console.error('Error searching subtitles:', err);
                }
            }
        } catch (err) {
            console.error('Error loading media for player:', err);
            setError('Erro ao carregar informações da mídia.');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadMedia();

        const timer = setInterval(() => {
            const now = new Date();
            setClock(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        }, 1000);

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
            if (isPlaying && !isBuffering) setShowControls(false);
        }, 3000);
    };

    const handleMouseMove = () => {
        resetControlsTimeout();
    };

    const formatTime = (seconds: number) => {
        if (isNaN(seconds)) return '0:00';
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
                videoRef.current.play().catch(() => { });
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
            setProgress(prog || 0);
            setCurrentTime(formatTime(current));
        }
    };

    const handleLoadedMetadata = () => {
        if (videoRef.current) {
            setDurationText(formatTime(videoRef.current.duration));
        }
    };

    const handleWaiting = () => setIsBuffering(true);
    const handlePlaying = () => {
        setIsBuffering(false);
        setIsPlaying(true);
    };

    const handleProgress = () => {
        if (videoRef.current && videoRef.current.buffered.length > 0) {
            const bufferedEnd = videoRef.current.buffered.end(videoRef.current.buffered.length - 1);
            const duration = videoRef.current.duration;
            if (duration > 0) {
                setBufferProgress(Math.round((bufferedEnd / duration) * 100));
            }
        }
    };

    const handleVideoError = () => {
        console.error('Video element error');
        setError('Ocorreu um erro ao carregar o vídeo. Pode ser um problema temporário com o servidor de streaming ou o formato do vídeo não é suportado.');
        setIsBuffering(false);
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
            containerRef.current?.requestFullscreen().catch(() => { });
            setIsFullscreen(true);
        } else {
            document.exitFullscreen().catch(() => { });
            setIsFullscreen(false);
        }
    };

    const handleSubtitleSelect = async (sub: any) => {
        try {
            const downloadData = await m3uService.downloadSubtitle(sub.attributes.files[0].file_id);
            if (downloadData && downloadData.link) {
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

    const normalizedName = media ? m3uService.normalizeMediaName(media.name) : '';

    if (error) {
        return (
            <div className={styles.playerContainer}>
                <div className={styles.errorOverlay}>
                    <AlertCircle className={styles.errorIcon} size={64} />
                    <h2>Oops! Não conseguimos reproduzir</h2>
                    <p style={{ maxWidth: '500px', margin: '1rem 0', opacity: 0.8 }}>{error}</p>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className={styles.retryBtn} onClick={loadMedia}>Tentar Novamente</button>
                        <button className={styles.retryBtn} onClick={() => router.back()} style={{ background: 'rgba(255,255,255,0.1)', color: 'white' }}>Voltar</button>
                    </div>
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
                src={media?.media_url}
                autoPlay
                className={styles.videoElement}
                onClick={togglePlay}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onWaiting={handleWaiting}
                onPlaying={handlePlaying}
                onProgress={handleProgress}
                onError={handleVideoError}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
            />

            {/* Buffering Indicator */}
            {isBuffering && (
                <div className={styles.bufferingOverlay}>
                    <Loader2 className={styles.spinner} size={64} />
                    <p>Buffering... {bufferProgress}%</p>
                </div>
            )}

            {/* Top UI */}
            <header className={`${styles.topBar} ${!showControls ? styles.hidden : ''}`}>
                <div className={styles.topBarLeft}>
                    <button onClick={() => router.back()} className={styles.backBtn}>
                        <ArrowLeft size={32} />
                    </button>
                    <div className={styles.mediaInfo}>
                        <p className={styles.subtext}>Você está assistindo</p>
                        <h1 className={styles.title}>{normalizedName}</h1>
                    </div>
                </div>
                <div className={styles.clock}>{clock}</div>
                <button onClick={() => router.back()} className={styles.closeBtn}>
                    <X size={32} />
                </button>
            </header>

            {/* Center Play/Pause Overlay */}
            {!isBuffering && (
                <div className={`${styles.centerOverlay} ${!isPlaying ? styles.visible : ''}`} onClick={togglePlay}>
                    {isPlaying ? <Pause size={80} /> : <Play size={80} fill="currentColor" />}
                </div>
            )}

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
