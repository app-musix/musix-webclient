import axios from 'axios'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import type { QueueGroup, QueueItem, Track } from '@/interfaces'
import events from '@/stores/events'
import { audioSource, usePlayer } from '@/stores/player'
import useQueue from '@/stores/queue'
import useTracklist from '@/stores/queue/tracklist'
import useSettings from '@/stores/settings'
import { connectionId, getDeviceIdentity, rotateDeviceIdentity, saveDeviceName } from '@/utils/deviceIdentity'
import type { DeviceIdentity } from '@/utils/deviceIdentity'

export interface Device extends DeviceIdentity {
    last_seen: number
    connected_at: number
}

export interface Playback {
    trackhashes: string[]
    current_index: number
    current_track?: Track | null
    source_label: string
    playing: boolean
    position: number
    position_updated_at: number
    volume: number
    muted: boolean
    repeat: number
    repeat_indices: number[]
    groups: Record<string, QueueGroup>
    track_groups: (string | null)[]
    repeat_groups: string[]
    revision: number
}

interface Snapshot {
    devices: Device[]
    active_device_id: string | null
    playback_state: Playback | null
    server_time: number
    handoff_id: string | null
    tracks?: Track[]
    play?: boolean
}

type Command = 'play_pause' | 'play' | 'pause' | 'next' | 'prev' | 'seek' | 'set_volume' |
    'set_repeat' | 'shuffle' | 'play_tracks' | 'play_next' | 'add_to_queue' |
    'queue_play_index' | 'queue_remove_index' | 'queue_toggle_repeat' | 'queue_clear' | 'queue_move' |
    'queue_group_repeat' | 'queue_group_shuffle' | 'queue_group_remove' | 'queue_group_move'

const repeatModes = ['none', 'all', 'one'] as const
const http = axios.create({ withCredentials: true })

