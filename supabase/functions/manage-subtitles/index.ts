import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Simple in-memory cache for subtitle searches
const searchCache = new Map<string, any>();
const CACHE_TTL = 3600 * 1000; // 1 hour

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { action, query, language } = await req.json()

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL') ?? '',
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
        )

        const OPENSUBTITLES_API_KEY = Deno.env.get('OPENSUBTITLES_API_KEY')
        const USER_AGENT = 'meuplyer v1.0'

        if (action === 'search') {
            // Clean name logic
            // Ozzy: No Escape from Now [L] (2025) -> Ozzy: No Escape from Now
            const cleanedQuery = query
                .replace(/\[L\]/gi, '')
                .replace(/\(\d{4}\)/g, '')
                .replace(/S\d+E\d+/gi, '')
                .trim();

            console.log(`Searching subtitles for: "${cleanedQuery}" (Original: "${query}")`);

            const cacheKey = `${cleanedQuery}_${language || 'pt,en'}`;
            const cached = searchCache.get(cacheKey);
            if (cached && (Date.now() - cached.timestamp < CACHE_TTL)) {
                console.log(`Returning cached results for: ${cleanedQuery}`);
                return new Response(JSON.stringify(cached.data), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    status: 200
                });
            }

            const response = await fetch(`https://api.opensubtitles.com/api/v1/subtitles?query=${encodeURIComponent(cleanedQuery)}&languages=${language || 'pt,en'}`, {
                headers: {
                    'Api-Key': OPENSUBTITLES_API_KEY || '',
                    'User-Agent': USER_AGENT
                }
            })

            const data = await response.json()

            // Store in cache
            searchCache.set(cacheKey, { data, timestamp: Date.now() });

            return new Response(JSON.stringify(data), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200
            })
        }

        if (action === 'download') {
            const { file_id } = await req.json()
            const response = await fetch('https://api.opensubtitles.com/api/v1/download', {
                method: 'POST',
                headers: {
                    'Api-Key': OPENSUBTITLES_API_KEY || '',
                    'User-Agent': USER_AGENT,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ file_id })
            })

            const data = await response.json()
            return new Response(JSON.stringify(data), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: 200
            })
        }

        return new Response(JSON.stringify({ error: "Invalid action" }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 400
        })
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500
        })
    }
})
