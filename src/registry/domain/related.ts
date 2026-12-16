import { createCitizen, educationRecord, familyRecord, hash, registrationDate } from './seed';
import { linkedPageSize } from './model';
import type { RelatedPage, Section } from './model';

const events = {
    identity: ['Постановка на учёт', 'Карточка создана'],
    address: ['Проверка адреса', 'Адрес подтверждён'],
    contacts: ['Проверка почты', 'Письмо доставлено'],
    documents: ['Запрос сведений', 'Получен ответ'],
    residence: ['Сверка места проживания', 'Сведения приняты'],
    mail: ['Заказное письмо', 'Вручено'],
    proxy: ['Проверка полномочий', 'Проверено'],
    services: ['Выписка из реестра', 'Выдана'],
    support: ['Рассмотрение заявления', 'Назначена консультация'],
    appointments: ['Первичный приём', 'Проведён'],
    consultations: ['Порядок подачи заявления', 'Дано разъяснение'],
    referrals: ['Городской центр услуг', 'Направление получено'],
    consents: ['Информирование', 'Согласие получено'],
    verification: ['Личные сведения', 'Подтверждено'],
    archive: ['Выдача дела', 'Возвращено'],
} as const;

// Each section has exactly one table. Its section key is also its table identifier.
export interface RelatedQuery {
    id: number;
    section: Section;
    offset: number;
    limit: number;
}

export function relatedPage({ id, section, offset, limit }: RelatedQuery): RelatedPage {
    if (
        !Number.isSafeInteger(offset) ||
        offset < 0 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > linkedPageSize
    ) {
        throw new Error('Проверьте границы страницы.');
    }
    const citizen = createCitizen(id);
    const date = registrationDate(citizen);
    function page(columns: string[], total: number, row: (index: number) => string[]) {
        const length = Math.max(0, Math.min(limit, total - offset));
        return { columns, total, rows: Array.from({ length }, (_, i) => row(offset + i)) };
    }
    switch (section) {
        case 'family': {
            const { married, spouse, relation } = familyRecord(citizen);
            return page(
                ['Фамилия и имя', 'Степень родства', 'Год рождения'],
                Number(married),
                () => [spouse, relation, citizen.birthDate.slice(0, 4)],
            );
        }
        case 'education': {
            const record = educationRecord(citizen);
            return page(['Учебное заведение', 'Уровень', 'Год окончания'], 1, () => [
                record.school,
                record.level,
                record.year,
            ]);
        }
        case 'employment': {
            const start = Math.max(Number(citizen.birthDate.slice(0, 4)) + 18, 2001);
            return page(['Организация', 'Должность', 'Год начала'], 1, () => [
                'Учебная организация «Контур»',
                'Специалист',
                String(start),
            ]);
        }
        case 'appeals':
            return page(['Номер', 'Тема', 'Дата', 'Статус'], Number(hash(id, 27) % 3 !== 0), () => [
                'ОБ-' + id,
                'Запрос сведений по картотеке',
                date,
                'Рассмотрено',
            ]);
        case 'notifications': {
            const count = 17 + (hash(id, 30) % 12);
            return page(['Номер', 'Тема', 'Канал', 'Статус'], count, (index) => [
                'УВ-' + id + '-' + (count - index),
                ['Вход в кабинет', 'Выписка готова', 'Проверка сведений'][index % 3] ?? '',
                'Личный кабинет',
                index === 0 ? 'Доставлено' : 'Прочитано',
            ]);
        }
        default: {
            const [action, result] = events[section];
            const total =
                section === 'identity' || section === 'address' || hash(id, section.length) % 3
                    ? 1
                    : 0;
            return page(['Дата', 'Событие', 'Результат'], total, () => [date, action, result]);
        }
    }
}
