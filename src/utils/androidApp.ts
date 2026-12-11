/**
 * Versao do app Android (MUSIX Android), lida do user agent que a casca acrescenta
 * ("MusixAndroid/<versao>"). Em navegador, desktop e iOS e null.
 */
export const androidAppVersion: string | null =
    /MusixAndroid\/([\w.+-]+)/.exec(navigator.userAgent)?.[1] ?? null
