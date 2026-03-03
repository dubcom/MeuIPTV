'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import MediaGrid from '@/components/MediaGrid';
import { m3uService } from '@/services/m3u-service';
import styles from './series.module.css';

function SeriesContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const urlSearch = searchParams.get('q') || '';

    const [page, setPage] = useState(0);
    const [series, setSeries] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState(urlSearch);
    const [hasMore, setHasMore] = useState(true);
    const [seenNames, setSeenNames] = useState<Set<string>>(new Set());

    const loadSeries = useCallback(async (pageNum: number, searchQuery: string, isAppend: boolean = false) => {
        if (loading) return;

        try {
            setLoading(true);
            const PAGE_SIZE = 100;
            const { data, count } = await m3uService.fetchMedia('series', pageNum, PAGE_SIZE, searchQuery);

            const newItems: any[] = [];
            const newSeen = isAppend ? new Set(seenNames) : new Set<string>();

            data?.forEach(item => {
                const normalized = m3uService.normalizeSeriesName(item.name);
                if (!newSeen.has(normalized)) {
                    newSeen.add(normalized);
                    newItems.push(item);
                }
            });

            if (isAppend) {
                setSeries(prev => [...prev, ...newItems]);
                setSeenNames(newSeen);
            } else {
                setSeries(newItems);
                setSeenNames(newSeen);
            }

            setTotalCount(count || 0);
            setHasMore((data || []).length === PAGE_SIZE);

            const params = new URLSearchParams(searchParams.toString());
            if (searchQuery) params.set('q', searchQuery);
            else params.delete('q');

            router.push(`/series?${params.toString()}`, { scroll: false });
        } catch (error) {
            console.error('Error loading series:', error);
        } finally {
            setLoading(false);
        }
    }, [router, searchParams, loading, seenNames]);

    useEffect(() => {
        setPage(0);
        loadSeries(0, search, false);
    }, [search]);

    const handleSearch = (query: string) => {
        setSearch(query);
    };

    const handleLoadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadSeries(nextPage, search, true);
        }
    };

    return (
        <main className={styles.container}>
            <Header onSearch={handleSearch} initialSearch={search} />
            <div className={styles.content}>
                <div className={styles.headerRow}>
                    <h1>Séries <small>({totalCount.toLocaleString()})</small></h1>
                </div>

                <MediaGrid
                    items={series}
                    loading={loading}
                    totalCount={totalCount}
                    onEndReached={handleLoadMore}
                    onItemClick={(item) => router.push(`/media/${item.id}`)}
                />
            </div>
        </main>
    );
}

export default function SeriesPage() {
    return (
        <Suspense fallback={<div className={styles.loading}>Carregando...</div>}>
            <SeriesContent />
        </Suspense>
    );
}
