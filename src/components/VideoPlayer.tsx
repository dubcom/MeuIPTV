"use client";

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, Maximize, Settings, Subtitles } from 'lucide-react';
import { m3uService } from '@/services/m3u-service';

interface VideoPlayerProps {
    src: string;
    poster?: string;
    title?: string;
}

export default function VideoPlayer({ src, poster, title }: VideoPlayerProps) {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [subtitles, setSubtitles] = useState<any[]>([]);
    const [showSubMenu, setShowSubMenu] = useState(false);

    useEffect(() => {
        if (title && /\[L\]/i.test(title)) {
            m3uService.searchSubtitles(title).then(data => {
                if (data && data.data) setSubtitles(data.data);
            }).catch(console.error);
        }
    }, [title]);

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
        <div className="glass" style={{ position: 'relative', width: '100%', borderRadius: 'var(--radius-lg)', overflow: 'hidden', background: '#000' }}>
            <video
                ref={videoRef}
                src={src}
                poster={poster}
                style={{ width: '100%', display: 'block' }}
                controls={false}
            />

            {/* Custom Controls Overlay */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '2rem', background: 'linear-gradient(transparent, rgba(0,0,0,0.8))', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <button className="glass" style={{ border: 'none', color: 'white', padding: '0.8rem', borderRadius: '50%', cursor: 'pointer' }}>
                    <Play size={24} fill="currentColor" />
                </button>

                <div style={{ flex: 1, height: '6px', background: 'rgba(255,255,255,0.2)', borderRadius: '3px', position: 'relative' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '45%', background: 'var(--brand-gradient)', borderRadius: '3px' }} />
                </div>

                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', position: 'relative' }}>
                    <div style={{ position: 'relative' }}>
                        <button
                            onClick={() => setShowSubMenu(!showSubMenu)}
                            style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
                        >
                            <Subtitles size={24} />
                        </button>
                        {showSubMenu && subtitles.length > 0 && (
                            <div style={{
                                position: 'absolute', bottom: '100%', right: 0,
                                background: 'rgba(0,0,0,0.9)', borderRadius: '8px', padding: '10px',
                                minWidth: '150px', zIndex: 100
                            }}>
                                {subtitles.map(s => (
                                    <button
                                        key={s.id}
                                        onClick={() => handleSubSelect(s)}
                                        style={{
                                            display: 'block', width: '100%', textAlign: 'left',
                                            padding: '8px', background: 'none', border: 'none',
                                            color: 'white', cursor: 'pointer'
                                        }}
                                    >
                                        {s.attributes.language.toUpperCase()}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                    <Volume2 size={24} />
                    <Settings size={22} />
                    <Maximize size={22} />
                </div>
            </div>
        </div >
    );
}
