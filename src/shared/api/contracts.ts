import type { Role } from '../access/permissions';

/** Контракты REST API: форма данных, которыми обмениваются клиент и сервер. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Section {
  id: string;
  title: string;
}

export interface Concept {
  id: string;
  sectionId: string;
  name: string;
  translation: string;
}

export interface Ontology {
  sections: Section[];
  concepts: Concept[];
}

export const RELATION_STATUSES = ['pending', 'approved', 'rejected'] as const;
export type RelationStatus = (typeof RELATION_STATUSES)[number];

export const RELATION_TYPES = ['influences', 'related', 'part-of', 'prerequisite', 'opposite'] as const;
export type RelationType = (typeof RELATION_TYPES)[number];

export interface Relation {
  id: string;
  subject: { id: string; name: string };
  type: RelationType;
  object: { id: string; name: string };
  status: RelationStatus;
  author: { id: string; name: string };
  rationale: string;
  createdAt: string;
  review: { reviewer: string; comment: string; at: string } | null;
  /** Растёт при каждом изменении. Защищает от одновременных решений двух экспертов. */
  version: number;
}

export interface RelationPage {
  items: Relation[];
  total: number;
  page: number;
  pageCount: number;
}

export interface NewRelation {
  subjectId: string;
  type: RelationType;
  objectId: string;
  rationale: string;
}

export interface ReviewDecision {
  decision: 'approved' | 'rejected';
  comment: string;
  version: number;
}

export type UserPatch = Partial<Pick<User, 'role' | 'active'>>;
