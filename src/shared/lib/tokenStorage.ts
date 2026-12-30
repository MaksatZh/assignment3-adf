const KEY = 'abai.token';

/**
 * Токен хранится в sessionStorage: сессия переживает F5, но у каждой вкладки своя.
 * Поэтому в соседних вкладках можно одновременно войти под разными ролями.
 */
export const tokenStorage = {
  get: () => sessionStorage.getItem(KEY),
  set: (token: string) => sessionStorage.setItem(KEY, token),
  clear: () => sessionStorage.removeItem(KEY),
};
