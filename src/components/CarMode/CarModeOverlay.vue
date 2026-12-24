<template>
    <div
        class="car-mode-overlay"
        :class="{ 'is-playing': queue.playing }"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('CarMode.Title')"
    >
        <!-- Top bar: Clock on the left (+ offline badge only when offline), car-off exit icon on the right -->
        <header class="cm-header">
            <div class="cm-status">
                <time class="cm-clock" :datetime="clockIso">{{ clockText }}</time>
                <span v-if="!isOnline" class="cm-offline-pill">
                    <span class="cm-offline-dot" />
                    <span>{{ $t('CarMode.Offline') }}</span>
                </span>
            </div>

            <button
                type="button"
                class="cm-exit-btn"
                :title="$t('CarMode.Exit')"
                :aria-label="$t('CarMode.Exit')"
                @click="exit"
            >
                <CarOffSvg class="cm-exit-icon" />
            </button>
        </header>

        <!-- Main Now Playing area: Landscape = Symfonium/Car Thing (tallest square cover possible); Portrait = vertical stack -->
        <main class="cm-main">
            <div class="cm-info-and-controls">
                <div class="cm-meta">
                    <h1 class="cm-title">{{ trackTitle }}</h1>
                    <p class="cm-artist">{{ trackArtist }}</p>
                </div>

                <!-- Glanceable progress bar -->
                <div class="cm-progress-block" aria-hidden="true">
                    <div class="cm-progress-track">
                        <div class="cm-progress-fill" :style="{ width: `${progressPercent}%` }" />
                    </div>
                    <div class="cm-times">
                        <span>{{ formatSeconds(queue.duration.current || 0) }}</span>
                        <span>{{ formatSeconds(queue.duration.full || 0) }}</span>
                    </div>
                </div>

                <!-- Primary transport controls (>= 76x76dp targets, >= 24px gap) -->
                <div class="cm-primary-controls">
                    <button
                        type="button"
                        class="cm-ctrl-btn cm-ctrl-skip"
                        :aria-label="$t('BottomBar.Previous')"
                        @click="onPrev"
                    >
                        <PrevSvg />
                    </button>

                    <button
                        type="button"
                        class="cm-ctrl-btn cm-ctrl-play"
                        :aria-label="queue.playing ? $t('BottomBar.Pause') : $t('BottomBar.Play')"
                        @click="onPlayPause"
                    >
                        <PauseSvg v-if="queue.playing" />
                        <PlaySvg v-else class="cm-play-offset" />
                    </button>

                    <button
                        type="button"
                        class="cm-ctrl-btn cm-ctrl-skip"
                        :aria-label="$t('BottomBar.Next')"
                        :disabled="!queue.hasNext"
                        @click="onNext"
                    >
                        <NextSvg />
                    </button>
                </div>

                <!-- Secondary controls: 8px radius, >= 76x76dp targets -->
                <div class="cm-secondary-controls">
                    <button
                        type="button"
                        class="cm-sec-btn cm-fav-btn"
                        :class="{ 'is-active': !!queue.currenttrack?.is_favorite }"
                        :disabled="!hasTrack"
                        :aria-label="$t('BottomBar.Favorite')"
                        @click="onToggleFav"
                    >
                        <FavoriteSvg :class="{ 'icon-active': !!queue.currenttrack?.is_favorite }" />
                    </button>

                    <button
                        type="button"
                        class="cm-sec-btn"
                        :aria-label="$t('BottomBar.Shuffle')"
                        @click="onShuffle"
                    >
                        <ShuffleSvg />
                    </button>

                    <button
                        type="button"
                        class="cm-sec-btn"
                        :class="{ 'is-active': settings.repeat !== 'none' }"
                        :aria-label="repeatLabel"
                        @click="onToggleRepeat"
                    >
                        <RepeatOneSvg v-if="settings.repeat === 'one'" />
                        <RepeatAllSvg v-else />
                    </button>
                </div>
            </div>

            <!-- Largest square cover the remaining height allows, strictly clipped inside its own zone (zero overlap) -->
            <div
                class="cm-artwork-zone"
                :class="{ 'is-swiping': isSwiping }"
                @pointerdown="onSwipeStart"
                @pointermove="onSwipeMove"
                @pointerup="onSwipeEnd"
                @pointercancel="onSwipeCancel"
            >
                <div class="cm-artwork-frame" :style="artworkStyle">
                    <img
                        v-if="artworkUrl"
                        :src="artworkUrl"
                        :alt="trackTitle"
                        class="cm-artwork-img"
                        draggable="false"
                    />
                    <div v-else class="cm-artwork-placeholder">
                        <CarSvg />
                    </div>

                    <div v-if="swipeHint" class="cm-swipe-badge" :class="swipeHint">
                        <PrevSvg v-if="swipeHint === 'prev'" />
                        <NextSvg v-else />
                    </div>
                </div>
            </div>
        </main>

        <!-- Single-row horizontal carousel of quick presets (Favorites + playlists; full-bleed edge-to-edge, drag-to-scroll, hug-content cards) -->
        <section class="cm-presets" :aria-label="$t('CarMode.Presets')">
            <div
                ref="carouselRef"
                class="cm-presets-carousel"
                :class="{ 'is-dragging': isDraggingCarousel }"
                @pointerdown="onCarouselPointerDown"
                @pointermove="onCarouselPointerMove"
                @pointerup="onCarouselPointerUp"
                @pointercancel="onCarouselPointerUp"
                @wheel="onCarouselWheel"
            >
                <button
                    v-for="preset in presets"
                    :key="preset.id"
                    type="button"
                    class="cm-preset-card"
                    :class="{ 'is-loading': loadingPresetId === preset.id }"
                    :disabled="loadingPresetId !== null"
                    @click="onPresetClick($event, preset)"
                >
                    <div class="cm-preset-thumb" :class="`kind-${preset.kind}`">
                        <img v-if="preset.cover" :src="preset.cover" alt="" draggable="false" />
                        <FavoriteSvg v-else-if="preset.kind === 'favorites'" class="cm-preset-icon fav-solid icon-active" />
                        <PlaylistSvg v-else class="cm-preset-icon" />
                    </div>
                    <div class="cm-preset-text">
                        <span class="cm-preset-title">{{ preset.label }}</span>
                        <span v-if="preset.subtitle" class="cm-preset-sub">{{ preset.subtitle }}</span>
                    </div>
                </button>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import { paths } from '@/config'
