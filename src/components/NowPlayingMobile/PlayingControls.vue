<template>
    <div class="playing-controls">
        <!-- 1. timeline: the bar, and under it the time that went by and the length of the song -->
        <div class="pc-timeline">
            <Progress :aria-label="$t('NowPlayingMobile.Timeline')" />
            <div class="pc-times">
                <span class="pc-time">{{ formatSeconds(queue.duration.current || 0) }}</span>
                <span class="pc-time">{{ formatSeconds(queue.duration.full) }}</span>
            </div>
        </div>

        <!-- 2. main controls + 3. actions (stacked on mobile, single row on desktop) -->
        <div class="pc-row">
            <div class="pc-main">
                <button class="pc-round shuffle" :title="$t('BottomBar.Shuffle')" :aria-label="$t('BottomBar.Shuffle')" @click.prevent="queue.shuffleQueue">
                    <ShuffleSvg />
                </button>
                <button class="pc-round" :title="$t('BottomBar.Previous')" :aria-label="$t('BottomBar.Previous')" @click.prevent="queue.playPrev">
                    <PrevSvg />
                </button>
                <button
                    class="pc-play"
                    :class="{ 'is-play': !queue.playing }"
                    :aria-label="queue.playing ? $t('BottomBar.Pause') : $t('BottomBar.Play')"
                    @click.prevent="queue.playPause"
                >
                    <Spinner v-if="buffering && queue.playing" />
                    <PauseSvg v-else-if="queue.playing" class="pausesvg" />
                    <PlaySvg v-else />
                </button>
                <!-- last track and nothing repeats: Next does nothing (disabled, 40%, no feedback) -->
                <button
                    class="pc-round"
                    :title="$t('BottomBar.Next')"
                    :aria-label="$t('BottomBar.Next')"
                    :disabled="!queue.hasNext"
                    :aria-disabled="!queue.hasNext"
                    @click.prevent="queue.playNext"
                >
                    <NextSvg />
                </button>
                <button
                    class="pc-round repeat"
                    :class="{ 'repeat-disabled': settings.repeat == 'none' }"
                    :title="repeatTitle"
                    :aria-label="repeatTitle"
                    @click.prevent="settings.toggleRepeatMode"
                >
                    <RepeatOneSvg v-if="settings.repeat == 'one'" />
                    <RepeatAllSvg v-else />
                </button>
            </div>

            <div class="pc-actions">
                <Volume />
                <div class="pc-options">
                    <button
                        v-for="item in tabs"
                        :key="item.tab"
                        class="pc-round pc-tab"
                        :class="{ active: tab === item.tab }"
                        :title="item.label"
                        :aria-label="item.label"
                        :aria-pressed="tab === item.tab"
                        @click="$emit('tab', item.tab)"
                    >
                        <component :is="item.icon" :class="item.tab" />
                    </button>
                    <ConnectPopover />
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import ConnectPopover from '@/components/PlayerBar/ConnectPopover.vue'

import { useT } from '@/i18n'
import { formatSeconds } from '@/utils'

import { buffering } from '@/stores/player'
import useQueue from '@/stores/queue'
import useSettings from '@/stores/settings'

import LyricsSvg from '@/assets/icons/figma/lyrics.svg'
import NextSvg from '@/assets/icons/figma/play-next.svg'
import PauseSvg from '@/assets/icons/figma/pause.svg'
import PlaySvg from '@/assets/icons/figma/play.svg'
import PrevSvg from '@/assets/icons/figma/play-previous.svg'
import QueueSvg from '@/assets/icons/figma/queue.svg'
import RepeatOneSvg from '@/assets/icons/figma/repeat-one.svg'
import RepeatAllSvg from '@/assets/icons/figma/repeat.svg'
import ShuffleSvg from '@/assets/icons/figma/shuffle.svg'
import Progress from '@/components/LeftSidebar/NP/Progress.vue'
import Volume from '@/components/BottomBar/Volume.vue'
import Spinner from '@/components/shared/Spinner.vue'

// PlayingControls of the Figma (node 12540:4287): the same on every tab of NowPlaying. The timeline, the five main
// controls and a row with the volume, the two tabs (Lyrics and Queue: the open one has a round background and a second
// press closes it, back to the main screen) and the options of the song.
// Tokens --playingcontrols-*.
type Tab = 'home' | 'lyrics' | 'queue'

defineProps<{
    tab: Tab
}>()

defineEmits<{
    (e: 'tab', tab: Tab): void
}>()

const { t } = useT()
const queue = useQueue()
const settings = useSettings()

const tabs = computed(() => [
    { tab: 'lyrics' as Tab, icon: LyricsSvg, label: t('NowPlayingMobile.Tabs.Lyrics') },
    { tab: 'queue' as Tab, icon: QueueSvg, label: t('NowPlayingMobile.Tabs.Queue') },
])

