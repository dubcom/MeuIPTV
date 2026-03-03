'use client';

import { useState, useEffect, useCallback, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Header from '@/components/Header';
import MediaGrid from '@/components/MediaGrid';
import CategoryBar from '@/components/CategoryBar';
import { m3uService } from '@/services/m3u-service';
import styles from './live.module.css';

function LiveTVContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const urlSearch = searchParams.get('q') || '';
    const urlNet = searchParams.get('net') || null;

    const [page, setPage] = useState(0);
    const [channels, setChannels] = useState<any[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState(urlSearch);
    const [network, setNetwork] = useState<string | null>(urlNet);
    const [hasMore, setHasMore] = useState(true);

    const loadChannels = useCallback(async (pageNum: number, searchQuery: string, isAppend: boolean = false, net?: string | null) => {
        if (loading && !isAppend) return;

        try {
            setLoading(true);
            const { data, count } = await m3uService.fetchMedia('live', pageNum, 48, searchQuery, {
                network: net || undefined
            });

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

            if (net) params.set('net', net);
            else params.delete('net');

            router.push(`/live?${params.toString()}`, { scroll: false });
        } catch (error) {
            console.error('Error loading channels:', error);
        } finally {
            setLoading(false);
        }
    }, [router, searchParams, loading]);

    useEffect(() => {
        setPage(0);
        loadChannels(0, search, false, network);
    }, [search, network]);

    // Handle internal search/network change from URL
    useEffect(() => {
        const q = searchParams.get('q') || '';
        const n = searchParams.get('net') || null;
        if (q !== search) setSearch(q);
        if (n !== network) setNetwork(n);
    }, [searchParams]);

    const handleSearch = (query: string) => {
        setSearch(query);
    };

    const handleNetworkSelect = (net: string | null) => {
        setNetwork(net);
    };

    const handleLoadMore = () => {
        if (!loading && hasMore) {
            const nextPage = page + 1;
            setPage(nextPage);
            loadChannels(nextPage, search, true, network);
        }
    };

    const networks = ['GLOBO', 'BAND', 'SBT', 'RECORD', 'CANAIS 24H', 'PREMIERE', 'ESPN', 'SPORTV', 'DISCOVERY'];

    return (
        <main className={styles.container}>
            <Header onSearch={handleSearch} initialSearch={search} />
            <div className={styles.content}>
                <div className={styles.headerRow}>
                    <h1>TV ao Vivo <small>({totalCount.toLocaleString()})</small></h1>
                </div>

                <CategoryBar
                    categories={networks}
                    selected={network}
                    onSelect={handleNetworkSelect}
                />

                <MediaGrid
                    items={channels}
                    loading={loading}
                    totalCount={totalCount}
                    onEndReached={handleLoadMore}
                    onItemClick={(item) => router.push(`/player/${item.id}`)}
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
