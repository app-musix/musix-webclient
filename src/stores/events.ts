type Callback = (data: any) => void
type ConnectionStatus = 'connected' | 'reconnecting' | 'disconnected'

class Events {
    private worker = new Worker(new URL('/workers/sse-events.js', import.meta.url))
    private callbacks = new Map<string, Set<Callback>>()
    private statusCallbacks = new Set<(status: ConnectionStatus) => void>()

    constructor() {
        this.worker.onmessage = ({ data: message }) => {
            if (message.type === 'message' && message.data?.event) {
                this.callbacks.get(message.data.event)?.forEach(callback => callback(message.data.data))
            }
            if (message.type === 'connection') {
                const status = message.status === 'connected' ? 'connected'
                    : ['disconnected', 'max_reconnect_attempts_reached'].includes(message.status) ? 'disconnected' : 'reconnecting'
                this.statusCallbacks.forEach(callback => callback(status))
            }
        }
        this.connect()
    }

    connect(queryParams?: Record<string, string>) {
        this.worker.postMessage({
            command: 'connect',
            options: { queryParams, maxReconnectAttempts: 10, reconnectDelay: 1000, maxReconnectDelay: 30000 },
        })
    }

    reconnect(queryParams: Record<string, string>) {
        this.worker.postMessage({
            command: 'reconnect',
            options: { queryParams, maxReconnectAttempts: 10, reconnectDelay: 1000, maxReconnectDelay: 30000 },
        })
    }

    subscribe(event: string, callback: Callback) {
        if (!this.callbacks.has(event)) this.callbacks.set(event, new Set())
        this.callbacks.get(event)!.add(callback)
    }

    unsubscribe(event: string, callback?: Callback) {
        if (callback) this.callbacks.get(event)?.delete(callback)
        else this.callbacks.delete(event)
    }

    onStatus(callback: (status: ConnectionStatus) => void) {
        this.statusCallbacks.add(callback)
    }
}

export default new Events()
