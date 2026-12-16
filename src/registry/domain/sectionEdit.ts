import { validateSection } from './fields';
import type { SectionValues } from './fields';
import { regions, statuses } from './model';
import type { Citizen, Section } from './model';

export function prepareUpdate(citizen: Citizen, section: Section, input: SectionValues) {
    const { values, errors } = validateSection(section, input);
    if (Object.keys(errors).length > 0) throw new Error('Проверьте значения полей.');
    if (section === 'identity') {
        const status = statuses.find((item) => item === values.status);
        const { lastName, firstName, middleName, birthDate } = values;
        if (status && lastName && firstName && middleName !== undefined && birthDate) {
            return {
                values,
                citizen: { ...citizen, status, lastName, firstName, middleName, birthDate },
            };
        }
    }
    if (section === 'address') {
        const region = regions.find((item) => item === values.region);
        if (region) return { values, citizen: { ...citizen, region } };
    }
    return { values, citizen };
}
