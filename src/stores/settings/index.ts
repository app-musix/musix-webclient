import { defineStore } from 'pinia'

import { DBSettings } from '@/enums'
import { setAppLocale, SupportedLocale, useT } from '@/i18n'
import { pluginSetActive, updatePluginSettings } from '@/requests/plugins'

import { updateConfig } from '@/requests/settings'
import { usePlayer } from '@/stores/player'
import { isMobile } from '../content-width'
import useAxios from '@/requests/useAxios'
import { paths } from '@/config'
import { clamp, volumeToGain } from '@/utils/audio/volume'
import { useConnectStore } from '@/stores/connect'

let remoteVolumeTimer: ReturnType<typeof setTimeout> | undefined

export default defineStore('settings', {
    state: () => ({
        version: '',
        public_key: '',
        locale: (useT().locale.value as SupportedLocale) || ('pt_BR' as SupportedLocale),
        // the SidePanel of the desktop: collapsed to a strip of icons or not, kept between sessions. The header of the panel
        // toggles it.
        side_panel_collapsed: false,
        artist_top_tracks_count: 5,
        // repeat_all: true,
        // repeat_one: false,
        // off by default (Rodrigo, 2026-11-15): the last track of the queue ends and the music stops. It only repeats
        // when the repeat button of the PlayerBar is on, or the repeat of a group or a track of the queue
        repeat: <'all' | 'one' | 'none'>'none',
        // the old default was 'all': a browser that had it saved is switched to 'none' once (see `persist.afterRestore`);
        // after that this is true and a later choice of the user is never overwritten
        repeat_reset_done: false,
        root_dir_set: false,
        root_dirs: <string[]>[],

        enablePeriodicScans: false,
        periodicInterval: 0,
        enableWatchDog: false,

        // slider position, NOT an amplitude. see the `volume_gain` getter.
        volume: 1.0,
        mute: false,

        feat: true,
        prodby: true,
        clean_titles: true,
        hide_remaster: true,
        merge_albums: false,
        separators: <string[]>[],
        article_aware_sorting: false,

        // client
        nowPlayingTrackOnTabTitle: true,
        streaming_quality: 'original',
        streaming_container: 'mp3',

        // plugins
        use_lyrics_plugin: <boolean | undefined>false,
        lyrics_plugin_settings: {
            auto_download: false,
            overide_unsynced: false,
        },

        // audio
        use_silence_skip: true,
        use_crossfade: false,
        crossfade_duration: 1000, // milliseconds
        use_legacy_streaming_endpoint: false,

        // stats
        statsgroup: 'artists',
        statsperiod: 'week',

    }),
    actions: {
        setLocale(loc: SupportedLocale) {
            this.locale = loc
            setAppLocale(loc)
        },
        mapDbSettings(settings: DBSettings) {
            this.version = settings.version
            this.public_key = settings.serverId ?? ""
            this.root_dirs = settings.rootDirs ?? []
            this.feat = settings.extractFeaturedArtists
            this.prodby = settings.removeProdBy
            this.clean_titles = settings.cleanAlbumTitle
            this.hide_remaster = settings.removeRemasterInfo
            this.merge_albums = settings.mergeAlbums
            this.separators = settings.artistSeparators
            this.article_aware_sorting = settings.artistArticleAwareSorting

            this.enablePeriodicScans = settings.enablePeriodicScans
            this.periodicInterval = settings.scanInterval
            this.enableWatchDog = settings.enableWatchDog

            this.use_lyrics_plugin = settings.plugins.find(p => p.name === 'lyrics_finder')?.active

            if (this.use_lyrics_plugin) {
                this.lyrics_plugin_settings = settings.plugins.find(p => p.name === 'lyrics_finder')?.settings
            }

        },
        setArtistSeparators(separators: string[]) {
            this.separators = separators
        },
        // side panel 👇
        toggleSidePanel() {
            this.side_panel_collapsed = !this.side_panel_collapsed
        },
        // repeat 👇
        // none -> all -> one -> none
        toggleRepeatMode() {
            const connect = useConnectStore()
            if (connect.isRemoteMode) {
                const repeat = this.repeat === 'none' ? 1 : this.repeat === 'all' ? 2 : 0
                void connect.command('set_repeat', { repeat })
                return
            }
            if (this.repeat == 'all') {
                this.repeat = 'one'
            } else if (this.repeat == 'one') {
                this.repeat = 'none'
            } else {
                this.repeat = 'all'
            }

            // the track that follows depends on the repeat: what was loaded for it (and its timer to move forward, which on the
            // last track would otherwise jump to the first one after repeat was turned off) is loaded again
            usePlayer().clearNextAudio()
        },
        setRootDirs(dirs: string[]) {
            this.root_dirs = dirs
        },
        toggleCleanTrackTitles() {
            this.clean_titles = !this.clean_titles
        },
        // volume 👇
        // takes a slider position, 0 to 1
        setVolume(new_value: number) {
            const connect = useConnectStore()
            if (connect.isRemoteMode) {
                clearTimeout(remoteVolumeTimer)
                remoteVolumeTimer = setTimeout(() => void connect.command('set_volume', { volume: clamp(new_value) }), 150)
                return
            }
            const { setVolume } = usePlayer()

            this.volume = clamp(new_value)
            setVolume(this.volume_gain)
        },
        toggleMute() {
            const connect = useConnectStore()
            if (connect.isRemoteMode) { void connect.command('set_volume', { muted: !this.mute }); return }
            this.mute = !this.mute
            const { setMute } = usePlayer()
            setMute(this.mute)
        },
        initializeVolume() {
            const { setVolume, setMute } = usePlayer()
            setVolume(this.volume_gain)
            setMute(this.mute)
        },
        toggleLyricsPlugin() {
            pluginSetActive('lyrics_finder', !this.use_lyrics_plugin).then(() => {
                this.use_lyrics_plugin = !this.use_lyrics_plugin
            })
        },
        toggleLyricsAutoDownload() {
            const state = this.lyrics_plugin_settings.auto_download ? false : true

            updatePluginSettings('lyrics_finder', {
                ...this.lyrics_plugin_settings,
                auto_download: state,
            }).then(() => {
                this.lyrics_plugin_settings.auto_download = state
            })
        },
        toggleLyricsOverideUnsynced() {
            const state = this.lyrics_plugin_settings.overide_unsynced ? false : true

            updatePluginSettings('lyrics_finder', {
                ...this.lyrics_plugin_settings,
                overide_unsynced: state,
            }).then(() => {
                this.lyrics_plugin_settings.overide_unsynced = state
            })
        },
        // audio 👇
        toggleUseSilenceSkip() {
            this.use_silence_skip = !this.use_silence_skip
        },
        toggleCrossfade() {
            this.use_crossfade = !this.use_crossfade
        },
        setCrossfadeDuration(duration: number) {
            this.crossfade_duration = duration * 1000
        },

        toggleUseLegacyStreamingEndpoint() {
            this.use_legacy_streaming_endpoint = !this.use_legacy_streaming_endpoint
        },

        toggleNowPlayingTrackOnTabTitle() {
            this.nowPlayingTrackOnTabTitle = !this.nowPlayingTrackOnTabTitle
        },

        async genericToggleSetting(key: string, value: any, prop: string) {
            // @ts-expect-error
            const oldValue = this[prop]
            // @ts-expect-error
            this[prop] = value

            const res = await updateConfig(key, value)

            if (res.status !== 200) {
                prop = oldValue
                return false
            }

            return true
        },

        async updatePeriodicInterval(interval: number) {
            return await this.genericToggleSetting('scanInterval', interval, 'periodicInterval')
        },

        async toggleWatchdog() {
            return await this.genericToggleSetting('enableWatchDog', !this.enableWatchDog, 'enableWatchDog')
        },

        async togglePeriodicScans() {
            return await this.genericToggleSetting(
                'enablePeriodicScans',
                !this.enablePeriodicScans,
                'enablePeriodicScans'
            )
        },

        async toggleExtractFeaturedArtists() {
            return await this.genericToggleSetting('extractFeaturedArtists', !this.feat, 'feat')
        },

        async toggleRemoveProdBy() {
            return await this.genericToggleSetting('removeProdBy', !this.prodby, 'prodby')
        },

        async toggleRemoveRemasterInfo() {
            return await this.genericToggleSetting('removeRemasterInfo', !this.hide_remaster, 'hide_remaster')
        },

        async toggleCleanAlbumTitle() {
            return await this.genericToggleSetting('cleanAlbumTitle', !this.clean_titles, 'clean_titles')
        },

        async toggleMergeAlbums() {
            return await this.genericToggleSetting('mergeAlbums', !this.merge_albums, 'merge_albums')
        },
        async toggleArticleAwareSorting() {
            return await this.genericToggleSetting(
                'artistArticleAwareSorting',
                !this.article_aware_sorting,
                'article_aware_sorting'
            )
        },
        setStreamingQuality(quality: string) {
            this.streaming_quality = quality
        },
        setStatsGroup(group: string) {
            this.statsgroup = group
        },
        setStatsPeriod(period: string) {
            this.statsperiod = period
        },
    },
    getters: {
        crossfade_duration_seconds(): number {
            return this.crossfade_duration / 1000
        },
        crossfade_on(): boolean {
            return this.use_crossfade && this.crossfade_duration > 0
        },
        // the amplitude to feed the audio elements. never assign `volume` directly
        volume_gain(): number {
            return volumeToGain(this.volume)
        },
        // the grid of panels of the Figma: every width above the phone breakpoint (600px, same as the `min-width: 601px`
        // of assets/scss/Global/app-grid.scss). Up to 600px the app keeps the phone layout
        is_panel_layout: () => !isMobile.value,
    },
    persist: {
        afterRestore: context => {
            let store = context.store

            // repeat off by default: switch the 'all' of the old default to 'none' one time. The flag is saved with the
            // state on the first change (the user's own choice of repeat is one), so it never runs over that choice
            if (!store.repeat_reset_done) {
                store.repeat = 'none'
                store.repeat_reset_done = true
            }

            store.root_dirs = []
            store.root_dir_set = false

            // reset plugin settings
            store.use_lyrics_plugin = false
            store.lyrics_plugin_settings = {}
        },
    },
})
