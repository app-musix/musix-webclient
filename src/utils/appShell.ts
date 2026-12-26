/**
 * Apps nativos do MUSIX (Android, iPhone e Desktop). Cada casca acrescenta "MusixAndroid/<versao>",
 * "MusixIOS/<versao>" ou "MusixDesktop/<versao>" ao user agent e expoe uma ponte para os ajustes
 * do aparelho (enderecos e conexao, guardados so nele) e/ou atualizacoes.
 *
 * Android: `window.MusixAndroid`, sincrona (JavascriptInterface).
 * iPhone: `window.webkit.messageHandlers.musix.postMessage({ method, arg })`, que devolve uma promessa.
 * Desktop: `window.MusixDesktop`, ponte assincrona/sincrona de versao e atualizacao.
 */
export type ShellPlatform = 'android' | 'ios' | 'desktop'

const androidMatch = /MusixAndroid\/([\w.+-]+)/.exec(navigator.userAgent)
const iosMatch = /MusixIOS\/([\w.+-]+)/.exec(navigator.userAgent)
const desktopMatch = /MusixDesktop\/([\w.+-]+)/.exec(navigator.userAgent)
const hasDesktopBridge =
    typeof window !== 'undefined' && Boolean((window as unknown as { MusixDesktop?: unknown }).MusixDesktop)
const INITIAL_SEARCH = typeof window !== 'undefined' ? window.location.search : ''
const INITIAL_HASH = typeof window !== 'undefined' ? window.location.hash : ''

/** Dev-only query reader that survives Vue Router hash-history URL normalization. */
export function readDevQueryParam(key: string): string | null {
    if (!import.meta.env.DEV || typeof window === 'undefined') return null
    for (const search of [window.location.search, INITIAL_SEARCH]) {
        const val = new URLSearchParams(search).get(key)
        if (val) return val
    }
    for (const hash of [window.location.hash, INITIAL_HASH]) {
        const q = hash.split('?')[1]
        if (q) {
            const val = new URLSearchParams(q).get(key)
            if (val) return val
        }
    }
    return null
}

const devShell = readDevQueryParam('shell')

export const shellPlatform: ShellPlatform | null = androidMatch
    ? 'android'
    : iosMatch
    ? 'ios'
    : desktopMatch || hasDesktopBridge
    ? 'desktop'
    : devShell === 'android' || devShell === 'ios' || devShell === 'desktop'
    ? devShell
    : null
export const shellVersion: string | null =
    (androidMatch ?? iosMatch ?? desktopMatch)?.[1] ?? (shellPlatform ? 'dev' : null)
/** Car Mode exists only on mobile native shells (Android and iOS), never on desktop or web. */
export const supportsCarMode: boolean = shellPlatform === 'android' || shellPlatform === 'ios'

export interface ShellSettings {
    version: string
    localUrl: string
    vpnUrl: string
    autoConnect?: boolean
}

export interface SaveReply {
    ok: boolean
    error?: string
}

export type ProbeStatus = 'ok' | 'down' | 'unset'

export interface TestReply {
    local: ProbeStatus
    vpn: ProbeStatus
}

export interface UpdateState {
    state: string
    version?: string
    current?: string
    progress?: number
    message?: string
}

export interface AppShell {
    platform: ShellPlatform
    /** O app liga a VPN e o Bluetooth sozinho (so o Android permite). */
    canAutoConnect: boolean
    /** O app se atualiza pela aba (no iPhone quem atualiza e o SideStore). */
    canUpdate: boolean
    getSettings(): Promise<ShellSettings>
    saveSettings(settings: { localUrl: string; vpnUrl: string; autoConnect?: boolean }): Promise<SaveReply>
    test(): Promise<TestReply>
    checkUpdate(): void
    installUpdate(): void
    getUpdateState(): UpdateState | null
}

interface AndroidBridge {
    getSettings(): string
    saveSettings(json: string): string
    startTest(): void
    getTestResult(): string
    checkUpdate?(): void
    installUpdate?(): void
    getUpdateState?(): string
}

interface IosHandler {
    postMessage(message: { method: string; arg?: string }): Promise<string>
}

export interface DesktopBridge {
    getSettings(): Promise<Partial<ShellSettings>>
    checkUpdate(): void
    installUpdate(): void
    getUpdateState(): UpdateState | string | null
}

function androidShell(bridge: AndroidBridge): AppShell {
    return {
        platform: 'android',
        canAutoConnect: true,
        canUpdate: !!bridge.getUpdateState,
        getSettings: async () => JSON.parse(bridge.getSettings()),
        saveSettings: async settings => JSON.parse(bridge.saveSettings(JSON.stringify(settings))),
        test: () =>
            new Promise(resolve => {
                bridge.startTest()
                const poll = setInterval(() => {
                    const raw = bridge.getTestResult()
                    if (!raw) return
                    clearInterval(poll)
                    resolve(JSON.parse(raw))
                }, 400)
            }),
        checkUpdate: () => bridge.checkUpdate?.(),
        installUpdate: () => bridge.installUpdate?.(),
        getUpdateState: () => {
            const raw = bridge.getUpdateState?.()
            return raw ? JSON.parse(raw) : null
        },
    }
}

function iosShell(handler: IosHandler): AppShell {
    const call = async <T>(method: string, arg?: unknown): Promise<T> =>
        JSON.parse(await handler.postMessage({ method, arg: arg === undefined ? undefined : JSON.stringify(arg) }))
    return {
        platform: 'ios',
        canAutoConnect: false,
        canUpdate: false,
        getSettings: () => call('getSettings'),
        saveSettings: settings => call('saveSettings', settings),
        test: () => call('test'),
        checkUpdate: () => undefined,
        installUpdate: () => undefined,
        getUpdateState: () => null,
    }
}

function desktopShell(bridge: DesktopBridge): AppShell {
    return {
        platform: 'desktop',
        canAutoConnect: false,
        canUpdate: true,
        getSettings: async () => {
            const saved = await bridge.getSettings()
            return {
                version: saved?.version ?? shellVersion ?? '',
                localUrl: saved?.localUrl ?? '',
                vpnUrl: saved?.vpnUrl ?? '',
            }
        },
        saveSettings: async () => ({ ok: false }),
        test: async () => ({ local: 'unset', vpn: 'unset' }),
        checkUpdate: () => bridge.checkUpdate(),
        installUpdate: () => bridge.installUpdate(),
        getUpdateState: () => {
            const raw = bridge.getUpdateState()
            if (!raw) return null
            return typeof raw === 'string' ? JSON.parse(raw) : raw
        },
    }
}

/** A ponte so existe nas versoes dos apps que ja a trazem (Android 0.2.0+, iPhone 0.2.0+, Desktop). */
export function appShell(): AppShell | null {
    const w = window as unknown as {
        MusixAndroid?: AndroidBridge
        MusixDesktop?: DesktopBridge
        webkit?: { messageHandlers?: { musix?: IosHandler } }
    }
    if (shellPlatform === 'android' && w.MusixAndroid) return androidShell(w.MusixAndroid)
    if (shellPlatform === 'ios' && w.webkit?.messageHandlers?.musix) return iosShell(w.webkit.messageHandlers.musix)
    if (shellPlatform === 'desktop' && w.MusixDesktop) return desktopShell(w.MusixDesktop)
    return null
}
