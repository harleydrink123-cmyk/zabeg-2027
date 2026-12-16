import type { CategoryGroup, CategoryId } from '../types';

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  description: string;
  group: CategoryGroup;
  color: string;
  emoji: string;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'career',
    label: 'Карьера',
    description: 'Рост, проекты, новые обязанности',
    group: 'professional',
    color: '#ff8a3d',
    emoji: '🚀',
  },
  {
    id: 'learning',
    label: 'Обучение',
    description: 'Курсы, книги, сертификаты, языки',
    group: 'professional',
    color: '#4cc9f0',
    emoji: '📚',
  },
  {
    id: 'finance',
    label: 'Финансы',
    description: 'Накопления, инвестиции, грамотность',
    group: 'professional',
    color: '#8bd450',
    emoji: '💰',
  },
  {
    id: 'health',
    label: 'Здоровье и спорт',
    description: 'Тренировки, сон, питание, марафоны',
    group: 'personal',
    color: '#ff5d8f',
    emoji: '🏃',
  },
  {
    id: 'hobby',
    label: 'Хобби и творчество',
    description: 'Музыка, рисование, путешествия, DIY',
    group: 'personal',
    color: '#b392f0',
    emoji: '🎨',
  },
  {
    id: 'personal',
    label: 'Личное',
    description: 'Семья, привычки, внутренняя опора',
    group: 'personal',
    color: '#ffd166',
    emoji: '🌿',
  },
];

export const CATEGORY_MAP: Record<CategoryId, CategoryInfo> = Object.fromEntries(
  CATEGORIES.map((item) => [item.id, item]),
) as Record<CategoryId, CategoryInfo>;

export const CATEGORY_IDS: CategoryId[] = CATEGORIES.map((item) => item.id);

export const GROUP_LABELS: Record<CategoryGroup, string> = {
  professional: 'Профессиональные',
  personal: 'Личные',
};

export function isCategoryId(value: string): value is CategoryId {
  return CATEGORY_IDS.includes(value as CategoryId);
}

export function categoryGroup(id: CategoryId): CategoryGroup {
  return CATEGORY_MAP[id].group;
}
