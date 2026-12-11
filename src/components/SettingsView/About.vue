<template>
    <div class="aboutmusix">
        <div class="version">MUSIX v{{ settings.version }}</div>
        <div v-if="androidAppVersion" class="appversion">
            {{ $t('Settings.About.AndroidApp', { version: androidAppVersion }) }}
        </div>
        <!-- musix://settings abre os ajustes nativos do app (enderecos, VPN, Bluetooth). -->
        <a v-if="androidAppVersion" href="musix://settings" class="appsettings">
            {{ $t('Nav.AppSettings') }}
        </a>
        <span>{{ $t('Settings.About.Origin') }}</span>
    </div>
</template>

<script setup lang="ts">
import useSettings from '@/stores/settings'
import { androidAppVersion } from '@/utils/androidApp'

const settings = useSettings()
</script>

<style lang="scss">
.aboutmusix {
    padding: $small;

    .version {
        font-size: 1.5rem;
        font-weight: bold;
        margin-bottom: $small;
        border-bottom: solid 1px $separator;
        padding-bottom: 1rem;
    }

    .appsettings {
        display: inline-block;
        margin: 0 0 $small;
        padding: 0.75rem 1.25rem;
        border-radius: 0.5rem;
        background: $gray5;
        color: inherit;
        font-weight: 600;
    }
}
</style>
