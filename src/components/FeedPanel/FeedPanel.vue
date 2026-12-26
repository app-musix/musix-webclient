<template>
    <div class="feedpanel">
        <h1 class="feed-title">{{ title }}</h1>

        <DailyAlbumCard v-if="feed.dailyAlbum" :album="feed.dailyAlbum" />

        <FeedRow
            v-if="feed.recentlyPlayed.length"
            :title="$t('FeedPanel.RecentlyPlayed')"
            type="track"
            :items="feed.recentlyPlayed"
        />
        <FeedRow
            v-if="feed.topArtists.length"
            :title="$t('FeedPanel.MostPlayedArtists')"
            type="artist"
            :items="feed.topArtists"
        />
        <FeedRow
            v-if="feed.topAlbums.length"
            :title="$t('FeedPanel.MostPlayedAlbums')"
            type="album"
            :items="feed.topAlbums"
        />
        <FeedRow
            v-if="feed.recentlyAdded.length"
            :title="$t('FeedPanel.RecentlyAdded')"
            type="album"
            :items="feed.recentlyAdded"
        />
    </div>
</template>

<script setup lang="ts">
import { onMounted, watch } from 'vue'

import useFeed from '@/stores/feedpanel'
import useTracker from '@/stores/tracker'

import DailyAlbumCard from './DailyAlbumCard.vue'
import FeedRow from './FeedRow.vue'

defineProps<{ title: string }>()

const feed = useFeed()

onMounted(() => feed.fetchAll())

const tracker = useTracker()

watch(
    () => tracker.lastLogged,
    logged => {
        if (logged) feed.fetchAll()
    }
)
</script>

<style lang="scss">
.feedpanel {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: var(--feedpanel-block-gap);
    height: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-gutter: stable;
    background: radial-gradient(circle at 1px 1px, var(--feedpanel-dot-color) 1.3px, transparent 1.6px) 0 0 / var(--feedpanel-dot-gap)
        var(--feedpanel-dot-gap);
    padding: var(--feedpanel-padding-top) calc(var(--feedpanel-padding-right) - var(--feedpanel-scrollbar-width))
        var(--feedpanel-padding-bottom) var(--feedpanel-padding-left);

    .feed-title {
        @include text('screen-title-48px');
        flex-shrink: 0;
        margin: 0;
        color: var(--feedpanel-title-color);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        @include allPhones {
            @include text('section-title-28px');
            white-space: normal;
        }
    }

    .feed-row {
        flex-shrink: 0;
    }
}
</style>
