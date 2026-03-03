'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import styles from './profiles.module.css';

interface Profile {
    id: string;
    name: string;
    avatar_url: string;
}

const AVATARS = [
    'https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png',
    'https://ih0.redbubble.net/image.618427094.3222/flat,1000x1000,075,f.u1.jpg',
    'https://ih0.redbubble.net/image.618379925.2945/flat,1000x1000,075,f.u2.jpg',
    'https://ih0.redbubble.net/image.618370008.2830/flat,1000x1000,075,f.u3.jpg',
];

export default function ProfilesPage() {
    const [profiles, setProfiles] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [newProfileName, setNewProfileName] = useState('');
    const [userId, setUserId] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        const checkUser = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                router.push('/login');
                return;
            }
            setUserId(user.id);
            fetchProfiles(user.id);
        };
        checkUser();
    }, [router]);

    const fetchProfiles = async (uid: string) => {
        setLoading(true);
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('user_id', uid)
            .order('created_at', { ascending: true });

        if (!error && data) {
            setProfiles(data);
        }
        setLoading(false);
    };

    const handleCreateProfile = async () => {
        if (!newProfileName || !userId) return;

        const randomAvatar = AVATARS[Math.floor(Math.random() * AVATARS.length)];

        const { error } = await supabase
            .from('profiles')
            .insert({
                user_id: userId,
                name: newProfileName,
                avatar_url: randomAvatar
            });

        if (error) {
            alert(error.message);
        } else {
            setNewProfileName('');
            setIsModalOpen(false);
            fetchProfiles(userId);
        }
    };

    const selectProfile = (profileId: string) => {
        // Here we could set the active profile in session/state
        localStorage.setItem('active_profile_id', profileId);
        router.push('/');
    };

    if (loading) return <div className={styles.container}>Carregando...</div>;

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <img src="/logo.svg" alt="IBO Smarters" className={styles.logo} />
            </header>

            <main className={styles.main}>
                <h1>Quem está assistindo?</h1>
                <div className={styles.profileGrid}>
                    {profiles.map(profile => (
                        <div key={profile.id} className={styles.profileCard} onClick={() => selectProfile(profile.id)}>
                            <div className={styles.avatarWrapper}>
                                <img src={profile.avatar_url || AVATARS[0]} alt={profile.name} className={styles.avatar} />
                            </div>
                            <span className={styles.name}>{profile.name}</span>
                        </div>
                    ))}

                    {profiles.length < 4 && (
                        <div className={styles.profileCard} onClick={() => setIsModalOpen(true)}>
                            <div className={styles.addProfile}>
                                <svg viewBox="0 0 24 24" width="40" height="40">
                                    <path fill="currentColor" d="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z" />
                                </svg>
                            </div>
                            <span className={styles.name}>Adicionar Perfil</span>
                        </div>
                    )}
                </div>
                <button className={styles.manageButton}>Gerenciar Perfis</button>
            </main>

            {isModalOpen && (
                <div className={styles.modal}>
                    <div className={styles.modalContent}>
                        <div className={styles.modalHeader}>
                            <h2>Novo Perfil</h2>
                        </div>
                        <div className={styles.modalBody}>
                            <input
                                type="text"
                                placeholder="Nome do perfil"
                                value={newProfileName}
                                onChange={(e) => setNewProfileName(e.target.value)}
                                autoFocus
                            />
                        </div>
                        <div className={styles.modalFooter}>
                            <button className={styles.secondaryButton} onClick={() => setIsModalOpen(false)}>Cancelar</button>
                            <button className={styles.primaryButton} onClick={handleCreateProfile}>Salvar</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
