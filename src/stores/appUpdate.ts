import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { appShell, readDevQueryParam, shellVersion, UpdateState } from '@/utils/appShell'

const SETTLED_STATES = new Set(['idle', 'latest', 'available', 'ready', 'needs_permission', 'error'])

function readMockUpdateVersion(): string | null {
    return readDevQueryParam('mockUpdate')
}

export default defineStore('appUpdate', () => {
    const updateState = ref<UpdateState>({ state: 'idle' })
    const appVersion = ref<string | null>(shellVersion)

    const hasUpdate = computed(
        () =>
            updateState.value.state === 'available' ||
            updateState.value.state === 'ready' ||
            updateState.value.state === 'needs_permission'
    )
    const availableVersion = computed(() => updateState.value.version || '')
    const isBusy = computed(
        () => updateState.value.state === 'checking' || updateState.value.state === 'downloading'
    )

    let initialized = false
    let listenerAttached = false
    let pollTimer: ReturnType<typeof setInterval> | undefined
    let mockTimer: ReturnType<typeof setInterval> | undefined

    function stopPolling() {
        if (pollTimer) {
            clearInterval(pollTimer)
            pollTimer = undefined
        }
    }

    function applyState(next: UpdateState | string | null | undefined) {
        if (!next) return
        try {
            const parsed = typeof next === 'string' ? (JSON.parse(next) as UpdateState) : next
            if (parsed && typeof parsed.state === 'string') {
                updateState.value = parsed
            }
        } catch {
            // ignore malformed bridge payloads
        }
    }

    function onUpdateStateEvent(event: Event) {
        const detail = (event as CustomEvent<UpdateState | string>).detail
        applyState(detail)
        if (updateState.value.state !== 'checking' && updateState.value.state !== 'downloading') {
            stopPolling()
        }
    }

    function startPolling(intervalMs: number, maxDurationMs = 30000) {
        stopPolling()
        const startedAt = Date.now()
        pollTimer = setInterval(() => {
            const shell = appShell()
            if (!shell) {
                stopPolling()
                return
            }
            applyState(shell.getUpdateState())
            const settled =
                updateState.value.state !== 'checking' && updateState.value.state !== 'downloading'
            if (settled || Date.now() - startedAt >= maxDurationMs) {
                stopPolling()
            }
        }, intervalMs)
    }

    async function init() {
        if (initialized) return
        initialized = true

        const mockVersion = readMockUpdateVersion()
        if (mockVersion) {
            updateState.value = {
                state: 'available',
                version: mockVersion,
                current: appVersion.value || 'dev',
            }
            return
        }

        if (typeof window !== 'undefined' && !listenerAttached) {
            window.addEventListener('musix:update-state', onUpdateStateEvent)
            listenerAttached = true
        }

        const shell = appShell()
        if (!shell) return

        try {
            const settings = await shell.getSettings()
            if (settings?.version) {
                appVersion.value = settings.version
            }
        } catch {
            // keep userAgent version fallback
        }

        applyState(shell.getUpdateState())

        if (shell.canUpdate && updateState.value.state === 'idle') {
            shell.checkUpdate()
            updateState.value = { state: 'checking' }
            startPolling(500, 30000)
        }
    }

    function checkForUpdates() {
        const mockVersion = readMockUpdateVersion()
        const shell = appShell()

        if (mockVersion && !shell) {
            updateState.value = { state: 'checking' }
            setTimeout(() => {
                updateState.value = {
                    state: 'available',
                    version: mockVersion,
                    current: appVersion.value || 'dev',
                }
            }, 600)
            return
        }

        if (!shell?.canUpdate) return
        shell.checkUpdate()
        updateState.value = { state: 'checking' }
        startPolling(400, 30000)
    }

    function installUpdate() {
        const mockVersion = readMockUpdateVersion()
        const shell = appShell()

        if (mockVersion && !shell) {
            if (mockTimer) clearInterval(mockTimer)
            let progress = 0
            updateState.value = { state: 'downloading', version: mockVersion, progress }
            mockTimer = setInterval(() => {
                progress = Math.min(100, progress + 25)
                if (progress >= 100) {
                    clearInterval(mockTimer!)
                    mockTimer = undefined
                    updateState.value = { state: 'ready', version: mockVersion, progress: 100 }
                } else {
                    updateState.value = { state: 'downloading', version: mockVersion, progress }
                }
            }, 350)
            return
        }

        if (!shell?.canUpdate) return
        shell.installUpdate()
        applyState(shell.getUpdateState())
        if (!SETTLED_STATES.has(updateState.value.state) || updateState.value.state === 'downloading') {
            startPolling(400, 30000)
        }
    }

    return {
        updateState,
        appVersion,
        hasUpdate,
        availableVersion,
        isBusy,
        init,
        checkForUpdates,
        installUpdate,
    }
})
