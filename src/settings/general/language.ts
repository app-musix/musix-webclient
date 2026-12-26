import { SupportedLocale, useT } from '@/i18n'
import { Setting } from '@/interfaces/settings'
import useSettingsStore from '@/stores/settings'
import { SettingType } from '../enums'

const { t } = useT()

const languageOptions: { key: SupportedLocale; title: string }[] = [
    { key: 'pt_BR', title: 'Português (Brasil)' },
    { key: 'en_US', title: 'English (US)' },
]

const language: Setting = {
    get title() {
        return t('Settings.General.Language.Title')
    },
    get desc() {
        return t('Settings.General.Language.Desc')
    },
    type: SettingType.dropdown,
    options: languageOptions as any,
    state: () => languageOptions.find(opt => opt.key === useSettingsStore().locale) ?? languageOptions[0],
    action: (option: { key: SupportedLocale; title: string }) => {
        if (option?.key) {
            useSettingsStore().setLocale(option.key)
        }
    },
    defaultAction: () => {},
}

export default [language]
