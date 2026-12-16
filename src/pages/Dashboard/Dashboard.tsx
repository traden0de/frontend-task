import { useCallback } from 'react';
import { Metric } from './Metric';
import {
    ArrowDownRight,
    ArrowUpRight,
    CalendarDays,
    ClipboardCheck,
    ShieldCheck,
    UsersRound,
} from 'lucide-react';
import { Failure } from '../../components/Failure';
import { Loading } from '../../components/Loading';
import { request } from '../../registry/client';
import { useRegistryResource } from '../../registry/useRegistryResource';
import { registryYear } from '../../registry/domain/model';
import { months, numberFormat } from '../../format';
import { registryLink } from '../../navigation';
import styles from './Dashboard.module.css';

export function Dashboard() {
    const load = useCallback(() => request('dashboard', null), []);
    const { data, error, retry } = useRegistryResource(load);
    const latest = data?.byMonth.at(-1) ?? 0;
    const previous = data?.byMonth.at(-2) ?? 0;
    const change = previous ? Math.round(((latest - previous) / previous) * 100) : 0;
    const scale = data ? Math.ceil(Math.max(...data.byMonth, 1) / 4000) * 4000 : 16000;
    const topRegion = data ? Math.max(...data.byRegion.map((item) => item.total), 1) : 1;

    return (
        <>
            <div className="page-heading">
                <div>
                    <h1>Обзор картотеки</h1>
                    <p>Показатели регистрации и распределение граждан по регионам</p>
                </div>
                <a className="button primary" href="#citizens">
                    Открыть картотеку <ArrowUpRight size={17} />
                </a>
            </div>
            {error && <Failure error={error} retry={retry} />}
            {!data && !error && <Loading label="Формируем показатели картотеки…" />}
            {data && (
                <>
                    <div className={styles.metrics}>
                        <Metric
                            icon={UsersRound}
                            value={data.total}
                            label="Всего граждан"
                            note={'Регистрации за ' + registryYear + ' год'}
                        />
                        <Metric
                            icon={ShieldCheck}
                            value={data.byStatus['На учёте']}
                            label="На учёте"
                            note={
                                Number((data.byStatus['На учёте'] / data.total) * 100)
                                    .toFixed(1)
                                    .replace('.', ',') + '% от всех записей'
                            }
                        />
                        <Metric
                            icon={ClipboardCheck}
                            value={data.byStatus['На проверке']}
                            label="На проверке"
                            note="Карточки в работе"
                        />
                        <Metric
                            icon={CalendarDays}
                            value={latest}
                            label="За декабрь"
                            note={'Регистрации за месяц, ' + registryYear}
                        />
                    </div>
                    <div className={styles.analytics}>
                        <section className={styles.chart} aria-labelledby="registration-chart">
                            <header className={styles.chartTop}>
                                <div>
                                    <h2 id="registration-chart">Динамика регистрации</h2>
                                    <p>Новые записи по месяцам · {registryYear}</p>
                                </div>
                                <span
                                    className={styles.change}
                                    title="Декабрь по сравнению с ноябрём"
                                >
                                    {change >= 0 ? (
                                        <ArrowUpRight size={15} />
                                    ) : (
                                        <ArrowDownRight size={15} />
                                    )}
                                    {change > 0 ? '+' : ''}
                                    {change}% <span>к ноябрю</span>
                                </span>
                            </header>
                            <div className={styles.plot}>
                                <div className={styles.axis} aria-hidden="true">
                                    {[scale, scale * 0.75, scale * 0.5, scale * 0.25, 0].map(
                                        (value) => (
                                            <span key={value}>
                                                {value ? value / 1000 + ' тыс.' : '0'}
                                            </span>
                                        ),
                                    )}
                                </div>
                                <ol className={styles.columns} aria-label="Регистрации по месяцам">
                                    {data.byMonth.map((value, index) => (
                                        <li key={months[index]}>
                                            <div className={styles.barSpace}>
                                                <span
                                                    className={
                                                        index === 11
                                                            ? styles.barCurrent
                                                            : styles.bar
                                                    }
                                                    style={{ height: (value / scale) * 100 + '%' }}
                                                    title={
                                                        months[index] +
                                                        ': ' +
                                                        numberFormat.format(value)
                                                    }
                                                />
                                            </div>
                                            <span className={styles.month}>{months[index]}</span>
                                            <span className="visually-hidden">
                                                : {numberFormat.format(value)}
                                            </span>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                            <details className={styles.monthValues}>
                                <summary>Показать значения по месяцам</summary>
                                <dl>
                                    {data.byMonth.map((value, index) => (
                                        <div key={months[index]}>
                                            <dt>{months[index]}</dt>
                                            <dd>{numberFormat.format(value)}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </details>
                        </section>
                        <section className={styles.chart} aria-labelledby="region-chart">
                            <header className={styles.chartTop}>
                                <div>
                                    <h2 id="region-chart">Граждане по регионам</h2>
                                    <p>По месту регистрации</p>
                                </div>
                            </header>
                            <ol className={styles.regionList}>
                                {data.byRegion.map(({ region, total }) => (
                                    <li key={region}>
                                        <a href={registryLink({ region, search: '', status: '' })}>
                                            <span className={styles.regionLine}>
                                                <span>{region}</span>
                                                <strong>{numberFormat.format(total)}</strong>
                                            </span>
                                            <span className={styles.track}>
                                                <span
                                                    style={{
                                                        width: (total / topRegion) * 100 + '%',
                                                    }}
                                                />
                                            </span>
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </section>
                    </div>
                    <section className={styles.breakdown} aria-labelledby="status-heading">
                        <h2 id="status-heading">Статусы карточек</h2>
                        <div className={styles.statuses}>
                            {Object.entries(data.byStatus).map(([status, value]) => (
                                <a
                                    key={status}
                                    href={registryLink({ status, search: '', region: '' })}
                                >
                                    <span>{status}</span>
                                    <strong>{numberFormat.format(value)}</strong>
                                    <ArrowUpRight size={16} />
                                </a>
                            ))}
                        </div>
                    </section>
                </>
            )}
        </>
    );
}
