export const regions = [
    'Москва',
    'Московская область',
    'Санкт-Петербург',
    'Свердловская область',
    'Республика Татарстан',
    'Краснодарский край',
] as const;
export type Region = (typeof regions)[number];

export const statuses = ['На учёте', 'На проверке', 'Архив'] as const;
export type Status = (typeof statuses)[number];

export const sectionLabels = {
    identity: 'Основные сведения',
    address: 'Адрес и регистрация',
    contacts: 'Контакты',
    family: 'Состав семьи',
    education: 'Образование',
    employment: 'Занятость',
    appeals: 'Обращения',
    documents: 'Документы',
    residence: 'Место проживания',
    mail: 'Почтовый адрес',
    proxy: 'Представитель',
    services: 'Услуги',
    support: 'Меры поддержки',
    appointments: 'Приём',
    consultations: 'Консультации',
    referrals: 'Направления',
    consents: 'Согласия',
    notifications: 'Уведомления',
    verification: 'Сверка данных',
    archive: 'Архивное дело',
};

export type Section = keyof typeof sectionLabels;
export const sections = Object.keys(sectionLabels) as Section[];
export interface Citizen {
    id: number;
    firstName: string;
    lastName: string;
    middleName: string;
    birthDate: string;
    region: Region;
    status: Status;
    registeredMonth: number;
}

export interface Filters {
    search: string;
    region: string;
    status: string;
}

export interface CitizenPage {
    items: Citizen[];
    total: number;
    matched: number;
    page: number;
}

export const linkedPageSize = 8;
export interface RelatedPage {
    columns: string[];
    rows: string[][];
    total: number;
}

export interface DashboardData {
    total: number;
    byStatus: Record<Status, number>;
    byRegion: { region: Region; total: number }[];
    byMonth: number[];
}

export const pageSize = 12;
export const registryYear = 2026;

export function citizenName(citizen: Citizen) {
    return [citizen.lastName, citizen.firstName, citizen.middleName].filter(Boolean).join(' ');
}

export function citizenCode(id: number) {
    return 'ГР-' + String(id).padStart(6, '0');
}
