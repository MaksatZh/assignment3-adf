import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import type { Relation, ReviewDecision } from '@/shared/api';
import { ErrorState } from '@/shared/ui';
import { reviewRelation } from './relationsSlice';

/** Решение эксперта. Подтвердить можно без комментария, отклонить только с причиной. */
export function ReviewForm({ relation, onConflict }: { relation: Relation; onConflict: () => void }) {
  const dispatch = useAppDispatch();
  const { status, error } = useAppSelector((state) => state.relations.review);
  const [comment, setComment] = useState('');
  const saving = status === 'loading';

  const decide = (decision: ReviewDecision['decision']) => async () => {
    const result = await dispatch(reviewRelation({ id: relation.id, version: relation.version, decision, comment }));
    if (reviewRelation.rejected.match(result) && result.payload?.status === 409) onConflict();
  };

  return (
    <div className="form">
      <label>
        Комментарий
        <textarea rows={3} value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Для отклонения обязателен" />
      </label>
      {status === 'failed' && <ErrorState error={error} />}
      <div className="form-actions">
        <button className="button primary" disabled={saving} onClick={decide('approved')}>Подтвердить</button>
        <button className="button danger" disabled={saving || !comment.trim()} onClick={decide('rejected')}>Отклонить</button>
      </div>
    </div>
  );
}
