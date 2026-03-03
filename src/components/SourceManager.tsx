'use client';

import React, { useState, useEffect } from 'react';
import { m3uService } from '@/services/m3u-service';
import { Plus, Trash2, RefreshCw, ToggleLeft, ToggleRight, Loader2 } from 'lucide-react';

export function SourceManager() {
    const [sources, setSources] = useState<any[]>([]);
    const [newName, setNewName] = useState('');
    const [newUrl, setNewUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const [syncingId, setSyncingId] = useState<string | null>(null);

    useEffect(() => {
        loadSources();
    }, []);

    async function loadSources() {
        try {
            const data = await m3uService.fetchSources();
            setSources(data);
        } catch (error) {
            console.error('Failed to load sources:', error);
        }
    }

    async function handleAddSource(e: React.FormEvent) {
        e.preventDefault();
        if (!newName || !newUrl) return;

        setLoading(true);
        try {
            await m3uService.addSource(newName, newUrl);
            setNewName('');
            setNewUrl('');
            await loadSources();
        } catch (error) {
            console.error('Failed to add source:', error);
            alert('Erro ao adicionar lista. Verifique os dados e tente novamente.');
        } finally {
            setLoading(false);
        }
    }

    async function handleToggle(id: string, currentStatus: boolean) {
        try {
            await m3uService.toggleSource(id, !currentStatus);
            setSources(sources.map(s => s.id === id ? { ...s, is_enabled: !currentStatus } : s));
        } catch (error) {
            console.error('Failed to toggle source:', error);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('Tem certeza que deseja excluir esta lista?')) return;
        try {
            await m3uService.deleteSource(id);
            setSources(sources.filter(s => s.id !== id));
        } catch (error) {
            console.error('Failed to delete source:', error);
        }
    }

    async function handleSync(id: string) {
        setSyncingId(id);
        try {
            await m3uService.syncMovies(id);
            alert('Sincronização concluída com sucesso!');
            await loadSources();
        } catch (error) {
            console.error('Sync failed:', error);
            alert('Erro na sincronização. Tente novamente.');
        } finally {
            setSyncingId(null);
        }
    }

    return (
        <div className="bg-zinc-900/50 p-6 rounded-2xl border border-zinc-800 backdrop-blur-sm">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Plus className="w-5 h-5 text-blue-500" />
                Gerenciar Listas M3U
            </h2>

            <form onSubmit={handleAddSource} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <input
                    type="text"
                    placeholder="Nome da Lista (ex: Canais VIP)"
                    className="bg-zinc-800 border-zinc-700 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    required
                />
                <input
                    type="url"
                    placeholder="URL da Lista M3U"
                    className="bg-zinc-800 border-zinc-700 rounded-lg p-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    required
                />
                <button
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                    Adicionar Lista
                </button>
            </form>

            <div className="space-y-4">
                {sources.map((source) => (
                    <div key={source.id} className="flex items-center justify-between p-4 bg-zinc-800/50 rounded-xl border border-zinc-700/50">
                        <div className="flex-1">
                            <h3 className="font-semibold text-zinc-100">{source.name}</h3>
                            <p className="text-xs text-zinc-500 truncate max-w-md">{source.url}</p>
                            {source.last_sync_at && (
                                <p className="text-[10px] text-zinc-600 mt-1">
                                    Última sincronização: {new Date(source.last_sync_at).toLocaleString()}
                                </p>
                            )}
                        </div>

                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => handleSync(source.id)}
                                disabled={syncingId === source.id}
                                className="p-2 hover:bg-zinc-700 rounded-full transition-colors text-zinc-400 hover:text-blue-400"
                                title="Sincronizar"
                            >
                                <RefreshCw className={`w-5 h-5 ${syncingId === source.id ? 'animate-spin text-blue-500' : ''}`} />
                            </button>

                            <button
                                onClick={() => handleToggle(source.id, source.is_enabled)}
                                className={`p-1 rounded-full transition-colors ${source.is_enabled ? 'text-green-500' : 'text-zinc-600'}`}
                                title={source.is_enabled ? 'Ativado' : 'Desativado'}
                            >
                                {source.is_enabled ? <ToggleRight className="w-8 h-8" /> : <ToggleLeft className="w-8 h-8" />}
                            </button>

                            <button
                                onClick={() => handleDelete(source.id)}
                                className="p-2 hover:bg-red-900/30 rounded-full transition-colors text-zinc-400 hover:text-red-500"
                                title="Excluir"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                ))}

                {sources.length === 0 && (
                    <div className="text-center py-12 text-zinc-500 italic">
                        Nenhuma lista adicionada ainda.
                    </div>
                )}
            </div>
        </div>
    );
}
