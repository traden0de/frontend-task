import { ChartNoAxesColumnIncreasing, ContactRound, PanelsTopLeft, UsersRound } from 'lucide-react';
import { useEffect } from 'react';
import { Dashboard } from './pages/Dashboard';
import { Directory } from './pages/Directory';
import { Profile } from './pages/Profile';
import { useLocation } from './navigation';
import styles from './App.module.css';

export function App() {
    const { path, params } = useLocation();
    const isRegistry = path === 'citizens' || path.startsWith('citizens/');
    const profileId = /^citizens\/([0-9]+)$/.exec(path)?.[1];
    const inDirectory = isRegistry && profileId === undefined;
    const title = profileId ? 'Карточка гражданина' : isRegistry ? 'Граждане' : 'Обзор картотеки';

    useEffect(() => {
        document.title = title + ' | Картотека';
        window.scrollTo(0, 0);
        document.getElementById('main-content')?.focus({ preventScroll: true });
    }, [path, title]);

    return (
        <div className={styles.shell}>
            <a
                className="skip"
                href="#main-content"
                onClick={(event) => {
                    event.preventDefault();
                    document.getElementById('main-content')?.focus();
                }}
            >
                К основному содержимому
            </a>
            <aside className={styles.rail}>
                <a className={styles.brand} href="#overview" aria-label="Картотека, главная">
                    <span className={styles.brandMark}>
                        <PanelsTopLeft size={23} />
                    </span>
                    <span>
                        <strong>Картотека</strong>
                        <small>Реестр граждан</small>
                    </span>
                </a>
                <nav className={styles.nav} aria-label="Основная навигация">
                    <a href="#overview" aria-current={!isRegistry ? 'page' : undefined}>
                        <ChartNoAxesColumnIncreasing size={19} /> Обзор
                    </a>
                    <a href="#citizens" aria-current={isRegistry ? 'page' : undefined}>
                        <UsersRound size={19} /> Граждане
                    </a>
                </nav>
                <div className={styles.dataset}>
                    <span /> Учебные данные
                </div>
            </aside>

            <div className={styles.workspace}>
                <header className={styles.top}>
                    <div className={styles.breadcrumb}>
                        <ContactRound size={17} /> Реестр граждан <span> / </span>{' '}
                        <strong>{title}</strong>
                    </div>
                </header>
                <main className={styles.main} id="main-content" tabIndex={-1}>
                    {profileId !== undefined ? (
                        <Profile
                            key={profileId}
                            id={Number(profileId)}
                            backQuery={params.toString()}
                        />
                    ) : inDirectory ? (
                        <Directory params={params} />
                    ) : (
                        <Dashboard />
                    )}
                </main>
                <footer className={styles.footer}>
                    <span>Картотека граждан</span>
                    <span>Демонстрационная среда</span>
                </footer>
            </div>
        </div>
    );
}
