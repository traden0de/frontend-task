import styles from './StatusTag.module.css';

export function StatusTag({ status }: { status: string }) {
    const className =
        status === 'На учёте'
            ? styles.active
            : status === 'На проверке'
              ? styles.review
              : styles.archived;
    return <span className={styles.tag + ' ' + className}>{status}</span>;
}
