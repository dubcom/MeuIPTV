'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import MediaGrid from '@/components/MediaGrid';
import CategoryBar from '@/components/CategoryBar';
import { m3uService } from '@/services/m3u-service';
import styles from './movies.module.css';

function MoviesContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const urlSearch = searchParams.get('q') || '';
    const urlCat = searchParams.get('cat') || null;

    const [page, setPage] = useState(0);
    const [movies, setMovies] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState(urlSearch);
    const [category, setCategory] = useState<string | null>(urlCat);
    const [hasMore, setHasMore] = useState(true);

    const loadMovies = useCallback(async (pageNum: number, searchQuery: string, isAppend: boolean = false, cat?: string | null) => {
        if (loading && !isAppend) return;

        try {
            setLoading(true);
            const { data, count } = await m3uService.fetchMedia('movie', pageNum, 48, searchQuery, {
                category: cat || undefined
            });

            if (isAppend) {
                setMovies(prev => [...prev, ...(data || [])]);
            } else {
                setMovies(data || []);
            }

            setTotalCount(count || 0);
            setHasMore((data || []).length === 48);

            // Update URL search params without full reload
            const params = new URLSearchParams(searchParams.toString());
            if (searchQuery) params.set('q', searchQuery);
            else params.delete('q');

            if (cat) params.set('cat', cat);
            else params.delete('cat');

            router.push(`/movies?${params.toString()}`, { scroll: false });
        } catch (error) {
            console.error('Error loading movies:', error);
        } finally {
            setLoading(false);
        }
    }, [router, searchParams, loading]);

    // Initial load and search/category reset
    useEffect(() => {
        setPage(0);
        loadMovies(0, search, false, category);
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
            loadMovies(nextPage, search, true, category);
        }
    };

    const movieCategories = ['Netflix', 'HBO', 'Prime Video', 'Disney+', 'Apple TV+', 'Paramount+', 'Terror', 'Drama', 'Ação', 'Suspense'];

    return (
        <main className={styles.container}>
            <Header onSearch={handleSearch} initialSearch={search} />
            <div className={styles.content}>
                <div className={styles.headerRow}>
                    <h1>Filmes <small>({totalCount.toLocaleString()})</small></h1>
                </div>

                <CategoryBar
                    categories={movieCategories}
                    selected={category}
                    onSelect={handleCategorySelect}
                />

                <MediaGrid
                    items={movies}
                    loading={loading}
                    totalCount={totalCount}
                    onEndReached={handleLoadMore}
                    onItemClick={(item) => router.push(`/media/${item.id}`)}
                />
            </div>
        </main>
    );
}

export default function MoviesPage() {
    return (
        <Suspense fallback={<div className={styles.loading}>Carregando...</div>}>
            <MoviesContent />
        </Suspense>
    );
}
