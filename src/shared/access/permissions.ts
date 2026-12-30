/**
 * Единственный источник правды о правах. Отсюда их берут меню, защита маршрутов,
 * кнопки в интерфейсе и сервер. Код проверяет право, а не название роли:
 * чтобы изменить доступ роли, достаточно поправить эту таблицу.
 */
export type Role = 'user' | 'manager' | 'admin';

export type Permission = 'ontology:read' | 'relation:propose' | 'relation:review' | 'section:manage' | 'user:manage';

export const ROLES: readonly Role[] = ['user', 'manager', 'admin'];

export const ROLE_LABELS: Record<Role, string> = {
  user: 'Исследователь',
  manager: 'Эксперт',
  admin: 'Администратор',
};

export const PERMISSION_LABELS: Record<Permission, string> = {
  'ontology:read': 'просмотр онтологии',
  'relation:propose': 'предложение связей',
  'relation:review': 'проверка связей',
  'section:manage': 'управление разделами',
  'user:manage': 'управление пользователями',
};

/**
 * Роли не вложены друг в друга. Администратор управляет системой,
 * но не принимает научных решений: связи проверяет только эксперт.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  user: ['ontology:read', 'relation:propose'],
  manager: ['ontology:read', 'relation:propose', 'relation:review'],
  admin: ['ontology:read', 'section:manage', 'user:manage'],
};

export const can = (role: Role, permission: Permission): boolean => ROLE_PERMISSIONS[role].includes(permission);
