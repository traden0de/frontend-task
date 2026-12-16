export const numberFormat = new Intl.NumberFormat('ru-RU');

export function birthDateLabel(value: string) {
    return value.split('-').reverse().join('.');
}

export const months = [
    'Янв',
    'Фев',
    'Мар',
    'Апр',
    'Май',
    'Июн',
    'Июл',
    'Авг',
    'Сен',
    'Окт',
    'Ноя',
    'Дек',
];
