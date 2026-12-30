import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { fetchOntology } from './ontologySlice';

/** Разделы и понятия. Хук можно вызывать в любом числе компонентов, запрос всё равно будет один. */
export function useOntology() {
  const dispatch = useAppDispatch();
  const { data, request } = useAppSelector((state) => state.ontology);
  useEffect(() => {
    if (request.status === 'idle') void dispatch(fetchOntology());
  }, [dispatch, request.status]);
  return { ...data, request, retry: () => void dispatch(fetchOntology()) };
}
