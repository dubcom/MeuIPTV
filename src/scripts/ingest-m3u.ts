import * as fs from 'fs';
import * as readline from 'readline';
import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!; // Using anon for now, but service_role is better for large ingest

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials in .env.local');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const M3U_URL = 'https://vizi.streclouxd.lat/get.php?username=Liliamvarjao&password=998209856lmj&type=m3u_plus&output=ts';
const M3U_FILE = 'playlist_Liliamvarjao_plus.m3u';
const BATCH_SIZE = 1000;

async function ingest() {
    console.log(`Starting ingestion...`);

    let input: any;
    if (M3U_URL) {
        console.log(`Fetching from URL: ${M3U_URL}`);
        const response = await fetch(M3U_URL);
        if (!response.body) throw new Error('Failed to fetch M3U');
        // @ts-ignore
        input = response.body;
    } else if (fs.existsSync(M3U_FILE)) {
        console.log(`Reading from local file: ${M3U_FILE}`);
        input = fs.createReadStream(M3U_FILE);
    } else {
        console.error(`No source found!`);
        return;
    }

    const rl = readline.createInterface({
        input: input,
        crlfDelay: Infinity
    });

    let items: any[] = [];
    let totalProcessed = 0;
    let currentItem: any = null;

    for await (const line of rl) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        if (trimmedLine.startsWith('#EXTINF:')) {
            const name = trimmedLine.match(/,(.*)$/)?.[1]?.trim() || 'Unknown';
            const groupMatch = trimmedLine.match(/group-title="(.*?)"/)?.[1] || 'Uncategorized';
            const logo = trimmedLine.match(/tvg-logo="(.*?)"/)?.[1] || '';

            currentItem = {
                name,
                group_title: groupMatch,
                logo_url: logo
            };
        } else if (!trimmedLine.startsWith('#') && currentItem) {
            currentItem.media_url = trimmedLine;

            // Improved Categorization logic (Declassified movies vs live)
            const gl = currentItem.group_title.toLowerCase();
            const nl = currentItem.name.toLowerCase();
            const ul = currentItem.media_url.toLowerCase();

            // 1. Live TV specific markers
            const isLiveUrl = ul.includes('/live/') ||
                ul.includes('/play/') ||
                ul.includes('/ts/') ||
                ul.endsWith('.m3u8') ||
                (ul.endsWith('.ts') && !gl.includes('filmes') && !gl.includes('movies'));

            const isLiveGroup = gl.includes('canais') ||
                gl.includes('live tv') ||
                gl.includes('jornalismo') ||
                gl.includes('esportes') ||
                gl.includes('ufc') ||
                gl.includes('combate') ||
                gl.includes('lutas') ||
                gl.includes('religioso') ||
                gl.includes('variedades') ||
                gl.includes('jornal') ||
                gl.includes('noticias') ||
                gl.includes('kids tv') ||
                gl.includes('24h') ||
                gl.includes('abertos');

            // 2. Series specific markers
            const isSeriesPattern = /s\d{1,2}e\d{1,2}/i.test(currentItem.name) || /t\d{1,2}e\d{1,2}/i.test(currentItem.name);
            const isSeriesGroup = (gl.includes('series') || gl.includes('séries') || gl.includes('temporada')) && !isLiveGroup;

            // 3. Movie specific markers
            const isMovieUrl = ul.includes('/movie/') || ul.endsWith('.mp4') || ul.endsWith('.mkv');
            const isMovieGroup = gl.includes('filmes') || gl.includes('cinema');

            if (isLiveUrl || isLiveGroup) {
                currentItem.type = 'live';
            } else if (isSeriesPattern || isSeriesGroup) {
                currentItem.type = 'series';
            } else if (isMovieUrl || isMovieGroup) {
                currentItem.type = 'movie';
            } else {
                currentItem.type = 'movie'; // Default fallback
            }

            items.push(currentItem);
            currentItem = null;
            totalProcessed++;

            if (items.length >= BATCH_SIZE) {
                await uploadBatch(items, totalProcessed);
                items = [];
            }
        }
    }

    if (items.length > 0) {
        await uploadBatch(items, totalProcessed);
    }

    console.log(`\nIngestion complete! Total records: ${totalProcessed}`);
}

async function uploadBatch(batch: any[], currentCount: number) {
    const { error } = await supabase
        .from('media_items')
        .upsert(batch, { onConflict: 'media_url' });

    if (error) {
        console.error(`Error uploading batch at ${currentCount}:`, error.message);
    } else {
        process.stdout.write(`\rProcessed: ${currentCount} items...`);
    }
}

ingest().catch(console.error);
