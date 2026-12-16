import { LoaderCircle } from 'lucide-react';
import styles from './Loading.module.css';

export function Loading({ label = 'Загрузка данных…' }: { label?: string }) {
    return (
        <div className={styles.state} role="status">
            <LoaderCircle className={styles.spin} size={22} />
            {label}
        </div>
    );
}
