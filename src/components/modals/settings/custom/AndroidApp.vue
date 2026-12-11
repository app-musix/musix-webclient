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
                <button type="submit">{{ $t('Settings.AndroidApp.Save') }}</button>
                <button type="button" :disabled="testing" @click="test">{{ $t('Settings.AndroidApp.Test') }}</button>
            </div>
            <div v-if="message" class="message" :class="{ error: isError }">{{ message }}</div>
            <div v-if="result" class="message">{{ result }}</div>
        </form>
        <div v-if="shell?.canUpdate" class="updates">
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
            v-if="shell?.canAutoConnect"
            :title="$t('Settings.AndroidApp.AutoConnect')"
            :desc="$t('Settings.AndroidApp.AutoConnectDesc')"
            :value="autoConnect"
            @input="toggleAutoConnect"
        />
        <div v-else class="message">{{ $t('Settings.AndroidApp.IosVpn') }}</div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import Input from '@/components/shared/Input.vue'
import { appShell, ProbeStatus, UpdateState } from '@/utils/appShell'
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
let updatePoll: ReturnType<typeof setInterval> | undefined

const update = ref<UpdateState>({ state: 'idle' })
const updateBusy = computed(() => ['checking', 'downloading'].includes(update.value.state))
const canInstall = computed(
    () => ['available', 'needs_permission', 'ready', 'error'].includes(update.value.state) && !!update.value.version
)
const updateText = computed(() => {
    const u = update.value
    const texts: Record<string, string> = {
        checking: t('Settings.AndroidApp.UpdateChecking'),
        latest: t('Settings.AndroidApp.UpdateLatest', { version: u.current }),
        available: t('Settings.AndroidApp.UpdateAvailable', { version: u.version }),
        downloading: t('Settings.AndroidApp.UpdateDownloading', { version: u.version, progress: u.progress ?? 0 }),
        ready: t('Settings.AndroidApp.UpdateReady'),
        needs_permission: t('Settings.AndroidApp.UpdateNeedsPermission'),
        error: t('Settings.AndroidApp.UpdateError', { message: u.message }),
    }
    return texts[u.state] ?? ''
})

function readUpdate() {
    const state = shell?.getUpdateState()
    if (state) update.value = state
}

function watchUpdate() {
    clearInterval(updatePoll)
    updatePoll = setInterval(() => {
        readUpdate()
        if (!updateBusy.value) clearInterval(updatePoll)
    }, 500)
}

function checkUpdate() {
    shell?.checkUpdate()
    update.value = { state: 'checking' }
    watchUpdate()
}

function installUpdate() {
    shell?.installUpdate()
    readUpdate()
    watchUpdate()
}

onMounted(async () => {
    if (!shell) return
    const saved = await shell.getSettings()
    local.value = saved.localUrl
    vpn.value = saved.vpnUrl
    autoConnect.value = saved.autoConnect ?? true
    if (shell.canUpdate) checkUpdate()
})

onBeforeUnmount(() => clearInterval(updatePoll))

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
    gap: 1.5rem;
    padding: 1rem 0;

    .message {
        font-size: 0.85rem;
        opacity: 0.7;

        &.error {
            color: $red;
            opacity: 1;
        }
    }

    .actions {
        display: flex;
        gap: $small;
    }

    .updates {
        display: grid;
        gap: $small;

        .label {
            font-weight: 600;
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
            margin-top: $small;
        }
    }
}
</style>
