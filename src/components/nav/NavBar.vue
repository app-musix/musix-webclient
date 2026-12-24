<template>
    <!-- The top bar of the phone (up to 600px): menu on left, SearchInput mathematically centered, car icon & avatar on right.
         Above 600px MainTopBar inside #acontent holds the centered SearchInput and the car mode trigger. -->
    <div class="topnav" :class="{ 'has-car-mode': supportsCarMode }">
        <div class="sidenav_toggle" @click="toggleSidenav">
            <MenuSvg />
        </div>
        <NavSidenav :class="{ active: sidenavActive }" @close="toggleSidenav" />
        <div class="dimmer noSelect" :class="{ active: sidenavActive }" @click="toggleSidenav"></div>
        <SearchInput class="topnav-search" />
        <div class="right">
            <button
                v-if="supportsCarMode"
                type="button"
                class="car-mode-trigger-mobile"
                :title="$t('CarMode.Enter')"
                :aria-label="$t('CarMode.Enter')"
                @click="UIStore.toggleCarMode()"
            >
                <CarSvg />
            </button>
            <AvatarWithDropdown />
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import CarSvg from '@/assets/icons/figma/car.svg'
import MenuSvg from '@/assets/icons/figma/menu.svg'
import useInterface from '@/stores/interface'
import { supportsCarMode } from '@/utils/appShell'
import SearchInput from './SearchInput.vue'
import NavSidenav from './NavSidenav.vue'
import AvatarWithDropdown from './AvatarWithDropdown.vue'

const UIStore = useInterface()
const sidenavActive = ref(false)

function toggleSidenav() {
    sidenavActive.value = !sidenavActive.value
}
</script>

<style lang="scss">
.topnav {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    font-size: 14px;

    .sidenav_toggle {
        position: absolute;
        left: 8px;
        top: 50%;
        transform: translateY(-50%);
    }

    // Reserve symmetric space on both sides so SearchInput stays mathematically centered without colliding
    .topnav-search {
        width: min(99%, calc(100% - (2 * 48px)));
        min-width: 0;
        flex-shrink: 0;

        input {
            min-width: 0;
        }
    }

    &.has-car-mode {
        justify-content: flex-start;
        gap: 8px;

        .sidenav_toggle,
        .right {
            position: static;
            transform: none;
            flex-shrink: 0;
        }

        .topnav-search {
            flex: 1 1 auto;
            width: auto;
        }
    }

    .right {
        position: absolute;
        right: 8px;
        top: 50%;
        transform: translateY(-50%);
        display: flex;
        justify-content: flex-end;
        gap: 4px;
        align-items: center;
    }

    .car-mode-trigger-mobile {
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
    }

    @include allPhones {
        display: flex;
    }
}
</style>
