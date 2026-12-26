<template>
    <section class="daily-album" :aria-label="$t('FeedPanel.DailyAlbumEyebrow')">
        <RouterLink
            class="daily-album-cover"
            :to="{ name: Routes.album, params: { albumhash: album.albumhash } }"
        >
            <span class="daily-album-plate" aria-hidden="true"></span>
            <img :src="coverSrc" :alt="album.title" draggable="false" />
        </RouterLink>

        <div class="daily-album-body">
            <span class="daily-album-eyebrow">{{ $t('FeedPanel.DailyAlbumEyebrow') }}</span>

            <div class="daily-album-heading">
                <RouterLink
                    class="daily-album-title"
                    :to="{ name: Routes.album, params: { albumhash: album.albumhash } }"
                >
                    {{ album.title }}<span v-if="year" class="daily-album-year">{{ year }}</span>
                </RouterLink>

                <div class="daily-album-meta">
                    <RouterLink
                        v-if="primaryArtist"
                        class="daily-album-artist"
                        :to="{ name: Routes.artist, params: { hash: primaryArtist.artisthash } }"
                    >
                        {{ primaryArtist.name }}
                    </RouterLink>
                    <span v-if="metaSummary" class="daily-album-dot" aria-hidden="true">•</span>
                    <span v-if="metaSummary" class="daily-album-stats">{{ metaSummary }}</span>
                </div>
            </div>

            <div class="daily-album-actions">
                <button
                    class="daily-play-btn"
                    type="button"
                    @click="handlePlay"
                >
                    <PauseSvg v-if="isPlayingThisAlbum" />
                    <PlaySvg v-else />
                    <span>{{ isPlayingThisAlbum ? $t('FeedPanel.PauseAlbum') : $t('FeedPanel.PlayAlbum') }}</span>
                </button>

                <button
                    class="daily-icon-btn"
                    :class="{ favorited: isFav }"
                    type="button"
                    :aria-label="$t('BottomBar.Favorite')"
                    @click="toggleFav"
                >
                    <FavoriteSvg :class="{ 'icon-active': isFav }" />
                </button>

                <button
                    ref="optionsBtn"
                    class="daily-icon-btn daily-options-btn"
                    type="button"
                    :aria-label="$t('AlbumView.Options')"
                    @click="openOptions"
                >
                    <OptionsSvg />
                </button>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import FavoriteSvg from '@/assets/icons/figma/favorite.svg'
import OptionsSvg from '@/assets/icons/figma/options.svg'
import PauseSvg from '@/assets/icons/figma/pause.svg'
import PlaySvg from '@/assets/icons/figma/play.svg'
import { paths } from '@/config'
import { favType } from '@/enums'
import { showAlbumContextMenu } from '@/helpers/contextMenuHandler'
import favoriteHandler from '@/helpers/favoriteHandler'
import { useT } from '@/i18n'
import { Album } from '@/interfaces'
import { getAlbumTracks } from '@/requests/album'
import { Routes } from '@/router'
import useQueue from '@/stores/queue'
import useTracklist from '@/stores/queue/tracklist'
import formatSeconds from '@/utils/useFormatSeconds'

const props = defineProps<{ album: Album }>()

const { t } = useT()
const queue = useQueue()
const tracklist = useTracklist()
const optionsBtn = ref<HTMLElement | null>(null)
const isFav = ref(!!props.album.is_favorite)

watch(
    () => props.album.is_favorite,
    val => {
        isFav.value = !!val
    }
)

const coverSrc = computed(() => paths.images.thumb.large + props.album.image)

const primaryArtist = computed(() => props.album.albumartists?.[0] ?? null)

const year = computed(() => {
    if (!props.album.date) return ''
    const y = Number(props.album.date)
    if (y > 9999) return String(new Date(y * 1000).getFullYear())
    return String(props.album.date)
})

const metaSummary = computed(() => {
    const parts: string[] = []
    const count = props.album.trackcount || (props.album as Album & { count?: number }).count
    if (count) parts.push(t('FeedPanel.AlbumTracksCount', { n: count }, count))
    if (props.album.duration) parts.push(formatSeconds(props.album.duration, true))
    return parts.join(' • ')
})

const isPlayingThisAlbum = computed(
    () => queue.playing && queue.currenttrack?.albumhash === props.album.albumhash
)

async function handlePlay() {
    if (queue.currenttrack?.albumhash === props.album.albumhash) {
        queue.playPause()
        return
    }
    const tracks = await getAlbumTracks(props.album.albumhash)
    if (!tracks.length) return
    tracklist.setFromAlbum(props.album.title, props.album.albumhash, tracks)
    queue.play(0)
}

function toggleFav() {
    favoriteHandler(
        isFav.value,
        favType.album,
        props.album.albumhash,
        () => {
            isFav.value = true
        },
        () => {
            isFav.value = false
        }
    )
}

function openOptions(e: MouseEvent) {
    showAlbumContextMenu(e, props.album)
}
</script>

<style lang="scss">
.daily-album {
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 16px 20px;
    border-radius: var(--layout-panel-radius);
    border: var(--layout-panel-border);
    background: var(--color-dynamic-bg);
    min-width: 0;
    flex-shrink: 0;

    @include allPhones {
        padding: 14px;
        gap: 14px;
    }
}

.daily-album-cover {
    position: relative;
    flex-shrink: 0;
    width: 156px;
    aspect-ratio: var(--feedpanel-album-ratio);
    display: block;
    @include card-lift;

    @include allPhones {
        width: 108px;
    }

    .daily-album-plate {
        position: absolute;
        top: var(--feedpanel-album-plate-top);
        left: var(--feedpanel-album-plate-inset);
        right: var(--feedpanel-album-plate-inset);
        bottom: 8px;
        border-radius: var(--feedpanel-album-radius);
        background-color: var(--feedpanel-album-plate-bg);
    }

    img {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        aspect-ratio: 1;
        object-fit: cover;
        border-radius: var(--feedpanel-album-radius);
        display: block;
    }
}

.daily-album-body {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    min-width: 0;
    flex: 1;
}

.daily-album-eyebrow {
    @include text('paragraph-12px');
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-neutral-300);
}

.daily-album-heading {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
    max-width: 100%;
}

.daily-album-title {
    @include text('section-title-28px');
    color: var(--color-neutral-white);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;

    @include allPhones {
        @include text('panel-title-20px');
    }
}

.daily-album-year {
    @include text('panel-title-20px');
    font-weight: 500;
    color: var(--color-neutral-300);
    margin-left: 10px;
}

.daily-album-meta {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    @include text('paragraph-14px');
    color: var(--color-neutral-300);
}

.daily-album-artist {
    color: var(--color-neutral-100);
    font-weight: 700;

    &:hover {
        text-decoration: underline;
    }
}

.daily-album-actions {
    display: flex;
    align-items: center;
    gap: 10px;
}

.daily-play-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 0 16px 0 12px;
    border-radius: 400px;
    background-color: var(--color-neutral-white);
    color: var(--color-background);
    @include text('action-button-14px');

    svg {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
    }

    &:hover {
        background-color: var(--color-neutral-100);
    }
}

.daily-icon-btn {
    width: 34px;
    height: 34px;
    padding: 0;
    border-radius: 400px;
    background-color: transparent;
    color: var(--color-neutral-100);
    display: grid;
    place-items: center;

    svg {
        width: 20px;
        height: 20px;
    }

    &.favorited {
        color: var(--color-error-300);
    }

    &:hover {
        background-color: var(--hover-bg);
    }
}
</style>
