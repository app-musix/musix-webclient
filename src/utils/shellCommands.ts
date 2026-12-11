import type { Router } from 'vue-router'

import useQueue from '@/stores/queue'
import { shellPlatform } from './appShell'

/**
 * Comandos que os apps nativos chamam de fora da página (atalhos do ícone, widget):
 * `window.__musixShell.resume()` retoma a fila de onde parou e `open(path)` abre uma tela.
 * Só existe dentro dos apps (Android e iPhone).
 */
export function registerShellCommands(router: Router) {
    if (!shellPlatform) return
    ;(window as unknown as { __musixShell: unknown }).__musixShell = {
        resume() {
            const queue = useQueue()
            if (!queue.playing) queue.playPause()
        },
        open(path: string) {
            if (path.startsWith('/')) router.push(path)
        },
    }
}
