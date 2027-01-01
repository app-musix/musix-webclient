<template>
    <div ref="root" class="connect-control" @keydown.esc.stop.prevent="close(true)">
        <button v-if="connect.autoplayBlocked" class="unlock" type="button" @click="connect.resumeAfterBlock()">
            {{ $t('Connect.EnableAudio') }}
        </button>
        <div v-if="connect.isRemoteMode" class="connect-remote">
            <span class="connect-caption">{{ $t('Connect.PlayingOn', { name: connect.activeName }) }}</span>
            <button class="connect-here" type="button" @click="connect.transfer(connect.me.device_id)">
                {{ $t('Connect.PlayHere') }}
            </button>
        </div>
        <button
            ref="trigger" type="button" class="connect-trigger" :class="{ active: connect.isRemoteMode }"
            :aria-label="$t('Connect.Devices')" :aria-expanded="open" :aria-controls="panelId"
            :title="$t('Connect.Devices')" @click="toggle">
            <DevicesIcon aria-hidden="true" />
            <span v-if="connect.isRemoteMode" class="connect-dot" aria-hidden="true" />
        </button>
        <section v-if="open" :id="panelId" class="connect-panel" role="dialog" :aria-label="$t('Connect.Devices')">
            <h2>{{ $t('Connect.Devices') }}</h2>
            <p v-if="connect.connection !== 'connected'" role="status">{{ $t('Connect.Reconnecting') }}</p>
            <ul>
                <li v-for="device in connect.devices" :key="device.device_id">
                    <div class="device-row">
                        <PlayingIcon v-if="device.device_id === connect.activeDeviceId" class="playing-icon" aria-hidden="true" />
                        <span class="device-name">
                            {{ device.name }}
                            <small v-if="device.device_id === connect.me.device_id">{{ $t('Connect.ThisDevice') }}</small>
                        </span>
                        <button
                            v-if="device.device_id === connect.me.device_id" type="button" class="device-action"
                            :aria-label="$t('Connect.Rename')" @click="editName">
                            <EditIcon aria-hidden="true" />
                        </button>
                        <button
                            v-if="device.device_id !== connect.activeDeviceId" type="button" class="device-action"
                            :aria-label="$t('Connect.TransferTo', { name: device.name })"
                            @click="selectDevice(device.device_id)">
                            <span>{{ $t('Connect.Play') }}</span>
                        </button>
                    </div>
                </li>
            </ul>
            <form v-if="editing" class="rename-form" @submit.prevent="saveName">
                <label :for="panelId + '-name'">{{ $t('Connect.DeviceName') }}</label>
                <input :id="panelId + '-name'" ref="nameInput" v-model="name" maxlength="80" required />
                <button class="device-action" type="submit" :aria-label="$t('Connect.Save')">
                    <CheckIcon aria-hidden="true" />
                </button>
            </form>
        </section>
    </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import DevicesIcon from '@/assets/icons/figma/devices.svg'
import EditIcon from '@/assets/icons/figma/edit.svg'
import CheckIcon from '@/assets/icons/figma/check.svg'
import PlayingIcon from '@/assets/icons/figma/playing.svg'
import { useConnectStore } from '@/stores/connect'

const connect = useConnectStore()
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const nameInput = ref<HTMLInputElement | null>(null)
const open = ref(false)
const editing = ref(false)
const name = ref('')
const panelId = 'connect-panel-' + Math.random().toString(36).slice(2)

function close(focus = false) {
    open.value = false
    editing.value = false
    if (focus) nextTick(() => trigger.value?.focus())
}
function toggle() {
    if (open.value) close(true)
    else {
        open.value = true
        nextTick(() => root.value?.querySelector<HTMLElement>('.connect-panel button')?.focus())
    }
}
function editName() {
    editing.value = true
    name.value = connect.me.name
    nextTick(() => { nameInput.value?.focus(); nameInput.value?.select() })
}
function saveName() {
    if (!name.value.trim()) return
    connect.rename(name.value)
    editing.value = false
}
function selectDevice(id: string) {
    void connect.transfer(id)
    close(true)
}
function outside(event: PointerEvent) {
    if (open.value && !root.value?.contains(event.target as Node)) close()
}
onMounted(() => document.addEventListener('pointerdown', outside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))
</script>

<style scoped lang="scss">
.connect-control { position: relative; display: flex; align-items: center; gap: 6px; }
.connect-trigger, .device-action, .connect-here, .unlock {
    border: 0;
    color: inherit;
    background: transparent;
    cursor: pointer;
    &:hover { background: var(--hover-bg); }
    &:focus-visible { outline: 2px solid var(--color-neutral-white); outline-offset: 2px; }
    @include press;
}
.connect-trigger {
    width: var(--playerbar-control-size);
    height: var(--playerbar-control-size);
    display: grid;
    place-items: center;
    border-radius: 50%;
    position: relative;
    svg { width: var(--playerbar-icon-size); height: var(--playerbar-icon-size); }
    &.active { color: var(--nowplaying-playing-color); }
}
.connect-dot {
    position: absolute;
    right: 2px;
    bottom: 2px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--nowplaying-playing-color);
}
.connect-remote { display: flex; align-items: center; gap: 6px; color: var(--nowplaying-playing-color); }
.connect-caption { @include text('paragraph-12px'); }
.connect-here, .unlock {
    color: var(--color-background);
    background: var(--color-neutral-white);
    border-radius: var(--menu-radius);
    padding: 5px 8px;
    &:hover { background: var(--color-neutral-100); }
}
.connect-panel {
    position: absolute;
    z-index: 30;
    bottom: calc(100% + 10px);
    right: 0;
    width: min(300px, 85vw);
    padding: 16px;
    color: var(--color-neutral-white);
    background: var(--color-neutral-900);
    border: var(--layout-panel-border);
    border-radius: var(--menu-radius);
    box-shadow: var(--menu-shadow);
    h2 { @include text('paragraph-16px'); margin: 0 0 10px; }
    ul { list-style: none; padding: 0; margin: 0; }
}
.device-row, .rename-form { display: flex; align-items: center; gap: 8px; }
.device-row { min-height: 40px; }
.device-name { flex: 1; overflow-wrap: anywhere; small { display: block; opacity: .75; } }
.device-action { border-radius: var(--menu-radius); padding: 6px; display: grid; place-items: center; }
.device-action svg, .playing-icon { width: 18px; height: 18px; }
.playing-icon { color: var(--nowplaying-playing-color); }
.rename-form { margin-top: 12px; flex-wrap: wrap; input { min-width: 0; flex: 1; } }
</style>
