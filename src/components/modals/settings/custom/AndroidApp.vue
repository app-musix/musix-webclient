<template>
    <div class="androidappsettings">
        <form class="fields" @submit.prevent="save">
            <label for="app-local">{{ $t('Settings.AndroidApp.HomeAddress') }}</label>
            <Input
                input-id="app-local"
                :text="local"
                :placeholder="$t('Settings.AndroidApp.Placeholder')"
                @input="value => ((local = value), (message = ''))"
            />
            <label for="app-vpn">{{ $t('Settings.AndroidApp.VpnAddress') }}</label>
            <Input
                input-id="app-vpn"
                :text="vpn"
                :placeholder="$t('Settings.AndroidApp.Placeholder')"
                @input="value => ((vpn = value), (message = ''))"
            />
            <div class="actions">
                <button type="submit" class="save-btn">{{ $t('Settings.AndroidApp.Save') }}</button>
                <button type="button" class="test-btn" :disabled="testing" @click="test">{{ $t('Settings.AndroidApp.Test') }}</button>
            </div>
            <div v-if="message" class="message" :class="{ error: isError }">{{ message }}</div>
            <div v-if="result" class="message">{{ result }}</div>
        </form>
        <ToggleSetting
            v-if="shell?.canAutoConnect || shellPlatform === 'android'"
            :title="$t('Settings.AndroidApp.AutoConnect')"
            :desc="$t('Settings.AndroidApp.AutoConnectDesc')"
            :value="autoConnect"
            @input="toggleAutoConnect"
        />
        <div v-else class="message">{{ $t('Settings.AndroidApp.IosVpn') }}</div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import Input from '@/components/shared/Input.vue'
import { appShell, ProbeStatus, shellPlatform } from '@/utils/appShell'
import ToggleSetting from './ToggleSetting.vue'

const { t } = useI18n()

const shell = appShell()
const local = ref('')
const vpn = ref('')
const autoConnect = ref(true)
const message = ref('')
const isError = ref(false)
const result = ref('')
const testing = ref(false)

onMounted(async () => {
    if (!shell) return
    const saved = await shell.getSettings()
    local.value = saved.localUrl
    vpn.value = saved.vpnUrl
    autoConnect.value = saved.autoConnect ?? true
})

const errors: Record<string, string> = {
    local_required: 'Settings.AndroidApp.RequiredHome',
    invalid_local: 'Settings.AndroidApp.InvalidHome',
    invalid_vpn: 'Settings.AndroidApp.InvalidVpn',
}

async function persist(): Promise<boolean> {
    if (!shell) return false
    const reply = await shell.saveSettings({
        localUrl: local.value,
        vpnUrl: vpn.value,
        ...(shell.canAutoConnect ? { autoConnect: autoConnect.value } : {}),
    })
    isError.value = !reply.ok
    message.value = reply.ok
        ? t('Settings.AndroidApp.Saved')
        : t(errors[reply.error ?? ''] ?? 'Settings.AndroidApp.InvalidHome')
    return reply.ok
}

async function save() {
    result.value = ''
    await persist()
}

async function toggleAutoConnect(value: boolean) {
    autoConnect.value = value
    await persist()
}

const label = (status: ProbeStatus) =>
    t(status === 'ok' ? 'Settings.AndroidApp.Ok' : status === 'down' ? 'Settings.AndroidApp.Down' : 'Settings.AndroidApp.NotSet')

async function test() {
    if (!shell || !(await persist())) return
    testing.value = true
    result.value = t('Settings.AndroidApp.Testing')
    const status = await shell.test()
    result.value = `${t('Settings.AndroidApp.HomeAddress')}: ${label(status.local)} · ${t('Settings.AndroidApp.VpnAddress')}: ${label(status.vpn)}`
    testing.value = false
}
</script>

<style lang="scss">
.androidappsettings {
    display: grid;
    gap: 1.25rem;
    padding: 0.25rem 0 0;

    .message {
        font-size: 0.85rem;
        color: var(--color-neutral-300);

        &.error {
            color: var(--color-error-300);
        }
    }

    .actions {
        display: flex;
        gap: $small;
    }

    .save-btn {
        background-color: var(--color-neutral-white);
        color: var(--color-background);
        font-weight: 700;

        &:hover:not(:disabled) {
            background-color: var(--color-neutral-100);
        }
    }

    .test-btn {
        background-color: var(--color-neutral-700);
        color: var(--color-neutral-white);
        font-weight: 600;

        &:hover:not(:disabled) {
            background-color: var(--hover-bg);
        }
    }

    .fields {
        display: grid;
        gap: $small;

        label {
            font-weight: 600;
            margin-top: $small;
            color: var(--color-neutral-100);
        }

        .actions {
            margin-top: $small;
        }
    }
}
</style>
