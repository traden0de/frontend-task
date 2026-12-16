import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useCallback } from 'react';
import { FilterForm } from './FilterForm';
import { Failure } from '../../components/Failure';
import { Loading } from '../../components/Loading';
import { StatusTag } from '../../components/StatusTag';
import { request } from '../../registry/client';
import { citizenCode, citizenName, pageSize, regions, statuses } from '../../registry/domain/model';
import { useRegistryResource } from '../../registry/useRegistryResource';
import { birthDateLabel, numberFormat } from '../../format';
import { registryLink } from '../../navigation';
import styles from './Directory.module.css';

export function Directory({ params }: { params: URLSearchParams }) {
    const search = (params.get('q') ?? '').slice(0, 100);
    const region = regions.find((value) => value === params.get('region')) ?? '';
    const status = statuses.find((value) => value === params.get('status')) ?? '';
    const requestedPage = Math.max(1, Number(params.get('page')) || 1);
    const load = useCallback(
        () =>
            request('list', {
                filters: { search, region, status },
                page: requestedPage,
            }),
        [search, region, status, requestedPage],
    );
    const { data, error, retry } = useRegistryResource(load);
    const filters = { search, region, status };
    const filterKey = registryLink(filters);
    const page = data?.page ?? 1;
    const last = Math.max(1, Math.ceil((data?.matched ?? 0) / pageSize));
    const backQuery = registryLink(filters, page).split('?')[1];
    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Граждане</h1>
                    <p>Реестр учётных карточек</p>
                </div>
            </div>
            <section className={styles.registry} aria-labelledby="registry-title">
                <div className={styles.header}>
                    <h2 id="registry-title">Список граждан</h2>
                    {data && (
                        <span aria-live="polite">
                            Всего в реестре: <strong>{numberFormat.format(data.total)}</strong>
                        </span>
                    )}
                </div>
                <FilterForm key={filterKey} filters={filters} />
                {error && <Failure error={error} retry={retry} />}
                {!data && !error && <Loading label="Загружаем записи…" />}
                {data && data.items.length === 0 && (
                    <div className={styles.empty}>
                        <Search size={25} />
                        <h3>Граждане не найдены</h3>
                        <p>Измените запрос или сбросьте фильтры.</p>
                        <a className="button secondary" href="#citizens">
                            Сбросить фильтры
                        </a>
                    </div>
                )}
                {data && data.items.length > 0 && (
                    <>
                        <div
                            className={styles.tableWrap}
                            tabIndex={0}
                            role="region"
                            aria-label="Список граждан"
                        >
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th scope="col">ФИО</th>
                                        <th scope="col">Дата рождения</th>
                                        <th scope="col">Регион</th>
                                        <th scope="col">Статус</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.items.map((citizen) => (
                                        <tr key={citizen.id}>
                                            <th scope="row">
                                                <a
                                                    href={
                                                        '#citizens/' +
                                                        citizen.id +
                                                        (backQuery ? '?' + backQuery : '')
                                                    }
                                                >
                                                    {citizenName(citizen)}
                                                </a>
                                                <small>{citizenCode(citizen.id)}</small>
                                            </th>
                                            <td>
                                                <time dateTime={citizen.birthDate}>
                                                    {birthDateLabel(citizen.birthDate)}
                                                </time>
                                            </td>
                                            <td>{citizen.region}</td>
                                            <td>
                                                <StatusTag status={citizen.status} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className={styles.pagination}>
                            <span aria-live="polite">
                                {numberFormat.format((page - 1) * pageSize + 1)}–
                                {numberFormat.format(Math.min(page * pageSize, data.matched))} из{' '}
                                {numberFormat.format(data.matched)}
                            </span>
                            <nav aria-label="Страницы списка">
                                <button
                                    className="button secondary icon"
                                    type="button"
                                    aria-label="Предыдущая страница"
                                    disabled={page === 1}
                                    onClick={() => {
                                        window.location.hash = registryLink(filters, page - 1);
                                    }}
                                >
                                    <ChevronLeft size={18} />
                                </button>
                                <span>
                                    {numberFormat.format(page)} / {numberFormat.format(last)}
                                </span>
                                <button
                                    className="button secondary icon"
                                    type="button"
                                    aria-label="Следующая страница"
                                    disabled={page === last}
                                    onClick={() => {
                                        window.location.hash = registryLink(filters, page + 1);
                                    }}
                                >
                                    <ChevronRight size={18} />
                                </button>
                            </nav>
                        </div>
                    </>
                )}
            </section>
        </>
    );
}
