import { Search, Home, Tv, Film, PlayCircle, Library, Settings, RefreshCw } from 'lucide-react';
import Link from 'next/link';

export default function Sidebar() {
    const menuItems = [
        { icon: Search, label: 'Search', href: '/search' },
        { icon: Home, label: 'Home', href: '/' },
        { icon: Tv, label: 'Live TV', href: '/live' },
        { icon: Film, label: 'Movies', href: '/movies' },
        { icon: PlayCircle, label: 'Series', href: '/series' },
        { icon: Library, label: 'My List', href: '/library' },
        { icon: RefreshCw, label: 'Sources', href: '/sources' },
    ];

    return (
        <nav style={{
            width: 'var(--nav-width)',
            height: '100vh',
            background: 'rgba(0,0,0,0.8)',
            backdropFilter: 'blur(20px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '1.5rem 0',
            position: 'sticky',
            top: 0,
            zIndex: 100,
            borderRight: '1px solid rgba(255,255,255,0.05)'
        }}>
            <div style={{ marginBottom: '3rem' }}>
                <Link href="/">
                    <img src="/logo.svg" alt="Logo" style={{ width: '40px', height: '40px' }} />
                </Link>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center', flex: 1 }}>
                {menuItems.map((item, index) => (
                    <Link
                        key={item.label}
                        href={item.href}
                        tabIndex={index + 1}
                        className="nav-item"
                        style={{
                            color: 'var(--text-muted)',
                            transition: 'var(--transition)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px'
                        }}
                    >
                        <item.icon size={24} />
                    </Link>
                ))}
            </div>

            <Link
                href="/settings"
                className="nav-item"
                style={{
                    color: 'var(--text-muted)',
                    transition: 'var(--transition)',
                    marginBottom: '1rem',
                    width: '48px',
                    height: '48px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '12px'
                }}
            >
                <Settings size={24} />
            </Link>
        </nav>
    );
}
