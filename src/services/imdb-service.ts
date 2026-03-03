import { supabase } from '@/lib/supabase';

export interface ImdbMetadata {
    imdbId: string;
    title: string;
    year: string;
    rating: string;
    plot: string;
    poster: string;
    cast: { name: string; role: string; image: string }[];
    genres: string[];
}

export const imdbService = {
    apiKey: process.env.IMDB_API_KEY || '',
    baseUrl: '/api/imdb',

    async getCachedMetadata(mediaId: string): Promise<ImdbMetadata | null> {
        const { data, error } = await supabase
            .from('media_metadata')
            .select('*')
            .eq('media_id', mediaId)
            .maybeSingle();

        if (error || !data) return null;

        return {
            imdbId: data.imdb_id,
            title: '', // We use the name from media_items usually
            year: data.year_released?.toString() || '',
            rating: data.rating?.toString() || '0',
            plot: data.plot || '',
            poster: data.poster_url || '',
            cast: data.cast_members || [],
            genres: data.genres || []
        };
    },

    async saveMetadata(mediaId: string, metadata: ImdbMetadata) {
        await supabase.from('media_metadata').upsert({
            media_id: mediaId,
            imdb_id: metadata.imdbId,
            plot: metadata.plot,
            poster_url: metadata.poster,
            rating: parseFloat(metadata.rating),
            cast_members: metadata.cast,
            genres: metadata.genres,
            year_released: parseInt(metadata.year) || null,
            last_fetched_at: new Date().toISOString()
        }, { onConflict: 'media_id' });
    },

    async getOrFetchMetadata(mediaId: string, query: string): Promise<ImdbMetadata | null> {
        // 1. Check cache
        const cached = await this.getCachedMetadata(mediaId);
        if (cached) return cached;

        // 2. Fetch from API
        const fetched = await this.searchMedia(query);
        if (fetched) {
            // 3. Save to cache
            await this.saveMetadata(mediaId, fetched);
        }
        return fetched;
    },

    async searchMedia(query: string): Promise<ImdbMetadata | null> {
        try {
            const searchResponse = await fetch(`${this.baseUrl}/search?query=${encodeURIComponent(query)}`);
            const searchData = await searchResponse.json();

            if (!searchData.titles || searchData.titles.length === 0) return null;

            const bestMatch = searchData.titles[0];
            return this.getDetails(bestMatch.id);
        } catch (error) {
            console.error('IMDB search error:', error);
            return null;
        }
    },

    async getDetails(imdbId: string): Promise<ImdbMetadata | null> {
        try {
            const response = await fetch(`${this.baseUrl}/details?id=${imdbId}`);
            const data = await response.json();

            return {
                imdbId: data.id,
                title: data.primaryTitle,
                year: data.startYear?.toString() || '',
                rating: data.rating?.aggregateRating?.toString() || '0',
                plot: data.plot || '',
                poster: data.primaryImage?.url || '',
                cast: data.stars?.map((c: any) => ({
                    name: c.displayName,
                    role: '',
                    image: c.primaryImage?.url || ''
                })) || [],
                genres: data.genres || []
            };
        } catch (error) {
            console.error('IMDB details error:', error);
            return null;
        }
    }
};
