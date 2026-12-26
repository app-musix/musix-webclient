import { defineStore } from 'pinia'
import { ref } from 'vue'

import { paths } from '@/config'
import { Album, Artist, Track } from '@/interfaces'
import { getPlaylist } from '@/requests/playlists'
import { getChartItem } from '@/requests/stats'
import useAxios from '@/requests/useAxios'

// Up to 30 items per horizontal carousel on Home
export const FEED_CARDS = 30

function pickDailyAlbum(pool: Album[]): Album | null {
    if (!pool.length) return null
    const now = new Date()
    const seedStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    let hash = 2166136261
    for (let i = 0; i < seedStr.length; i++) {
        hash ^= seedStr.charCodeAt(i)
        hash = Math.imul(hash, 16777619)
    }
    const index = Math.abs(hash) % pool.length
    return pool[index] ?? pool[0]
}

export default defineStore('feedpanel', () => {
    const dailyAlbum = ref<Album | null>(null)
    const recentlyPlayed = ref<Track[]>([])
    const topArtists = ref<Artist[]>([])
    const topAlbums = ref<Album[]>([])
    const recentlyAdded = ref<Album[]>([])

    async function fetchAll() {
        const [dailyRes, artists, albums, addedRes, recent] = await Promise.all([
            useAxios({
                url: '/nothome/daily-album',
                method: 'GET',
            }),
            getChartItem('artists', 'alltime', FEED_CARDS, 'playcount'),
            getChartItem('albums', 'alltime', FEED_CARDS, 'playcount'),
            useAxios({
                url: `${paths.api.getall.albums}?start=0&limit=${FEED_CARDS}&sortby=created_date&reverse=1`,
                method: 'GET',
            }),
            getPlaylist('recentlyplayed'),
        ])

        if (Array.isArray(recent?.tracks)) {
            const seen = new Set<string>()
            const distinct: Track[] = []
            for (const track of recent.tracks) {
                const key = track?.trackhash
                if (!key || seen.has(key)) continue
                seen.add(key)
                distinct.push(track)
                if (distinct.length >= FEED_CARDS) break
            }
            recentlyPlayed.value = distinct
        }

        if (Array.isArray(artists?.data?.artists)) topArtists.value = artists.data.artists.slice(0, FEED_CARDS)
        if (Array.isArray(albums?.data?.albums)) topAlbums.value = albums.data.albums.slice(0, FEED_CARDS)

        if (Array.isArray(addedRes?.data?.items)) {
            recentlyAdded.value = addedRes.data.items.slice(0, FEED_CARDS)
        }

        const candidatePool = recentlyAdded.value.length ? recentlyAdded.value : topAlbums.value
        dailyAlbum.value = dailyRes?.data?.album ?? pickDailyAlbum(candidatePool)
    }

    return { dailyAlbum, recentlyPlayed, topArtists, topAlbums, recentlyAdded, fetchAll }
})