import { favType } from '@/enums'
import favoriteHandler from '@/helpers/favoriteHandler'
import { useT } from '@/i18n'
import { Playlist } from '@/interfaces'
import { getFavTracks } from '@/requests/favorite'
import { getPlaylist } from '@/requests/playlists'
import { formatSeconds } from '@/utils'

import useAuth from '@/stores/auth'
import useInterface from '@/stores/interface'
import usePlaylistsStore from '@/stores/pages/playlists'
import useQueue from '@/stores/queue'
import useTracklist from '@/stores/queue/tracklist'
import useSettings from '@/stores/settings'

import CarOffSvg from '@/assets/icons/figma/car-off.svg'
import CarSvg from '@/assets/icons/figma/car.svg'
import FavoriteSvg from '@/assets/icons/figma/favorite.svg'
import NextSvg from '@/assets/icons/figma/play-next.svg'
import PauseSvg from '@/assets/icons/figma/pause.svg'
import PlaySvg from '@/assets/icons/figma/play.svg'
import PlaylistSvg from '@/assets/icons/figma/playlist.svg'
import PrevSvg from '@/assets/icons/figma/play-previous.svg'
import RepeatAllSvg from '@/assets/icons/figma/repeat.svg'
import RepeatOneSvg from '@/assets/icons/repeat-one.svg'
import ShuffleSvg from '@/assets/icons/figma/shuffle.svg'

interface CarPreset {
    id: string
    kind: 'favorites' | 'playlist'
    label: string
    subtitle?: string
    cover?: string
    playlist?: Playlist
}

const { t } = useT()
const UIStore = useInterface()
const queue = useQueue()
const tracklist = useTracklist()
const settings = useSettings()
const playlistsStore = usePlaylistsStore()
const auth = useAuth()

const loadingPresetId = ref<string | null>(null)
const isOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)
const now = ref(new Date())
const carouselRef = ref<HTMLElement | null>(null)
const isDraggingCarousel = ref(false)

let carouselPointerId: number | null = null
let carouselStartX = 0
let carouselStartScroll = 0
let carouselMoved = false
const DRAG_THRESHOLD = 6

let clockTimer: ReturnType<typeof setInterval> | undefined
let wakeLock: { release: () => Promise<void> } | null = null

