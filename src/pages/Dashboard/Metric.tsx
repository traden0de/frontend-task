import type { LucideIcon } from 'lucide-react';
import { numberFormat } from '../../format';
import styles from './Dashboard.module.css';

export function Metric({
    icon: Icon,
    value,
    label,
    note,
}: {
    icon: LucideIcon;
    value: number;
    label: string;
    note: string;
}) {
    return (
        <article className={styles.metric}>
            <div>
                <p>{label}</p>
                <Icon size={20} />
            </div>
            <strong>{numberFormat.format(value)}</strong>
            <small>{note}</small>
        </article>
    );
}
