const fs = require('fs');
const readline = require('readline');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

// Manually parse .env.local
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
    console.error('Missing Supabase credentials in .env.local');
    process.exit(1);
}

// Using a separate client with higher concurrency if possible
const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false }
});

const M3U_FILE = 'playlist_Liliamvarjao_plus.m3u';
const BATCH_SIZE = 1000;
const CONCURRENCY = 5;

async function uploadBatch(batch, startCount) {
    try {
        const { error } = await supabase
            .from('media_items')
            .upsert(batch, { onConflict: 'media_url', ignoreDuplicates: false });

        if (error) {
            console.error(`\n❌ Error in batch starting at ${batch[0]?.name}:`, error.message);
        }
    } catch (e) {
        console.error(`\n❌ Unexpected error:`, e.message);
    }
}

async function ingest() {
    console.log(`🚀 Starting high-performance ingestion of ${M3U_FILE}...`);
    const startTime = Date.now();

    if (!fs.existsSync(M3U_FILE)) {
        console.error(`File ${M3U_FILE} not found!`);
        return;
    }

    const fileStream = fs.createReadStream(M3U_FILE);
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    let queue = [];
    let currentBatch = [];
    let totalProcessed = 0;
    let currentItem = null;

    for await (const line of rl) {
        const trimmedLine = line.trim();
        if (!trimmedLine) continue;

        if (trimmedLine.startsWith('#EXTINF:')) {
            const name = trimmedLine.match(/,(.*)$/)?.[1]?.trim() || 'Unknown';
            const groupMatch = trimmedLine.match(/group-title="(.*?)"/)?.[1] || 'Uncategorized';
            const logo = trimmedLine.match(/tvg-logo="(.*?)"/)?.[1] || '';

            let type = 'movie';
            const groupLower = groupMatch.toLowerCase();

            // Mapping logic
            if (groupLower.includes('series') || groupLower.includes('série') || groupLower.includes('temporada') || groupLower.includes('tv show') || groupLower.includes('tvshow') || groupLower.includes('24h')) {
                // 24H channels like [24h] series are technically live feeds of series, but user wants them grouped.
                // We'll treat them as series for grouping convenience if they have a series name.
                type = 'series';
            } else if (groupLower.includes('tv ao vivo') || groupLower.includes('canais') || groupLower.includes('live') || groupLower.includes('hd') || groupLower.includes('fhd')) {
                if (!groupLower.includes('filmes') && !groupLower.includes('movies')) {
                    type = 'live';
                }
            } else if (groupLower.includes('adultos') || groupLower.includes('xxx')) {
                type = 'movie';
            }

            currentItem = {
                name,
                group_title: groupMatch,
                logo_url: logo,
                type
            };
        } else if (!trimmedLine.startsWith('#') && currentItem) {
            currentItem.media_url = trimmedLine;
            currentBatch.push(currentItem);
            currentItem = null;
            totalProcessed++;

            if (currentBatch.length >= BATCH_SIZE) {
                queue.push(uploadBatch(currentBatch, totalProcessed));
                currentBatch = [];

                if (queue.length >= CONCURRENCY) {
                    await Promise.all(queue);
                    queue = [];
                    const elapsed = (Date.now() - startTime) / 1000;
                    const rate = Math.round(totalProcessed / elapsed);
                    process.stdout.write(`\r✅ Progress: ${totalProcessed.toLocaleString()} items (${rate} items/sec)...`);
                }
            }
        }
    }

    // Final batches
    if (currentBatch.length > 0) {
        queue.push(uploadBatch(currentBatch, totalProcessed));
    }
    if (queue.length > 0) {
        await Promise.all(queue);
    }

    const totalTime = (Date.now() - startTime) / 1000;
    console.log(`\n\n✨ Ingestion complete!`);
    console.log(`📊 Total: ${totalProcessed.toLocaleString()} records`);
    console.log(`⏱️  Time: ${totalTime.toFixed(1)}s`);
    console.log(`🚀 Avg Rate: ${Math.round(totalProcessed / totalTime)} items/sec`);
}

ingest().catch(console.error);
