import { Link } from 'react-router-dom';
import { Can } from '@/features/auth/guards';
import { RelationCard } from '@/features/relations/RelationCard';

export default function RelationPage() {
  return (
    <RelationCard
      closeTo="/relations"
      actions={(relation) =>
        relation.status === 'pending' && (
          <Can permission="relation:review"><Link className="button primary" to={`/review/${relation.id}`}>Перейти к проверке</Link></Can>
        )
      }
    />
  );
}
