import { readDevQueryParam, shellPlatform } from '@/utils/appShell'

export type DeviceType = 'desktop' | 'tablet' | 'phone' | 'web'
export interface DeviceIdentity {
    device_id: string
    name: string
    device_type: DeviceType
    platform: string
}

// Development shells represent separate devices in two windows of one browser.
const suffix = import.meta.env.DEV ? (readDevQueryParam('shell') || '') : ''
const idKey = 'musix_device_id' + (suffix ? ':' + suffix : '')
const nameKey = 'musix_device_name' + (suffix ? ':' + suffix : '')

function randomId(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(16))
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
}

// A document keeps this value through SSE reconnects, while cloned tabs get a new one.
export const connectionId = randomId()

function deviceId(): string {
    let id = localStorage.getItem(idKey)
    if (!id) {
        id = randomId()
        localStorage.setItem(idKey, id)
    }
    const tabKey = idKey + ':tab'
    let tabId = sessionStorage.getItem(tabKey)
    if (!tabId) {
        tabId = 'primary'
        sessionStorage.setItem(tabKey, tabId)
    }
    return tabId === 'primary' ? id : id + ':' + tabId
}

function defaultDevice(): Omit<DeviceIdentity, 'device_id'> {
    const ua = navigator.userAgent
    const androidTablet = shellPlatform === 'android' && (!/Mobile/i.test(ua) || suffix === 'android')
    if (shellPlatform === 'android') return {
        name: androidTablet ? 'Tablet Android' : 'Celular Android',
        device_type: androidTablet ? 'tablet' : 'phone', platform: 'android',
    }
    if (shellPlatform === 'ios') {
        const ipad = /iPad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
        return { name: ipad ? 'iPad' : 'iPhone', device_type: ipad ? 'tablet' : 'phone', platform: 'ios' }
    }
    const os = /Windows/i.test(ua) ? 'Windows' : /Linux/i.test(ua) ? 'Linux' : /Mac/i.test(ua) ? 'macOS' : 'Web'
    if (shellPlatform === 'desktop') return { name: 'Computador ' + os, device_type: 'desktop', platform: os.toLowerCase() }
    return { name: 'Navegador (' + os + ')', device_type: 'web', platform: os.toLowerCase() }
}

export function getDeviceIdentity(): DeviceIdentity {
    const defaults = defaultDevice()
    return { ...defaults, device_id: deviceId(), name: localStorage.getItem(nameKey) || defaults.name }
}

export function saveDeviceName(name: string) {
    localStorage.setItem(nameKey, name.trim().slice(0, 80))
}

export function rotateDeviceIdentity(): DeviceIdentity {
    // Duplicated tabs can inherit sessionStorage. The server rejects the duplicate stream.
    sessionStorage.setItem(idKey + ':tab', randomId())
    return getDeviceIdentity()
}
