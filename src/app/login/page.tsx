'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { getDeviceId } from '@/lib/device';
import styles from './login.module.css';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (authError) throw authError;

            if (authData.user) {
                const deviceId = getDeviceId();

                // Update active_device_id in user_settings using upsert to ensure row existence
                const { error: settingsError } = await supabase
                    .from('user_settings')
                    .upsert({
                        user_id: authData.user.id,
                        active_device_id: deviceId,
                        updated_at: new Date().toISOString()
                    }, { onConflict: 'user_id' });

                if (settingsError) throw settingsError;

                router.push('/profiles');
            }
        } catch (err: any) {
            setError(err.message || 'Erro ao fazer login');
            console.error('Login error:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.background}>
                <img src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop" alt="Background" />
                <div className={styles.overlay} />
            </div>

            <main className={styles.main}>
                <div className={styles.loginBox}>
                    <h1>Entrar</h1>

                    {error && <div className={styles.error}>{error}</div>}

                    <form onSubmit={handleLogin}>
                        <div className={styles.inputGroup}>
                            <input
                                type="email"
                                placeholder="Email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                        <div className={styles.inputGroup}>
                            <input
                                type="password"
                                placeholder="Senha"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                        <button type="submit" className={styles.loginButton} disabled={loading}>
                            {loading ? 'Entrando...' : 'Entrar'}
                        </button>
                        <div className={styles.help}>
                            <label><input type="checkbox" /> Lembrar de mim</label>
                            <Link href="/forgot-password">Precisa de ajuda?</Link>
                        </div>
                    </form>

                    <div className={styles.footer}>
                        <p>Novo por aqui? <Link href="/register">Assine agora.</Link></p>
                        <small>Esta página é protegida pelo Google reCAPTCHA para garantir que você não é um robô. O acesso é limitado a um único dispositivo por conta.</small>
                    </div>
                </div>
            </main>
        </div>
    );
}
