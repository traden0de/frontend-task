import assert from 'node:assert/strict';
import test from 'node:test';
import { fields, currentDay, validateSection } from './fields';
import { citizenCount, Registry } from './registry';
import { relatedPage } from './related';
import { tableTitles } from './relatedTableTitles';
import { prepareUpdate } from './sectionEdit';
import { educationRecord } from './seed';
import { citizenCode, linkedPageSize, pageSize, registryYear, sections } from './model';

const none = { search: '', status: '', region: '' };
const registry = new Registry();

test('данные разбиты на страницы, доступна последняя из 120 000 записей', () => {
    const beginning = registry.list(none, 1);
    assert.equal(beginning.total, citizenCount);
    assert.equal(beginning.items.length, pageSize);
    assert.equal(beginning.items[0]?.id, 1);
    const end = registry.list(none, 1000000);
    assert.equal(end.page, 10000);
    assert.equal(end.items.at(-1)?.id, citizenCount);
});

test('поиск по номеру, ФИО и атрибутам использует те же данные, что и карточка', () => {
    const citizen = registry.get(120000);
    const result = registry.list(
        {
            search:
                '  ' +
                citizenCode(citizen.id).toLowerCase() +
                '  ' +
                citizen.firstName.toUpperCase(),
            status: citizen.status,
            region: citizen.region,
        },
        1,
    );
    assert.deepEqual(result.items, [citizen]);
    assert.equal(result.matched, 1);
    assert.equal(registry.list({ ...none, search: 'нет подобной записи 9999999' }, 1).matched, 0);
    assert.throws(() => registry.get(0), /не найден/);
});

test('показатели охватывают все записи и реагируют на обновление карточки', () => {
    const demo = new Registry(new Map(), 80);
    const original = demo.get(1);
    const initial = demo.dashboard();
    const status = original.status === 'Архив' ? 'На учёте' : 'Архив';
    const after = prepareUpdate(original, 'identity', {
        ...demo.section(1, 'identity', undefined).values,
        lastName: '  Тестов ',
        status,
    });
    demo.update(after.citizen);
    assert.equal(demo.list({ ...none, search: 'тестов', status }, 1).items[0]?.id, 1);
    const updated = demo.dashboard();
    assert.equal(updated.byStatus[status], initial.byStatus[status] + 1);
    assert.equal(
        updated.byRegion.reduce((sum, group) => sum + group.total, 0),
        80,
    );
    assert.equal(
        updated.byMonth.reduce((sum, month) => sum + month, 0),
        80,
    );
});

test('проверяет обязательные поля, справочники, даты и формат контактов', () => {
    const identity = registry.section(3, 'identity', undefined).values;
    const { errors } = validateSection('identity', {
        ...identity,
        firstName: '  ',
        status: 'новый',
        birthDate: '2000-02-31',
    });
    assert.deepEqual(Object.keys(errors).sort(), ['birthDate', 'firstName', 'status']);
    assert.deepEqual(
        validateSection('identity', { ...identity, birthDate: currentDay }).errors,
        {},
    );
    assert.ok(validateSection('contacts', { email: 'bad email' }).errors.email);
    assert.ok(
        validateSection('address', { region: 'Москва', city: 'Москва', postalCode: '12345' }).errors
            .postalCode,
    );
});

test('проверяет цифры, разделители и оба необязательных телефона', () => {
    for (const phone of ['-------', '( ) ( )', '123-456', '1234567890123456']) {
        assert.ok(validateSection('contacts', { phone }).errors.phone);
        assert.ok(validateSection('contacts', { additionalPhone: phone }).errors.additionalPhone);
    }
    for (const phone of ['', '+7 (999) 123-45-67', '1234567']) {
        assert.deepEqual(validateSection('contacts', { phone }).errors, {});
    }
});

test('нет будущих дат окончания у всех граждан', () => {
    for (let id = 1; id <= citizenCount; id++) {
        assert.ok(Number(educationRecord(registry.get(id)).year) <= registryYear);
    }
});

test('схема и связанные записи выдаются по разделам и страницам', () => {
    assert.equal(sections.length, 20);
    assert.equal(new Set(Object.values(tableTitles)).size, 20);
    assert.equal(
        sections.reduce((sum, section) => sum + fields[section].length, 0),
        152,
    );
    for (const section of sections) {
        const data = registry.section(1, section, undefined);
        assert.equal('rows' in data, false);
        assert.deepEqual(validateSection(section, data.values).errors, {});
        assert.equal(
            new Set(fields[section].map((field) => field.name)).size,
            fields[section].length,
        );
        const page = relatedPage({ section, id: 1, limit: linkedPageSize, offset: 0 });
        assert.ok(page.rows.length <= linkedPageSize);
        assert.ok(page.rows.every((row) => row.length === page.columns.length));
    }
    const input = { section: 'notifications', id: 1, limit: linkedPageSize, offset: 0 } as const;
    const first = relatedPage(input);
    const second = relatedPage({ ...input, offset: linkedPageSize });
    assert.equal(first.rows.length, linkedPageSize);
    assert.equal(second.rows.length, linkedPageSize);
    assert.equal(new Set([...first.rows, ...second.rows].map(([key]) => key)).size, 16);
    assert.deepEqual(relatedPage({ ...input, offset: first.total }).rows, []);
    assert.throws(() => relatedPage({ ...input, limit: 500 }));
});