const hasTrack = computed(() => !!queue.currenttrack?.trackhash)
const trackTitle = computed(() => queue.currenttrack?.title || t('BottomBar.PlaceholderTitle'))
const trackArtist = computed(() => {
    const artists = queue.currenttrack?.artists
    if (Array.isArray(artists) && artists.length) {
        return artists.map((a) => a.name).join(', ')
    }
    const albumartists = queue.currenttrack?.albumartists
    if (Array.isArray(albumartists) && albumartists.length) {
        return albumartists.map((a) => a.name).join(', ')
    }
    if (typeof albumartists === 'string' && albumartists) return albumartists
    return t('CarMode.ReadyToPlay')
})

const artworkUrl = computed(() => {
    const img = queue.currenttrack?.image
    if (!img) return ''
    return paths.images.thumb.large + img
})

const progressPercent = computed(() => {
    const full = queue.duration.full || 0
    if (full <= 0) return 0
    return Math.min(100, Math.max(0, ((queue.duration.current || 0) / full) * 100))
})

const clockText = computed(() =>
    now.value.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
)
const clockIso = computed(() => now.value.toISOString())

const repeatLabel = computed(() =>
    settings.repeat === 'all'
        ? t('BottomBar.RepeatOptions.All')
        : settings.repeat === 'one'
        ? t('BottomBar.RepeatOptions.One')
        : t('BottomBar.RepeatOptions.None')
)

function playlistCover(playlist: Playlist): string {
    if (!playlist.has_image && playlist.images?.length) {
        const first: any = playlist.images[0]
        return paths.images.thumb.medium + (first['image'] || first)
    }
    if (playlist.thumb) return paths.images.playlist + playlist.thumb
    return ''
}

// Presets: Favorites + playlists (pinned first, then others) in a single-row carousel (no Shuffle box)
const presets = computed<CarPreset[]>(() => {
    const items: CarPreset[] = [
        {
            id: 'favorites',
            kind: 'favorites',
            label: t('CarMode.Favorites'),
            subtitle: t('CarMode.OneTapPlay'),
        },
    ]

    const pinned = playlistsStore.playlists.filter((p) => p.pinned)
    const others = playlistsStore.playlists.filter((p) => !p.pinned)

    for (const p of [...pinned, ...others]) {
        items.push({
            id: `playlist-${p.id}`,
            kind: 'playlist',
            label: p.name,
            subtitle: t('Common.Playlist'),
            cover: playlistCover(p),
            playlist: p,
        })
    }

    return items
})

function haptic() {
    try {
        navigator.vibrate?.(12)
    } catch {
        // Not supported in all browsers
    }
}

function exit() {
    haptic()
    UIStore.setCarMode(false)
}

function onPlayPause() {
    haptic()
    queue.playPause()
}

function onPrev() {
    haptic()
    queue.playPrev()
}

function onNext() {
    if (!queue.hasNext) return
    haptic()
    queue.playNext()
}

function onShuffle() {
    haptic()
    queue.shuffleQueue()
}

function onToggleRepeat() {
    haptic()
    settings.toggleRepeatMode()
}

function onToggleFav() {
    if (!queue.currenttrack?.trackhash) return
    haptic()
    favoriteHandler(
        queue.currenttrack.is_favorite,
        favType.track,
        queue.currenttrack.trackhash,
        () => null,
        () => null
    )
}

function onCarouselPointerDown(e: PointerEvent) {
    const el = carouselRef.value
    if (!el) return
    carouselPointerId = e.pointerId
    carouselStartX = e.clientX
    carouselStartScroll = el.scrollLeft
    carouselMoved = false
}

function onCarouselPointerMove(e: PointerEvent) {
    const el = carouselRef.value
    if (!el || carouselPointerId !== e.pointerId) return
    const dx = e.clientX - carouselStartX
    if (!carouselMoved && Math.abs(dx) >= DRAG_THRESHOLD) {
        carouselMoved = true
        isDraggingCarousel.value = true
        el.setPointerCapture?.(e.pointerId)
    }
    if (carouselMoved) {
        el.scrollLeft = carouselStartScroll - dx
    }
}

function onCarouselPointerUp(e: PointerEvent) {
    if (carouselPointerId !== e.pointerId) return
    carouselPointerId = null
    isDraggingCarousel.value = false
    if (carouselMoved) {
        // Keep carouselMoved true just for the imminent click event
        setTimeout(() => {
            carouselMoved = false
        }, 0)
    }
}

