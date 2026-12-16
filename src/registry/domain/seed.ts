import type { SeedValues, SectionValues } from './fields';
import { regions, registryYear } from './model';
import type { Citizen, Section } from './model';

const men = [
    'Александр',
    'Дмитрий',
    'Артём',
    'Михаил',
    'Иван',
    'Максим',
    'Никита',
    'Андрей',
    'Сергей',
    'Кирилл',
    'Павел',
    'Егор',
    'Владимир',
    'Роман',
    'Илья',
    'Олег',
];
const women = [
    'Елена',
    'Анна',
    'Мария',
    'Екатерина',
    'Дарья',
    'Алина',
    'Ольга',
    'Ирина',
    'Софья',
    'Наталья',
    'Полина',
    'Виктория',
    'Ксения',
    'Юлия',
    'Анастасия',
    'Валерия',
];
const surnames = [
    'Иванов',
    'Петров',
    'Соколова',
    'Кузнецова',
    'Смирнов',
    'Волков',
    'Павлова',
    'Морозов',
    'Алексеева',
    'Лебедев',
    'Крылова',
    'Егорова',
    'Новиков',
    'Васильева',
    'Орлов',
    'Макарова',
    'Романов',
    'Фёдорова',
    'Виноградов',
    'Киселёва',
    'Никитин',
    'Семёнова',
];
const fathers = [
    'Александр',
    'Дмитрий',
    'Андрей',
    'Иван',
    'Виктор',
    'Сергей',
    'Михаил',
    'Пётр',
    'Николай',
    'Валерий',
    'Олег',
    'Роман',
];
const cities = ['Москва', 'Балашиха', 'Санкт-Петербург', 'Екатеринбург', 'Казань', 'Краснодар'];
const streets = ['Лесная', 'Центральная', 'Молодёжная', 'Набережная', 'Парковая', 'Садовая'];
const registrationWeights = [6, 8, 8, 10, 9, 10, 9, 6, 11, 12, 10, 11];
const regionWeights = [32, 24, 17, 11, 9, 7];

export function hash(id: number, salt: number) {
    let bits = Math.imul(id + salt * 397, 0x45d9f3b);
    bits = Math.imul(bits ^ (bits >>> 16), 0x45d9f3b);
    return (bits ^ (bits >>> 16)) >>> 0;
}

export function pick<T>(items: readonly T[], id: number, salt: number) {
    const item = items[hash(id, salt) % items.length];
    if (item === undefined) throw new Error('Пустой справочник.');
    return item;
}

function weightedIndex(weights: readonly number[], hashValue: number) {
    let remainder = hashValue % weights.reduce((sum, weight) => sum + weight, 0);
    for (const [index, weight] of weights.entries()) {
        remainder -= weight;
        if (remainder < 0) return index;
    }
    throw new Error('Пустой справочник.');
}

