<template>
    <div class="aboutmusix">
        <div class="version">MUSIX v{{ settings.version }}</div>
        <div v-if="shellVersion" class="appversion">
            {{ $t(shellPlatform === 'ios' ? 'Settings.About.IosApp' : 'Settings.About.AndroidApp', { version: shellVersion }) }}
        </div>
        <span>{{ $t('Settings.About.Origin') }}</span>
    </div>
</template>

<script setup lang="ts">
import useSettings from '@/stores/settings'
import { shellPlatform, shellVersion } from '@/utils/appShell'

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
}
</style>
