import { useCallback, useState } from 'react';
import type { FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Failure } from '../../components/Failure';
import { Loading } from '../../components/Loading';
import { request } from '../../registry/client';
import { fields, validateSection } from '../../registry/domain/fields';
import type { FieldName, SectionSnapshot, SectionValues } from '../../registry/domain/fields';
import { sectionLabels } from '../../registry/domain/model';
import type { Section } from '../../registry/domain/model';
import { useRegistryResource } from '../../registry/useRegistryResource';
import { birthDateLabel } from '../../format';
import { LinkedTable } from './LinkedTable';
import styles from './Profile.module.css';

interface Props {
    id: number;
    section: Section;
    draft?: SectionSnapshot;
    setDraft: (draft?: SectionSnapshot) => void;
    saving: boolean;
    setSaving: (saving: boolean) => void;
    onSave: () => void;
}

export function SectionPanel({ id, section, draft, setDraft, saving, setSaving, onSave }: Props) {
    const load = useCallback(() => request('section', { id, section }), [id, section]);
    const { data, error, retry, refresh } = useRegistryResource(load, id);
    const [errors, setErrors] = useState<SectionValues>({});
    const [message, setMessage] = useState('');
    const [saveError, setSaveError] = useState('');
    const snapshot = draft ?? data;
    const stale = draft && data && draft.revision !== data.revision;

    function change(name: FieldName, value: string) {
        if (!snapshot) return;
        setDraft({ revision: snapshot.revision, values: { ...snapshot.values, [name]: value } });
        setErrors((previous) => ({ ...previous, [name]: '' }));
        setMessage('');
        setSaveError('');
    }

    function discard() {
        setDraft();
        setErrors({});
        setSaveError('');
        refresh();
    }

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!draft || saving || stale) return;
        const { values, errors: issues } = validateSection(section, draft.values);
        setErrors(issues);
        setMessage('');
        setSaveError('');
        const invalid = Object.keys(issues)[0];
        if (invalid) {
            document.getElementById('profile-' + invalid)?.focus();
            return;
        }
        setSaving(true);
        try {
            await request('save', { id, section, values, revision: draft.revision });
            setDraft();
            onSave();
            retry();
            setMessage('Изменения сохранены.');
        } catch (reason) {
            refresh();
            setSaveError(
                reason instanceof Error ? reason.message : 'Не удалось сохранить изменения.',
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <section className={styles.panel} aria-labelledby="section-title">
            <header>
                <h2 id="section-title">{sectionLabels[section]}</h2>
            </header>
            {error && <Failure error={error} retry={retry} />}
            {!data && !error && <Loading />}
            {data && snapshot && (
                <>
                    <form onSubmit={submit} noValidate>
                        {stale && (
                            <div role="alert" className={styles.warning}>
                                Раздел изменён в другой вкладке. Ваш черновик сохранён на экране.
                                Скопируйте нужные правки перед загрузкой новой версии.
                                <button
                                    type="button"
                                    className="button secondary"
                                    onClick={discard}
                                >
                                    Сбросить черновик и обновить
                                </button>
                            </div>
                        )}
                        <fieldset
                            className={styles.form}
                            disabled={saving}
                            aria-label={sectionLabels[section]}
                        >
                            {fields[section].map((field) => {
                                const inputId = 'profile-' + field.name;
                                const issue = errors[field.name];
                                const value = snapshot.values[field.name] ?? '';
                                const date = field.type === 'date' && value;
                                const attributes = {
                                    id: inputId,
                                    value,
                                    required: field.required,
                                    'aria-invalid': Boolean(issue),
                                    'aria-describedby': issue
                                        ? inputId + '-error'
                                        : date
                                          ? inputId + '-date'
                                          : undefined,
                                };
                                return (
                                    <div
                                        key={field.name}
                                        className={field.type === 'textarea' ? styles.wide : ''}
                                    >
                                        <label htmlFor={inputId}>
                                            {field.label}
                                            {field.required && <span aria-hidden="true"> *</span>}
                                        </label>
                                        {field.type === 'select' ? (
                                            <select
                                                {...attributes}
                                                onChange={(event) =>
                                                    change(field.name, event.target.value)
                                                }
                                            >
                                                {!field.required && (
                                                    <option value="">Не выбрано</option>
                                                )}
                                                {field.options.map((option) => (
                                                    <option key={option}>{option}</option>
                                                ))}
                                            </select>
                                        ) : field.type === 'textarea' ? (
                                            <textarea
                                                {...attributes}
                                                maxLength={field.maxLength}
                                                rows={3}
                                                onChange={(event) =>
                                                    change(field.name, event.target.value)
                                                }
                                            />
                                        ) : (
                                            <input
                                                {...attributes}
                                                type={field.type}
                                                min={field.min}
                                                max={field.max}
                                                maxLength={field.maxLength}
                                                onChange={(event) =>
                                                    change(field.name, event.target.value)
                                                }
                                            />
                                        )}
                                        {date && !issue && (
                                            <small className={styles.date} id={inputId + '-date'}>
                                                {birthDateLabel(date)}
                                            </small>
                                        )}
                                        {issue && (
                                            <small id={inputId + '-error'} className={styles.error}>
                                                {issue}
                                            </small>
                                        )}
                                    </div>
                                );
                            })}
                        </fieldset>
                        <div className={styles.actions}>
                            <button
                                type="submit"
                                className="button primary"
                                disabled={!draft || saving || stale}
                            >
                                <Save size={16} />
                                {saving ? 'Сохранение…' : 'Сохранить изменения'}
                            </button>
                            {draft && (
                                <button
                                    className="button secondary"
                                    type="button"
                                    disabled={saving}
                                    onClick={discard}
                                >
                                    Отменить
                                </button>
                            )}
                            {message && <span role="status">{message}</span>}
                            {saveError && !stale && (
                                <span className={styles.error} role="alert">
                                    {saveError}
                                </span>
                            )}
                        </div>
                    </form>
                    <LinkedTable id={id} section={section} />
                </>
            )}
        </section>
    );
}