export function isoDate(year: number, month: number, day: number) {
    return [year, String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

export function createCitizen(id: number): Citizen {
    const female = hash(id, 12) % 100 < 53;
    const lastName = pick(surnames, id, 1).replace(/а$/, '') + (female ? 'а' : '');
    const father = pick(fathers, id, 3);
    const middleStem = father === 'Пётр' ? 'Петр' : father.replace(/[йь]$/, '');
    const region = regions[weightedIndex(regionWeights, hash(id, 4))] ?? regions[0];
    const statusValue = hash(id, 5) % 100;

    return {
        id,
        firstName: pick(female ? women : men, id, 2),
        lastName,
        middleName:
            middleStem +
            (/[йь]$/.test(father) ? (female ? 'евна' : 'евич') : female ? 'овна' : 'ович'),
        birthDate: isoDate(
            1945 + (hash(id, 6) % 64),
            1 + (hash(id, 7) % 12),
            1 + (hash(id, 8) % 28),
        ),
        region,
        status: statusValue < 81 ? 'На учёте' : statusValue < 94 ? 'На проверке' : 'Архив',
        registeredMonth: 1 + weightedIndex(registrationWeights, hash(id, 9)),
    };
}

export function registrationDate(citizen: Citizen) {
    return isoDate(registryYear, citizen.registeredMonth, 1 + (hash(citizen.id, 11) % 14));
}

export function educationRecord(citizen: Citizen) {
    const year = Number(citizen.birthDate.slice(0, 4));
    const options = [
        { level: 'Среднее общее', duration: 17, school: 'Общеобразовательная школа' },
        { level: 'Среднее профессиональное', duration: 19, school: 'Профессиональный колледж' },
        { level: 'Высшее', duration: 22, school: 'Городской университет' },
    ].filter((option) => year + option.duration <= registryYear);
    const { level, school, duration } = pick(options, citizen.id, 21);
    return { level, school, year: String(year + duration) };
}

export function familyRecord(citizen: Citizen) {
    const married = hash(citizen.id, 19) % 3 !== 0;
    const female = women.includes(citizen.firstName);
    const familyName = citizen.lastName.replace(/а$/, '') + (female ? '' : 'а');
    const spouse = familyName + ' ' + pick(female ? men : women, citizen.id, 20);
    return { married, spouse, relation: female ? 'Супруг' : 'Супруга' };
}

export function createSection(citizen: Citizen, section: Section): SectionValues {
    const { id, lastName, firstName, middleName, birthDate, status, region } = citizen;
    const city = cities[regions.indexOf(region)] ?? 'Москва';
    const registration = registrationDate(citizen);
    switch (section) {
        case 'identity':
            return {
                lastName,
                firstName,
                middleName,
                birthDate,
                status,
                birthPlace: city,
                gender: women.includes(firstName) ? 'Женский' : 'Мужской',
                citizenship: 'Российская Федерация',
                notes: '',
            } satisfies SeedValues<'identity'>;
        case 'address':
            return {
                region,
                city,
                street: pick(streets, id, 15),
                building: String(1 + (hash(id, 16) % 60)),
                apartment: String(1 + (hash(id, 17) % 120)),
                postalCode: String(100000 + (hash(id, 18) % 500000)),
                registration: 'Постоянная',
                since: registration,
            } satisfies SeedValues<'address'>;
        case 'contacts':
            return {
                phone: '',
                additionalPhone: '',
                email: 'citizen-' + id + '@example.invalid',
                channel: 'Электронная почта',
                hours: 'Будни, 10:00–18:00',
            } satisfies SeedValues<'contacts'>;
        case 'family': {
            const { married } = familyRecord(citizen);
            return {
                marital: married ? 'В браке' : 'Вне брака',
                household: married ? '2' : '1',
                notes: '',
            } satisfies SeedValues<'family'>;
        }
        case 'education': {
            const { level } = educationRecord(citizen);
            return {
                level,
                qualification: level === 'Высшее' ? 'Бакалавр' : '',
                languages: 'Русский',
            } satisfies SeedValues<'education'>;
        }
        case 'employment': {
            const retired = registryYear - Number(birthDate.slice(0, 4)) >= 65;
            return {
                employment: retired ? 'Пенсионер' : 'Работает',
                employer: retired ? '' : 'Учебная организация «Контур»',
                position: retired ? '' : 'Специалист',
                since: retired
                    ? ''
                    : isoDate(Math.max(Number(birthDate.slice(0, 4)) + 18, 2001), 9, 1),
                sector: retired ? '' : 'Услуги',
            } satisfies SeedValues<'employment'>;
        }
        case 'appeals':
            return { channel: 'Электронная почта', notes: '' } satisfies SeedValues<'appeals'>;
        case 'residence':
            return { region, locality: city, since: registration } satisfies Partial<
                SeedValues<'residence'>
            >;
        case 'mail':
            return { city, recipient: lastName + ' ' + firstName } satisfies Partial<
                SeedValues<'mail'>
            >;
        case 'notifications':
            return {
                method: 'Личный кабинет',
                frequency: 'По событию',
                language: 'Русский',
                start: registration,
            } satisfies Partial<SeedValues<'notifications'>>;
        case 'verification':
            return { source: 'Заявление гражданина', received: registration } satisfies Partial<
                SeedValues<'verification'>
            >;
        default:
            return {};
    }
}