const repeatTitle = computed(() => {
    return settings.repeat == 'all'
        ? t('BottomBar.RepeatOptions.All')
        : settings.repeat == 'one'
        ? t('BottomBar.RepeatOptions.One')
        : t('BottomBar.RepeatOptions.None')
})
</script>

<style lang="scss">
.playing-controls {
    display: flex;
    flex-direction: column;
    flex-shrink: 0;
    gap: var(--playingcontrols-gap);
    padding-top: var(--playingcontrols-padding-top);
    width: 100%;

    button {
        flex-shrink: 0;
        padding: 0;
        border: none;
        background: transparent;
        color: var(--color-neutral-white);
        font-size: inherit !important;

        &:disabled {
            opacity: 0.4;
            pointer-events: none;
        }
    }

    // ---- 1. timeline ----
    .pc-timeline {
        display: flex;
        flex-direction: column;
        gap: var(--playingcontrols-timeline-gap);

        // the bar: 4 high, the filled part and the thumb as in the PlayerBar. Without hover on a phone the thumb is always there
        #progress {
            --progress-track: var(--playerbar-paused-track);
            --progress-fill: var(--playerbar-progress-fill);
            --progress-loaded: var(--playerbar-paused-loaded);
            display: block;
            width: 100%;
            height: var(--playingcontrols-bar-height);
            margin: 0;
            border-radius: 400px;
            touch-action: pan-x;

            &::-webkit-slider-thumb {
                width: var(--playingcontrols-thumb-size);
                height: var(--playingcontrols-thumb-size);
            }

            &::-moz-range-thumb {
                width: var(--playingcontrols-thumb-size);
                height: var(--playingcontrols-thumb-size);
            }
        }
    }

    .pc-times {
        display: flex;
        justify-content: space-between;
    }

    .pc-time {
        @include text('paragraph-12px');
        padding: var(--playerbar-time-padding);
        border-radius: var(--playerbar-time-radius);
        background-color: var(--playingcontrols-time-bg);
        color: var(--color-neutral-white);
        font-variant-numeric: tabular-nums;
    }

    .pc-row {
        display: flex;
        flex-direction: column;
        gap: var(--playingcontrols-gap);
        width: 100%;
    }

    // ---- 2. main controls ----
    .pc-main {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    // the circles of 34 with the icon of 20 (the tabs too)
    .pc-round {
        display: grid;
        place-items: center;
        width: var(--playingcontrols-button-size);
        height: var(--playingcontrols-button-size);
        border-radius: 400px;
        transition: background-color 0.2s ease-out;
        -webkit-tap-highlight-color: transparent;

        &:hover {
            background-color: var(--hover-bg);
        }

        @include press;

        svg {
            flex-shrink: 0;
            width: var(--playingcontrols-icon-size);
            height: var(--playingcontrols-icon-size);
        }

        &.shuffle:active svg,
        &.repeat:active svg {
            transform: scale(0.6);
        }

        &.repeat-disabled svg {
            opacity: 0.25;
        }
    }

    .pc-play {
        display: grid;
        place-items: center;
        width: var(--playingcontrols-play-size);
        height: var(--playingcontrols-play-size);
        border-radius: 400px;
        background-color: var(--playingcontrols-play-bg);
        color: var(--playerbar-paused-play-icon);
        transition: background-color 0.2s ease-out;
        -webkit-tap-highlight-color: transparent;

        @include press;

        // only the play has a padding on the left (the triangle looks more centered); the pause has none
        &.is-play {
            padding-left: var(--playingcontrols-play-pad-left);
        }

        svg {
            flex-shrink: 0;
            width: var(--playingcontrols-play-icon-size);
            height: var(--playingcontrols-play-icon-size);
        }

        &:active > svg.pausesvg {
            transform: scale(0.75);
        }
    }

    // ---- 3. actions ----
    .pc-actions {
        display: flex;
        align-items: center;
        justify-content: space-between;
        height: var(--playingcontrols-actions-height);
    }

    .pc-options {
        display: flex;
        align-items: center;
        gap: var(--playingcontrols-options-gap);
    }

    .pc-tab {
        &.active {
            background-color: var(--playingcontrols-tab-active-bg);
        }

        @include press;
    }

    @media (min-width: 601px) {
        .pc-row {
            display: grid;
            grid-template-columns: 1fr auto 1fr;
            align-items: center;
            width: 100%;
        }

        .pc-main {
            grid-column: 2;
            justify-content: center;
            gap: 8px;
        }

        .pc-actions {
            grid-column: 3;
            justify-self: end;
            justify-content: flex-end;
            height: auto;
            gap: var(--playingcontrols-options-gap);

            .volume-control button.speaker-icon,
            .pc-tab {
                width: 32px;
                height: 32px;

                svg {
                    width: 18px;
                    height: 18px;
                }
            }
        }
    }
}
</style>
