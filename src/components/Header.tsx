'use client';

import { Search, User, Bell } from 'lucide-react';
import { useState, useEffect } from 'react';
import styles from './Header.module.css';

interface HeaderProps {
    onSearch?: (query: string) => void;
    initialSearch?: string;
}

export default function Header({ onSearch, initialSearch = '' }: HeaderProps) {
    const [searchQuery, setSearchQuery] = useState(initialSearch);

    useEffect(() => {
        setSearchQuery(initialSearch);
    }, [initialSearch]);

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const query = e.target.value;
        setSearchQuery(query);
        if (onSearch) {
            onSearch(query);
        }
    };

    return (
        <header className={styles.header}>
            <div className={styles.searchContainer}>
                <div className={styles.searchWrapper}>
                    <Search className={styles.searchIcon} size={18} />
                    <input
                        type="text"
                        placeholder="Pesquisar filmes, séries..."
                        className={styles.searchInput}
                        value={searchQuery}
                        onChange={handleSearchChange}
                        tabIndex={0}
                    />
                </div>
            </div>

            <div className={styles.actions}>
                <button className={styles.iconBtn} aria-label="Notificações">
                    <Bell size={20} />
                </button>
                <div className={styles.profileBtn}>
                    <div className={styles.avatar}>
                        <User size={20} />
                    </div>
                </div>
            </div>
        </header>
    );
}
