'use client';

import { useState, useEffect } from 'react';
import Hero from '@/components/Hero';
import ContentRow from '@/components/ContentRow';
import { m3uService } from '@/services/m3u-service';

export default function Home() {
    const [history, setHistory] = useState<any[]>([]);
    const [trending, setTrending] = useState<any[]>([]);
    const [series, setSeries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadHomeData() {
            try {
                const [historyData, trendingData, seriesData] = await Promise.all([
                    m3uService.fetchHistory(12),
                    m3uService.fetchMedia('movie', 0, 12),
                    m3uService.fetchMedia('series', 0, 12)
                ]);
                setHistory(historyData || []);
                setTrending(trendingData.data || []);
                setSeries(seriesData.data || []);
            } catch (error) {
                console.error('Error loading home data:', error);
            } finally {
                setLoading(false);
            }
        }
        loadHomeData();
    }, []);

    const transformToContent = (items: any[]) => items.map(item => ({
        id: item.id,
        title: item.name,
        image: item.logo_url || 'https://images.unsplash.com/photo-1616530940355-351fabd9524b?q=80&w=2070&auto=format&fit=crop',
        isNetflix: Math.random() > 0.7
    }));

    return (
        <main style={{ minHeight: '100vh', paddingBottom: '4rem' }}>
            <Hero />

            <div style={{ marginTop: '-150px', position: 'relative', zIndex: 2 }}>
                {history.length > 0 && (
                    <ContentRow title="Continuar assistindo" items={transformToContent(history)} />
                )}

                <ContentRow title="Filmes Recomendados" items={transformToContent(trending)} />

                <ContentRow title="Séries em Alta" items={transformToContent(series)} />
            </div>
        </main>
    );
}
