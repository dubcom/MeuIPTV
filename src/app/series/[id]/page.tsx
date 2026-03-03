'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import { m3uService } from '@/services/m3u-service';
import { imdbService } from '@/services/imdb-service';
import { Star, Play, ArrowLeft, Loader2, Clock } from 'lucide-react';
import styles from './series-detail.module.css';
import Link from 'next/link';

export default function SeriesDetailPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [series, setSeries] = useState<any>(null);
    const [episodes, setEpisodes] = useState<any[]>([]);
    const [imdbData, setImdbData] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadSeriesData() {
            try {
                setLoading(true);
                const seriesData = await m3uService.fetchSeriesById(params.id);
                setSeries(seriesData);

                const episodesData = await m3uService.fetchEpisodes(params.id);
                setEpisodes(episodesData);

                // Try to fetch/cache IMDb data
                const imdb = await imdbService.getOrFetchMetadata(params.id, seriesData.name);
                setImdbData(imdb);
            } catch (error) {
                console.error('Error loading series details:', error);
            } finally {
                setLoading(false);
            }
        }
        loadSeriesData();
    }, [params.id]);

    if (loading) {
        return (
            <div className={styles.loading}>
                <Loader2 className={styles.spinner} size={48} />
                <p>Carregando episódios...</p>
            </div>
        );
    }

    if (!series) {
        return (
            <div className={styles.loading}>
                <h2>Série não encontrada</h2>
                <button onClick={() => router.back()} className={styles.retryBtn}>Voltar</button>
            </div>
        );
    }

    // Group episodes by season
    const seasons = episodes.reduce((acc: any, ep: any) => {
        const s = ep.season || 1;
        if (!acc[s]) acc[s] = [];
        acc[s].push(ep);
        return acc;
    }, {});

    const sortedSeasons = Object.keys(seasons).sort((a, b) => parseInt(a) - parseInt(b));

    return (
        <main className={styles.container}>
            <Header onSearch={(q) => router.push(`/series?q=${q}`)} />

            <div className={styles.hero}>
                <div
                    className={styles.backdrop}
                    style={{ backgroundImage: `url(${imdbData?.poster || series.poster_url || episodes[0]?.logo_url})` }}
                />
                <div className={styles.overlay} />

                <div className={styles.heroContent}>
                    <img
                        src={imdbData?.poster || series.poster_url || episodes[0]?.logo_url}
                        alt={m3uService.normalizeMediaName(series.name)}
                        className={styles.poster}
                    />
                    <div className={styles.info}>
                        <button onClick={() => router.back()} className={styles.backLink} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                            <ArrowLeft size={20} /> Voltar
                        </button>
                        <h1 className={styles.title}>{m3uService.normalizeMediaName(series.name)}</h1>
                        <div className={styles.meta}>
                            {imdbData?.rating && (
                                <div className={styles.rating}>
                                    <Star size={20} fill="#f5c518" stroke="#f5c518" />
                                    {imdbData.rating}
                                </div>
                            )}
                            {imdbData?.year && <span>{imdbData.year}</span>}
                            {series.is_legendado && <span className={styles.legendadoTag}>LEGENDADO [L]</span>}
                            <div className={styles.genres}>
                                {imdbData?.genres?.map((g: string) => (
                                    <span key={g} className={styles.genreTag}>{g}</span>
                                ))}
                            </div>
                        </div>
                        <p className={styles.plot}>{imdbData?.plot || 'Informação indisponível.'}</p>
                    </div>
                </div>
            </div>

            <div className={styles.episodesSection}>
                {sortedSeasons.map(seasonNum => (
                    <div key={seasonNum} className={styles.seasonGroup}>
                        <div className={styles.seasonHeader}>
                            <div className={styles.seasonThumbWrapper}>
                                <img
                                    src={seasons[seasonNum][0]?.logo_url || series.poster_url || episodes[0]?.logo_url}
                                    alt={`Temporada ${seasonNum}`}
                                    className={styles.seasonThumb}
                                />
                                <div className={styles.seasonBadge}>S{seasonNum.toString().padStart(2, '0')}</div>
                            </div>
                            <h2 className={styles.seasonTitle}>Temporada {seasonNum}</h2>
                        </div>
                        <div className={styles.episodesGrid}>
                            {seasons[seasonNum].map((episode: any) => (
                                <div
                                    key={episode.id}
                                    className={styles.episodeCard}
                                    onClick={() => router.push(`/player/${episode.id}`)}
                                >
                                    <div className={styles.episodeThumbWrapper}>
                                        <img
                                            src={episode.logo_url || series.poster_url}
                                            alt={m3uService.normalizeMediaName(episode.name)}
                                            className={styles.episodeThumb}
                                        />
                                        <div className={styles.playOverlay}>
                                            <Play size={24} fill="currentColor" />
                                        </div>
                                    </div>
                                    <div className={styles.episodeInfo}>
                                        <div className={styles.episodeNumber}>
                                            EP {episode.episode ? episode.episode.toString().padStart(2, '0') : '?'}
                                        </div>
                                        <div className={styles.episodeTitle}>
                                            {m3uService.normalizeMediaName(episode.name)}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </main>
    );
}
