import { watchChanges } from './client';
import { useEffect, useState } from 'react';

type Result<T> = { data: T; error?: never } | { error: string; data?: never };
type Completed<T> = { load: () => Promise<T>; revision: number; result: Result<T> };

export function useRegistryResource<T>(load: () => Promise<T>, citizenId?: number) {
    const [updates, setUpdates] = useState(0);
    useEffect(
        () =>
            watchChanges((id) => {
                if (citizenId === undefined || citizenId === id) setUpdates((value) => value + 1);
            }),
        [citizenId],
    );
    const [revision, setRevision] = useState(0);
    const [completed, setCompleted] = useState<Completed<T>>();
    useEffect(() => {
        let active = true;
        void load().then(
            (data) => {
                if (active) setCompleted({ load, revision, result: { data } });
            },
            (error: unknown) => {
                if (active)
                    setCompleted({
                        load,
                        revision,
                        result: {
                            error:
                                error instanceof Error
                                    ? error.message
                                    : 'Не удалось получить данные.',
                        },
                    });
            },
        );
        return () => {
            active = false;
        };
    }, [load, revision, updates]);
    const result =
        completed?.load === load && completed.revision === revision ? completed.result : undefined;
    return {
        refresh: () => setUpdates((value) => value + 1),
        data: result?.data,
        error: result?.error,
        retry: () => setRevision((value) => value + 1),
    };
}
