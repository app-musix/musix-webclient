import { SettingCategory } from '@/interfaces/settings'
import { appShell, shellPlatform } from '@/utils/appShell'
import PhoneRawSvg from '@/assets/icons/phone.svg?raw'
import { fitIcon } from '../utils'
import { SettingType } from '../enums'
import { useT } from '@/i18n'

const { t } = useT()

// Icone do robo do Android (viewBox 24 x 24), no mesmo traco dos demais icones de Settings.
const AndroidSvg = `<svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85a.637.637 0 0 0-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67a.643.643 0 0 0-.87-.2c-.28.18-.37.54-.22.83L6.4 9.48A10.78 10.78 0 0 0 1 18h22a10.78 10.78 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z"/></svg>`

const PhoneSvg = fitIcon(PhoneRawSvg, '-0.8 -0.8 29.6 29.6')
const ios = shellPlatform === 'ios'

export default <SettingCategory>{
    show_if: () => appShell() !== null,
    groups: [
        {
            id: 'android_app',
            title: t(ios ? 'Settings.AndroidApp.TitleIos' : 'Settings.AndroidApp.Title'),
            desc: t('Settings.AndroidApp.TitleDesc'),
            icon: ios ? PhoneSvg : AndroidSvg,
            settings: [
                {
                    type: SettingType.android_app,
                },
            ],
        },
    ],
}
