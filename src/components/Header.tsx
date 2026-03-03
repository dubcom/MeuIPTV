'use client';

import { Search, User, Bell, ArrowLeft } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import styles from './Header.module.css';

interface HeaderProps {
    onSearch?: (query: string) => void;
    initialSearch?: string;
}

export default function Header({ onSearch, initialSearch = '' }: HeaderProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [searchQuery, setSearchQuery] = useState(initialSearch);

    useEffect(() => {
        setSearchQuery(initialSearch);
    }, [initialSearch]);

    const isHome = pathname === '/';

    const searchInputRef = { current: null as HTMLInputElement | null };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const query = e.target.value;
        setSearchQuery(query);

        if (onSearch) {
            onSearch(query);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && searchQuery.trim()) {
            if (!onSearch) {
                router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
            }
        }
    };

    return (
        <header className={styles.header}>
            {!isHome && (
                <button
                    onClick={() => router.back()}
                    className={styles.backBtn}
                    aria-label="Voltar"
                >
                    <ArrowLeft size={24} />
                </button>
            )}
            <div className={styles.searchContainer}>
                <div
                    className={styles.searchWrapper}
                    onClick={() => {
                        const input = document.getElementById('global-search-input');
                        input?.focus();
                    }}
                >
                    <Search className={styles.searchIcon} size={18} />
                    <input
                        id="global-search-input"
                        type="text"
                        placeholder="Pesquisar filmes, séries..."
                        className={styles.searchInput}
                        value={searchQuery}
                        onChange={handleSearchChange}
                        onKeyDown={handleKeyDown}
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
