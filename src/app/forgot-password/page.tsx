'use client';

import { useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import styles from '../(auth)/auth.module.css';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleReset = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        setMessage(null);

        try {
            const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/reset-password`,
            });

            if (resetError) throw resetError;

            setMessage('Link de recuperação enviado! Verifique seu email.');
        } catch (err: any) {
            setError(err.message || 'Erro ao enviar email de recuperação');
            console.error('Reset password error:', err);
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
                <div className={styles.box}>
                    <h1>Recuperar Senha</h1>
                    <p>Insira seu email para receber um link de recuperação.</p>

                    {error && <div className={styles.error}>{error}</div>}
                    {message && <div className={styles.success}>{message}</div>}

                    <form onSubmit={handleReset}>
                        <div className={styles.inputGroup}>
                            <input
                                type="email"
                                placeholder="Seu email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                disabled={loading}
                            />
                        </div>
                        <button type="submit" className={styles.button} disabled={loading}>
                            {loading ? 'Enviando...' : 'Enviar Link'}
                        </button>
                    </form>

                    <div className={styles.footer}>
                        <p>Lembrou a senha? <Link href="/login">Voltar ao login.</Link></p>
                    </div>
                </div>
            </main>
        </div>
    );
}