function onCarouselWheel(e: WheelEvent) {
    const el = carouselRef.value
    if (!el) return
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        el.scrollLeft += e.deltaY
    }
}

function onPresetClick(e: MouseEvent, preset: CarPreset) {
    if (carouselMoved) {
        e.preventDefault()
        e.stopPropagation()
        return
    }
    runPreset(preset)
}

async function runPreset(preset: CarPreset) {
    if (loadingPresetId.value !== null) return
    haptic()
    loadingPresetId.value = preset.id

    try {
        if (preset.kind === 'favorites') {
            const data = await getFavTracks(0, 100)
            if (data?.tracks?.length) {
                tracklist.setFromFav(data.tracks)
                queue.play(0)
            }
        } else if (preset.kind === 'playlist' && preset.playlist) {
            const data = await getPlaylist(preset.playlist.id, false, 0, 100)
            if (data?.tracks?.length) {
                tracklist.setFromPlaylist(preset.playlist.name, preset.playlist.id, data.tracks)
                queue.play(0)
            }
        }
    } finally {
        loadingPresetId.value = null
    }
}

// Horizontal swipe on album art (left = next, right = previous)
const swipeStartX = ref(0)
const swipeStartY = ref(0)
const swipeDx = ref(0)
const isSwiping = ref(false)
let activePointerId: number | null = null

const SWIPE_THRESHOLD = 64

const swipeHint = computed<'prev' | 'next' | null>(() => {
    if (!isSwiping.value || Math.abs(swipeDx.value) < 28) return null
    return swipeDx.value < 0 ? 'next' : 'prev'
})

const artworkStyle = computed(() => {
    if (!isSwiping.value && swipeDx.value === 0) return {}
    const clamped = Math.max(-100, Math.min(100, swipeDx.value))
    return {
        transform: `translateX(${clamped}px)`,
        transition: isSwiping.value ? 'none' : 'transform 220ms ease-out',
    }
})

function onSwipeStart(e: PointerEvent) {
    activePointerId = e.pointerId
    swipeStartX.value = e.clientX
    swipeStartY.value = e.clientY
    swipeDx.value = 0
    isSwiping.value = true
    ;(e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId)
}

function onSwipeMove(e: PointerEvent) {
    if (!isSwiping.value || e.pointerId !== activePointerId) return
    const dx = e.clientX - swipeStartX.value
    const dy = e.clientY - swipeStartY.value

    if (Math.abs(dy) > Math.abs(dx) * 1.25 && Math.abs(dy) > 16) {
        onSwipeCancel()
        return
    }
    swipeDx.value = dx
}

function onSwipeEnd(e: PointerEvent) {
    if (!isSwiping.value || e.pointerId !== activePointerId) return
    const dx = swipeDx.value
    isSwiping.value = false
    swipeDx.value = 0
    activePointerId = null

    if (dx <= -SWIPE_THRESHOLD) {
        onNext()
    } else if (dx >= SWIPE_THRESHOLD) {
        onPrev()
    }
}

function onSwipeCancel() {
    isSwiping.value = false
    swipeDx.value = 0
    activePointerId = null
}

async function requestWakeLock() {
    try {
        const nav = navigator as Navigator & {
            wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }
        }
        if (nav.wakeLock && !wakeLock) {
            wakeLock = await nav.wakeLock.request('screen')
        }
    } catch {
        // Ignored when unsupported or denied
    }
}

function releaseWakeLock() {
    wakeLock?.release().catch(() => {})
    wakeLock = null
}

function onVisibilityChange() {
    if (document.visibilityState === 'visible') requestWakeLock()
}

function updateOnline() {
    isOnline.value = navigator.onLine
}

onMounted(() => {
    requestWakeLock()
    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    clockTimer = setInterval(() => {
        now.value = new Date()
    }, 15000)

    if (auth.user?.id !== undefined && playlistsStore.playlists.length === 0) {
        playlistsStore.fetchAll()
    }
})

onBeforeUnmount(() => {
    releaseWakeLock()
    document.removeEventListener('visibilitychange', onVisibilityChange)
    window.removeEventListener('online', updateOnline)
    window.removeEventListener('offline', updateOnline)
    if (clockTimer) clearInterval(clockTimer)
})
</script>

