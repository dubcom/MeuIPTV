const fs = require('fs');
const readline = require('readline');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

function loadEnv() {
    const envPath = path.resolve('.env.local');
    if (!fs.existsSync(envPath)) return {};
    const content = fs.readFileSync(envPath, 'utf8');
    const env = {};
    content.split('\n').forEach(line => {
        const [key, ...value] = line.split('=');
        if (key && value) {
            env[key.trim()] = value.join('=').trim();
        }
    });
    return env;
}

const env = loadEnv();
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const M3U_URL = 'https://vizi.streclouxd.lat/get.php?username=Liliamvarjao&password=998209856lmj&type=m3u_plus&output=ts';
const M3U_FILE = 'playlist_Liliamvarjao_plus.m3u';
const BATCH_SIZE = 500;

async function uploadBatch(batch, retryCount = 0) {
    try {
        const { error } = await supabase
            .from('media_items')
            .upsert(batch, { onConflict: 'media_url' });

        if (error) {
            throw error;
        }
    } catch (e) {
        if (retryCount < 3) {
            console.log(`\nRetrying batch (${retryCount + 1})...`);
            await new Promise(r => setTimeout(r, 1000));
            return uploadBatch(batch, retryCount + 1);
        }
        console.error(`\n❌ Failed after retries:`, e.message);
    }
}

async function ingest() {
    console.log(`📡 Ingesting sequentially...`);

    let input;
    if (M3U_URL) {
        console.log(`Fetching from URL: ${M3U_URL}`);
        try {
            const response = await fetch(M3U_URL);
            if (!response.body) throw new Error('No response body from M3U URL');
            input = response.body;
        } catch (e) {
            console.error('Failed to fetch from URL, falling back to local file:', e.message);
            if (fs.existsSync(M3U_FILE)) {
                input = fs.createReadStream(M3U_FILE);
            } else {
                throw new Error('No source available');
            }
        }
    } else {
        console.log(`Reading from local file: ${M3U_FILE}`);
        input = fs.createReadStream(M3U_FILE);
    }

    const rl = readline.createInterface({ input, crlfDelay: Infinity });

    let currentBatch = [];
    let total = 0;
    let currentItem = null;

    for await (const line of rl) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('#EXTINF:')) {
            const name = trimmed.match(/,(.*)$/)?.[1]?.trim() || 'Unknown';
            const groupMatch = trimmed.match(/group-title="(.*?)"/)?.[1] || 'Uncategorized';
            const logo = trimmed.match(/tvg-logo="(.*?)"/)?.[1] || '';

            currentItem = { name, group_title: groupMatch, logo_url: logo };
        } else if (!trimmed.startsWith('#') && currentItem) {
            currentItem.media_url = trimmed;

            // Improved Categorization logic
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

            currentBatch.push(currentItem);
            currentItem = null;
            total++;

            if (currentBatch.length >= BATCH_SIZE) {
                await uploadBatch(currentBatch);
                currentBatch = [];
                process.stdout.write(`\r✅ Processed: ${total.toLocaleString()}`);
            }
        }
    }

    if (currentBatch.length > 0) await uploadBatch(currentBatch);
    console.log(`\n\nDone! Total: ${total}`);
}

ingest();
