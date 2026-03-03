const fs = require('fs');
const readline = require('readline');

const M3U_FILE = 'playlist_Liliamvarjao_plus.m3u';
const OUTPUT_FILE = 'bulk.sql';

async function generate() {
    const fileStream = fs.createReadStream(M3U_FILE);
    const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

    let currentBatch = [];
    let currentItem = null;
    let count = 0;

    // First 5000 items
    for await (const line of rl) {
        if (count >= 5000) break;

        const trimmed = line.trim();
        if (!trimmed) continue;

        if (trimmed.startsWith('#EXTINF:')) {
            const name = trimmed.match(/,(.*)$/)?.[1]?.trim() || 'Unknown';
            const groupMatch = trimmed.match(/group-title="(.*?)"/)?.[1] || 'Uncategorized';
            const logo = trimmed.match(/tvg-logo="(.*?)"/)?.[1] || '';

            let type = 'movie';
            const gl = groupMatch.toLowerCase();
            if (gl.includes('series') || gl.includes('série') || gl.includes('temporada') || gl.includes('tv show') || gl.includes('tvshow') || gl.includes('24h')) type = 'series';
            else if (gl.includes('tv ao vivo') || gl.includes('canais') || gl.includes('live') || gl.includes('hd') || gl.includes('fhd')) {
                if (!gl.includes('filmes') && !gl.includes('movies')) type = 'live';
            } else if (gl.includes('adultos') || gl.includes('xxx')) type = 'movie';

            currentItem = { name, group_title: groupMatch, logo_url: logo, type };
        } else if (!trimmed.startsWith('#') && currentItem) {
            currentItem.media_url = trimmed;
            currentBatch.push(currentItem);
            currentItem = null;
            count++;
        }
    }

    function escapeSql(str) {
        if (!str) return 'NULL';
        return "'" + str.replace(/'/g, "''") + "'";
    }

    const BATCH_SIZE = 1000;
    for (let i = 0; i < currentBatch.length; i += BATCH_SIZE) {
        const batch = currentBatch.slice(i, i + BATCH_SIZE);
        const values = batch.map(item =>
            `(${escapeSql(item.name)}, ${escapeSql(item.group_title)}, ${escapeSql(item.logo_url)}, ${escapeSql(item.media_url)}, ${escapeSql(item.type)})`
        ).join(',\n');

        const sql = `INSERT INTO media_items (name, group_title, logo_url, media_url, type)
VALUES ${values}
ON CONFLICT (media_url) DO UPDATE SET
    name = EXCLUDED.name,
    group_title = EXCLUDED.group_title,
    logo_url = EXCLUDED.logo_url,
    type = EXCLUDED.type;`;

        fs.writeFileSync(`bulk_${Math.floor(i / BATCH_SIZE)}.sql`, sql);
        console.log(`Generated batch ${Math.floor(i / BATCH_SIZE)}`);
    }
}

generate();
