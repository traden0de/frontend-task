import { Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { regions, statuses } from '../../registry/domain/model';
import type { Filters } from '../../registry/domain/model';
import { registryLink } from '../../navigation';
import styles from './Directory.module.css';

export function FilterForm({ filters }: { filters: Filters }) {
    const [searchText, setSearchText] = useState(filters.search);
    const [region, setRegion] = useState(filters.region);
    const [status, setStatus] = useState(filters.status);
    function apply(event: FormEvent) {
        event.preventDefault();
        window.location.hash = registryLink({ search: searchText.trim(), region, status });
    }
    return (
        <form className={styles.filters} onSubmit={apply}>
            <label className={styles.search}>
                Поиск
                <span>
                    <Search size={17} />
                    <input
                        type="search"
                        value={searchText}
                        placeholder="ФИО или номер карточки"
                        maxLength={100}
                        onChange={(event) => setSearchText(event.target.value)}
                    />
                </span>
            </label>
            <label>
                Регион
                <select value={region} onChange={(event) => setRegion(event.target.value)}>
                    <option value="">Все регионы</option>
                    {regions.map((value) => (
                        <option key={value}>{value}</option>
                    ))}
                </select>
            </label>
            <label>
                Статус
                <select value={status} onChange={(event) => setStatus(event.target.value)}>
                    <option value="">Все статусы</option>
                    {statuses.map((value) => (
                        <option key={value}>{value}</option>
                    ))}
                </select>
            </label>
            <button type="submit" className="button primary">
                Найти
            </button>
            <a
                href="#citizens"
                className="button secondary"
                onClick={() => {
                    setSearchText('');
                    setRegion('');
                    setStatus('');
                }}
            >
                Сбросить
            </a>
        </form>
    );
}
