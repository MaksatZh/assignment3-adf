import type { RelationStatus, RelationType } from '../api/contracts';

export const TYPE_LABELS: Record<RelationType, string> = {
  influences: 'влияет на',
  related: 'связано с',
  'part-of': 'является частью',
  prerequisite: 'предпосылка для',
  opposite: 'противоположно',
};

export const STATUS_LABELS: Record<RelationStatus, string> = {
  pending: 'Ждёт проверки',
  approved: 'Подтверждена',
  rejected: 'Отклонена',
};

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
