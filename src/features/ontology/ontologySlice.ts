import { createSlice } from '@reduxjs/toolkit';
import {
  createApiThunk, failRequest, finishRequest, idle, startRequest,
  type AsyncState, type Ontology, type Section,
} from '@/shared/api';

interface OntologyState {
  request: AsyncState;
  data: Ontology;
}

const initialState: OntologyState = { request: idle, data: { sections: [], concepts: [] } };

/** Понятия нужны на многих страницах, но меняются редко. condition не даёт загрузить их второй раз. */
export const fetchOntology = createApiThunk<Ontology>(
  'ontology/fetch',
  (api) => api.get('/ontology'),
  (_, state) => {
    const { status } = (state as { ontology: OntologyState }).ontology.request;
    return status === 'idle' || status === 'failed';
  },
);

export const createSection = createApiThunk('ontology/createSection', (api, title: string) => api.post<Section>('/sections', { title }));
export const renameSection = createApiThunk('ontology/renameSection', (api, { id, title }: Section) => api.patch<Section>(`/sections/${id}`, { title }));
export const deleteSection = createApiThunk('ontology/deleteSection', (api, id: string) => api.delete<{ id: string }>(`/sections/${id}`));

const ontologySlice = createSlice({
  name: 'ontology',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOntology.pending, (state, { meta }) => startRequest(state.request, meta.requestId))
      .addCase(fetchOntology.fulfilled, (state, { meta, payload }) => {
        if (finishRequest(state.request, meta)) state.data = payload;
      })
      .addCase(fetchOntology.rejected, (state, { meta, payload }) => failRequest(state.request, meta, payload))
      .addCase(createSection.fulfilled, ({ data }, { payload }) => void data.sections.push(payload))
      .addCase(renameSection.fulfilled, ({ data }, { payload }) => {
        data.sections = data.sections.map((section) => (section.id === payload.id ? payload : section));
      })
      .addCase(deleteSection.fulfilled, ({ data }, { payload }) => {
        data.sections = data.sections.filter((section) => section.id !== payload.id);
      });
  },
});

export const ontologyReducer = ontologySlice.reducer;