<style lang="scss">
.car-mode-overlay {
    position: fixed;
    inset: 0;
    z-index: 2000;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 16px;
    padding:
        max(16px, env(safe-area-inset-top))
        max(20px, env(safe-area-inset-right))
        max(16px, env(safe-area-inset-bottom))
        max(20px, env(safe-area-inset-left));
    // Exact dot pattern from the central FeedPanel over the standard MUSIX background token (--color-background)
    background:
        radial-gradient(circle at 1px 1px, var(--feedpanel-dot-color) 1.3px, transparent 1.6px) 0 0 /
            var(--feedpanel-dot-gap) var(--feedpanel-dot-gap),
        var(--color-background);
    color: var(--color-neutral-white);
    font-family: var(--font-sans);
    overflow: hidden;
    user-select: none;

    &.is-playing {
        background:
            radial-gradient(circle at 1px 1px, var(--feedpanel-dot-color) 1.3px, transparent 1.6px) 0 0 /
                var(--feedpanel-dot-gap) var(--feedpanel-dot-gap),
            var(--color-dynamic-gradient),
            var(--color-background);
    }
}

// ===== HEADER: Clock on left, Car-off exit button on right =====
.cm-header {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
}

.cm-status {
    display: flex;
    align-items: center;
    gap: 12px;
}

.cm-clock {
    font-size: 32px;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--color-neutral-100);
}

.cm-offline-pill {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px;
    border-radius: 8px;
    background-color: var(--color-neutral-900);
    color: var(--color-warning-300);
    font-size: 15px;
    font-weight: 600;

    .cm-offline-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: var(--color-warning-300);
    }
}

.cm-exit-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 64px;
    height: 64px;
    padding: 0;
    border: 1px solid var(--color-neutral-500);
    border-radius: 8px;
    background-color: var(--color-neutral-900);
    color: var(--color-neutral-white);
    cursor: pointer;
    transition: background-color 0.15s ease-out, transform 0.12s ease-out;

    &:hover {
        background-color: var(--color-neutral-700);
    }

    &:active {
        background-color: var(--color-neutral-500);
        transform: scale(0.95);
    }

    &:focus-visible {
        outline: 3px solid var(--color-neutral-white);
        outline-offset: -3px;
    }

    .cm-exit-icon {
        width: 30px;
        height: 30px;
        flex-shrink: 0;
    }
}

// ===== MAIN AREA (Landscape: independent left controls + tallest possible square cover on right) =====
.cm-main {
    flex: 1 1 0;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
}

.cm-info-and-controls {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 20px;
}

.cm-meta {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
}

.cm-title {
    margin: 0;
    font-size: clamp(32px, 4.2vw, 48px);
    font-weight: 800;
    line-height: 1.12;
    color: var(--color-neutral-white);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
}

.cm-artist {
    margin: 0;
    font-size: clamp(22px, 2.6vw, 30px);
    font-weight: 500;
    line-height: 1.2;
    color: rgba(255, 255, 255, 0.74);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.cm-progress-block {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.cm-progress-track {
    width: 100%;
    height: 8px;
    border-radius: 999px;
    background-color: var(--color-neutral-700);
    overflow: hidden;
}

.cm-progress-fill {
    height: 100%;
    border-radius: 999px;
    background-color: var(--color-neutral-white);
    transition: width 250ms linear;
}

.cm-times {
    display: flex;
    justify-content: space-between;
    font-size: 20px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: rgba(255, 255, 255, 0.72);
}

// Primary transport controls: >= 76x76dp, >= 24px gap, centered relative to the timeline
.cm-primary-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    gap: 24px;
}

.cm-ctrl-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    cursor: pointer;
    transition: background-color 0.15s ease-out, transform 0.12s ease-out, opacity 0.15s ease-out;

    &:active:not(:disabled) {
        transform: scale(0.95);
    }

    &:disabled {
        opacity: 0.35;
        cursor: not-allowed;
    }

    &:focus-visible {
        outline: 3px solid var(--color-neutral-white);
        outline-offset: 3px;
    }
}

.cm-ctrl-skip {
    width: 84px;
    height: 84px;
    border-radius: 50%;
    background-color: var(--color-neutral-900);
    color: var(--color-neutral-white);

    svg {
        width: 40px;
        height: 40px;
    }

    &:hover:not(:disabled) {
        background-color: var(--color-neutral-700);
    }

    &:active:not(:disabled) {
        background-color: var(--color-neutral-500);
    }
}

