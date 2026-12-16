import { prepareUpdate } from '../domain/sectionEdit';
import type { SectionSnapshot, SectionValues } from '../domain/fields';
import type { Citizen, Section } from '../domain/model';

const sections = 'sections';
const summaries = 'summaries';

function resultOf<T>(request: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(new Error('Хранилище браузера недоступно.'));
    });
}

export async function openStorage() {
    const request = indexedDB.open('citizen-registry-v1', 1);
    request.onupgradeneeded = () => {
        request.result.createObjectStore(sections);
        request.result.createObjectStore(summaries, { keyPath: 'id' });
    };
    return await resultOf(request);
}

export async function readSummaries(db: IDBDatabase) {
    const records: Citizen[] = await resultOf(
        db.transaction(summaries).objectStore(summaries).getAll(),
    );
    return new Map(records.map((record) => [record.id, record]));
}

export function readSummary(db: IDBDatabase, id: number) {
    return resultOf<Citizen | undefined>(db.transaction(summaries).objectStore(summaries).get(id));
}

// Existing profiles stored the values directly. Their first guarded edit starts at revision zero.
function snapshot(record: SectionSnapshot | SectionValues | undefined): SectionSnapshot {
    if (record && 'revision' in record) return record;
    return { revision: 0, values: record ?? {} };
}

export async function readSection(db: IDBDatabase, id: number, section: Section) {
    return snapshot(
        await resultOf(db.transaction(sections).objectStore(sections).get([id, section])),
    );
}

export function saveSection(
    db: IDBDatabase,
    section: Section,
    input: SectionSnapshot,
    base: Citizen,
) {
    return new Promise<Citizen>((resolve, reject) => {
        const transaction = db.transaction([sections, summaries], 'readwrite');
        const summaryStore = transaction.objectStore(summaries);
        const sectionStore = transaction.objectStore(sections);
        const latest = summaryStore.get(base.id);
        const key = [base.id, section];
        const current = sectionStore.get(key);
        let updated = base;
        let failure: unknown;

        // Requests in one IDB transaction run in issue order, so latest is ready here.
        current.onsuccess = () => {
            try {
                const stored: Citizen | undefined = latest.result;
                const { revision } = snapshot(current.result);
                if (input.revision !== revision) {
                    throw new Error(
                        'В другой вкладке раздел изменился. Скопируйте нужные правки и загрузите новую версию.',
                    );
                }
                const { values, citizen } = prepareUpdate(stored ?? base, section, input.values);
                sectionStore.put({ revision: revision + 1, values }, key);
                if (section === 'identity' || section === 'address') summaryStore.put(citizen);
                updated = citizen;
            } catch (reason) {
                failure = reason;
                transaction.abort();
            }
        };
        transaction.oncomplete = () => resolve(updated);
        transaction.onabort = () =>
            reject(failure ?? new Error('Браузер не смог сохранить изменения.'));
    });
}
