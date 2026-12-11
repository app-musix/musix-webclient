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
        <div v-if="canUpdate" class="updates">
            <div class="label">{{ $t('Settings.AndroidApp.UpdateTitle') }}</div>
            <div class="message">{{ updateText }}</div>
            <div class="actions">
                <button type="button" :disabled="updateBusy" @click="checkUpdate">
                    {{ $t('Settings.AndroidApp.UpdateCheck') }}
                </button>
                <button v-if="canInstall" type="button" :disabled="updateBusy" @click="installUpdate">
                    {{ $t('Settings.AndroidApp.UpdateInstall', { version: update.version }) }}
                </button>
            </div>
        </div>
        <ToggleSetting
            :title="$t('Settings.AndroidApp.AutoConnect')"
            :desc="$t('Settings.AndroidApp.AutoConnectDesc')"
            :value="autoConnect"
            @input="toggleAutoConnect"
        />
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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
let updatePoll: ReturnType<typeof setInterval> | undefined

const canUpdate = !!androidAppBridge()?.getUpdateState
const update = ref<{ state: string; version?: string; current?: string; progress?: number; message?: string }>({
    state: 'idle',
})
const updateBusy = computed(() => ['checking', 'downloading'].includes(update.value.state))
const canInstall = computed(() =>
    ['available', 'needs_permission', 'ready', 'error'].includes(update.value.state) && !!update.value.version
)
const updateText = computed(() => {
    const u = update.value
    const keys: Record<string, string> = {
        checking: t('Settings.AndroidApp.UpdateChecking'),
        latest: t('Settings.AndroidApp.UpdateLatest', { version: u.current }),
        available: t('Settings.AndroidApp.UpdateAvailable', { version: u.version }),
        downloading: t('Settings.AndroidApp.UpdateDownloading', { version: u.version, progress: u.progress ?? 0 }),
        ready: t('Settings.AndroidApp.UpdateReady'),
        needs_permission: t('Settings.AndroidApp.UpdateNeedsPermission'),
        error: t('Settings.AndroidApp.UpdateError', { message: u.message }),
    }
    return keys[u.state] ?? ''
})

function readUpdate() {
    const raw = androidAppBridge()?.getUpdateState?.()
    if (raw) update.value = JSON.parse(raw)
}

function watchUpdate() {
    clearInterval(updatePoll)
    updatePoll = setInterval(() => {
        readUpdate()
        if (!updateBusy.value) clearInterval(updatePoll)
    }, 500)
}

function checkUpdate() {
    androidAppBridge()?.checkUpdate?.()
    update.value = { state: 'checking' }
    watchUpdate()
}

function installUpdate() {
    androidAppBridge()?.installUpdate?.()
    readUpdate()
    watchUpdate()
}

onMounted(() => {
    const bridge = androidAppBridge()
    if (!bridge) return
    const saved = JSON.parse(bridge.getSettings())
    local.value = saved.localUrl
    vpn.value = saved.vpnUrl
    autoConnect.value = saved.autoConnect
    if (canUpdate) checkUpdate()
})

onBeforeUnmount(() => {
    clearInterval(poll)
    clearInterval(updatePoll)
})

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

    .updates {
        display: grid;
        gap: $small;

        .label {
            font-weight: 600;
        }

        .message {
            font-size: 0.85rem;
            opacity: 0.7;
        }

        .actions {
            display: flex;
            gap: $small;
        }
    }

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
