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
    console.log(`📡 Ingesting ${M3U_FILE} sequentially...`);
    const fileStream = fs.createReadStream(M3U_FILE);
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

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

            let type = 'movie';
            const gl = groupMatch.toLowerCase();
            if (gl.includes('series') || gl.includes('série') || gl.includes('temporada') || gl.includes('tv show') || gl.includes('24h')) type = 'series';
            else if (gl.includes('tv ao vivo') || gl.includes('canais') || gl.includes('live') || gl.includes('hd') || gl.includes('fhd')) {
                if (!gl.includes('filmes') && !gl.includes('movies')) type = 'live';
            } else if (gl.includes('adultos') || gl.includes('xxx')) type = 'movie';

            currentItem = { name, group_title: groupMatch, logo_url: logo, type };
        } else if (!trimmed.startsWith('#') && currentItem) {
            currentItem.media_url = trimmed;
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
