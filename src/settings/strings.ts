/**
 * Settings data strings
 */

import { useT } from "@/i18n";

const { t } = useT();

interface S {
  title?: string;
  desc?: string;
  settings: {
    [key: string]: string;
  };
}

export const nowPlayingStrings = {
  get title() {
    return t('Settings.NowPlaying.Title');
  },
  get desc() {
    return t("Settings.NowPlaying.Description");
  },
  settings: {
    get album_art() {
      return t('Settings.NowPlaying.AlbumArt');
    },
  },
} as S;

export const showMasterFlag = <S>{
  settings: {
    get show_flag() {
      return t('Settings.MasterFlag.Show');
    },
  },
};

export const showFoldersAsStrings = <S>{
  settings: {
    get show_folders_as() {
      return t("Settings.ShowFolders.As");
    },
  },
};

export const manageRootDirsStrings = <S>{
  get title() {
    return t("Settings.RootDirs.Title");
  },
  get desc() {
    return t("Settings.RootDirs.Description");
  },
  settings: {
    get change() {
      return t("Settings.RootDirs.Change");
    },
    get list_root_dirs() {
      return t("Settings.RootDirs.Current");
    },
  },
};