export const useConnectStore = defineStore('connect', () => {
    const me = ref(getDeviceIdentity())
    const devices = ref<Device[]>([])
    const activeDeviceId = ref<string | null>(null)
    const remoteState = ref<Playback | null>(null)
    const autoplayBlocked = ref(false)
    const connection = ref<'connected' | 'reconnecting' | 'disconnected'>('disconnected')
    const receivedAt = ref(0)
    const now = ref(Date.now() / 1000)
    const mirroringRemote = ref(false)
    const ready = ref(false)
    const handoffPending = ref<string | null>(null)
    let applying = false
    let started = false
    let publishTimer: ReturnType<typeof setTimeout> | undefined
    let mirroredHashes = ''
    let lastRevision = -1
    let pendingMirror = 0
    let pendingSelection: Track[] | null = null
    let publishing = false
    let publishAgain = false
    let playingBeforeHandoff = false

    const activeDeviceOnline = computed(() => devices.value.some(d => d.device_id === activeDeviceId.value))
    const isRemoteMode = computed(() => Boolean(activeDeviceId.value &&
        activeDeviceId.value !== me.value.device_id && activeDeviceOnline.value))
    const activeName = computed(() => devices.value.find(d => d.device_id === activeDeviceId.value)?.name || '')
    const remotePosition = computed(() => {
        const s = remoteState.value
        if (!s) return 0
        return Math.max(0, s.position + (s.playing ? now.value - receivedAt.value : 0))
    })

    function local(action: () => void) {
        const before = applying
        applying = true
        try { action() } finally { applying = before }
    }

    function snapshot(): Omit<Playback, 'revision' | 'position_updated_at'> {
        const queue = useQueue()
        const list = useTracklist()
        const settings = useSettings()
        const from = list.from as { name?: string; artistname?: string; type?: string }
        const groups: Record<string, QueueGroup> = {}
        for (const track of list.tracklist) if (track.group) groups[track.group.id] = track.group
        return {
            trackhashes: list.tracklist.map(t => t.trackhash),
            current_index: queue.currentindex,
            source_label: from.name || from.artistname || '',
            playing: queue.playing,
            position: Number(queue.duration.current) || 0,
            volume: settings.volume, muted: settings.mute, repeat: repeatModes.indexOf(settings.repeat),
            repeat_indices: list.tracklist.flatMap((track, index) => track.repeat ? [index] : []),
            groups, track_groups: list.tracklist.map(track => track.group?.id || null), repeat_groups: [...list.repeatGroups],
        }
    }

    async function publish() {
        if (publishing) { publishAgain = true; return }
        publishing = true
        try {
            let retries = 1
            do {
                publishAgain = false
                if (!ready.value || applying || handoffPending.value || isRemoteMode.value || !useTracklist().tracklist.length) return
                const claim = useQueue().playing && activeDeviceId.value === null
                if (!claim && activeDeviceId.value !== me.value.device_id) return
                try {
                    const { data } = await http.post<Snapshot>('/connect/state', {
                        ...snapshot(), from_device_id: me.value.device_id, claim_active: claim,
                        expected_revision: remoteState.value?.revision ?? 0,
                    })
                    receive(data)
                } catch (error) {
                    if (axios.isAxiosError(error) && error.response?.status === 409 && retries-- > 0) {
                        try {
                            receive((await http.get<Snapshot>('/connect/state')).data)
                            publishAgain = true
                        } catch { /* Offline. */ }
                    }
                }
            } while (publishAgain)
        } finally {
            publishing = false
        }
    }

    function schedulePublish() {
        if (!started || applying || isRemoteMode.value) return
        clearTimeout(publishTimer)
        publishTimer = setTimeout(publish, 150)
    }

    async function command(action: Command, payload: Record<string, unknown> = {}) {
        if (!ready.value || !activeDeviceId.value) return
        try {
            await http.post('/connect/command', { from_device_id: me.value.device_id, action, payload })
        } catch { /* A disconnected target is reflected by the next presence update. */ }
    }

    function stageSelection(tracks: Track[]) {
        pendingSelection = tracks
    }

    function takeSelection() {
        const selection = pendingSelection
        pendingSelection = null
        return selection
    }

    function orderedTracks(hashes: string[], tracks: Track[]): Track[] {
        const byHash = new Map(tracks.map(t => [t.trackhash, t]))
        return hashes.map(h => byHash.get(h)).filter((t): t is Track => !!t)
    }

    function queueMetadata(tracks: Track[], state: Playback): QueueItem[] {
        const repeats = new Set(state.repeat_indices || [])
        return tracks.map((track, index) => ({ ...track,
            repeat: repeats.has(index), group: state.groups?.[state.track_groups?.[index] || ''],
        }))
    }

    function mirror(state: Playback, tracks?: Track[]) {
        const queue = useQueue()
        const list = useTracklist()
        const settings = useSettings()
        local(() => {
            if (!mirroringRemote.value) {
                audioSource.pausePlayingSource()
                audioSource.standbySource.pause()
                usePlayer().clearNextAudio()
            }
            mirroringRemote.value = true
            if (tracks) {
                list.tracklist = queueMetadata(orderedTracks(state.trackhashes, tracks), state)
                list.from = { name: state.source_label } as typeof list.from
            } else if (state.current_track && !list.tracklist.length) {
                list.tracklist = [state.current_track]
            } else if (list.tracklist.length === state.trackhashes.length) {
                list.tracklist = queueMetadata(list.tracklist, state)
            }
            list.repeatGroups = [...(state.repeat_groups || [])]
            queue.currentindex = state.current_index
            queue.playing = state.playing
            queue.duration.full = state.current_track?.duration || list.tracklist[queue.currentindex]?.duration || 0
            queue.duration.current = remotePosition.value
            settings.volume = state.volume
            settings.mute = state.muted
            settings.repeat = repeatModes[state.repeat] || 'none'
        })
    }

    function receive(data: Snapshot) {
        const state = data.playback_state
        if (state && state.revision < lastRevision) return
        devices.value = data.devices || []
        activeDeviceId.value = data.active_device_id
        if (activeDeviceId.value !== me.value.device_id) handoffPending.value = null
        if (state) lastRevision = state.revision
        remoteState.value = state
        receivedAt.value = now.value = Date.now() / 1000
        ready.value = true
        if (handoffPending.value && data.handoff_id !== handoffPending.value) {
            const resume = !data.handoff_id && activeDeviceId.value === me.value.device_id && playingBeforeHandoff
            handoffPending.value = null
            if (resume) {
                local(() => useQueue().playPause())
                schedulePublish()
            }
        }
        if (!isRemoteMode.value || !state) {
            if (mirroringRemote.value) {
                local(() => { useQueue().playing = false })
                mirroringRemote.value = false
                mirroredHashes = ''
            }
            return
        }
        const hashes = JSON.stringify(state.trackhashes)
        if (JSON.stringify(useTracklist().tracklist.map(t => t.trackhash)) !== hashes) mirroredHashes = ''
        mirror(state, data.tracks)
        if (data.tracks) mirroredHashes = hashes
        if (hashes !== mirroredHashes) {
            const request = ++pendingMirror
            http.get<Snapshot>('/connect/state', { params: { hydrate: 1 } }).then(({ data: hydrated }) => {
                if (request !== pendingMirror || !isRemoteMode.value || !remoteState.value ||
                    JSON.stringify(remoteState.value.trackhashes) !== hashes) return
                mirroredHashes = hashes
                mirror(remoteState.value, hydrated.tracks || [])
            }).catch(() => {})
        }
    }

    async function transfer(target: string, play = true) {
        try {
            const state = isRemoteMode.value && remoteState.value
                ? { ...remoteState.value, position: remotePosition.value } : snapshot()
            const { data } = await http.post<Snapshot>('/connect/transfer', {
                target_device_id: target, play, snapshot: state,
            })
            receive(data)
        } catch { /* The device may have disconnected before selection. */ }
    }

    function applyTransfer(data: Snapshot) {
        const state = data.playback_state
        if (!state || state.revision < lastRevision || data.active_device_id !== me.value.device_id) return
        lastRevision = state.revision
        receive(data)
        const queue = useQueue()
        const list = useTracklist()
        const settings = useSettings()
        local(() => {
            activeDeviceId.value = me.value.device_id
            mirroringRemote.value = false
            autoplayBlocked.value = false
            list.tracklist = queueMetadata(orderedTracks(state.trackhashes, data.tracks || []), state)
            list.repeatGroups = [...(state.repeat_groups || [])]
            list.from = { name: state.source_label } as typeof list.from
            queue.currentindex = Math.min(state.current_index, Math.max(0, list.tracklist.length - 1))
            settings.setVolume(state.volume)
            settings.mute = state.muted
            settings.initializeVolume()
            settings.repeat = repeatModes[state.repeat] || 'none'
            if (data.play && list.tracklist.length) {
                queue.play(queue.currentindex)
                const position = state.position
                audioSource.playingSource.addEventListener('loadedmetadata', () => {
                    if (position > 0) queue.seek(position)
                }, { once: true })
            } else {
                audioSource.pausePlayingSource()
                queue.playing = false
            }
        })
        schedulePublish()
    }

    function applyCommand({ action, payload }: { action: Command; payload: any }) {
        if (activeDeviceId.value !== me.value.device_id || handoffPending.value) return
        const q = useQueue()
        const list = useTracklist()
        const settings = useSettings()
        local(() => {
            switch (action) {
                case 'play_pause': q.playPause(); break
                case 'play': if (!q.playing) q.playPause(); break
                case 'pause': if (q.playing) q.playPause(); break
                case 'next': q.playNext(); break
                case 'prev': q.playPrev(); break
                case 'seek': q.seek(Number(payload.position) || 0); break
                case 'set_volume':
                    if (typeof payload.volume === 'number') settings.setVolume(payload.volume)
                    if (typeof payload.muted === 'boolean' && settings.mute !== payload.muted) settings.toggleMute()
                    break
                case 'set_repeat':
                    settings.repeat = repeatModes[Number(payload.repeat)] || 'none'; break
                case 'shuffle': q.shuffleQueue(); break
                case 'play_tracks':
                    list.setNewList(orderedTracks(payload.trackhashes || [], payload.tracks || []))
                    q.play(Number(payload.index) || 0); break
                case 'play_next': list.insertAfterCurrent(payload.tracks || []); break
                case 'add_to_queue': list.addTracks(payload.tracks || []); break
                case 'queue_play_index': q.play(Number(payload.index) || 0); break
                case 'queue_remove_index': list.removeByIndex(Number(payload.index)); break
                case 'queue_toggle_repeat': list.toggleTrackRepeat(Number(payload.index)); break
                case 'queue_move': list.moveTrack(payload.from_index, payload.to_index); break
                case 'queue_group_repeat': list.toggleGroupRepeat(payload.id); break
                case 'queue_group_shuffle': list.shuffleGroup(payload.id); break
                case 'queue_group_remove': list.removeGroup(payload.id); break
                case 'queue_group_move': list.moveGroup(payload.id, payload.slot); break
                case 'queue_clear': q.clearQueueKeepingCurrent(); break
            }
        })
        schedulePublish()
    }

    function start() {
        if (started) return
        started = true
        events.onStatus(status => {
            connection.value = status
            if (status !== 'connected') ready.value = false
            if (status !== 'connected' && activeDeviceId.value === me.value.device_id && useQueue().playing) {
                local(() => {
                    audioSource.pausePlayingSource()
                    audioSource.standbySource.pause()
                    usePlayer().clearNextAudio()
                    useQueue().playing = false
                })
            }
        })
        events.subscribe('connect:init', data => {
            lastRevision = -1
            receive(data)
            if (!handoffPending.value && activeDeviceId.value === me.value.device_id) schedulePublish()
        })
        events.subscribe('connect:state', receive)
        events.subscribe('connect:devices', (list: Device[]) => { devices.value = list })
        events.subscribe('connect:transfer', applyTransfer)
        events.subscribe('connect:command', applyCommand)
        events.subscribe('connect:collision', () => {
            ready.value = false
            me.value = rotateDeviceIdentity()
            events.reconnect({ ...me.value, connection_id: connectionId })
        })
        events.subscribe('connect:pause_local', (data: { revision?: number; handoff_id?: string; ack_token?: string }) => {
            if (typeof data.revision === 'number') {
                if (data.revision < lastRevision) return
                lastRevision = data.revision
            }
            if (data.handoff_id && data.ack_token) {
                if (activeDeviceId.value !== me.value.device_id) return
                handoffPending.value = data.handoff_id
                playingBeforeHandoff = useQueue().playing
            }
            const handoffSnapshot = data.handoff_id ? {
                ...snapshot(), position: Number(audioSource.playingSource.currentTime) || 0,
            } : null
            clearTimeout(publishTimer)
            local(() => {
                audioSource.pausePlayingSource()
                audioSource.standbySource.pause()
                usePlayer().clearNextAudio()
                useQueue().playing = false
            })
            if (data.handoff_id && data.ack_token) {
                void http.post<Snapshot>('/connect/pause_ack', {
                    from_device_id: me.value.device_id, handoff_id: data.handoff_id, ack_token: data.ack_token, snapshot: handoffSnapshot,
                }).then(({ data: snapshot }) => receive(snapshot)).catch(() => { /* The handoff will time out. */ })
            }
        })
        events.subscribe('connect:handoff_cancel', (data: { handoff_id: string }) => {
            if (handoffPending.value !== data.handoff_id) return
            handoffPending.value = null
            if (playingBeforeHandoff && activeDeviceId.value === me.value.device_id) useQueue().playPause()
            schedulePublish()
        })
        const q = useQueue()
        const list = useTracklist()
        const settings = useSettings()
        watch(() => [q.currentindex, q.playing, list.tracklist.map(t => `${t.trackhash}:${t.repeat ? 1 : 0}:${t.group?.id || ''}`).join(','),
            list.repeatGroups.join(','),
            settings.volume, settings.mute, settings.repeat], schedulePublish, { flush: 'sync' })
        setInterval(() => {
            now.value = Date.now() / 1000
            if (isRemoteMode.value && remoteState.value) {
                local(() => { q.duration.current = Math.min(q.duration.full || Infinity, remotePosition.value) })
            }
        }, 250)
        setInterval(publish, 15000)
        events.reconnect({ ...me.value, connection_id: connectionId })
    }

    function rename(name: string) {
        if (!name.trim()) return
        saveDeviceName(name)
        me.value = getDeviceIdentity()
        ready.value = false
        events.reconnect({ ...me.value, connection_id: connectionId })
    }

    function markAutoplayBlocked() {
        autoplayBlocked.value = true
        local(() => { useQueue().playing = false })
        schedulePublish()
    }

    function resumeAfterBlock() {
        autoplayBlocked.value = false
        useQueue().play(useQueue().currentindex)
        void audioSource.playingSource.play().catch(() => markAutoplayBlocked())
    }

    return { me, devices, activeDeviceId, remoteState, autoplayBlocked, connection, isRemoteMode,
        activeName, remotePosition, mirroringRemote, ready, handoffPending, start, rename, transfer, command,
        stageSelection, takeSelection, schedulePublish, markAutoplayBlocked, resumeAfterBlock }
})
