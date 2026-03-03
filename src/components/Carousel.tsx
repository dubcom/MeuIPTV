'use client';

import { useState, useEffect } from 'react';
import { Play, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import { m3uService } from '@/services/m3u-service';
import styles from './Hero.module.css';

interface CarouselItem {
    id: string;
    name: string;
    logo_url: string;
    group_title?: string;
}

interface CarouselProps {
    items: CarouselItem[];
}

export default function Carousel({ items }: CarouselProps) {
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (items.length === 0) return;
        const interval = setInterval(() => {
            setCurrentIndex((prev) => (prev + 1) % items.length);
        }, 8000);
        return () => clearInterval(interval);
    }, [items]);

    if (items.length === 0) return null;

    const currentItem = items[currentIndex];
    const displayName = m3uService.normalizeMediaName(currentItem.name);

    const next = () => setCurrentIndex((prev) => (prev + 1) % items.length);
    const prev = () => setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);

    return (
        <section className={styles.hero}>
            <div className={styles.backdrop}>
                {items.map((item, index) => (
                    <img
                        key={item.id}
                        src={item.logo_url || 'https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?q=80&w=2069&auto=format&fit=crop'}
                        alt={m3uService.normalizeMediaName(item.name)}
                        className={`${styles.backdropImg} ${index === currentIndex ? styles.active : ''}`}
                        style={{
                            opacity: index === currentIndex ? 1 : 0,
                            transition: 'opacity 1s ease-in-out',
                            position: 'absolute',
                            top: 0,
                            left: 0
                        }}
                    />
                ))}
                <div className={styles.vignette} />
            </div>

            <div className={styles.content}>
                <span className={styles.badge}>{currentItem.group_title || 'Destaque'}</span>
                <h1 className={styles.title}>{displayName}</h1>

                <div className={styles.actions}>
                    <button className={styles.playBtn} onClick={() => window.location.href = `/player/${currentItem.id}`}>
                        <Play size={20} fill="currentColor" />
                        Assistir
                    </button>
                    <button
                        className={styles.infoBtn}
                        onClick={() => window.location.href = `/media/${currentItem.id}`}
                    >
                        <Info size={20} />
                        Mais informações
                    </button>
                </div>
            </div>

            <div className={styles.nav}>
                <button onClick={prev} className={styles.navBtn}><ChevronLeft size={30} /></button>
                <button onClick={next} className={styles.navBtn}><ChevronRight size={30} /></button>
            </div>

            <div className={styles.dots}>
                {items.map((_, index) => (
                    <div
                        key={index}
                        className={`${styles.dot} ${index === currentIndex ? styles.dotActive : ''}`}
                        onClick={() => setCurrentIndex(index)}
                    />
                ))}
            </div>
        </section>
    );
}
