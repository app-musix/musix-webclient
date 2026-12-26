import { useT } from '@/i18n'
import { SettingType } from '../enums'
import { Setting } from '@/interfaces/settings'

import useSettingsStore from '@/stores/settings'

const { t } = useT()

const settings = useSettingsStore

const showNowPlayingOnTabTitle: Setting = {
    get title() {
        return t('Settings.General.NowPlaying.OnTabTitle.Title')
    },
    get desc() {
        return t('Settings.General.NowPlaying.OnTabTitle.Description')
    },
    type: SettingType.binary,
    state: () => settings().nowPlayingTrackOnTabTitle,
    action: () => settings().toggleNowPlayingTrackOnTabTitle(),
}

export default [showNowPlayingOnTabTitle]
