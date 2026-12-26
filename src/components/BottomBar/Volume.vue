<template>
    <div
        ref="rootEl"
        class="volume-control"
        :class="{ 'is-open': isTouchOpen, 'is-dragging': isDragging, 'is-dismissed': isDismissed }"
        @mouseenter="isDismissed = false"
        @focusin="onFocusIn"
        @focusout="onFocusOut"
        @keydown.esc="closePopover"
        @wheel.prevent="handleMouseWheel"
    >
        <div
            class="volume-popover"
            role="presentation"
            @pointerdown.stop
        >
            <div
                ref="sliderEl"
                class="volume-slider"
                :class="{ 'is-muted': settings.mute }"
                role="slider"
                tabindex="0"
                aria-orientation="vertical"
                aria-valuemin="0"
                aria-valuemax="100"
                :aria-valuenow="volume_percent"
                :aria-valuetext="`${volume_percent}%`"
                :aria-label="$t('BottomBar.VolumeLabel', { percent: volume_percent })"
                :title="`${volume_percent}%`"
                @pointerdown="onSliderPointerDown"
                @pointermove="onSliderPointerMove"
                @pointerup="onSliderPointerUp"
                @pointercancel="onSliderPointerUp"
                @keydown="onSliderKeydown"
            >
                <div class="volume-track">
                    <div class="volume-fill" :style="{ height: `${volume_percent}%` }"></div>
                    <div class="volume-thumb" :style="{ bottom: `${volume_percent}%` }"></div>
                </div>
            </div>
        </div>

        <button
            class="speaker-icon"
            type="button"
            :title="`${volume_percent}%`"
            :aria-label="$t('BottomBar.VolumeLabel', { percent: volume_percent })"
            :aria-expanded="isTouchOpen || undefined"
            @pointerdown="onButtonPointerDown"
            @click="onButtonClick"
        >
            <VolumeMuteSvg v-if="settings.mute || settings.volume == 0.0" />
            <VolumeMidSvg v-else-if="settings.volume > 0.75" />
            <VolumeLowSvg v-else />
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'

import VolumeMidSvg from '@/assets/icons/figma/speaker-max.svg'
import VolumeLowSvg from '@/assets/icons/figma/speaker-min.svg'
import VolumeMuteSvg from '@/assets/icons/figma/speaker-mute.svg'
import useSettingsStore from '@/stores/settings'
import { clamp } from '@/utils/audio/volume'

const settings = useSettingsStore()

const rootEl = ref<HTMLElement | null>(null)
const sliderEl = ref<HTMLElement | null>(null)
const isTouchOpen = ref(false)
const isDragging = ref(false)
const isDismissed = ref(false)

let lastPointerType = 'mouse'

// a slider position, not an amplitude — the taper is applied in `settings.volume_gain`
const volume_percent = computed(() => Math.round(settings.volume * 100))

// how much of the slider a single wheel notch covers
const WHEEL_STEP = 0.02

// wheel deltas per notch, by `WheelEvent.deltaMode` (pixels, lines, pages)
const DELTA_PER_NOTCH = [100, 3, 1]

// wheel movement too small to be worth a step yet, carried into the next event
let wheel_remainder = 0

function updateVolumeFromPointer(clientY: number) {
    const el = sliderEl.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.height <= 0) return
    const ratio = clamp((rect.bottom - clientY) / rect.height, 0, 1)
    settings.setVolume(Math.round(ratio * 100) / 100)
}

function onSliderPointerDown(event: PointerEvent) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    isDismissed.value = false
    isDragging.value = true
    const el = sliderEl.value
    if (el) {
        try {
            el.setPointerCapture(event.pointerId)
        } catch {
            // ignore if pointer capture is unavailable
        }
        el.focus({ preventScroll: true })
    }
    updateVolumeFromPointer(event.clientY)
}

function onSliderPointerMove(event: PointerEvent) {
    if (!isDragging.value) return
    event.preventDefault()
    updateVolumeFromPointer(event.clientY)
}

function onSliderPointerUp(event: PointerEvent) {
    if (!isDragging.value) return
    isDragging.value = false
    const el = sliderEl.value
    if (el?.hasPointerCapture?.(event.pointerId)) {
        try {
            el.releasePointerCapture(event.pointerId)
        } catch {
            // ignore if already released
        }
    }
}

