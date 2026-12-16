import type { RelatedQuery } from './domain/related';
import type { SectionSnapshot } from './domain/fields';
import type { Citizen, CitizenPage, DashboardData, Filters, RelatedPage, Section } from './domain/model';

export interface Operations {
    dashboard: { input: null; output: DashboardData };
    list: { input: { filters: Filters; page: number }; output: CitizenPage };
    citizen: { input: { id: number }; output: Citizen };
    section: { input: { id: number; section: Section }; output: SectionSnapshot };
    related: {
        input: RelatedQuery;
        output: RelatedPage;
    };
    save: { input: { id: number; section: Section } & SectionSnapshot; output: Citizen };
}

export type Operation = keyof Operations;
export type RegistryRequest<K extends Operation = Operation> = {
    [Key in K]: { token: number; operation: Key; input: Operations[Key]['input'] };
}[K];

export type RegistryResponse =
    | { token: number; ok: true; output: Operations[Operation]['output'] }
    | { token: number; ok: false; message: string };

export type RegistryMessage = RegistryResponse | { changed: number };
