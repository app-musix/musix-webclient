import { Setting } from '@/interfaces/settings'
import { addRootDirs as editRootDirs, triggerScan } from '@/requests/settings/rootdirs'
import { SettingType } from '../enums'
import { manageRootDirsStrings as data } from '../strings'

import settings from '@/stores/settings'

const text = data.settings

const list_root_dirs: Setting = {
    get title() {
        return text.list_root_dirs
    },
    type: SettingType.root_dirs,
    state: () =>
        settings().root_dirs.map(d => ({
            title: d,
            action: () => {
                editRootDirs([], [d]).then(all_dirs => {
                    settings().setRootDirs(all_dirs)
                })
            },
        })),
    defaultAction: () => {},
    action: () => triggerScan(true),
}

export default [list_root_dirs]
