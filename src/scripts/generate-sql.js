const fs = require('fs');
const path = require('path');
const readline = require('readline');

const M3U_FILE = 'playlist_Liliamvarjao_plus.m3u';
const OUTPUT_FILE = 'batches.sql';

async function generate() {
    const fileStream = fs.createReadStream(M3U_FILE);
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

    let currentBatch = [];
    let currentItem = null;
    let count = 0;

    // We'll just generate the first 10,000 items into a file, split into batches of 1000
    const outStream = fs.createWriteStream(OUTPUT_FILE);

    for await (const line of rl) {
        if (count >= 10000) break; // Start with 10k items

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
            count++;

            if (currentBatch.length >= 1000) {
                const sql = generateSql(currentBatch);
                outStream.write('-- BATCH START\n' + sql + ';\n-- BATCH END\n\n');
                currentBatch = [];
            }
        }
    }

    if (currentBatch.length > 0) {
        outStream.write(generateSql(currentBatch) + ';\n');
    }
    outStream.end();
    console.log(`Generated ${count} items in ${OUTPUT_FILE}`);
}

function escapeSql(str) {
    if (!str) return 'NULL';
    return "'" + str.replace(/'/g, "''") + "'";
}

function generateSql(batch) {
    const values = batch.map(item =>
        `(${escapeSql(item.name)}, ${escapeSql(item.group_title)}, ${escapeSql(item.logo_url)}, ${escapeSql(item.media_url)}, ${escapeSql(item.type)})`
    ).join(',\n');

    return `INSERT INTO media_items (name, group_title, logo_url, media_url, type) 
VALUES ${values}
ON CONFLICT (media_url) DO UPDATE SET 
    name = EXCLUDED.name, 
    group_title = EXCLUDED.group_title, 
    logo_url = EXCLUDED.logo_url, 
    type = EXCLUDED.type`;
}

generate();
