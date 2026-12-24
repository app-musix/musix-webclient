<template>
    <!-- Top bar inside the main panel (above 600px): SearchInput mathematically centered at 99%
         (shrinking symmetrically only when needed to clear the Car Mode icon on Android/iOS). -->
    <header class="main-topbar" :class="{ 'has-car-mode': supportsCarMode }">
        <SearchInput class="main-topbar-search" />
        <button
            v-if="supportsCarMode"
            type="button"
            class="car-mode-trigger"
            :title="$t('CarMode.Enter')"
            :aria-label="$t('CarMode.Enter')"
            @click="UIStore.toggleCarMode()"
        >
            <CarSvg />
        </button>
    </header>
</template>

<script setup lang="ts">
import CarSvg from '@/assets/icons/figma/car.svg'
import SearchInput from '@/components/nav/SearchInput.vue'
import useInterface from '@/stores/interface'
import { supportsCarMode } from '@/utils/appShell'

const UIStore = useInterface()
</script>

<style lang="scss">
.main-topbar {
    // Same outer padding & icon button box as SidePanel (--sidepanel-padding / --sidepanel-item-height / --sidepanel-item-padding)
    --topbar-side-reserve: calc(var(--sidepanel-item-height) + var(--sidepanel-padding));

    position: relative;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 100%;
    padding: var(--sidepanel-padding) var(--sidepanel-padding) calc(var(--sidepanel-padding) + 20px);

    .main-topbar-search {
        width: 99%;
        min-width: 0;
        flex-shrink: 0;
    }

    &.has-car-mode .main-topbar-search {
        // 99% when each side fits the car icon; shrinks symmetrically on narrower widths to stay perfectly centered
        width: min(99%, calc(100% - (2 * var(--topbar-side-reserve))));
    }

    .car-mode-trigger {
        position: absolute;
        right: var(--sidepanel-padding);
        top: calc(var(--sidepanel-padding) + (var(--sidepanel-item-height) / 2));
        transform: translateY(-50%);
        box-sizing: border-box;
        display: flex;
        align-items: center;
        justify-content: center;
        width: var(--sidepanel-item-height);
        height: var(--sidepanel-item-height);
        padding: var(--sidepanel-item-padding);
        border: none;
        border-radius: var(--sidepanel-item-radius);
        background: transparent;
        color: var(--sidepanel-nav-color);
        cursor: pointer;
        transition: background-color 0.2s ease-out, color 0.2s ease-out;

        // Exact SidePanel icon slot convention: 24px SVG with -2px margin so the glyph fills the 20px slot
        svg {
            flex-shrink: 0;
            width: var(--sidepanel-icon-size);
            height: var(--sidepanel-icon-size);
            margin: calc((var(--sidepanel-icon-slot) - var(--sidepanel-icon-size)) / 2);
        }

        &:hover {
            background-color: var(--hover-bg);
        }

        &:active {
            background-color: var(--press-bg);
        }

        &:focus-visible {
            outline: solid 2px var(--color-neutral-100);
            outline-offset: -2px;
        }
    }
}
</style>
