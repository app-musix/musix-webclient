import { SettingCategory } from "@/interfaces/settings";
import gapless from "./groups";

import VolumeSvg from "@/assets/icons/figma/speaker-max.svg?raw"
import { useT } from "@/i18n";

const { t } = useT();

export default {
  get title() {
    return t("Settings.Audio.Title");
  },
  groups: [
    {
      id: "audio",
      get title() {
        return t("Settings.Audio.Playback");
      },
      icon: VolumeSvg,
      get desc() {
        return t("Settings.Audio.PlaybackDesc");
      },
      settings: [...gapless],
    },
  ],
} as SettingCategory;
