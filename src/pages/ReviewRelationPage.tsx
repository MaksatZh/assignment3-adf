import { Link, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { RelationCard } from '@/features/relations/RelationCard';
import { ReviewForm } from '@/features/relations/ReviewForm';
import type { Relation } from '@/shared/api';

export default function ReviewRelationPage() {
  return (
    <RelationCard
      closeTo="/review"
      actions={(relation, reload) => <ReviewActions key={relation.id} relation={relation} reload={reload} />}
    />
  );
}

function ReviewActions({ relation, reload }: { relation: Relation; reload: () => void }) {
  const { search } = useLocation();
  const userId = useAppSelector((state) => state.auth.user?.id);
  const next = useAppSelector((state) => state.relations.lists.review.data?.items.find((item) => item.id !== relation.id));
  const conflict = useAppSelector((state) => state.relations.review.error?.status === 409);

  if (relation.status === 'pending' && relation.author.id !== userId) return <ReviewForm relation={relation} onConflict={reload} />;
  return (
    <>
      {conflict && <p className="notice" role="alert">Ваше решение не сохранено: эту связь уже проверил другой эксперт.</p>}
      {relation.status === 'pending' && <p className="notice">Это ваша связь. Её должен проверить другой эксперт.</p>}
      {next && <Link className="button primary" to={{ pathname: `/review/${next.id}`, search }}>Следующая связь</Link>}
    </>
  );
}
