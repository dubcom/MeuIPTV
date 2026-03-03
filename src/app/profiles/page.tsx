import styles from './profiles.module.css';

const PROFILES = [
    { id: 1, name: 'Marcos', avatar: 'https://upload.wikimedia.org/wikipedia/commons/0/0b/Netflix-avatar.png' },
    { id: 2, name: 'Kids', avatar: 'https://ih0.redbubble.net/image.618427094.3222/flat,1000x1000,075,f.u1.jpg' },
    { id: 3, name: 'Convidado', avatar: 'https://ih0.redbubble.net/image.618379925.2945/flat,1000x1000,075,f.u2.jpg' },
    { id: 4, name: 'Felipe', avatar: 'https://ih0.redbubble.net/image.618370008.2830/flat,1000x1000,075,f.u3.jpg' },
];

export default function ProfilesPage() {
    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <img src="/logo.svg" alt="IBO Smarters" className={styles.logo} />
            </header>

            <main className={styles.main}>
                <h1>Quem está assistindo?</h1>
                <div className={styles.profileGrid}>
                    {PROFILES.map(profile => (
                        <div key={profile.id} className={styles.profileCard}>
                            <div className={styles.avatarWrapper}>
                                <img src={profile.avatar} alt={profile.name} className={styles.avatar} />
                            </div>
                            <span className={styles.name}>{profile.name}</span>
                        </div>
                    ))}
                    <div className={styles.profileCard}>
                        <div className={styles.addProfile}>
                            <svg viewBox="0 0 24 24" width="40" height="40"><path fill="currentColor" d="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z" /></svg>
                        </div>
                        <span className={styles.name}>Adicionar Perfil</span>
                    </div>
                </div>
                <button className={styles.manageButton}>Gerenciar Perfis</button>
            </main>
        </div>
    );
}
