import { createSlice } from '@reduxjs/toolkit';
import {
  createApiThunk, failRequest, finishRequest, idle, startRequest,
  type AsyncState, type User, type UserPatch,
} from '@/shared/api';

interface UsersState {
  request: AsyncState;
  items: User[];
}

const initialState: UsersState = { request: idle, items: [] };

export const fetchUsers = createApiThunk('users/fetch', (api, _: void, signal) => api.get<User[]>('/users', signal));
export const updateUser = createApiThunk('users/update', (api, { id, patch }: { id: string; patch: UserPatch }) =>
  api.patch<User>(`/users/${id}`, patch),
);

const usersSlice = createSlice({
  name: 'users',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state, { meta }) => startRequest(state.request, meta.requestId))
      .addCase(fetchUsers.fulfilled, (state, { meta, payload }) => {
        if (finishRequest(state.request, meta)) state.items = payload;
      })
      .addCase(fetchUsers.rejected, (state, { meta, payload }) => failRequest(state.request, meta, payload))
      .addCase(updateUser.fulfilled, (state, { payload }) => {
        state.items = state.items.map((user) => (user.id === payload.id ? payload : user));
      });
  },
});

export const usersReducer = usersSlice.reducer;
