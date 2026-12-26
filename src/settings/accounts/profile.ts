import { SettingCategory } from '@/interfaces/settings'
import { SettingType } from '../enums'
import { useT } from '@/i18n'

const { t } = useT()

export default <SettingCategory>{
    groups: [
        {
            id: 'profile',
            get title() {
                return t('Settings.Profile.Title')
            },
            get desc() {
                return t('Settings.Profile.Desc')
            },
            settings: [
                {
                    type: SettingType.profile,
                },
            ],
        },
    ],
}
