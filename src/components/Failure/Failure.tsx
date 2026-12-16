import { CircleAlert } from 'lucide-react';
import styles from './Failure.module.css';

export function Failure({ error, retry }: { error: string; retry: () => void }) {
    return (
        <div className={styles.state} role="alert">
            <CircleAlert size={22} />
            <p>{error}</p>
            <button className="button secondary" onClick={retry}>
                Повторить
            </button>
        </div>
    );
}
