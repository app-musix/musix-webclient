/**
 * App Android do MUSIX. A casca acrescenta "MusixAndroid/<versao>" ao user agent e expoe a ponte
 * `window.MusixAndroid` (ajustes de enderecos e conexao, guardados so no aparelho).
 * Em navegador, desktop e iOS tudo isto e null.
 */
export const androidAppVersion: string | null =
    /MusixAndroid\/([\w.+-]+)/.exec(navigator.userAgent)?.[1] ?? null

export interface AndroidAppBridge {
    getSettings(): string
    saveSettings(json: string): string
    startTest(): void
    getTestResult(): string
    /** So nas versoes 0.3.0 ou mais novas do app. */
    checkUpdate?(): void
    installUpdate?(): void
    getUpdateState?(): string
}

/** A ponte so existe nas versoes do app que ja a trazem (0.2.0 ou mais nova). */
export const androidAppBridge = (): AndroidAppBridge | null =>
    (window as unknown as { MusixAndroid?: AndroidAppBridge }).MusixAndroid ?? null