.cm-ctrl-play {
    min-width: 136px;
    height: 88px;
    padding: 0 36px;
    border-radius: 999px;
    background-color: var(--color-neutral-white);
    color: var(--color-background);

    svg {
        width: 44px;
        height: 44px;
    }

    .cm-play-offset {
        margin-left: 4px;
    }

    &:hover:not(:disabled) {
        background-color: var(--color-neutral-100);
    }
}

// Secondary buttons: Favorite, Shuffle, Repeat/Loop -> border-radius 8px, centered relative to the timeline
.cm-secondary-controls {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    gap: 24px;
}

.cm-sec-btn {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 76px;
    height: 76px;
    border: 1px solid var(--color-neutral-700);
    border-radius: 8px;
    background-color: var(--color-neutral-900);
    color: rgba(255, 255, 255, 0.85);
    cursor: pointer;
    transition: background-color 0.15s ease-out, color 0.15s ease-out, transform 0.12s ease-out;

    svg {
        width: 34px;
        height: 34px;
    }

    &:hover:not(:disabled) {
        background-color: var(--color-neutral-700);
    }

    &:active:not(:disabled) {
        background-color: var(--color-neutral-500);
        transform: scale(0.95);
    }

    &:disabled {
        opacity: 0.35;
        cursor: not-allowed;
    }

    &.is-active {
        border-color: var(--color-neutral-100);
        background-color: var(--color-neutral-700);
        color: var(--color-neutral-white);
    }

    &:focus-visible {
        outline: 3px solid var(--color-neutral-white);
        outline-offset: -3px;
    }
}

.cm-fav-btn.is-active {
    color: var(--color-error-300);
    border-color: var(--color-error-300);
}

// ===== ARTWORK: strictly 1:1, largest square that fits the zone, clipped cleanly (zero overlap) =====
.cm-artwork-zone {
    container-type: size;
    flex: 0 1 48%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    border-radius: 12px;
    touch-action: pan-y;
    cursor: grab;

    &.is-swiping {
        cursor: grabbing;
    }
}

.cm-artwork-frame {
    position: relative;
    width: min(100cqw, 100cqh);
    height: min(100cqw, 100cqh);
    aspect-ratio: 1 / 1;
    border-radius: 12px;
    overflow: hidden;
    background-color: var(--color-neutral-900);
    border: 1px solid var(--color-neutral-700);
    display: grid;
    place-items: center;
    box-sizing: border-box;
    flex-shrink: 0;
}

.cm-artwork-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
}

.cm-artwork-placeholder {
    display: grid;
    place-items: center;
    color: var(--color-neutral-500);

    svg {
        width: 96px;
        height: 96px;
    }
}

.cm-swipe-badge {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    width: 76px;
    height: 76px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background-color: rgba(0, 0, 0, 0.78);
    color: var(--color-neutral-white);
    pointer-events: none;

    svg {
        width: 36px;
        height: 36px;
    }

    &.prev {
        left: 16px;
    }

    &.next {
        right: 16px;
    }
}

// ===== PRESETS: Single-row full-bleed horizontal carousel (never clips inside padding, drag-to-scroll, hug-content cards) =====
.cm-presets {
    flex-shrink: 0;
    min-width: 0;
    margin-left: calc(-1 * max(20px, env(safe-area-inset-left)));
    margin-right: calc(-1 * max(20px, env(safe-area-inset-right)));
}

.cm-presets-carousel {
    display: flex;
    flex-wrap: nowrap;
    gap: 12px;
    padding-left: max(20px, env(safe-area-inset-left));
    padding-right: max(20px, env(safe-area-inset-right));
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    touch-action: pan-x;
    cursor: grab;

    &.is-dragging {
        cursor: grabbing;
        user-select: none;
    }

    &::-webkit-scrollbar {
        display: none;
    }
}

.cm-preset-card {
    box-sizing: border-box;
    flex: 0 0 auto;
    width: max-content;
    min-width: 0;
    max-width: none;
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 76px;
    padding: 10px 12px;
    border: 1px solid var(--color-neutral-700);
    border-radius: 8px;
    background-color: var(--color-neutral-900);
    color: var(--color-neutral-white);
    text-align: left;
    font-family: var(--font-sans);
    scroll-snap-align: start;
    cursor: pointer;
    transition: background-color 0.15s ease-out, border-color 0.15s ease-out, transform 0.12s ease-out;

    &:hover:not(:disabled) {
        background-color: var(--color-neutral-700);
        border-color: var(--color-neutral-500);
    }

    &:active:not(:disabled) {
        background-color: var(--color-neutral-500);
        transform: scale(0.98);
    }

    &:disabled {
        opacity: 0.6;
        cursor: wait;
    }

    &:focus-visible {
        outline: 3px solid var(--color-neutral-white);
        outline-offset: -3px;
    }
}

