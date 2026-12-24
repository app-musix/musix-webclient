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

    // In native mobile apps (Android/iOS), the search bar fills the space alongside the car icon
    // with identical 8px gap on the left margin and between the search bar and the car icon.
    &.has-car-mode {
        justify-content: flex-start;
        gap: var(--sidepanel-padding);

        .main-topbar-search {
            flex: 1 1 auto;
            width: auto;
        }
    }

    .car-mode-trigger {
        flex-shrink: 0;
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
