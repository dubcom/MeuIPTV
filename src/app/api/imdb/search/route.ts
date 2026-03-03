import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('query');

    if (!query) {
        return NextResponse.json({ error: 'Query is required' }, { status: 400 });
    }

    try {
        console.log(`IMDB Search Proxy: "${query}"`);
        const headers: any = {};
        const apiKey = process.env.IMDB_API_KEY;
        if (apiKey) {
            headers['Authorization'] = `Bearer ${apiKey}`;
        }

        const response = await fetch(`https://api.imdbapi.dev/search/titles?query=${encodeURIComponent(query)}`, { headers });
        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error('IMDB search proxy error:', error);
        return NextResponse.json({ error: 'Failed to fetch from IMDB' }, { status: 500 });
    }
}
