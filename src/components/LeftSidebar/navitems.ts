import { Routes } from "@/router";

import AlbumsSvg from "@/assets/icons/figma/album.svg";
import ArtistsSvg from "@/assets/icons/figma/artist.svg";
import HeartSvg from "@/assets/icons/figma/favorite.svg";
import PlaylistSvg from "@/assets/icons/figma/playlist.svg";
import SoundtrackSvg from "@/assets/icons/figma/soundtrack.svg";
import HomeSvg from "@/assets/icons/figma/home.svg";
import { useT } from "@/i18n";

// The icons of the Figma all have a 20px glyph inside their 24px box, so every item shows its icon in the
// same size (no per-icon padding).
export const useNavItems = () => {
  const { t } = useT()

  const albums = {
    get name() { return t('LeftSidebar.NavItems.Albums') },
    route_name: Routes.AlbumList,
    icon: AlbumsSvg,
  };

  const artists = {
    get name() { return t('LeftSidebar.NavItems.Artists') },
    route_name: Routes.ArtistList,
    icon: ArtistsSvg,
  };

  const favorites = {
    get name() { return t('LeftSidebar.NavItems.Favorites') },
    route_name: Routes.favorites,
    icon: HeartSvg,
  };

  const playlists = {
    get name() { return t('LeftSidebar.NavItems.Playlists') },
    route_name: Routes.playlists,
    icon: PlaylistSvg,
  };

  const soundtracks = {
    get name() { return t('Common.Soundtracks') },
    route_name: Routes.SoundtrackList,
    icon: SoundtrackSvg,
  };

  const home = {
    get name() { return t('LeftSidebar.NavItems.Home') },
    route_name: Routes.Home,
    icon: HomeSvg,
  };

  // the side panel: Home, Albums, Artists, Playlists, Soundtracks and Favorites, a divider, and the pinned playlists under it
  const menus = [
    home,
    albums,
    artists,
    playlists,
    soundtracks,
    favorites,
    {
      separator: true,
    },
  ];

  const topnavitems = [home, albums, artists, playlists, soundtracks, favorites];

  return { menus, topnavitems };
};
