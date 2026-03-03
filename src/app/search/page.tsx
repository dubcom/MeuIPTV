'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Header from '@/components/Header';
import MediaGrid from '@/components/MediaGrid';
import { m3uService } from '@/services/m3u-service';
import styles from './search.module.css';

function SearchContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const query = searchParams.get('q') || '';

    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        if (!query) {
            setResults([]);
            setTotal(0);
            return;
        }

        async function performSearch() {
            setLoading(true);
            try {
                // Search across all types for global search
                const [movies, series, live] = await Promise.all([
                    m3uService.fetchMedia('movie', 0, 20, query),
                    m3uService.fetchMedia('series', 0, 20, query),
                    m3uService.fetchMedia('live', 0, 20, query)
                ]);

                const combined = [
                    ...(movies.data || []),
                    ...(series.data || []),
                    ...(live.data || [])
                ];

                setResults(combined);
                setTotal((movies.count || 0) + (series.count || 0) + (live.count || 0));
            } catch (error) {
                console.error('Search error:', error);
            } finally {
                setLoading(false);
            }
        }

        const timer = setTimeout(performSearch, 300);
        return () => clearTimeout(timer);
    }, [query]);

    const handleSearch = (newQuery: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (newQuery) params.set('q', newQuery);
        else params.delete('q');
        router.push(`/search?${params.toString()}`);
    };

    return (
        <div className={styles.container}>
            <Header onSearch={handleSearch} initialSearch={query} />
            <div className={styles.content}>
                <div className={styles.header}>
                    <h1>Resultados para: <span>{query || '...'}</span></h1>
                    <p>{total} itens encontrados</p>
                </div>

                {results.length > 0 ? (
                    <MediaGrid
                        items={results}
                        loading={loading}
                        onItemClick={(item: any) => {
                            if (item.type === 'series') router.push(`/series/${item.id}`);
                            else router.push(`/media/${item.id}`);
                        }}
                    />
                ) : !loading && query && (
                    <div className={styles.noResults}>
                        <p>Nenhum resultado encontrado para "{query}"</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function SearchPage() {
    return (
        <Suspense fallback={<div>Carregando busca...</div>}>
            <SearchContent />
        </Suspense>
    );
}
