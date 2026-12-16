import type { SectionSnapshot } from './fields';
import { createCitizen, createSection } from './seed';
import { citizenCode, citizenName, pageSize, regions, statuses } from './model';
import type {
    Citizen,
    CitizenPage,
    DashboardData,
    Filters,
    Section,
} from './model';

export const citizenCount = 120_000;

function normalize(value: string) {
    return value.toLocaleLowerCase('ru').replaceAll('ё', 'е').trim();
}

function searchKey(citizen: Citizen) {
    return normalize(citizenName(citizen) + ' ' + citizenCode(citizen.id));
}

interface Entry {
    citizen: Citizen;
    search: string;
}

export class Registry {
    private entries: Entry[];

    constructor(overrides: ReadonlyMap<number, Citizen> = new Map(), count = citizenCount) {
        this.entries = Array.from({ length: count }, (_, index) => {
            const id = index + 1;
            const citizen = overrides.get(id) ?? createCitizen(id);
            return { citizen, search: searchKey(citizen) };
        });
    }

    get(id: number) {
        const entry = this.entries[id - 1];
        if (!entry || !Number.isInteger(id)) throw new Error('Гражданин не найден.');
        return entry.citizen;
    }

    update(citizen: Citizen) {
        this.get(citizen.id);
        this.entries[citizen.id - 1] = { citizen, search: searchKey(citizen) };
    }

    list(filters: Filters, page: number): CitizenPage {
        const requestedPage = Math.max(1, Math.trunc(page) || 1);
        const start = (requestedPage - 1) * pageSize;
        const tokens = normalize(filters.search).split(/\s+/).filter(Boolean);
        const items: Citizen[] = [];
        let lastPage: Citizen[] = [];
        let matched = 0;
        for (const { citizen, search } of this.entries) {
            if (filters.region && citizen.region !== filters.region) continue;
            if (filters.status && citizen.status !== filters.status) continue;
            if (!tokens.every((token) => search.includes(token))) continue;
            if (matched >= start && items.length < pageSize) items.push(citizen);
            if (matched % pageSize === 0) lastPage = [];
            lastPage.push(citizen);
            matched++;
        }
        const lastPageNumber = Math.max(1, Math.ceil(matched / pageSize));
        return {
            items: requestedPage > lastPageNumber ? lastPage : items,
            total: this.entries.length,
            matched,
            page: Math.min(requestedPage, lastPageNumber),
        };
    }

    dashboard(): DashboardData {
        const byStatus: Record<(typeof statuses)[number], number> = {
            'На учёте': 0,
            'На проверке': 0,
            Архив: 0,
        };
        const byRegion = regions.map((region) => ({ region, total: 0 }));
        const countsByRegion = new Map(byRegion.map((item) => [item.region, item]));
        const byMonth = Array.from({ length: 12 }, () => 0);
        for (const { citizen } of this.entries) {
            byStatus[citizen.status]++;
            const bucket = countsByRegion.get(citizen.region);
            if (bucket) bucket.total++;
            const month = citizen.registeredMonth - 1;
            byMonth[month] = (byMonth[month] ?? 0) + 1;
        }
        return { total: this.entries.length, byStatus, byRegion, byMonth };
    }

    section(id: number, section: Section, saved: SectionSnapshot | undefined) {
        this.get(id);
        const base = createSection(createCitizen(id), section);
        return { revision: saved?.revision ?? 0, values: { ...base, ...saved?.values } };
    }
}
