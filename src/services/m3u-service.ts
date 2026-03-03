import { supabase } from '@/lib/supabase';

export const m3uService = {
    async syncMovies(url: string) {
        const { data, error } = await supabase.functions.invoke('parse-m3u', {
            body: { url }
        });

        if (error) throw error;
        return data;
    },

    async fetchMedia(type: 'movie' | 'series' | 'live', page: number = 0, pageSize: number = 50, search?: string) {
        let query = supabase
            .from('media_items')
            .select('*', { count: 'exact' })
            .eq('type', type)
            .order('name', { ascending: true })
            .range(page * pageSize, (page + 1) * pageSize - 1);

        if (search) {
            query = query.ilike('name', `%${search}%`);
        }

        const { data, error, count } = await query;

        if (error) throw error;
        return { data, count };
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
        return data.map(h => h.media_items);
    },

    normalizeMediaName(name: string): string {
        return name
            // Remove common technical tags
            .replace(/\[.*?\]/g, '') // Remove anything in brackets [24H], [HD], etc.
            .replace(/\(.*?\)/g, '') // Remove anything in parentheses
            .replace(/\b(4k|1080p|720p|hd|sd|fhd|uhd)\b/gi, '')
            .replace(/\b(dual|dublado|legendado|multi|audio|it-en|pt|br)\b/gi, '')
            .replace(/\b(h264|x264|h265|x265|hevc|web-dl|bluray|rip|cam|ts)\b/gi, '')
            .replace(/\b(s\d+e\d+|s\d+|e\d+|ep\s*\d+)\b/gi, '') // Season/Episode patterns
            .replace(/\b(20\d{2}|19\d{2})\b/g, '') // Remove year for title search (store separately if needed)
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

    async searchSubtitles(query: string, language: string = 'pt,en') {
        const { data, error } = await supabase.functions.invoke('manage-subtitles', {
            body: { action: 'search', query, language }
        });

        if (error) throw error;
        return data;
    },

    async downloadSubtitle(fileId: string) {
        const { data, error } = await supabase.functions.invoke('manage-subtitles', {
            body: { action: 'download', file_id: fileId }
        });

        if (error) throw error;
        return data;
    }
};
