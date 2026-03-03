'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import MediaGrid from '@/components/MediaGrid';
import CategoryBar from '@/components/CategoryBar';
import { m3uService } from '@/services/m3u-service';
import styles from './series.module.css';

function SeriesContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const urlSearch = searchParams.get('q') || '';
    const urlCat = searchParams.get('cat') || null;

    const [page, setPage] = useState(0);
    const [series, setSeries] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState(urlSearch);
    const [category, setCategory] = useState<string | null>(urlCat);
    const [hasMore, setHasMore] = useState(true);

    const loadSeries = useCallback(async (pageNum: number, searchQuery: string, isAppend: boolean = false, cat?: string | null) => {
        if (loading && !isAppend) return;

        try {
            setLoading(true);
            const PAGE_SIZE = 48;
            const { data, count } = await m3uService.fetchMedia('series', pageNum, PAGE_SIZE, searchQuery, {
                category: cat || undefined
            });

            if (isAppend) {
                setSeries(prev => [...prev, ...(data || [])]);
            } else {
                setSeries(data || []);
            }

            setTotalCount(count || 0);
            setHasMore((data || []).length === PAGE_SIZE);

            const params = new URLSearchParams(searchParams.toString());
            if (searchQuery) params.set('q', searchQuery);
            else params.delete('q');

            if (cat) params.set('cat', cat);
            else params.delete('cat');

            router.push(`/series?${params.toString()}`, { scroll: false });
        } catch (error) {
            console.error('Error loading series:', error);
        } finally {
            setLoading(false);
        }
    }, [router, searchParams, loading]);

    useEffect(() => {
        setPage(0);
        loadSeries(0, search, false, category);
    }, [search, category]);

    // Handle internal search/category change from URL
    useEffect(() => {
        const q = searchParams.get('q') || '';
        const c = searchParams.get('cat') || null;
        if (q !== search) setSearch(q);
        if (c !== category) setCategory(c);
    }, [searchParams]);

    const handleSearch = (query: string) => {
        setSearch(query);
    };

    const handleCategorySelect = (cat: string | null) => {
        setCategory(cat);
    };

    const handleLoadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadSeries(nextPage, search, true, category);
        }
    };

    const seriesCategories = ['Netflix', 'HBO', 'Prime Video', 'Disney+', 'Paramount+', 'Globoplay', 'Drama', 'Ação', 'Comédia', 'Documentário'];

    return (
        <main className={styles.container}>
            <Header onSearch={handleSearch} initialSearch={search} />
            <div className={styles.content}>
                <div className={styles.headerRow}>
                    <h1>Séries <small>({totalCount.toLocaleString()})</small></h1>
                </div>

                <CategoryBar
                    categories={seriesCategories}
                    selected={category}
                    onSelect={handleCategorySelect}
                />

                <MediaGrid
                    items={series}
                    loading={loading}
                    totalCount={totalCount}
                    onEndReached={handleLoadMore}
                    onItemClick={(item) => router.push(`/series/${item.id}`)}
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
