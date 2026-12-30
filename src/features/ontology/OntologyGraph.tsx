import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Ontology } from '@/shared/api';

const COLORS = ['#1f5fae', '#b3541e', '#2e7d4f', '#a8324a', '#6b4fa0'];

const point = (angle: number, rx: number, ry: number) => ({ x: Math.cos(angle) * rx, y: Math.sin(angle) * ry });

/** Расставляет понятия по кругу. Раздел стоит напротив середины своих понятий. */
function layout({ sections, concepts }: Ontology) {
  const angleOf = (position: number) => (2 * Math.PI * position) / concepts.length - Math.PI / 2;
  let placed = 0;
  return sections
    .map((section, index) => ({ section, color: COLORS[index % COLORS.length], items: concepts.filter((c) => c.sectionId === section.id) }))
    .filter(({ items }) => items.length > 0)
    .map(({ section, color, items }) => {
      const start = placed;
      placed += items.length;
      return {
        ...section,
        color,
        ...point(angleOf(start + (items.length - 1) / 2), 190, 140),
        concepts: items.map((item, i) => ({ ...item, ...point(angleOf(start + i), 320, 270) })),
      };
    });
}

/** Граф из второго задания: теперь каждое понятие ведёт на свою страницу. */
export function OntologyGraph({ ontology, search }: { ontology: Ontology; search: string }) {
  const [active, setActive] = useState<string | null>(null);
  return (
    <svg className="graph" viewBox="-520 -310 1040 620" role="group" aria-label="Граф: разделы онтологии и их понятия">
      {layout(ontology).map((section) => (
        <g
          key={section.id}
          opacity={active === null || active === section.id ? 1 : 0.2}
          onMouseEnter={() => setActive(section.id)}
          onMouseLeave={() => setActive(null)}
        >
          <line x1={0} y1={0} x2={section.x} y2={section.y} stroke={section.color} strokeWidth={2} />
          {section.concepts.map(({ id, name, translation, x, y }) => {
            const side = Math.abs(x) < 60 ? 0 : Math.sign(x);
            const labelX = x + side * 12;
            const labelY = side === 0 ? y + (y < 0 ? -26 : 20) : y - 2;
            return (
              <Link key={id} to={{ pathname: `/concepts/${id}`, search }}>
                <g textAnchor={side === 0 ? 'middle' : side > 0 ? 'start' : 'end'}>
                  <line x1={section.x} y1={section.y} x2={x} y2={y} stroke={section.color} />
                  <circle cx={x} cy={y} r={7} fill={section.color} />
                  <text x={labelX} y={labelY} fontSize={16} fontWeight={600}>{name}</text>
                  <text x={labelX} y={labelY + 16} fontSize={13} className="graph-translation">{translation}</text>
                </g>
              </Link>
            );
          })}
          <rect x={section.x - 80} y={section.y - 16} width={160} height={32} rx={16} fill={section.color} />
          <text x={section.x} y={section.y + 5} textAnchor="middle" fontSize={14} fill="#fff">{section.title}</text>
        </g>
      ))}
      <circle r={50} fill="#1d2433" />
      <text textAnchor="middle" y={5} fontSize={14} fill="#fff">Онтология</text>
    </svg>
  );
}
