import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { url, type, source_id, user_id } = await req.json()

        if (!user_id) return new Response('user_id is required', { status: 400 })

        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        )

        console.log(`Starting parse for ${url} of type ${type} for user ${user_id} source ${source_id}`)

        const response = await fetch(url)
        if (!response.body) return new Response('No response body from M3U URL', { status: 400 })

        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = '', items: any[] = [], BATCH_SIZE = 1500, totalProcessed = 0, currentGroup = 'Uncategorized'

        // Parallelization config
        const MAX_PARALLEL_UPSERTS = 5;
        const currentUpserts: Promise<any>[] = [];

        console.log('Beginning optimized streaming parse...')

        const flushBatches = async (data: any[]) => {
            if (data.length === 0) return;

            while (currentUpserts.length >= MAX_PARALLEL_UPSERTS) {
                await Promise.race(currentUpserts);
            }

            const promise = supabase.from('media_items').upsert(data, { onConflict: 'media_url, user_id' });
            currentUpserts.push(promise);
            promise.finally(() => {
                const index = currentUpserts.indexOf(promise);
                if (index > -1) currentUpserts.splice(index, 1);
            });
        }

        const normalizeName = (name: string) => {
            return name
                .replace(/\[\d+H\]/gi, '')
                .replace(/\[LEG\]|\[LEGENDADO\]/gi, '')
                .replace(/\[DUB\]|\[DUBLADO\]/gi, '')
                .replace(/\[.*?\]/g, '')
                .replace(/\(.*?\)/g, '')
                .replace(/\b(4k|1080p|720p|hd|sd|fhd|uhd|hevc|x264|h264|x265|h265)\b/gi, '')
                .replace(/\b(dual|multi|audio|it-en|pt|br|legendado|dublado)\b/gi, '')
                .replace(/\b(web-dl|bluray|rip|cam|ts|hc|v2)\b/gi, '')
                .replace(/\b(s\d+e\d+|s\d+|e\d+|ep\s*\d+)\b/gi, '')
                .replace(/[-_.]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += value
            const lines = buffer.split('\n')
            buffer = lines.pop() ?? ''

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim()
                if (!line) continue

                if (line.startsWith('#EXTGRP:')) {
                    currentGroup = line.replace('#EXTGRP:', '').trim()
                    continue
                }

                if (line.startsWith('#EXTINF:')) {
                    const name = line.match(/,(.*)$/)?.[1]?.trim() || 'Unknown'
                    const groupMatch = line.match(/group-title="(.*?)"/)?.[1]
                    const group = groupMatch || currentGroup
                    const logo = line.match(/tvg-logo="(.*?)"/)?.[1] || ''

                    let media_url = ''
                    while (i + 1 < lines.length) {
                        const nextLine = lines[i + 1].trim()
                        if (nextLine && !nextLine.startsWith('#')) {
                            media_url = nextLine
                            i++
                            break
                        }
                        if (nextLine.startsWith('#')) break
                        i++
                    }

                    if (!media_url) continue;

                    let detectedType = type || 'movie'
                    const lowerGroup = (group || '').toLowerCase()
                    const lowerName = (name || '').toLowerCase()
                    const lowerUrl = media_url.toLowerCase()

                    // STRICT CLASSIFICATION ORDER
                    // 1. Check for Live TV patterns (HIGH PRIORITY for loop channels)
                    if (
                        lowerGroup.includes('ao vivo') ||
                        lowerGroup.includes('canais') ||
                        lowerGroup.includes('live') ||
                        lowerGroup.includes('tv') ||
                        lowerGroup.includes('♦️') ||
                        lowerGroup.includes('⏺️') ||
                        lowerGroup.includes('⏏️') ||
                        lowerGroup.includes('abertos') ||
                        lowerGroup.includes('24h') ||
                        lowerName.includes('[24h]') ||
                        lowerUrl.includes('/live/') ||
                        lowerUrl.includes('/play/') ||
                        lowerUrl.endsWith('.ts') ||
                        lowerUrl.endsWith('.m3u8')
                    ) {
                        detectedType = 'live'
                    }
                    // 2. Check for explicit Series patterns
                    else if (
                        lowerName.includes('s0') ||
                        lowerName.includes('s1') ||
                        /s\d+e\d+/i.test(lowerName) ||
                        /(\d+)x(\d+)/.test(lowerName) ||
                        lowerGroup.includes('temporada') ||
                        lowerGroup.includes('série') ||
                        lowerGroup.includes('serie') ||
                        lowerGroup.includes('tv show') ||
                        lowerGroup.includes('tvshow') ||
                        lowerUrl.includes('/series/')
                    ) {
                        detectedType = 'series'
                    }
                    // 3. Check for explicit Movie patterns
                    else if (
                        lowerUrl.includes('/movie/') ||
                        lowerGroup.includes('filmes') ||
                        lowerGroup.includes('cinema') ||
                        lowerUrl.endsWith('.mp4') ||
                        lowerUrl.endsWith('.mkv')
                    ) {
                        detectedType = 'movie'
                    }

                    // For scaling to 600k lines: 
                    // We REMOVE the DB lookups for series metadata here.
                    // We will do a post-processing SQL query to link everything.
                    // This makes the parse 100x faster.

                    let season = null
                    let episode = null
                    let is_legendado = lowerName.includes('[l]') || lowerName.includes('[leg]') || lowerGroup.includes('legendado')
                    let category = null
                    let network = null

                    // Brand/Category Detection
                    if (lowerGroup.includes('netflix') || lowerName.includes('netflix')) category = 'Netflix'
                    else if (lowerGroup.includes('hbo') || lowerName.includes('hbo')) category = 'HBO'
                    else if (lowerGroup.includes('prime') || lowerName.includes('amazon')) category = 'Prime Video'
                    else if (lowerGroup.includes('disney') || lowerName.includes('disney')) category = 'Disney+'
                    else if (lowerGroup.includes('apple') || lowerName.includes('apple tv')) category = 'Apple TV+'
                    else if (lowerGroup.includes('paramount')) category = 'Paramount+'
                    else if (lowerGroup.includes('globoplay') || lowerGroup.includes('globo')) category = 'Globoplay'
                    else if (lowerGroup.includes('terror')) category = 'Terror'
                    else if (lowerGroup.includes('drama')) category = 'Drama'
                    else if (lowerGroup.includes('comédia') || lowerGroup.includes('comedia')) category = 'Comédia'
                    else if (lowerGroup.includes('ação') || lowerGroup.includes('acao')) category = 'Ação'
                    else if (lowerGroup.includes('suspense')) category = 'Suspense'
                    else if (lowerGroup.includes('infantil') || lowerGroup.includes('kids') || lowerGroup.includes('desenho')) category = 'Infantil'
                    else if (lowerGroup.includes('documentário') || lowerGroup.includes('documentario')) category = 'Documentário'

                    // Live TV Network Grouping
                    if (detectedType === 'live') {
                        // Clean prefix emojis and common suffixes
                        const cleanName = name
                            .replace(/[⏺️⏏️]/g, '')
                            .replace(/\b(HD|FHD|UHD|4K|SD|BR|PT)\b/gi, '')
                            .replace(/\[.*?\]/g, '')
                            .trim()

                        // Extract base network name
                        if (cleanName.toUpperCase().includes('BAND')) network = 'BAND'
                        else if (cleanName.toUpperCase().includes('GLOBO')) network = 'GLOBO'
                        else if (cleanName.toUpperCase().includes('SBT')) network = 'SBT'
                        else if (cleanName.toUpperCase().includes('RECORD')) network = 'RECORD'
                        else if (cleanName.toUpperCase().includes('CANAIS 24H') || cleanName.toUpperCase().includes('24H')) network = 'CANAIS 24H'
                        else if (cleanName.toUpperCase().includes('PREMIERE')) network = 'PREMIERE'
                        else if (cleanName.toUpperCase().includes('ESPN')) network = 'ESPN'
                        else if (cleanName.toUpperCase().includes('SPORTV')) network = 'SPORTV'
                        else if (cleanName.toUpperCase().includes('DISCOVERY')) network = 'DISCOVERY'
                        else network = 'OUTROS'
                    }

                    if (detectedType === 'series') {
                        const sExMatch = name.match(/S(\d+)E(\d+)/i)
                        const xMatch = name.match(/(\d+)x(\d+)/i)
                        if (sExMatch) {
                            season = parseInt(sExMatch[1])
                            episode = parseInt(sExMatch[2])
                        } else if (xMatch) {
                            season = parseInt(xMatch[1])
                            episode = parseInt(xMatch[2])
                        }
                    }

                    items.push({
                        name,
                        group_title: group,
                        logo_url: logo,
                        media_url,
                        type: detectedType,
                        season,
                        episode,
                        is_legendado,
                        category,
                        network,
                        source_id,
                        user_id
                    })
                    totalProcessed++
                }

                if (items.length >= BATCH_SIZE) {
                    await flushBatches(items);
                    items = []

                    // Periodically log progress
                    console.log(`Processed ${totalProcessed} items...`)
                }
            }
        }

        if (items.length > 0) {
            await flushBatches(items);
        }

        // Final Wait for all remaining upserts
        await Promise.all(currentUpserts);

        if (source_id) {
            await supabase.from('m3u_sources')
                .update({ last_sync_at: new Date().toISOString() })
                .eq('id', source_id)
        }

        console.log(`Success! Total records processed: ${totalProcessed}`)

        return new Response(JSON.stringify({
            success: true,
            totalProcessed,
            stats: {
                total: totalProcessed
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })

    } catch (error) {
        console.error('Fatal error:', error)
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
})
