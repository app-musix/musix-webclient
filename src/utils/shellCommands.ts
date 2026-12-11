import type { Router } from 'vue-router'

import { favType } from '@/enums'
import favoriteHandler from '@/helpers/favoriteHandler'
import useQueue from '@/stores/queue'
import useSettings from '@/stores/settings'
import { shellPlatform } from './appShell'

/**
 * Comandos que os apps nativos chamam de fora da página (atalhos do ícone, tela de bloqueio, widget).
 * Só existe dentro dos apps (Android e iPhone). Contrato em `projetos/musix-paridade.md` no cérebro.
 */
export function registerShellCommands(router: Router) {
    if (!shellPlatform) return
    ;(window as unknown as { __musixShell: unknown }).__musixShell = {
        /** Retoma a fila de onde parou. */
        resume() {
            const queue = useQueue()
            if (!queue.playing) queue.playPause()
        },
        /** Abre uma tela do cliente, como '/favorites/tracks'. */
        open(path: string) {
            if (path.startsWith('/')) router.push(path)
        },
        /** O que a tela de bloqueio mostra além do mediaSession: favorita e modo de repetição. */
        state() {
            const queue = useQueue()
            return { favorite: !!queue.currenttrack?.is_favorite, repeat: useSettings().repeat }
        },
        favorite() {
            const queue = useQueue()
            const track = queue.currenttrack
            if (!track?.trackhash) return
            favoriteHandler(track.is_favorite, favType.track, track.trackhash, () => {}, () => {})
        },
        shuffle() {
            useQueue().shuffleQueue()
        },
        repeat() {
            useSettings().toggleRepeatMode()
        },
    }
}
