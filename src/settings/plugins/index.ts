import lyrics from './lyrics'
import { loggedInUserIsAdmin } from '../utils'
import { SettingCategory } from '@/interfaces/settings'

import LyricsSvg from '@/assets/icons/figma/lyrics.svg?raw'
import { useT } from '@/i18n'

const { t } = useT()

export default <SettingCategory>{
    get title() {
        return t("Common.Plugins")
    },
    show_if: loggedInUserIsAdmin,
    groups: [
        {
            id: 'lyrics',
            get title() {
                return t("Common.Lyrics")
            },
            icon: LyricsSvg,
            get desc() {
                return t("Settings.Plugins.LyricsDescription")
            },
            settings: lyrics,
        },
    ],
}
