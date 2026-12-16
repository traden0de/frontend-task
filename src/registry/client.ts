import type { Operation, Operations, RegistryMessage, RegistryResponse } from './protocol';

type Listener = { accept: (data: RegistryResponse) => void; reject: (error: Error) => void };

let worker: Worker | undefined;
let nextToken = 0;
const listeners = new Map<number, Listener>();

const watchers = new Set<(id: number) => void>();

export function watchChanges(notify: (id: number) => void) {
    watchers.add(notify);
    return () => {
        watchers.delete(notify);
    };
}

function openWorker() {
    const instance = new Worker(new URL('./worker/registry.worker.ts', import.meta.url), {
        type: 'module',
    });
    instance.onmessage = (event: MessageEvent<RegistryMessage>) => {
        if ('changed' in event.data) {
            for (const notify of watchers) notify(event.data.changed);
            return;
        }
        listeners.get(event.data.token)?.accept(event.data);
        listeners.delete(event.data.token);
    };
    instance.onerror = () => {
        instance.terminate();
        worker = undefined;
        for (const listener of listeners.values())
            listener.reject(new Error('Не удалось открыть картотеку.'));
        listeners.clear();
    };
    return instance;
}

export function request<K extends Operation>(operation: K, input: Operations[K]['input']) {
    return new Promise<Operations[K]['output']>((resolve, reject) => {
        const instance = (worker ??= openWorker());
        const token = ++nextToken;
        listeners.set(token, {
            accept: (data) => {
                if (data.ok) {
                    // The worker returns the output corresponding to the request with this token.
                    resolve(data.output as Operations[K]['output']);
                } else reject(new Error(data.message));
            },
            reject,
        });
        instance.postMessage({ token, operation, input });
    });
}
