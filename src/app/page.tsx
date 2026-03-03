'use client';

import { useState, useEffect } from 'react';
import Carousel from '@/components/Carousel';
import ContentRow from '@/components/ContentRow';
import { m3uService } from '@/services/m3u-service';

export default function Home() {
    const [carouselItems, setCarouselItems] = useState<any[]>([]);
    const [history, setHistory] = useState<any[]>([]);
    const [trending, setTrending] = useState<any[]>([]);
    const [series, setSeries] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadHomeData() {
            try {
                const [carouselData, historyData, trendingData, seriesData] = await Promise.all([
                    m3uService.fetchMedia('movie', 0, 5),
                    m3uService.fetchHistory(12),
                    m3uService.fetchMedia('movie', 1, 12), // Page 1 for row
                    m3uService.fetchMedia('series', 0, 12)
                ]);
                setCarouselItems(carouselData.data || []);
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

    const transformToContent = (items: any[]) => (items || [])
        .filter(item => item && item.id)
        .map(item => ({
            id: item.id,
            title: m3uService.normalizeMediaName(item.name || 'Sem título'),
            image: item.logo_url || 'https://images.unsplash.com/photo-1616530940355-351fabd9524b?q=80&w=2070&auto=format&fit=crop',
            isNetflix: Math.random() > 0.7
        }));

    if (loading) {
        return (
            <div style={{
                height: '100vh',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '1rem'
            }}>
                <div className="spinner" style={{
                    width: '40px',
                    height: '40px',
                    border: '4px solid rgba(255,255,255,0.1)',
                    borderTopColor: 'var(--primary-orange)',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                }} />
                <p style={{ opacity: 0.6 }}>Carregando sua biblioteca...</p>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    const hasContent = carouselItems.length > 0 || trending.length > 0 || series.length > 0;

    return (
        <main style={{ minHeight: '100vh', paddingBottom: '4rem' }}>
            {carouselItems.length > 0 ? (
                <Carousel items={carouselItems} />
            ) : (
                <div style={{ height: '40vh', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <p style={{ opacity: 0.4 }}>Adicione uma lista M3U nas configurações para começar.</p>
                </div>
            )}

            <div style={{ marginTop: carouselItems.length > 0 ? '-150px' : '20px', position: 'relative', zIndex: 2 }}>
                {history.length > 0 && (
                    <ContentRow title="Continuar assistindo" items={transformToContent(history)} />
                )}

                {trending.length > 0 && (
                    <ContentRow title="Filmes Recomendados" items={transformToContent(trending)} />
                )}

                {series.length > 0 && (
                    <ContentRow title="Séries em Alta" items={transformToContent(series)} />
                )}

                {!hasContent && !loading && (
                    <div style={{ padding: '4rem', textAlign: 'center', opacity: 0.5 }}>
                        <h2>Nenhum conteúdo encontrado</h2>
                        <p>Vá em Configurações e verifique se suas listas estão ativas e sincronizadas.</p>
                    </div>
                )}
            </div>
        </main>
    );
}
