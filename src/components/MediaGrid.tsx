'use client';

import { VirtuosoGrid } from 'react-virtuoso';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './MediaGrid.module.css';

interface MediaItem {
    id: string;
    name: string;
    logo_url: string;
    group_title?: string;
}

interface MediaGridProps {
    items: MediaItem[];
    onItemClick: (item: MediaItem) => void;
    loading?: boolean;
    totalCount?: number;
    onEndReached?: () => void;
}

export default function MediaGrid({
    items,
    onItemClick,
    loading,
    totalCount = 0,
    onEndReached
}: MediaGridProps) {
    if (loading && items.length === 0) {
        return <div className={styles.loading}>Carregando...</div>;
    }

    return (
        <div className={styles.container}>
            <div className={styles.gridContainer}>
                <VirtuosoGrid
                    style={{ height: 'calc(100vh - 200px)' }}
                    totalCount={items.length}
                    endReached={() => {
                        if (!loading && items.length < totalCount) {
                            onEndReached?.();
                        }
                    }}
                    listClassName={styles.grid}
                    itemClassName={styles.itemWrapper}
                    itemContent={(index) => {
                        const item = items[index];
                        const hasSubtitles = /\[L\]/i.test(item.name || '');
                        const displayName = (item.name || '').replace(/\[L\]/gi, '').trim();

                        return (
                            <div className={styles.card} onClick={() => onItemClick(item)}>
                                <div className={styles.imageWrapper}>
                                    {item.logo_url ? (
                                        <img src={item.logo_url} alt={displayName} loading="lazy" />
                                    ) : (
                                        <div className={styles.placeholder}>{displayName[0] || '?'}</div>
                                    )}
                                    {hasSubtitles && (
                                        <div className={styles.badge}>SUBS</div>
                                    )}
                                </div>
                                <div className={styles.title}>{displayName}</div>
                                {item.group_title && <div className={styles.subtitle}>{item.group_title}</div>}
                            </div>
                        );
                    }}
                    components={{
                        Footer: () => (
                            loading ? <div className={styles.gridLoading}>Carregando mais...</div> : null
                        )
                    }}
                />
            </div>
        </div>
    );
}
