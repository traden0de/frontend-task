import { additionalFields } from './additionalFields';
import { regions, statuses } from './model';
import type { Section } from './model';
import type { Field } from './fieldDefinition';

const today = new Date();
export const currentDay = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
].join('-');
const namePattern = "^[\\p{L}\\p{M}][\\p{L}\\p{M} '\\-]*$";
const phonePattern = '^\\+?[0-9 ()\\-]{7,20}$';
const nameField = <K extends string>(name: K, label: string, required?: boolean) =>
    ({ name, label, type: 'text', required, maxLength: 60, pattern: namePattern }) as const;

const schema = {
    identity: [
        nameField('lastName', 'Фамилия', true),
        nameField('firstName', 'Имя', true),
        nameField('middleName', 'Отчество'),
        {
            name: 'birthDate',
            label: 'Дата рождения',
            type: 'date',
            min: '1900-01-01',
            max: currentDay,
            required: true,
        },
        {
            name: 'gender',
            label: 'Пол',
            type: 'select',
            options: ['Женский', 'Мужской', 'Не указан'],
        },
        {
            name: 'citizenship',
            label: 'Гражданство',
            type: 'select',
            options: ['Российская Федерация', 'Другое', 'Не указано'],
        },
        { name: 'birthPlace', label: 'Место рождения', type: 'text', maxLength: 120 },
        {
            name: 'status',
            label: 'Статус карточки',
            type: 'select',
            options: statuses,
            required: true,
        },
        { name: 'notes', label: 'Примечание', type: 'textarea', maxLength: 500 },
    ],
    address: [
        { name: 'region', label: 'Регион', type: 'select', options: regions, required: true },
        { name: 'city', label: 'Населённый пункт', type: 'text', maxLength: 100, required: true },
        { name: 'street', label: 'Улица', type: 'text', maxLength: 100 },
        { name: 'building', label: 'Дом / корпус', type: 'text', maxLength: 24 },
        { name: 'apartment', label: 'Квартира', type: 'text', maxLength: 12 },
        {
            name: 'postalCode',
            label: 'Почтовый индекс',
            type: 'text',
            pattern: '^[0-9]{6}$',
            maxLength: 6,
        },
        {
            name: 'registration',
            label: 'Тип регистрации',
            type: 'select',
            options: ['Постоянная', 'Временная', 'Не указана'],
        },
        {
            name: 'since',
            label: 'Зарегистрирован с',
            type: 'date',
            min: '1900-01-01',
            max: currentDay,
        },
    ],
    contacts: [
        { name: 'phone', label: 'Телефон', type: 'tel', pattern: phonePattern, maxLength: 20 },
        {
            name: 'additionalPhone',
            label: 'Дополнительный телефон',
            type: 'tel',
            pattern: phonePattern,
            maxLength: 20,
        },
        { name: 'email', label: 'Электронная почта', type: 'email', maxLength: 120 },
        {
            name: 'channel',
            label: 'Предпочтительный канал',
            type: 'select',
            options: ['Телефон', 'Электронная почта', 'Личный приём'],
        },
        { name: 'hours', label: 'Удобное время связи', type: 'text', maxLength: 60 },
    ],
    family: [
        {
            name: 'marital',
            label: 'Семейное положение',
            type: 'select',
            options: ['В браке', 'Вне брака', 'Не указано'],
        },
        {
            name: 'household',
            label: 'Число проживающих совместно',
            type: 'text',
            pattern: '^([1-9]|[1-9][0-9])$',
            maxLength: 2,
        },
        { name: 'notes', label: 'Примечание о составе семьи', type: 'textarea', maxLength: 500 },
    ],
    education: [
        {
            name: 'level',
            label: 'Уровень образования',
            type: 'select',
            options: ['Среднее общее', 'Среднее профессиональное', 'Высшее', 'Не указано'],
        },
        { name: 'qualification', label: 'Квалификация', type: 'text', maxLength: 100 },
        { name: 'languages', label: 'Языки', type: 'text', maxLength: 120 },
    ],
    employment: [
        {
            name: 'employment',
            label: 'Статус занятости',
            type: 'select',
            options: ['Работает', 'Учится', 'Без работы', 'Пенсионер'],
        },
        { name: 'employer', label: 'Организация', type: 'text', maxLength: 120 },
        { name: 'position', label: 'Должность', type: 'text', maxLength: 100 },
        {
            name: 'since',
            label: 'Дата начала работы',
            type: 'date',
            min: '1900-01-01',
            max: currentDay,
        },
        {
            name: 'sector',
            label: 'Сфера деятельности',
            type: 'select',
            options: ['Образование', 'Промышленность', 'Услуги', 'ИТ', 'Другое'],
        },
    ],
    appeals: [
        {
            name: 'channel',
            label: 'Предпочтительный канал ответа',
            type: 'select',
            options: ['Телефон', 'Электронная почта', 'Письменный ответ'],
        },
        { name: 'notes', label: 'Уточнения по обращениям', type: 'textarea', maxLength: 500 },
    ],
    ...additionalFields,
} as const satisfies Record<Section, readonly Field[]>;

export type FieldName<S extends Section = Section> = (typeof schema)[S][number]['name'];
export type SectionValues = Partial<Record<FieldName, string>>;

export interface SectionSnapshot {
    values: SectionValues;
    revision: number;
}

export type SeedValues<S extends Section> = Record<FieldName<S>, string>;
export const fields: { [K in Section]: readonly (Field & { name: FieldName<K> })[] } = schema;

function isDate(value: string) {
    const match = /^\d{4}-\d{2}-\d{2}$/.test(value);
    if (!match) return false;
    const parsed = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function validateSection(section: Section, input: SectionValues) {
    const values: SectionValues = {};
    const errors: SectionValues = {};
    for (const field of fields[section]) {
        const value = input[field.name]?.trim() ?? '';
        values[field.name] = value;
        if (!value) {
            if (field.required) errors[field.name] = 'Заполните поле.';
            continue;
        }
        if (field.type === 'select') {
            if (!field.options.includes(value)) errors[field.name] = 'Выберите значение из списка.';
            continue;
        }
        if (field.maxLength && value.length > field.maxLength) {
            errors[field.name] = 'Не более ' + field.maxLength + ' символов.';
        } else if (
            field.type === 'date' &&
            (!isDate(value) || (field.min && value < field.min) || (field.max && value > field.max))
        ) {
            errors[field.name] = 'Укажите корректную дату.';
        } else if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            errors[field.name] = 'Укажите адрес в формате name@example.ru.';
        } else if (field.type === 'tel' && !/^\d{7,15}$/.test(value.replace(/\D/g, ''))) {
            errors[field.name] = 'Укажите от 7 до 15 цифр номера.';
        } else if (field.pattern && !new RegExp(field.pattern, 'u').test(value)) {
            errors[field.name] = 'Проверьте формат значения.';
        }
    }
    return { values, errors };
}
