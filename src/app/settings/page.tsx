'use client';

import React, { useState, useEffect } from 'react';
import styles from './settings.module.css';
import {
    Settings,
    Languages,
    Zap,
    Shield,
    Fingerprint,
    LayoutGrid,
    Trash2,
    ChevronRight,
    Check,
    X,
    Keyboard
} from 'lucide-react';
import { m3uService } from '@/services/m3u-service';
import { SourceManager } from '@/components/SourceManager';

type Section = 'general' | 'language' | 'stream' | 'pin' | 'categories' | 'sources' | 'clear';

export default function SettingsPage() {
    const [activeSection, setActiveSection] = useState<Section>('general');
    const [userSettings, setUserSettings] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadSettings();
    }, []);

    async function loadSettings() {
        try {
            const settings = await m3uService.fetchUserSettings();
            setUserSettings(settings);
        } catch (error) {
            console.error('Error loading settings:', error);
        } finally {
            setLoading(false);
        }
    }

    async function handleUpdateSetting(key: string, value: any) {
        try {
            const updated = { ...userSettings, [key]: value };
            setUserSettings(updated);
            await m3uService.updateUserSettings({ [key]: value });
        } catch (error) {
            console.error('Update failed:', error);
        }
    }

    const renderContent = () => {
        switch (activeSection) {
            case 'general':
                return (
                    <div className={styles.sectionContent}>
                        <h2 className={styles.sectionTitle}>
                            <Settings className="text-orange-500" /> Configurações Gerais
                        </h2>
                        <div className={styles.infoGrid}>
                            <div className={styles.infoRow}>
                                <span className={styles.infoLabel}>Status da Conta</span>
                                <span className={styles.infoValue} style={{ color: '#4ade80' }}>Ativo</span>
                            </div>
                            <div className={styles.infoRow}>
                                <span className={styles.infoLabel}>Versão do Aplicativo</span>
                                <span className={styles.infoValue}>1.1.5 Premium</span>
                            </div>
                            <div className={styles.infoRow}>
                                <span className={styles.infoLabel}>Dispositivo</span>
                                <span className={styles.infoValue}>Web Browser - {typeof window !== 'undefined' ? window.navigator.platform : 'Unknown'}</span>
                            </div>
                        </div>
                    </div>
                );
            case 'language':
                const languages = [
                    { id: 'pt-BR', name: 'Português' },
                    { id: 'en', name: 'Inglês' },
                    { id: 'es', name: 'Espanhol' }
                ];
                return (
                    <div className={styles.sectionContent}>
                        <h2 className={styles.sectionTitle}>
                            <Languages className="text-orange-500" /> Idiomas
                        </h2>
                        <div className={styles.optionsGrid}>
                            {languages.map(lang => (
                                <div
                                    key={lang.id}
                                    className={`${styles.optionCard} ${userSettings?.language === lang.id ? styles.optionCardActive : ''}`}
                                    onClick={() => handleUpdateSetting('language', lang.id)}
                                >
                                    {lang.name}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'stream':
                const formats = ['ts', 'm3u8', 'Default'];
                return (
                    <div className={styles.sectionContent}>
                        <h2 className={styles.sectionTitle}>
                            <Zap className="text-orange-500" /> Formato de Fluxo
                        </h2>
                        <div className={styles.optionsGrid}>
                            {formats.map(format => (
                                <div
                                    key={format}
                                    className={`${styles.optionCard} ${userSettings?.stream_format === format ? styles.optionCardActive : ''}`}
                                    onClick={() => handleUpdateSetting('stream_format', format)}
                                >
                                    {format}
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'pin':
                const [pin, setPin] = useState('');
                const handlePinKey = (val: string) => {
                    if (pin.length < 4) setPin(pin + val);
                };
                return (
                    <div className={styles.sectionContent}>
                        <h2 className={styles.sectionTitle}>
                            <Shield className="text-orange-500" /> Código PIN
                        </h2>
                        <div className={styles.pinContainer}>
                            <p className={styles.infoLabel}>Defina um PIN de 4 dígitos para controle parental</p>
                            <div className={styles.pinDisplay}>
                                {[0, 1, 2, 3].map(i => (
                                    <div key={i} className={`${styles.pinBox} ${pin.length === i ? styles.pinBoxActive : ''}`}>
                                        {pin[i] ? '*' : '-'}
                                    </div>
                                ))}
                            </div>
                            <div className={styles.keypad}>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
                                    <button key={n} onClick={() => handlePinKey(n.toString())} className={styles.key}>{n}</button>
                                ))}
                                <button onClick={() => setPin('')} className={`${styles.key} ${styles.keyAction}`}><X size={20} /></button>
                                <button onClick={() => handlePinKey('0')} className={styles.key}>0</button>
                                <button
                                    onClick={() => handleUpdateSetting('pin_code', pin)}
                                    disabled={pin.length !== 4}
                                    className={styles.confirmBtn}
                                >
                                    Salvar PIN
                                </button>
                            </div>
                            {userSettings?.pin_code && (
                                <p className="text-green-500 text-sm mt-4 flex items-center gap-2">
                                    <Check size={16} /> PIN configurado com sucesso.
                                </p>
                            )}
                        </div>
                    </div>
                );
            case 'sources':
                return (
                    <div className={styles.sectionContent}>
                        <SourceManager />
                    </div>
                );
            case 'categories':
                const [categories, setCategories] = useState<string[]>([]);
                useEffect(() => {
                    async function loadCats() {
                        const { data } = await m3uService.fetchMedia('live', 0, 100);
                        const uniqueCats = Array.from(new Set(data?.map((i: any) => i.group_title) || []));
                        // @ts-ignore
                        setCategories(uniqueCats);
                    }
                    loadCats();
                }, []);

                const toggleCategory = (cat: string) => {
                    const disabled = userSettings?.disabled_categories || [];
                    const newDisabled = disabled.includes(cat)
                        ? disabled.filter((c: string) => c !== cat)
                        : [...disabled, cat];
                    handleUpdateSetting('disabled_categories', newDisabled);
                };

                return (
                    <div className={styles.sectionContent}>
                        <h2 className={styles.sectionTitle}>
                            <LayoutGrid className="text-orange-500" /> Gerenciar Categorias
                        </h2>
                        <p className={styles.infoLabel}>Selecione as categorias que deseja ocultar dos filtros.</p>
                        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                            {categories.map(cat => (
                                <div key={cat} className={styles.infoRow} style={{ padding: '1rem' }}>
                                    <span className="text-sm truncate mr-4">{cat}</span>
                                    <button
                                        onClick={() => toggleCategory(cat)}
                                        className={`w-12 h-6 rounded-full transition-colors relative ${userSettings?.disabled_categories?.includes(cat) ? 'bg-zinc-700' : 'bg-orange-500/20 border border-orange-500/30'}`}
                                    >
                                        <div className={`absolute top-1 w-4 h-4 rounded-full transition-all ${userSettings?.disabled_categories?.includes(cat) ? 'right-1 bg-zinc-500' : 'left-1 bg-orange-500'}`} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                );
            case 'clear':
                return (
                    <div className={styles.sectionContent}>
                        <h2 className={styles.sectionTitle}>
                            <Trash2 className="text-red-500" /> Limpar Dados
                        </h2>
                        <div className="p-8 border border-red-900/30 rounded-2xl bg-red-900/5">
                            <h3 className="text-xl font-bold mb-4">Atenção!</h3>
                            <p className="opacity-60 mb-8">Isso removerá todo o histórico de navegação e preferências salvas no navegador (Cache).</p>
                            <button className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 px-8 rounded-xl transition-all">
                                Limpar Cache do App
                            </button>
                        </div>
                    </div>
                );
        }
    };

    return (
        <main className={styles.container}>
            <div className={styles.titleSection}>
                <h1>Configurações</h1>
                <p>Personalize seu Player para a melhor experiência</p>
            </div>

            <div className={styles.settingsLayout}>
                <aside className={styles.sidebar}>
                    <button
                        onClick={() => setActiveSection('general')}
                        className={`${styles.navItem} ${activeSection === 'general' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><Settings size={20} /></div>
                        <span>Configurações Gerais</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('language')}
                        className={`${styles.navItem} ${activeSection === 'language' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><Languages size={20} /></div>
                        <span>Idiomas</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('stream')}
                        className={`${styles.navItem} ${activeSection === 'stream' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><Zap size={20} /></div>
                        <span>Formato de Fluxo</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('pin')}
                        className={`${styles.navItem} ${activeSection === 'pin' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><Shield size={20} /></div>
                        <span>Código PIN</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('categories')}
                        className={`${styles.navItem} ${activeSection === 'categories' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><LayoutGrid size={20} /></div>
                        <span>Categorias</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('sources')}
                        className={`${styles.navItem} ${activeSection === 'sources' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><Fingerprint size={20} /></div>
                        <span>Minhas Listas</span>
                    </button>
                    <button
                        onClick={() => setActiveSection('clear')}
                        className={`${styles.navItem} ${activeSection === 'clear' ? styles.navItemActive : ''}`}
                    >
                        <div className={styles.iconWrapper}><Trash2 size={20} /></div>
                        <span>Limpar Cache</span>
                    </button>
                </aside>

                <div className={styles.contentArea}>
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    ) : (
                        renderContent()
                    )}
                </div>
            </div>
        </main>
    );
}
