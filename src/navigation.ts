import { useEffect, useSyncExternalStore } from 'react';
import type { Filters } from './registry/domain/model';

let hash = window.location.hash;
let dirty = false;

export function useDraftGuard(hasDrafts: boolean) {
    useEffect(() => {
        if (!hasDrafts) return;
        dirty = true;
        const beforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = true;
        };
        window.addEventListener('beforeunload', beforeUnload);
        return () => {
            dirty = false;
            window.removeEventListener('beforeunload', beforeUnload);
        };
    }, [hasDrafts]);
}

function subscribe(onChange: () => void) {
    function navigate() {
        const next = window.location.hash;
        if (
            dirty &&
            next.split('?')[0] !== hash.split('?')[0] &&
            !window.confirm('В карточке есть несохранённые изменения. Выйти и сбросить их?')
        ) {
            window.history.replaceState(null, '', hash);
            return;
        }
        hash = next;
        onChange();
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
}

export function useLocation() {
    const current = useSyncExternalStore(subscribe, () => hash);
    const [path = '', query = ''] = current.slice(1).split('?');
    return { path, params: new URLSearchParams(query) };
}

export function registryLink(filters?: Filters, page = 1) {
    const params = new URLSearchParams();
    if (filters?.search) params.set('q', filters.search);
    if (filters?.region) params.set('region', filters.region);
    if (filters?.status) params.set('status', filters.status);
    if (page > 1) params.set('page', String(page));
    const query = params.toString();
    return '#citizens' + (query ? '?' + query : '');
}
