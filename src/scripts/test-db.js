const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');

function loadEnv() {
    const envPath = path.resolve('.env.local');
    if (!fs.existsSync(envPath)) return {};
    const content = fs.readFileSync(envPath, 'utf8');
    const env = {};
    content.split('\n').forEach(line => {
        const [key, ...value] = line.split('=');
        if (key && value) env[key.trim()] = value.join('=').trim();
    });
    return env;
}

const env = loadEnv();
const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function test() {
    console.log('Testing single insert...');
    try {
        const { data, error } = await supabase
            .from('media_items')
            .upsert([{
                name: 'TEST ITEM',
                media_url: 'http://example.com/test-' + Date.now(),
                type: 'movie'
            }], { onConflict: 'media_url' });

        if (error) console.error('Supabase Error:', error);
        else console.log('✅ Success!');
    } catch (e) {
        console.error('Network Error:', e);
    }
}

test();
