import { Setting } from '@/interfaces/settings'
import { SettingType } from '../enums'
import { useT } from '@/i18n'

const { t } = useT()

const automatic_backups: Setting = {
    get title() {
        return t("Settings.General.Backups.AutomaticBackups.Title")
    },
    get desc() {
        return t("Settings.General.Backups.AutomaticBackups.Description")
    },
    type: SettingType.binary,
    state: () => false,
    action: () => {},
    inactive: () => true,
}

const restore: Setting = {
    get title() {
        return t("Settings.General.Backups.BackupNow.Title")
    },
    get desc() {
        return t("Settings.General.Backups.BackupNow.Description")
    },
    type: SettingType.backup,
    state: () => true,
    action: () => {},
}

export default [automatic_backups, restore]
