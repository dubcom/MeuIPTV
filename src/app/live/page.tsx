'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import MediaGrid from '@/components/MediaGrid';
import { m3uService } from '@/services/m3u-service';
import styles from './live.module.css';

function LiveTVContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const urlSearch = searchParams.get('q') || '';

    const [page, setPage] = useState(0);
    const [channels, setChannels] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState(urlSearch);
    const [hasMore, setHasMore] = useState(true);

    const loadChannels = useCallback(async (pageNum: number, searchQuery: string, isAppend: boolean = false) => {
        if (loading) return;

        try {
            setLoading(true);
            const { data, count } = await m3uService.fetchMedia('live', pageNum, 48, searchQuery);

            if (isAppend) {
                setChannels(prev => [...prev, ...(data || [])]);
            } else {
                setChannels(data || []);
            }

            setTotalCount(count || 0);
            setHasMore((data || []).length === 48);

            const params = new URLSearchParams(searchParams.toString());
            if (searchQuery) params.set('q', searchQuery);
            else params.delete('q');

            router.push(`/live?${params.toString()}`, { scroll: false });
        } catch (error) {
            console.error('Error loading channels:', error);
        } finally {
            setLoading(false);
        }
    }, [router, searchParams, loading]);

    useEffect(() => {
        setPage(0);
        loadChannels(0, search, false);
    }, [search]);

    const handleSearch = (query: string) => {
        setSearch(query);
    };

    const handleLoadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadChannels(nextPage, search, true);
        }
    };

    return (
        <main className={styles.container}>
            <Header onSearch={handleSearch} initialSearch={search} />
            <div className={styles.content}>
                <div className={styles.headerRow}>
                    <h1>TV ao Vivo <small>({totalCount.toLocaleString()})</small></h1>
                </div>

                <MediaGrid
                    items={channels}
                    loading={loading}
                    totalCount={totalCount}
                    onEndReached={handleLoadMore}
                    onItemClick={(item) => router.push(`/media/${item.id}`)}
                />
            </div>
        </main>
    );
}

export default function LiveTVPage() {
    return (
        <Suspense fallback={<div className={styles.loading}>Carregando...</div>}>
            <LiveTVContent />
        </Suspense>
    );
}
