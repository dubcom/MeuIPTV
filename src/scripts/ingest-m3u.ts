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

const M3U_FILE = 'playlist_Liliamvarjao_plus.m3u';
const BATCH_SIZE = 1000;

async function ingest() {
    console.log(`Starting ingestion of ${M3U_FILE}...`);

    if (!fs.existsSync(M3U_FILE)) {
        console.error(`File ${M3U_FILE} not found!`);
        return;
    }

    const fileStream = fs.createReadStream(M3U_FILE);
    const rl = readline.createInterface({
        input: fileStream,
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

            // Smart Categorization logic
            let type = 'movie';
            const groupLower = groupMatch.toLowerCase();

            if (groupLower.includes('series') || groupLower.includes('série') || groupLower.includes('temporada')) {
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
