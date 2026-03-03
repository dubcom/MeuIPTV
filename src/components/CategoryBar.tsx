'use client';

import styles from './CategoryBar.module.css';

interface CategoryBarProps {
    categories: string[];
    selected: string | null;
    onSelect: (category: string | null) => void;
}

export default function CategoryBar({ categories, selected, onSelect }: CategoryBarProps) {
    return (
        <div className={styles.bar}>
            <button
                className={`${styles.chip} ${!selected ? styles.active : ''}`}
                onClick={() => onSelect(null)}
            >
                Tudo
            </button>
            {categories.map(cat => (
                <button
                    key={cat}
                    className={`${styles.chip} ${selected === cat ? styles.active : ''}`}
                    onClick={() => onSelect(cat)}
                >
                    {cat}
                </button>
            ))}
        </div>
    );
}