.cm-preset-thumb {
    flex-shrink: 0;
    width: 52px;
    height: 52px;
    border-radius: 4px;
    background-color: var(--color-neutral-700);
    display: grid;
    place-items: center;
    overflow: hidden;

    img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }

    .cm-preset-icon {
        width: 26px;
        height: 26px;
        color: var(--color-neutral-white);
    }

    &.kind-favorites {
        background-color: rgba(247, 99, 92, 0.18);

        .fav-solid {
            color: var(--color-error-300);
        }
    }
}

.cm-preset-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    gap: 2px;
}

.cm-preset-title {
    font-size: 19px;
    font-weight: 700;
    line-height: 1.2;
    color: var(--color-neutral-white);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.cm-preset-sub {
    font-size: 14px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.65);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

// ===== PORTRAIT LAYOUT (Phone / vertical tablet) =====
@media (orientation: portrait) {
    .car-mode-overlay {
        gap: 16px;
    }

    .cm-clock {
        font-size: 26px;
    }

    .cm-exit-btn {
        width: 56px;
        height: 56px;
    }

    .cm-main {
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 18px;
    }

    .cm-artwork-zone {
        order: -1;
        flex: 1 1 0;
        width: 100%;
        max-width: 100%;
        height: auto;
        min-height: 160px;
        aspect-ratio: auto;
    }

    .cm-artwork-frame {
        width: min(100cqw, 100cqh);
        height: min(100cqw, 100cqh);
        aspect-ratio: 1 / 1;
    }

    .cm-info-and-controls {
        flex: 0 0 auto;
        width: 100%;
        align-items: center;
        text-align: center;
        gap: 14px;
    }

    .cm-meta {
        width: 100%;
        align-items: center;
    }

    .cm-title {
        font-size: clamp(24px, 6.8vw, 34px);
    }

    .cm-artist {
        font-size: clamp(18px, 4.8vw, 24px);
        max-width: 100%;
    }

    .cm-progress-block {
        width: 100%;
    }

    .cm-primary-controls {
        justify-content: center;
        gap: 24px;
    }

    .cm-ctrl-skip {
        width: 76px;
        height: 76px;
    }

    .cm-ctrl-play {
        min-width: 108px;
        height: 80px;
        padding: 0 28px;
    }

    .cm-secondary-controls {
        justify-content: center;
        gap: 20px;
    }

    .cm-preset-card {
        min-height: 68px;
        padding: 8px 12px;
    }

    .cm-preset-thumb {
        width: 44px;
        height: 44px;
    }

    .cm-preset-title {
        font-size: 17px;
    }
}

// Compact landscape heights (e.g. phone landscape 840x412)
@media (orientation: landscape) and (max-height: 520px) {
    .car-mode-overlay {
        gap: 10px;
        padding-top: max(10px, env(safe-area-inset-top));
        padding-bottom: max(10px, env(safe-area-inset-bottom));
    }

    .cm-clock {
        font-size: 22px;
    }

    .cm-exit-btn {
        width: 48px;
        height: 48px;

        .cm-exit-icon {
            width: 24px;
            height: 24px;
        }
    }

    .cm-main {
        gap: 20px;
    }

    .cm-info-and-controls {
        gap: 10px;
    }

    .cm-title {
        font-size: clamp(22px, 4vw, 30px);
    }

    .cm-artist {
        font-size: 18px;
    }

    .cm-times {
        font-size: 15px;
    }

    .cm-ctrl-skip {
        width: 60px;
        height: 60px;

        svg {
            width: 28px;
            height: 28px;
        }
    }

    .cm-ctrl-play {
        min-width: 96px;
        height: 64px;

        svg {
            width: 32px;
            height: 32px;
        }
    }

    .cm-sec-btn {
        width: 56px;
        height: 56px;

        svg {
            width: 26px;
            height: 26px;
        }
    }

    .cm-preset-card {
        min-height: 58px;
        padding: 8px 12px;
    }

    .cm-preset-thumb {
        width: 40px;
        height: 40px;
    }

    .cm-preset-title {
        font-size: 16px;
    }

    .cm-preset-sub {
        display: none;
    }
}
</style>
