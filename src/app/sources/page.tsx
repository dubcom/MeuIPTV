'use client';

import React from 'react';
import { SourceManager } from '@/components/SourceManager';
export default function SourcesPage() {
    return (
        <div className="min-h-screen bg-black text-white p-8 pt-24">
            <div className="max-w-4xl mx-auto">
                <header className="mb-12">
                    <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
                        Fontes de Mídia
                    </h1>
                    <p className="text-zinc-400 mt-2 text-lg">
                        Adicione e gerencie suas listas M3U. O conteúdo de todas as listas habilitadas será exibido no seu player.
                    </p>
                </header>

                <SourceManager />

                <footer className="mt-12 p-6 bg-zinc-900/30 rounded-2xl border border-zinc-800/50">
                    <h3 className="text-sm font-bold text-zinc-500 uppercase tracking-widest mb-4">Dicas Jellyfin</h3>
                    <ul className="space-y-3 text-sm text-zinc-400">
                        <li className="flex gap-3">
                            <span className="text-blue-500">•</span>
                            Você pode adicionar múltiplas URLs. O sistema irá mesclar e organizar os canais automaticamente.
                        </li>
                        <li className="flex gap-3">
                            <span className="text-blue-500">•</span>
                            Para canais ao vivo, procure por listas que incluam tags de grupo (`group-title`) para melhor categorização.
                        </li>
                        <li className="flex gap-3">
                            <span className="text-blue-500">•</span>
                            Sempre sincronize após adicionar uma nova URL para carregar os metadados mais recentes.
                        </li>
                    </ul>
                </footer>
            </div>
        </div>
    );
}
