import { supabase } from '@/lib/supabase';

export const m3uService = {
    async fetchSources() {
        const { data, error } = await supabase
            .from('m3u_sources')
            .select('*')
            .order('name', { ascending: true });

        if (error) throw error;
        return data;
    },

    async addSource(name: string, url: string) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { data, error } = await supabase
            .from('m3u_sources')
            .insert({ name, url, user_id: user.id })
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    async toggleSource(id: string, is_enabled: boolean) {
        const { error } = await supabase
            .from('m3u_sources')
            .update({ is_enabled })
            .eq('id', id);

        if (error) throw error;
    },

    async deleteSource(id: string) {
        const { error } = await supabase
            .from('m3u_sources')
            .delete()
            .eq('id', id);

        if (error) throw error;
    },

    async syncMovies(source_id: string) {
        const { data: source, error: sourceError } = await supabase
            .from('m3u_sources')
            .select('*')
            .eq('id', source_id)
            .single();

        if (sourceError) throw sourceError;

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        try {
            console.log('Syncing source:', source.url);

            // For 600k+ items, this request MIGHT timeout on the client side
            // but the Edge Function will continue processing in the background.
            const { data, error } = await supabase.functions.invoke('parse-m3u', {
                body: {
                    url: source.url,
                    source_id: source.id,
                    user_id: user.id
                }
            });

            if (error) {
                // Check if it's a timeout error (Supabase invoke might throw different things depending on context)
                if (error.message?.toLowerCase().includes('timeout') || error.message?.toLowerCase().includes('abort')) {
                    console.log('Sync is taking a long time, continuing in background...');
                    return {
                        success: true,
                        message: 'A sincronização é muito grande e continuará em segundo plano. Os filmes e séries aparecerão gradualmente em alguns minutos.'
                    };
                }
                throw error;
            }

            return { success: true, ...data };
        } catch (error: any) {
            console.error('Error syncing M3U:', error);
            // Even if it fails here, it might still be running in Supabase background
            return {
                success: false,
                error: error.message || 'Erro desconhecido',
                message: 'A sincronização pode estar demorando devido ao tamanho da lista (600k+). Tente atualizar a página em alguns instantes.'
            };
        }
    },

    async fetchMedia(
        type: 'movie' | 'series' | 'live',
        page: number = 0,
        pageSize: number = 50,
        search?: string,
        filters?: { category?: string, network?: string, is_legendado?: boolean }
    ) {
        const { data: sources } = await supabase
            .from('m3u_sources')
            .select('id')
            .eq('is_enabled', true);

        const settings = await this.fetchUserSettings();
        const disabledCats = settings?.disabled_categories || [];

        const enabledSourceIds = sources?.map(s => s.id) || [];

        if (type === 'series') {
            return this.fetchSeries(page, pageSize, search, enabledSourceIds, disabledCats, filters);
        }

        let query = supabase
            .from('media_items')
            .select('*', { count: 'exact' })
            .eq('type', type)
            .order('name', { ascending: true })
            .range(page * pageSize, (page + 1) * pageSize - 1);

        if (enabledSourceIds.length > 0) {
            query = query.in('source_id', enabledSourceIds);
        }

        if (disabledCats.length > 0) {
            query = query.not('group_title', 'in', `(${disabledCats.map((c: string) => `"${c}"`).join(',')})`);
        }

        if (search) {
            query = query.ilike('name', `%${search}%`);
        }

        if (filters?.category) {
            query = query.eq('category', filters.category);
        }

        if (filters?.network) {
            query = query.eq('network', filters.network);
        }

        if (filters?.is_legendado !== undefined) {
            query = query.eq('is_legendado', filters.is_legendado);
        }

        const { data, error, count } = await query;

        if (error) throw error;
        return { data, count };
    },

    async fetchSeries(
        page: number = 0,
        pageSize: number = 50,
        search?: string,
        enabledSourceIds: string[] = [],
        disabledCats: string[] = [],
        filters?: { category?: string, is_legendado?: boolean }
    ) {
        let query = supabase
            .from('series_metadata')
            .select('*', { count: 'exact' })
            .order('name', { ascending: true })
            .range(page * pageSize, (page + 1) * pageSize - 1);

        if (search) {
            query = query.ilike('name', `%${search}%`);
        }

        if (disabledCats.length > 0) {
            // Since genres or group_title might be stored in series_metadata, we check them.
            // Adjusting based on common schema or genre filtering.
            query = query.not('genres', 'cs', JSON.stringify(disabledCats));
        }

        if (filters?.category) {
            query = query.eq('category', filters.category);
        }

        const { data, error, count } = await query;
        if (error) throw error;

        const mappedData = data.map(s => ({
            ...s,
            type: 'series'
        }));

        return { data: mappedData, count };
    },

    async fetchSeriesById(id: string) {
        const { data, error } = await supabase
            .from('series_metadata')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data;
    },

    async fetchEpisodes(seriesId: string) {
        const { data, error } = await supabase
            .from('media_items')
            .select('*')
            .eq('series_id', seriesId)
            .order('season', { ascending: true })
            .order('episode', { ascending: true });

        if (error) throw error;
        return data;
    },

    async fetchMediaById(id: string) {
        const { data, error } = await supabase
            .from('media_items')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;
        return data;
    },

    async addToHistory(mediaId: string) {
        const { error } = await supabase
            .from('watch_history')
            .upsert({ media_id: mediaId, watched_at: new Date().toISOString() }, { onConflict: 'media_id' });

        if (error) throw error;
    },

    async fetchHistory(limit: number = 10) {
        const { data, error } = await supabase
            .from('watch_history')
            .select(`
                watched_at,
                media_items (*)
            `)
            .order('watched_at', { ascending: false })
            .limit(limit);

        if (error) throw error;
        // Filter out nulls to prevent crashes in the frontend
        return data.map(h => h.media_items).filter(Boolean);
    },

    normalizeMediaName(name: string): string {
        if (!name) return '';

        return name
            // Remove common technical tags and bracketed info
            .replace(/\[\d+H\]/gi, '') // Remove [24H], [12H], etc.
            .replace(/\[L\]|\[LEG\]|\[LEGENDADO\]/gi, '') // Remove [L], [LEG], [LEGENDADO]
            .replace(/\[DUB\]|\[DUBLADO\]/gi, '') // Remove [DUB], [DUBLADO]
            .replace(/\[.*?\]/g, '') // Remove anything else in brackets
            .replace(/\(.*?\)/g, '') // Remove anything in parentheses
            .replace(/\b(4k|1080p|720p|hd|sd|fhd|uhd|hevc|x264|h264|x265|h265)\b/gi, '')
            .replace(/\b(dual|multi|audio|it-en|pt|br|legendado|dublado)\b/gi, '')
            .replace(/\b(web-dl|bluray|rip|cam|ts|hc|v2)\b/gi, '')
            .replace(/\b(s\d+e\d+|s\d+|e\d+|ep\s*\d+)\b/gi, '') // Season/Episode patterns
            .replace(/\b(20\d{2}|19\d{2})\b/g, '') // Remove years
            .replace(/[-_.]/g, ' ') // Replace separators with spaces
            .replace(/\s+/g, ' ') // Collapse spaces
            .trim();
    },

    normalizeSeriesName(name: string): string {
        return this.normalizeMediaName(name);
    },

    async fetchSeriesEpisodes(baseName: string) {
        const normalized = this.normalizeSeriesName(baseName);
        const { data, error } = await supabase
            .from('media_items')
            .select('*')
            .ilike('name', `%${normalized}%`)
            .eq('type', 'series')
            .order('name', { ascending: true });

        if (error) throw error;
        return data;
    },

    async searchSubtitles(mediaId: string, title: string, language: string = 'pt,en') {
        const normalized = this.normalizeMediaName(title);

        // 1. Check cache first
        const { data: cached } = await supabase
            .from('media_metadata')
            .select('subtitles')
            .eq('media_id', mediaId)
            .maybeSingle();

        if (cached?.subtitles) {
            console.log('Returning cached subtitles');
            return cached.subtitles;
        }

        // 2. Fetch from edge function
        const { data, error } = await supabase.functions.invoke('manage-subtitles', {
            body: { action: 'search', query: normalized, language }
        });

        if (error) throw error;

        // 3. Cache results
        if (data && data.data) {
            await supabase.from('media_metadata').upsert({
                media_id: mediaId,
                subtitles: data
            }, { onConflict: 'media_id' });
        }

        return data;
    },

    async downloadSubtitle(fileId: string) {
        const { data, error } = await supabase.functions.invoke('manage-subtitles', {
            body: { action: 'download', file_id: fileId }
        });

        if (error) throw error;
        return data;
    },

    async fetchUserSettings() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return null;

        const { data, error } = await supabase
            .from('user_settings')
            .select('*')
            .eq('user_id', user.id)
            .single();

        if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "not found"

        if (!data) {
            // Create default settings if not exists
            const { data: newData, error: insertError } = await supabase
                .from('user_settings')
                .insert({ user_id: user.id })
                .select()
                .single();

            if (insertError) throw insertError;
            return newData;
        }

        return data;
    },

    async updateUserSettings(settings: any) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { error } = await supabase
            .from('user_settings')
            .update(settings)
            .eq('user_id', user.id);

        if (error) throw error;
    }
};
