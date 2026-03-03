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

    async searchMedia(query: string): Promise<ImdbMetadata | null> {
        try {
            // Step 1: Search for the title to get the ID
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
                    role: '', // The free API doesn't seem to provide character name in the summary cast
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
