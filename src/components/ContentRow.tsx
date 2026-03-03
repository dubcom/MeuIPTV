'use client';

import Link from 'next/link';
import styles from './ContentRow.module.css';

interface ContentItem {
    id: string;
    title: string;
    image: string;
    isNetflix?: boolean;
}

interface ContentRowProps {
    title: string;
    items: ContentItem[];
}

export default function ContentRow({ title, items }: ContentRowProps) {
    return (
        <div className={styles.row}>
            <h2 className={styles.rowTitle}>{title}</h2>
            <div className={styles.list}>
                {items.map((item) => (
                    <Link href={`/media/${item.id}`} key={item.id} className={styles.card}>
                        <img src={item.image} alt={item.title} className={styles.cardImg} />
                        {item.isNetflix && <span className={styles.nBadge}>N</span>}
                    </Link>
                ))}
            </div>
        </div>
    );
}
