import { useCallback, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Failure } from '../../components/Failure';
import { Loading } from '../../components/Loading';
import { request } from '../../registry/client';
import { tableTitles } from '../../registry/domain/relatedTableTitles';
import { linkedPageSize } from '../../registry/domain/model';
import type { Section } from '../../registry/domain/model';
import { useRegistryResource } from '../../registry/useRegistryResource';
import styles from './Profile.module.css';

interface Props {
    id: number;
    section: Section;
}

export function LinkedTableRows({ id, section }: Props) {
    const [offset, setOffset] = useState(0);
    const load = useCallback(
        () =>
            request('related', {
                id,
                section,
                offset,
                limit: linkedPageSize,
            }),
        [id, section, offset],
    );
    const { data: table, error, retry } = useRegistryResource(load, id);
    if (error) return <Failure error={error} retry={retry} />;
    if (!table) return <Loading />;
    if (!table.total) return <p>Связанных записей нет.</p>;
    const end = offset + table.rows.length;
    return (
        <>
            <div
                className={styles.tableWrap}
                role="region"
                tabIndex={0}
                aria-label={tableTitles[section]}
            >
                <table>
                    <thead>
                        <tr>
                            {table.columns.map((column) => (
                                <th key={column} scope="col">
                                    {column}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {table.rows.map((cells, row) => (
                            <tr key={offset + row}>
                                {cells.map((cell, index) => (
                                    <td
                                        key={table.columns[index]}
                                        data-label={table.columns[index]}
                                    >
                                        {cell}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {table.total > linkedPageSize && (
                <div className={styles.actions}>
                    <button
                        type="button"
                        className="button secondary icon"
                        disabled={!offset}
                        onClick={() => setOffset(offset - linkedPageSize)}
                        aria-label="Предыдущие строки"
                    >
                        <ChevronLeft size={17} />
                    </button>
                    <span aria-live="polite">
                        {offset + 1}–{end} из {table.total}
                    </span>
                    <button
                        type="button"
                        className="button secondary icon"
                        disabled={end >= table.total}
                        onClick={() => setOffset(end)}
                        aria-label="Следующие строки"
                    >
                        <ChevronRight size={17} />
                    </button>
                </div>
            )}
        </>
    );
}
