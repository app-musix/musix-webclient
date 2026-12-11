<template>
    <div class="androidappsettings">
        <form class="fields" @submit.prevent="save">
            <label for="android-local">{{ $t('Settings.AndroidApp.HomeAddress') }}</label>
            <Input
                input-id="android-local"
                :text="local"
                :placeholder="$t('Settings.AndroidApp.Placeholder')"
                @input="value => ((local = value), (message = ''))"
            />
            <label for="android-vpn">{{ $t('Settings.AndroidApp.VpnAddress') }}</label>
            <Input
                input-id="android-vpn"
                :text="vpn"
                :placeholder="$t('Settings.AndroidApp.Placeholder')"
                @input="value => ((vpn = value), (message = ''))"
            />
            <div class="actions">
                <button type="submit">{{ $t('Settings.AndroidApp.Save') }}</button>
                <button type="button" :disabled="testing" @click="test">{{ $t('Settings.AndroidApp.Test') }}</button>
            </div>
            <div v-if="message" class="message" :class="{ error: isError }">{{ message }}</div>
            <div v-if="result" class="message">{{ result }}</div>
        </form>
        <ToggleSetting
            :title="$t('Settings.AndroidApp.AutoConnect')"
            :desc="$t('Settings.AndroidApp.AutoConnectDesc')"
            :value="autoConnect"
            @input="toggleAutoConnect"
        />
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import Input from '@/components/shared/Input.vue'
import { androidAppBridge } from '@/utils/androidApp'
import ToggleSetting from './ToggleSetting.vue'

const { t } = useI18n()

const local = ref('')
const vpn = ref('')
const autoConnect = ref(true)
const message = ref('')
const isError = ref(false)
const result = ref('')
const testing = ref(false)
let poll: ReturnType<typeof setInterval> | undefined

onMounted(() => {
    const bridge = androidAppBridge()
    if (!bridge) return
    const saved = JSON.parse(bridge.getSettings())
    local.value = saved.localUrl
    vpn.value = saved.vpnUrl
    autoConnect.value = saved.autoConnect
})

onBeforeUnmount(() => clearInterval(poll))

const errors: Record<string, string> = {
    local_required: 'Settings.AndroidApp.RequiredHome',
    invalid_local: 'Settings.AndroidApp.InvalidHome',
    invalid_vpn: 'Settings.AndroidApp.InvalidVpn',
}

function persist(): boolean {
    const bridge = androidAppBridge()
    if (!bridge) return false
    const reply = JSON.parse(
        bridge.saveSettings(
            JSON.stringify({ localUrl: local.value, vpnUrl: vpn.value, autoConnect: autoConnect.value })
        )
    )
    isError.value = !reply.ok
    message.value = reply.ok ? t('Settings.AndroidApp.Saved') : t(errors[reply.error] ?? 'Settings.AndroidApp.InvalidHome')
    return reply.ok
}

function save() {
    result.value = ''
    persist()
}

function toggleAutoConnect(value: boolean) {
    autoConnect.value = value
    persist()
}

const label = (status: string) =>
    t(status === 'ok' ? 'Settings.AndroidApp.Ok' : status === 'down' ? 'Settings.AndroidApp.Down' : 'Settings.AndroidApp.NotSet')

function test() {
    const bridge = androidAppBridge()
    if (!bridge || !persist()) return
    testing.value = true
    result.value = t('Settings.AndroidApp.Testing')
    bridge.startTest()
    clearInterval(poll)
    poll = setInterval(() => {
        const raw = bridge.getTestResult()
        if (!raw) return
        clearInterval(poll)
        const status = JSON.parse(raw)
        result.value = `${t('Settings.AndroidApp.HomeAddress')}: ${label(status.local)} · ${t('Settings.AndroidApp.VpnAddress')}: ${label(status.vpn)}`
        testing.value = false
    }, 400)
}
</script>

<style lang="scss">
.androidappsettings {
    display: grid;
    gap: 1.5rem;
    padding: 1rem 0;

    .fields {
        display: grid;
        gap: $small;

        label {
            font-weight: 600;
            margin-top: $small;
        }

        .actions {
            display: flex;
            gap: $small;
            margin-top: $small;
        }

        .message {
            font-size: 0.85rem;
            opacity: 0.7;

            &.error {
                color: $red;
                opacity: 1;
            }
        }
    }
}
</style>
