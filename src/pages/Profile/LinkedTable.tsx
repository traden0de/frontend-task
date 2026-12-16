import { useState } from 'react';
import { tableTitles } from '../../registry/domain/relatedTableTitles';
import type { Section } from '../../registry/domain/model';
import { LinkedTableRows } from './LinkedTableRows';
import styles from './Profile.module.css';

interface Props {
    id: number;
    section: Section;
}

export function LinkedTable({ id, section }: Props) {
    const [expanded, setExpanded] = useState(false);
    return (
        <section className={styles.related}>
            <h3>
                <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpanded(!expanded)}
                >
                    {tableTitles[section]}
                    <span aria-hidden="true">{expanded ? '−' : '+'}</span>
                </button>
            </h3>
            {expanded && <LinkedTableRows id={id} section={section} />}
        </section>
    );
}
