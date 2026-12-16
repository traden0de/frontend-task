/// <reference lib="webworker" />
import { relatedPage } from '../domain/related';
import { Registry } from '../domain/registry';
import { openStorage, readSection, readSummaries, readSummary, saveSection } from './indexedDb';
import type {
    Operation,
    Operations,
    RegistryMessage,
    RegistryRequest,
    RegistryResponse,
} from '../protocol';

declare const self: DedicatedWorkerGlobalScope;
interface RegistryContext {
    db: IDBDatabase;
    registry: Registry;
}

let context: Promise<RegistryContext> | undefined;
let queue = Promise.resolve();
const changes = new BroadcastChannel('citizen-registry-changes');

function post(message: RegistryMessage) {
    self.postMessage(message);
}

changes.onmessage = ({ data: id }: MessageEvent<number>) => {
    if (!context || !Number.isSafeInteger(id)) return;
    queue = queue
        .then(async () => {
            const { db, registry } = await initialize();
            const citizen = await readSummary(db, id);
            if (citizen) registry.update(citizen);
            post({ changed: id });
        })
        .catch(() => {
            context = undefined;
            post({ changed: id });
        });
};

function initialize() {
    context ??= openStorage()
        .then(async (db) => ({ db, registry: new Registry(await readSummaries(db)) }))
        .catch((error: unknown) => {
            context = undefined;
            throw error;
        });
    return context;
}

type OperationHandlers = {
    [K in Operation]: (
        context: RegistryContext,
        input: Operations[K]['input'],
    ) => Operations[K]['output'] | Promise<Operations[K]['output']>;
};

const handlers: OperationHandlers = {
    dashboard({ registry }) {
        return registry.dashboard();
    },
    list({ registry }, { filters, page }) {
        return registry.list(filters, page);
    },
    citizen({ registry }, { id }) {
        return registry.get(id);
    },
    async section({ db, registry }, { id, section }) {
        return registry.section(id, section, await readSection(db, id, section));
    },
    related({ registry }, input) {
        registry.get(input.id);
        return relatedPage(input);
    },
    async save({ db, registry }, input) {
        const { id, section } = input;
        const citizen = await saveSection(db, section, input, registry.get(id));
        registry.update(citizen);
        changes.postMessage(id);
        return citizen;
    },
};

async function execute<K extends Operation>(request: RegistryRequest<K>) {
    return handlers[request.operation](await initialize(), request.input);
}

self.addEventListener('message', (event: MessageEvent<RegistryRequest>) => {
    const request = event.data;
    queue = queue.then(async () => {
        let response: RegistryResponse;
        try {
            response = { token: request.token, ok: true, output: await execute(request) };
        } catch (error) {
            response = {
                token: request.token,
                ok: false,
                message:
                    error instanceof Error
                        ? error.message
                        : 'Не удалось получить данные картотеки.',
            };
        }
        post(response);
    });
});
