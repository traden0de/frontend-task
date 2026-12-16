import { ArrowLeft } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useDraftGuard } from '../../navigation';
import { SectionPanel } from './SectionPanel';
import { Failure } from '../../components/Failure';
import { Loading } from '../../components/Loading';
import { StatusTag } from '../../components/StatusTag';
import { request } from '../../registry/client';
import { citizenCode, citizenName, sectionLabels, sections } from '../../registry/domain/model';
import type { SectionSnapshot } from '../../registry/domain/fields';
import type { Section } from '../../registry/domain/model';
import { useRegistryResource } from '../../registry/useRegistryResource';
import { birthDateLabel } from '../../format';
import styles from './Profile.module.css';

export function Profile({ id, backQuery }: { id: number; backQuery: string }) {
    const load = useCallback(() => request('citizen', { id }), [id]);
    const { data: citizen, error, retry, refresh } = useRegistryResource(load, id);
    const [section, setSection] = useState<Section>('identity');
    const [saving, setSaving] = useState(false);
    const [drafts, setDrafts] = useState<Partial<Record<Section, SectionSnapshot>>>({});
    useDraftGuard(Object.values(drafts).some(Boolean));
    function setDraft(values: SectionSnapshot | undefined) {
        setDrafts((existing) => ({ ...existing, [section]: values }));
    }

    function sectionButton(key: Section) {
        return (
            <button
                key={key}
                type="button"
                disabled={saving}
                onClick={() => setSection(key)}
                aria-current={section === key ? 'true' : undefined}
            >
                {sectionLabels[key]}
                {drafts[key] && (
                    <span className={styles.unsaved} title="Есть несохранённые изменения">
                        {' '}
                        •
                    </span>
                )}
            </button>
        );
    }

    return (
        <>
            <a className={styles.back} href={'#citizens' + (backQuery ? '?' + backQuery : '')}>
                <ArrowLeft size={17} /> К списку граждан
            </a>
            {error && <Failure error={error} retry={retry} />}
            {!citizen && !error && <Loading label="Открываем карточку…" />}
            {citizen && (
                <>
                    <div className={styles.hero}>
                        <span className={styles.avatar} aria-hidden="true">
                            {citizen.firstName[0]}
                            {citizen.lastName[0]}
                        </span>
                        <div>
                            <p>{citizenCode(citizen.id)}</p>
                            <h1>{citizenName(citizen)}</h1>
                            <span>
                                {birthDateLabel(citizen.birthDate)} · {citizen.region}
                            </span>
                        </div>
                        <StatusTag status={citizen.status} />
                    </div>
                    <div className={styles.layout}>
                        <nav className={styles.sections} aria-label="Разделы карточки">
                            {sections.slice(0, 7).map(sectionButton)}
                            <details className={styles.additional}>
                                <summary>
                                    Другие разделы
                                    {sections.slice(7).some((key) => drafts[key]) && ' •'}
                                </summary>
                                <div>{sections.slice(7).map(sectionButton)}</div>
                            </details>
                        </nav>
                        <SectionPanel
                            key={section}
                            id={id}
                            section={section}
                            draft={drafts[section]}
                            saving={saving}
                            setSaving={setSaving}
                            setDraft={setDraft}
                            onSave={refresh}
                        />
                    </div>
                </>
            )}
        </>
    );
}