function onSliderKeydown(event: KeyboardEvent) {
    let delta = 0
    if (event.key === 'ArrowUp' || event.key === 'ArrowRight') delta = 0.02
    else if (event.key === 'ArrowDown' || event.key === 'ArrowLeft') delta = -0.02
    else if (event.key === 'PageUp') delta = 0.1
    else if (event.key === 'PageDown') delta = -0.1
    else if (event.key === 'Home') {
        event.preventDefault()
        settings.setVolume(0)
        return
    } else if (event.key === 'End') {
        event.preventDefault()
        settings.setVolume(1)
        return
    } else {
        return
    }
    event.preventDefault()
    settings.setVolume(Math.round((settings.volume + delta) * 100) / 100)
}

function onButtonPointerDown(event: PointerEvent) {
    lastPointerType = event.pointerType || 'mouse'
    isDismissed.value = false
}

function onButtonClick() {
    if (lastPointerType === 'touch' && !isTouchOpen.value) {
        isTouchOpen.value = true
        return
    }
    settings.toggleMute()
}

function onFocusIn() {
    isDismissed.value = false
}

function onFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null
    if (!rootEl.value || (next && rootEl.value.contains(next))) return
    isDismissed.value = false
    isTouchOpen.value = false
}

function closePopover() {
    isTouchOpen.value = false
    isDismissed.value = true
}

function onDocumentPointerDown(event: PointerEvent) {
    if (!isTouchOpen.value || !rootEl.value) return
    if (!rootEl.value.contains(event.target as Node)) {
        isTouchOpen.value = false
    }
}

const handleMouseWheel = (event: WheelEvent) => {
    // deltaY is device- and browser-dependent, so normalise it to notches and cap it
    const notches = clamp(event.deltaY / (DELTA_PER_NOTCH[event.deltaMode] ?? 100), -3, 3)
    wheel_remainder -= notches * WHEEL_STEP

    // move in whole steps, carrying the rest over so tiny trackpad deltas still count
    const change = Math.trunc(wheel_remainder * 100) / 100
    if (change === 0) return

    wheel_remainder -= change
    settings.setVolume(Math.round((settings.volume + change) * 100) / 100)
}

onMounted(() => {
    document.addEventListener('pointerdown', onDocumentPointerDown)
})

onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', onDocumentPointerDown)
})
</script>

<style lang="scss">
.volume-control {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    button.speaker-icon {
        display: grid;
        place-items: center;
        width: var(--playerbar-control-size);
        height: var(--playerbar-control-size);
        padding: 0;
        border: none;
        border-radius: 400px;
        background: transparent;
        color: var(--color-neutral-white);
        transition: background-color 0.2s ease-out;
        -webkit-tap-highlight-color: transparent;

        &:hover {
            background-color: var(--hover-bg);
        }

        &:focus-visible {
            outline: 2px solid var(--color-primary-300);
            outline-offset: -2px;
        }

        @include press;

        svg {
            display: block;
            width: var(--playerbar-icon-size);
            height: var(--playerbar-icon-size);
            flex-shrink: 0;
        }
    }

    .volume-popover {
        position: absolute;
        bottom: calc(100% + 8px);
        left: 50%;
        z-index: 1200;
        padding: 12px 8px;
        border-radius: var(--layout-panel-radius);
        background: var(--color-neutral-900);
        border: var(--layout-panel-border);
        box-shadow: var(--menu-shadow);
        opacity: 0;
        pointer-events: none;
        transform: translateX(-50%) translateY(4px);
        transition: opacity 140ms ease-out, transform 140ms ease-out;

        // Invisible bridge below the popover so moving upward from the speaker button keeps :hover alive
        &::after {
            content: '';
            position: absolute;
            left: 0;
            right: 0;
            top: 100%;
            height: 10px;
        }
    }

    &:hover .volume-popover,
    &:not(.is-dismissed):focus-within .volume-popover,
    &.is-open .volume-popover,
    &.is-dragging .volume-popover {
        opacity: 1;
        pointer-events: auto;
        transform: translateX(-50%) translateY(0);
    }

    .volume-slider {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 100px;
        cursor: pointer;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        outline: none;

        &:focus-visible .volume-thumb {
            box-shadow: 0 0 0 2px var(--color-primary-300);
        }

        &.is-muted {
            .volume-fill,
            .volume-thumb {
                opacity: 0.45;
            }
        }
    }

    .volume-track {
        position: relative;
        width: 4px;
        height: 100%;
        border-radius: 400px;
        background: var(--color-neutral-700);
    }

    .volume-fill {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        border-radius: 400px;
        background: var(--color-neutral-white);
        pointer-events: none;
    }

    .volume-thumb {
        position: absolute;
        left: 50%;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: var(--color-neutral-white);
        transform: translate(-50%, 50%);
        pointer-events: none;
        transition: transform 100ms ease-out;
    }

    &.is-dragging .volume-thumb {
        transform: translate(-50%, 50%) scale(1.15);
    }
}
</style>
