<template>
    <div class="aboutmusix">
        <div class="version-block">
            <div class="version">MUSIX v{{ settings.version }}</div>
            <div v-if="appVersionLabel" class="appversion">
                {{ appVersionLabel }}
            </div>
        </div>

        <div v-if="canUpdatePlatform" class="update-section">
            <div v-if="updateStatusText" class="update-status" :class="{ error: isUpdateError }">
                {{ updateStatusText }}
            </div>
            <div class="update-actions">
                <button
                    type="button"
                    class="check-updates-btn"
                    :disabled="appUpdate.isBusy"
                    @click="appUpdate.checkForUpdates()"
                >
                    {{ $t('Settings.About.CheckUpdates') }}
                </button>
                <button
                    v-if="appUpdate.hasUpdate"
                    type="button"
                    class="install-update-btn btn-active"
                    :disabled="appUpdate.isBusy"
                    @click="appUpdate.installUpdate()"
                >
                    {{ $t('Settings.About.InstallUpdate') }}
                </button>
            </div>
        </div>

        <div v-else-if="shellPlatform === 'ios'" class="ios-sidestore-note">
            {{ $t('Settings.About.IosSideStoreNote') }}
        </div>

        <div v-if="isMobileShell" class="shell-settings-card">
            <div class="shell-settings-header">
                <AndroidSvg v-if="shellPlatform === 'android'" class="shell-icon" />
                <PhoneSvg v-else class="shell-icon" />
                <span class="shell-title">
                    {{
                        $t(
                            shellPlatform === 'android'
                                ? 'Settings.About.AndroidSectionTitle'
                                : 'Settings.About.IosSectionTitle'
                        )
                    }}
                </span>
            </div>
            <AndroidApp />
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'

import AndroidSvg from '@/assets/icons/figma/android.svg'
import PhoneSvg from '@/assets/icons/phone.svg'
import AndroidApp from '@/components/modals/settings/custom/AndroidApp.vue'
import { useT } from '@/i18n'
import useAppUpdate from '@/stores/appUpdate'
import useSettings from '@/stores/settings'
import { shellPlatform, shellVersion } from '@/utils/appShell'

const { t } = useT()
const settings = useSettings()
const appUpdate = useAppUpdate()

const isMobileShell = computed(() => shellPlatform === 'android' || shellPlatform === 'ios')
const canUpdatePlatform = computed(() => shellPlatform === 'android' || shellPlatform === 'desktop')

const displayShellVersion = computed(() => appUpdate.appVersion || shellVersion || '')

const appVersionLabel = computed(() => {
    if (!shellPlatform || !displayShellVersion.value) return ''
    if (shellPlatform === 'android') {
        return t('Settings.About.AppVersionAndroid', { version: displayShellVersion.value })
    }
    if (shellPlatform === 'ios') {
        return t('Settings.About.AppVersionIos', { version: displayShellVersion.value })
    }
    return t('Settings.About.AppVersionDesktop', { version: displayShellVersion.value })
})

const isUpdateError = computed(() => appUpdate.updateState.state === 'error')

const updateStatusText = computed(() => {
    const u = appUpdate.updateState
    switch (u.state) {
        case 'checking':
            return t('Settings.About.CheckingUpdates')
        case 'latest':
            return t('Settings.About.UpToDate')
        case 'available':
            return t('Settings.About.UpdateAvailable', { version: u.version })
        case 'downloading':
            return t('Settings.About.DownloadingUpdate', { progress: u.progress ?? 0 })
        case 'ready':
            return t('Settings.About.UpdateReady', { version: u.version })
        case 'needs_permission':
            return t('Settings.AndroidApp.UpdateNeedsPermission')
        case 'error':
            return t('Settings.About.UpdateError')
        default:
            return ''
    }
})

onMounted(() => {
    appUpdate.init()
})
</script>

<style lang="scss">
.aboutmusix {
    padding: $small;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
    width: 100%;

    .version-block {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        border-bottom: var(--layout-panel-border);
        padding-bottom: 1rem;
    }

    .version {
        font-size: 1.5rem;
        font-weight: bold;
        color: var(--color-neutral-white);
    }

    .appversion {
        font-size: 14px;
        font-weight: 400;
        color: var(--color-neutral-300);
    }

    .update-section {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }

    .update-status {
        font-size: 14px;
        color: var(--color-neutral-300);

        &.error {
            color: var(--color-error-300);
        }
    }

    .update-actions {
        display: flex;
        flex-wrap: wrap;
        gap: $small;
    }

    .check-updates-btn {
        background-color: var(--color-neutral-700);
        color: var(--color-neutral-white);
        font-weight: 600;

        &:hover:not(:disabled) {
            background-color: var(--hover-bg);
        }
    }

    .install-update-btn {
        background-color: var(--color-neutral-white);
        color: var(--color-background);
        font-weight: 700;

        &:hover:not(:disabled) {
            background-color: var(--color-neutral-100);
        }
    }

    .ios-sidestore-note {
        font-size: 13px;
        color: var(--color-neutral-300);
    }

    .shell-settings-card {
        border: var(--layout-panel-border);
        border-radius: 8px;
        padding: 16px;
        background: var(--color-neutral-900);
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }

    .shell-settings-header {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        color: var(--color-neutral-white);
        font-weight: 700;
        font-size: 15px;

        .shell-icon {
            width: 20px;
            height: 20px;
            flex-shrink: 0;
        }
    }
}
</style>
