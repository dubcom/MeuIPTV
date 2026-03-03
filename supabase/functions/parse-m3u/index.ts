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
        const { url, type } = await req.json()
        const supabase = createClient(
            Deno.env.get('SUPABASE_URL')!,
            Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
        )

        console.log(`Starting parse for ${url} of type ${type}`)

        const response = await fetch(url)
        if (!response.body) return new Response('No response body from M3U URL', { status: 400 })

        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = '', items: any[] = [], BATCH_SIZE = 1500, totalProcessed = 0, currentGroup = 'Uncategorized'

        console.log('Beginning streaming parse...')

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += value
            const lines = buffer.split('\n')
            buffer = lines.pop() ?? ''

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim()
                if (!line) continue

                // Check for group tags that some M3U versions use
                if (line.startsWith('#EXTGRP:')) {
                    currentGroup = line.replace('#EXTGRP:', '').trim()
                    continue
                }

                if (line.startsWith('#EXTINF:')) {
                    const name = line.match(/,(.*)$/)?.[1]?.trim() || 'Unknown'
                    const groupMatch = line.match(/group-title="(.*?)"/)?.[1]
                    const group = groupMatch || currentGroup
                    const logo = line.match(/tvg-logo="(.*?)"/)?.[1] || ''

                    // The next line should be the URL
                    let media_url = ''
                    while (i + 1 < lines.length) {
                        const nextLine = lines[i + 1].trim()
                        if (nextLine && !nextLine.startsWith('#')) {
                            media_url = nextLine
                            i++
                            break
                        }
                        if (nextLine.startsWith('#')) break // Another tag started
                        i++
                    }

                    // Auto-detect type based on group_title or name keywords
                    let detectedType = type || 'movie'
                    const lowerGroup = (group || '').toLowerCase()
                    const lowerName = (name || '').toLowerCase()

                    if (
                        lowerGroup.includes('live') ||
                        lowerGroup.includes('canal') ||
                        lowerGroup.includes('globo') ||
                        lowerGroup.includes('sbt') ||
                        lowerGroup.includes('tv') ||
                        lowerGroup.includes('♦️') ||
                        lowerGroup.includes('⏺️') ||
                        lowerGroup.includes('abertos')
                    ) {
                        detectedType = 'live'
                    } else if (
                        lowerGroup.includes('serie') ||
                        lowerGroup.includes('série') ||
                        lowerGroup.includes('episode') ||
                        lowerGroup.includes('episódio') ||
                        lowerName.includes('s0') ||
                        lowerName.includes('s1')
                    ) {
                        detectedType = 'series'
                    } else if (media_url.includes('/series/')) {
                        detectedType = 'series'
                    }

                    if (media_url) {
                        items.push({
                            name,
                            group_title: group,
                            logo_url: logo,
                            media_url,
                            type: detectedType
                        })
                        totalProcessed++
                    }
                }

                if (items.length >= BATCH_SIZE) {
                    try {
                        const { error } = await supabase.from('media_items').upsert(items, { onConflict: 'media_url' })
                        if (error) throw error
                        if (totalProcessed % 4500 === 0) {
                            console.log(`Progress: ${totalProcessed} items processed...`)
                        }
                    } catch (err) {
                        console.error(`Batch upsert error at ${totalProcessed}:`, err)
                    }
                    items = []
                }
            }
        }

        if (items.length > 0) {
            await supabase.from('media_items').upsert(items, { onConflict: 'media_url' })
        }

        console.log(`Success! Total records processed: ${totalProcessed}`)

        return new Response(JSON.stringify({ success: true, totalProcessed }), {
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
