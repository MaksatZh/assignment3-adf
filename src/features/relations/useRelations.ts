import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { fetchRelation, fetchRelations, invalidateRelations, type ListView } from './relationsSlice';

/**
 * Связывает адрес страницы с данными: изменился search, прошлый запрос отменён, отправлен новый.
 * Повторные и ненужные запросы отсекает condition внутри fetchRelations.
 */
export function useRelationList(view: ListView, search: string) {
  const dispatch = useAppDispatch();
  const list = useAppSelector((state) => state.relations.lists[view]);
  const version = useAppSelector((state) => state.relations.version);

  useEffect(() => {
    const request = dispatch(fetchRelations({ view, search }));
    return () => request.abort();
  }, [dispatch, view, search, version]);

  return { ...list, reload: useCallback(() => void dispatch(invalidateRelations()), [dispatch]) };
}

export function useRelation(id: string) {
  const dispatch = useAppDispatch();
  const detail = useAppSelector((state) => state.relations.detail);

  useEffect(() => {
    const request = dispatch(fetchRelation(id));
    return () => request.abort();
  }, [dispatch, id]);

  return {
    request: detail.request,
    // На первой отрисовке в store ещё может лежать прошлая связь.
    item: detail.id === id ? detail.item : null,
    reload: useCallback(() => void dispatch(fetchRelation(id)), [dispatch, id]),
  };
}
