'use client';

import { useState, useEffect } from 'react';
import { Play, Check, Settings, Heart, Loader2, Star } from 'lucide-react';
import Link from 'next/link';
import { m3uService } from '@/services/m3u-service';
import { imdbService, ImdbMetadata } from '@/services/imdb-service';
import styles from './mediaDetail.module.css';

export default function MediaDetailPage({ params }: { params: { id: string } }) {
    const [media, setMedia] = useState<any>(null);
    const [episodes, setEpisodes] = useState<any[]>([]);
    const [imdbData, setImdbData] = useState<ImdbMetadata | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('synopsis');

    useEffect(() => {
        async function loadMedia() {
            try {
                const data = await m3uService.fetchMediaById(params.id);
                setMedia(data);

                if (data) {
                    // Try fetch IMDB details
                    const titleForSearch = m3uService.normalizeMediaName(data.name);
                    const imdb = await imdbService.searchMedia(titleForSearch);
                    setImdbData(imdb);

                    if (data.type === 'series') {
                        const eps = await m3uService.fetchSeriesEpisodes(data.name);
                        setEpisodes(eps);
                    }
                }
            } catch (error) {
                console.error('Error loading media details:', error);
            } finally {
                setLoading(false);
            }
        }
        loadMedia();
    }, [params.id]);

    if (loading) {
        return (
            <div className={styles.loadingContainer}>
                <Loader2 className={styles.spinner} size={48} />
                <p>Carregando detalhes...</p>
            </div>
        );
    }

    if (!media) {
        return (
            <div className={styles.errorContainer}>
                <h2>Ops! Mídia não encontrada.</h2>
                <Link href="/movies" className={styles.backBtn}>Voltar para Filmes</Link>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.backdrop}>
                <img
                    src={media.logo_url || 'https://images.unsplash.com/photo-1542204111-99af9311394a?q=80&w=1974&auto=format&fit=crop'}
                    alt={m3uService.normalizeMediaName(media.name)}
                    className={styles.backdropImg}
                />
                <div className={styles.overlay} />
            </div>

            <main className={styles.content}>
                <div className={styles.headerInfo}>
                    <p className={styles.subtext}>Você está assistindo</p>
                    <h1 className={styles.title}>{m3uService.normalizeMediaName(media.name)}</h1>
                    <p className={styles.shortDesc}>
                        {media.group_title} • Disponível agora em alta definição.
                        Aproveite a melhor experiência de streaming com IBO Smarters.
                    </p>

                    <div className={styles.tags}>
                        <span className={styles.tag}>{media.type === 'movie' ? 'Filme' : media.type === 'series' ? 'Série' : 'TV ao Vivo'}</span>
                        <span className={styles.tag}>{media.group_title?.split('|').pop()?.trim() || ''}</span>
                        {imdbData?.rating && <span className={styles.ratingTag}>★ {imdbData.rating}</span>}
                    </div>

                    <div className={styles.actions}>
                        <Link href={`/player/${media.id}`} className={styles.playBtn}>
                            <Play size={20} fill="currentColor" />
                            Assistir
                        </Link>
                        <button className={styles.favBtn}>
                            <Check size={20} />
                            Favorito
                        </button>
                        <button className={styles.settingsBtn}>
                            <Settings size={20} />
                        </button>
                    </div>
                </div>

                <div className={styles.tabsContainer}>
                    <div className={styles.tabs}>
                        <button
                            className={`${styles.tab} ${activeTab === 'synopsis' ? styles.activeTab : ''}`}
                            onClick={() => setActiveTab('synopsis')}
                        >
                            Sinopse
                        </button>
                        {media.type === 'series' && (
                            <button
                                className={`${styles.tab} ${activeTab === 'episodes' ? styles.activeTab : ''}`}
                                onClick={() => setActiveTab('episodes')}
                            >
                                Episódios
                            </button>
                        )}
                        <button
                            className={`${styles.tab} ${activeTab === 'details' ? styles.activeTab : ''}`}
                            onClick={() => setActiveTab('details')}
                        >
                            Detalhes
                        </button>
                        {imdbData?.cast && imdbData.cast.length > 0 && (
                            <button
                                className={`${styles.tab} ${activeTab === 'cast' ? styles.activeTab : ''}`}
                                onClick={() => setActiveTab('cast')}
                            >
                                Elenco
                            </button>
                        )}
                    </div>

                    <div className={styles.tabContent}>
                        {activeTab === 'synopsis' && (
                            <div className={styles.synopsisText}>
                                {imdbData?.plot ? (
                                    <p>{imdbData.plot}</p>
                                ) : (
                                    <p>
                                        Este conteúdo faz parte da categoria <strong>{media.group_title}</strong>.
                                        O sistema IBO Smarters organiza automaticamente sua lista de reprodução para facilitar o acesso aos seus conteúdos favoritos.
                                    </p>
                                )}
                            </div>
                        )}

                        {activeTab === 'episodes' && (
                            <div className={styles.episodesGrid}>
                                {episodes.map((ep) => (
                                    <Link
                                        key={ep.id}
                                        href={`/media/${ep.id}`}
                                        className={`${styles.episodeCard} ${ep.id === media.id ? styles.currentEpisode : ''}`}
                                    >
                                        <div className={styles.epLogo}>
                                            <img src={ep.logo_url || media.logo_url} alt={m3uService.normalizeMediaName(ep.name)} />
                                            {ep.id === media.id && <div className={styles.playingIndicator}>Tocando</div>}
                                        </div>
                                        <div className={styles.epInfo}>
                                            <h3>{m3uService.normalizeMediaName(ep.name)}</h3>
                                            <p>{media.group_title || 'Série'}</p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}

                        {activeTab === 'details' && (
                            <div className={styles.metaData}>
                                <p><strong>Categoria:</strong> {media.group_title}</p>
                                <p><strong>Tipo:</strong> {media.type}</p>
                                {imdbData?.year && <p><strong>Ano:</strong> {imdbData.year}</p>}
                                {imdbData?.genres && <p><strong>Gêneros:</strong> {imdbData.genres.join(', ')}</p>}
                            </div>
                        )}

                        {activeTab === 'cast' && imdbData?.cast && (
                            <div className={styles.castGrid}>
                                {imdbData.cast.map((actor, idx) => (
                                    <div key={idx} className={styles.actorCard}>
                                        <div className={styles.actorAvatar}>
                                            {actor.image ? (
                                                <img src={actor.image} alt={actor.name} />
                                            ) : (
                                                <div className={styles.avatarPlaceholder}>{actor.name.charAt(0)}</div>
                                            )}
                                        </div>
                                        <div className={styles.actorInfo}>
                                            <p className={styles.actorName}>{m3uService.normalizeMediaName(actor.name)}</p>
                                            <p className={styles.actorRole}>{actor.role}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
