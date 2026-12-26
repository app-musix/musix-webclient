import useSettings from '@/stores/settings'
import { loggedInUserIsAdmin } from '../utils'

import { SettingCategory } from '@/interfaces/settings'
import * as strings from '../strings'
import albums from './albums'
import restore from './backup'
import language from './language'
import nowPlaying from './now-playing-group'
import rootDirSettings from './root-dirs'
import artistSettings from './artists'
import tracks from './tracks'
// icons
import AlbumSvg from '@/assets/icons/figma/album.svg?raw'
import AvatarSvg from '@/assets/icons/figma/user.svg?raw'
import FolderRawSvg from '@/assets/icons/folder.svg?raw'
import GlobeSvg from '@/assets/icons/figma/globe.svg?raw'
import TrackSvg from '@/assets/icons/figma/mic.svg?raw'
import CloudUploadRawSvg from '@/assets/icons/cloud-upload.svg?raw'
import { fitIcon } from '../utils'
import { useT } from '@/i18n'

const { t } = useT()

// the old icons (not in the Figma) with the viewBox that gives them the proportion of the Figma ones
const FolderSvg = fitIcon(FolderRawSvg, '1.9 1.47 24.18 24.18')
const CloudUploadSvg = fitIcon(CloudUploadRawSvg, '-2.99 -3.24 35.89 35.89')

const rootRootStrings = strings.manageRootDirsStrings

export const general = {
    groups: [
        {
            id: 'general',
            get title() {
                return t('Settings.General.Title')
            },
            get desc() {
                return t('Settings.General.MainSettingsDescription')
            },
            icon: GlobeSvg,
            settings: [
                ...language,
                ...nowPlaying,
            ],
        },
    ],
} as SettingCategory

export const library = {
    get title() {
        return t('Common.Library')
    },
    show_if: loggedInUserIsAdmin,
    groups: [
        {
            id: 'folders',
            get title() {
                return t('Common.Folders')
            },
            icon: FolderSvg,
            get desc() {
                return rootRootStrings.desc
            },
            settings: [...rootDirSettings],
        },
        {
            id: 'tracks',
            // null means settings table is not created yet
            show_if: () => useSettings().feat !== null,
            get title() {
                return t('Common.Track', 2)
            },
            icon: TrackSvg,
            get desc() {
                return t('Settings.General.TrackInfoSettingsDesc')
            },
            settings: [...tracks],
        },
        {
            id: 'albums',
            // null means settings table is not created yet
            show_if: () => useSettings().feat !== null,
            get title() {
                return t('Common.Album', 2)
            },
            icon: AlbumSvg,
            get desc() {
                return t('Settings.General.AlbumInfoSettingsDesc')
            },
            settings: [...albums],
        },
        {
            id: 'artists',
            // null means settings table is not created yet
            show_if: () => useSettings().feat !== null,
            get title() {
                return t('Common.Artist', 2)
            },
            icon: AvatarSvg,
            get desc() {
                return t('Settings.General.ArtistsDesc')
            },
            settings: [...artistSettings],
        },
        {
            id: 'backup',
            get title() {
                return t('Common.Backup')
            },
            icon: CloudUploadSvg,
            get desc() {
                return t('Settings.General.BackupMainDesc')
            },
            settings: [...restore],
        },
    ],
} as SettingCategory

// ENHANCEMENT: Decouple components from Group.vue and pass them as part of the Setting interface (maybe?)
