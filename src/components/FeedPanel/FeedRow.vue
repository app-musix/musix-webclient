<template>
    <section class="feed-row">
        <div class="feed-row-header">
            <h2 class="feed-row-title">{{ title }}</h2>
        </div>

        <div class="feed-carousel-wrap">
            <button
                v-if="canScrollLeft"
                class="feed-carousel-arrow is-left"
                type="button"
                :aria-label="$t('FeedPanel.PreviousSlide')"
                @click="scrollByPage(-1)"
            >
                <ChevronSvg />
            </button>

            <div
                ref="scroller"
                class="feed-row-cards"
                :class="{ 'is-dragging': isDragging }"
                @scroll="updateScrollBounds"
                @pointerdown="onPointerDown"
                @pointermove="onPointerMove"
                @pointerup="onPointerUp"
                @pointercancel="onPointerUp"
                @click.capture="onCaptureClick"
            >
                <template v-if="type === 'artist'">
                    <ArtistThumb v-for="artist in (items as Artist[])" :key="artist.artisthash" :artist="artist" />
                </template>
                <template v-else-if="type === 'track'">
                    <TrackThumb v-for="track in (items as Track[])" :key="track.trackhash" :track="track" />
                </template>
                <template v-else>
                    <AlbumThumb v-for="album in (items as Album[])" :key="album.albumhash" :album="album" />
                </template>
            </div>

            <button
                v-if="canScrollRight"
                class="feed-carousel-arrow is-right"
                type="button"
                :aria-label="$t('FeedPanel.NextSlide')"
                @click="scrollByPage(1)"
            >
                <ChevronSvg />
            </button>
        </div>
    </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ChevronSvg from '@/assets/icons/figma/chevron.svg'
import { Album, Artist, Track } from '@/interfaces'

import AlbumThumb from './AlbumThumb.vue'
import ArtistThumb from './ArtistThumb.vue'
import TrackThumb from './TrackThumb.vue'

const props = defineProps<{
    title: string
    type: 'artist' | 'album' | 'track'
    items: Artist[] | Album[] | Track[]
}>()

const scroller = ref<HTMLElement | null>(null)
const canScrollLeft = ref(false)
const canScrollRight = ref(false)

const isDragging = ref(false)
let pointerDown = false
let dragged = false
let startX = 0
let startScrollLeft = 0
let resizeObserver: ResizeObserver | null = null

function updateScrollBounds() {
    const el = scroller.value
    if (!el) return
    canScrollLeft.value = el.scrollLeft > 4
    canScrollRight.value = el.scrollLeft + el.clientWidth < el.scrollWidth - 4
}

function scrollByPage(direction: -1 | 1) {
    const el = scroller.value
    if (!el) return
    const delta = Math.max(240, el.clientWidth * 0.78) * direction
    el.scrollBy({ left: delta, behavior: 'smooth' })
}

function onPointerDown(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    const el = scroller.value
    if (!el) return
    pointerDown = true
    dragged = false
    startX = e.clientX
    startScrollLeft = el.scrollLeft
}

function onPointerMove(e: PointerEvent) {
    if (!pointerDown || !scroller.value) return
    const dx = e.clientX - startX
    if (!dragged && Math.abs(dx) > 6) {
        dragged = true
        isDragging.value = true
        try {
            scroller.value.setPointerCapture(e.pointerId)
        } catch {
            // ignore if pointer capture is unavailable
        }
    }
    if (dragged) {
        scroller.value.scrollLeft = startScrollLeft - dx
    }
}

function onPointerUp(e: PointerEvent) {
    if (scroller.value?.hasPointerCapture?.(e.pointerId)) {
        try {
            scroller.value.releasePointerCapture(e.pointerId)
        } catch {
            // ignore if already released
        }
    }
    pointerDown = false
    isDragging.value = false
    setTimeout(() => {
        dragged = false
    }, 0)
}

function onCaptureClick(e: MouseEvent) {
    if (dragged) {
        e.preventDefault()
        e.stopPropagation()
    }
}

watch(
    () => props.items.length,
    async () => {
        await nextTick()
        updateScrollBounds()
    }
)

onMounted(() => {
    updateScrollBounds()
    if (typeof ResizeObserver !== 'undefined' && scroller.value) {
        resizeObserver = new ResizeObserver(() => updateScrollBounds())
        resizeObserver.observe(scroller.value)
    }
})

onBeforeUnmount(() => {
    resizeObserver?.disconnect()
})
</script>

<style lang="scss">
.feed-row {
    display: flex;
    flex-direction: column;
    gap: var(--feedpanel-header-gap);
    min-width: 0;

    .feed-row-header {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 10px;
    }

    .feed-row-title {
        @include text('section-title-28px');
        margin: 0;
        min-width: 0;
        color: var(--feedpanel-title-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
}

.feed-carousel-wrap {
    position: relative;
    min-width: 0;

    &:hover .feed-carousel-arrow,
    &:focus-within .feed-carousel-arrow {
        opacity: 1;
        pointer-events: auto;
    }
}

.feed-row-cards {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: clamp(
        var(--feedpanel-card-min-width),
        calc((100% - (var(--feedpanel-card-columns) - 1) * var(--feedpanel-card-gap)) / var(--feedpanel-card-columns)),
        220px
    );
    gap: var(--feedpanel-card-gap);
    align-items: start;
    overflow-x: auto;
    overflow-y: visible;
    padding-top: var(--card-lift);
    margin-top: calc(-1 * var(--card-lift));
    scrollbar-width: none;
    cursor: grab;
    user-select: none;
    -webkit-overflow-scrolling: touch;

    &::-webkit-scrollbar {
        display: none;
    }

    &.is-dragging {
        cursor: grabbing;
    }

    img,
    a {
        -webkit-user-drag: none;
    }
}

.feed-carousel-arrow {
    position: absolute;
    top: 38%;
    transform: translateY(-50%);
    z-index: 4;
    width: 36px;
    height: 36px;
    padding: 0;
    border-radius: 400px;
    border: var(--layout-panel-border);
    background-color: var(--color-neutral-900);
    color: var(--color-neutral-white);
    box-shadow: var(--menu-shadow);
    display: grid;
    place-items: center;
    opacity: 0;
    pointer-events: none;
    transition: opacity 150ms ease-out, background-color 150ms ease-out;

    svg {
        width: 18px;
        height: 18px;
    }

    &.is-left {
        left: 8px;

        svg {
            transform: rotate(180deg);
        }
    }

    &.is-right {
        right: 8px;
    }

    &:hover {
        background-color: var(--hover-bg);
    }
}
</style>
