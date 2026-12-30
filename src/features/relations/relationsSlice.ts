import { createSlice } from '@reduxjs/toolkit';
import {
  createApiThunk, failRequest, finishRequest, idle, startRequest,
  type AsyncState, type NewRelation, type Relation, type RelationPage, type ReviewDecision,
} from '@/shared/api';

/** Три списка живут отдельно: каталог, очередь эксперта и связи одного понятия. */
export type ListView = 'catalog' | 'review' | 'concept';

interface ListState {
  request: AsyncState;
  /** Строка запроса, для которой загружены (или загружаются) данные. */
  search: string | null;
  data: RelationPage | null;
  fetchedAt: number;
}

interface RelationsState {
  lists: Record<ListView, ListState>;
  /** Растёт после каждого изменения данных. Открытые списки видят это и загружаются заново. */
  version: number;
  detail: { request: AsyncState; id: string | null; item: Relation | null };
  review: AsyncState;
}

/** Сколько миллисекунд список считается свежим и не запрашивается повторно. */
export const FRESH_MS = 30_000;

const emptyList: ListState = { request: idle, search: null, data: null, fetchedAt: 0 };
const initialState: RelationsState = {
  lists: { catalog: emptyList, review: emptyList, concept: emptyList },
  version: 0,
  detail: { request: idle, id: null, item: null },
  review: idle,
};

const own = (state: unknown) => (state as { relations: RelationsState }).relations;

export const fetchRelations = createApiThunk(
  'relations/fetchList',
  (api, { search }: { view: ListView; search: string }, signal) => api.get<RelationPage>(`/relations?${search}`, signal),
  ({ view, search }, state) => {
    const list = own(state).lists[view];
    const fresh = list.request.status === 'succeeded' && list.search === search && Date.now() - list.fetchedAt < FRESH_MS;
    return !fresh;
  },
);

export const fetchRelation = createApiThunk('relations/fetchOne', (api, id: string, signal) =>
  api.get<Relation>(`/relations/${encodeURIComponent(id)}`, signal),
);

export const proposeRelation = createApiThunk('relations/propose', (api, relation: NewRelation) => api.post<Relation>('/relations', relation));

export const reviewRelation = createApiThunk(
  'relations/review',
  (api, { id, ...decision }: ReviewDecision & { id: string }) => api.post<Relation>(`/relations/${encodeURIComponent(id)}/review`, decision),
  (_, state) => own(state).review.status !== 'loading',
);

const conceptOf = (search: string | null) => new URLSearchParams(search ?? '').get('concept');

const relationsSlice = createSlice({
  name: 'relations',
  initialState,
  reducers: {
    /** Помечает все списки устаревшими. */
    invalidateRelations(state) {
      state.version += 1;
      Object.values(state.lists).forEach((list) => (list.fetchedAt = 0));
    },
  },
  extraReducers: (builder) => {
    const invalidate = (state: RelationsState) =>
      relationsSlice.caseReducers.invalidateRelations(state);

    builder
      .addCase(fetchRelations.pending, (state, { meta }) => {
        const list = state.lists[meta.arg.view];
        // Старые строки остаются на экране до ответа, но не при переходе к другому понятию.
        if (conceptOf(list.search) !== conceptOf(meta.arg.search)) list.data = null;
        list.search = meta.arg.search;
        startRequest(list.request, meta.requestId);
      })
      .addCase(fetchRelations.fulfilled, (state, { meta, payload }) => {
        const list = state.lists[meta.arg.view];
        if (!finishRequest(list.request, meta)) return;
        list.data = payload;
        list.fetchedAt = Date.now();
      })
      .addCase(fetchRelations.rejected, (state, { meta, payload }) => failRequest(state.lists[meta.arg.view].request, meta, payload))

      .addCase(fetchRelation.pending, (state, { meta }) => {
        if (state.detail.id !== meta.arg) {
          state.detail.item = null;
          state.review = idle;
        }
        state.detail.id = meta.arg;
        startRequest(state.detail.request, meta.requestId);
      })
      .addCase(fetchRelation.fulfilled, ({ detail }, { meta, payload }) => {
        if (finishRequest(detail.request, meta)) detail.item = payload;
      })
      .addCase(fetchRelation.rejected, ({ detail }, { meta, payload }) => failRequest(detail.request, meta, payload))

      .addCase(proposeRelation.fulfilled, invalidate)

      .addCase(reviewRelation.pending, (state, { meta }) => startRequest(state.review, meta.requestId))
      .addCase(reviewRelation.fulfilled, (state, { meta, payload }) => {
        finishRequest(state.review, meta);
        // Пока шёл запрос, эксперт мог открыть другую связь: её карточку не трогаем.
        if (state.detail.id === payload.id) state.detail.item = payload;
        invalidate(state);
      })
      .addCase(reviewRelation.rejected, (state, { meta, payload }) => {
        failRequest(state.review, meta, payload);
        if (payload?.status === 409) invalidate(state);
      });
  },
});

export const { invalidateRelations } = relationsSlice.actions;
export const relationsReducer = relationsSlice.reducer;
