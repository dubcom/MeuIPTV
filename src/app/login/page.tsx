import styles from './login.module.css';

export default function LoginPage() {
    return (
        <div className={styles.container}>
            <div className={styles.background}>
                <img src="https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=2070&auto=format&fit=crop" alt="Background" />
                <div className={styles.overlay} />
            </div>

            <main className={styles.main}>
                <div className={styles.loginBox}>
                    <h1>Entrar</h1>
                    <form>
                        <div className={styles.inputGroup}>
                            <input type="email" placeholder="Email ou número de telefone" required />
                        </div>
                        <div className={styles.inputGroup}>
                            <input type="password" placeholder="Senha" required />
                        </div>
                        <button type="submit" className={styles.loginButton}>Entrar</button>
                        <div className={styles.help}>
                            <label><input type="checkbox" /> Lembrar de mim</label>
                            <a href="#">Precisa de ajuda?</a>
                        </div>
                    </form>

                    <div className={styles.footer}>
                        <p>Novo por aqui? <a href="#">Assine agora.</a></p>
                        <small>Esta página é protegida pelo Google reCAPTCHA para garantir que você não é um robô.</small>
                    </div>
                </div>
            </main>
        </div>
    );
}
