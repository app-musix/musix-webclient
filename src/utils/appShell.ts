/**
 * Apps nativos do MUSIX (Android e iPhone). Cada casca acrescenta "MusixAndroid/<versao>" ou
 * "MusixIOS/<versao>" ao user agent e expoe uma ponte para os ajustes do aparelho (enderecos e
 * conexao, guardados so nele). Em navegador e desktop tudo isto e null.
 *
 * Android: `window.MusixAndroid`, sincrona (JavascriptInterface).
 * iPhone: `window.webkit.messageHandlers.musix.postMessage({ method, arg })`, que devolve uma promessa.
 */
export type ShellPlatform = 'android' | 'ios'

const androidMatch = /MusixAndroid\/([\w.+-]+)/.exec(navigator.userAgent)
const iosMatch = /MusixIOS\/([\w.+-]+)/.exec(navigator.userAgent)
// Dev-only preview hook (?shell=android|ios in search or hash query); stripped completely in production builds
const devShell = (() => {
    if (!import.meta.env.DEV) return null
    const fromSearch = new URLSearchParams(window.location.search).get('shell')
    if (fromSearch) return fromSearch
    const hashQuery = window.location.hash.split('?')[1]
    return hashQuery ? new URLSearchParams(hashQuery).get('shell') : null
})()

export const shellPlatform: ShellPlatform | null = androidMatch
    ? 'android'
    : iosMatch
    ? 'ios'
    : devShell === 'android' || devShell === 'ios'
    ? devShell
    : null
export const shellVersion: string | null = (androidMatch ?? iosMatch)?.[1] ?? (shellPlatform ? 'dev' : null)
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

/** A ponte so existe nas versoes dos apps que ja a trazem (Android 0.2.0+, iPhone 0.2.0+). */
export function appShell(): AppShell | null {
    const w = window as unknown as {
        MusixAndroid?: AndroidBridge
        webkit?: { messageHandlers?: { musix?: IosHandler } }
    }
    if (shellPlatform === 'android' && w.MusixAndroid) return androidShell(w.MusixAndroid)
    if (shellPlatform === 'ios' && w.webkit?.messageHandlers?.musix) return iosShell(w.webkit.messageHandlers.musix)
    return null
}
