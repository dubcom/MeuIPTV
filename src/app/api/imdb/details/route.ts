import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
        return NextResponse.json({ error: 'ID is required' }, { status: 400 });
    }

    try {
        console.log(`IMDB Details Proxy: "${id}"`);
        const headers: any = {};
        const apiKey = process.env.IMDB_API_KEY;
        if (apiKey) {
            headers['Authorization'] = `Bearer ${apiKey}`;
        }

        const response = await fetch(`https://api.imdbapi.dev/titles/${id}`, { headers });
        const data = await response.json();
        return NextResponse.json(data);
    } catch (error) {
        console.error('IMDB details proxy error:', error);
        return NextResponse.json({ error: 'Failed to fetch from IMDB' }, { status: 500 });
    }
}
