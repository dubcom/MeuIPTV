'use client';

import { Play, Info } from 'lucide-react';
import styles from './Hero.module.css';

export default function Hero() {
    return (
        <section className={styles.hero}>
            <div className={styles.backdrop}>
                <img
                    src="https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?q=80&w=2069&auto=format&fit=crop"
                    alt="Hero Backdrop"
                    className={styles.backdropImg}
                />
                <div className={styles.vignette} />
            </div>

            <div className={styles.content}>
                <span className={styles.badge}>Nova Temporada</span>
                <h1 className={styles.title}>Grey's Anatomy</h1>

                <div className={styles.meta}>
                    <span>12 Temporadas</span>
                    <span>|</span>
                    <span>2000</span>
                    <span>|</span>
                    <span className={styles.rating}>Livre</span>
                    <span>|</span>
                    <span>Drama, Comédia</span>
                </div>

                <p className={styles.description}>
                    Meredith Grey (Ellen Pompeo) é apenas uma jovem médica aprendiz quando chega ao Seattle Grace Hospital, cheia de energia, sonhos e necessidade de sair da sombra do nome de sua mãe, a famosa cirurgiã geral Ellis Grey.
                </p>

                <div className={styles.actions}>
                    <button className={styles.playBtn}>
                        <Play size={20} fill="currentColor" />
                        Assistir
                    </button>
                    <button className={styles.infoBtn}>
                        <Info size={20} />
                        Mais informações
                    </button>
                </div>
            </div>
        </section>
    );
}
