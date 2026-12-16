import type {
  BadgeId,
  MoodId,
  ReactionKind,
} from '../types';

export interface MoodInfo {
  id: MoodId;
  emoji: string;
  label: string;
}

export const MOODS: MoodInfo[] = [
  { id: 'fire', emoji: '🔥', label: 'Горю!' },
  { id: 'rocket', emoji: '🚀', label: 'Взлетаю' },
  { id: 'smile', emoji: '🙂', label: 'Спокойно' },
  { id: 'muscle', emoji: '💪', label: 'Держу темп' },
  { id: 'star', emoji: '⭐', label: 'Звёздный шаг' },
];

export const MOOD_MAP: Record<MoodId, MoodInfo> = Object.fromEntries(
  MOODS.map((item) => [item.id, item]),
) as Record<MoodId, MoodInfo>;

export interface ReactionInfo {
  id: ReactionKind;
  emoji: string;
  label: string;
}

export const REACTIONS: ReactionInfo[] = [
  { id: 'clap', emoji: '👏', label: 'Молодец' },
  { id: 'fire', emoji: '🔥', label: 'Огонь' },
  { id: 'muscle', emoji: '💪', label: 'Сила' },
  { id: 'heart', emoji: '❤️', label: 'Сердце' },
];

export const REACTION_MAP: Record<ReactionKind, ReactionInfo> =
  Object.fromEntries(REACTIONS.map((item) => [item.id, item])) as Record<
    ReactionKind,
    ReactionInfo
  >;

export interface BadgeInfo {
  id: BadgeId;
  emoji: string;
  title: string;
  description: string;
}

export const BADGES: BadgeInfo[] = [
  {
    id: 'first_goal',
    emoji: '🌱',
    title: 'Первая цель',
    description: 'Поставить цель на год',
  },
  {
    id: 'first_step',
    emoji: '👟',
    title: 'Первый шаг',
    description: 'Отчитаться о прогрессе',
  },
  {
    id: 'halfway',
    emoji: '⛰️',
    title: 'Половина пути',
    description: 'Дойти до 50% хотя бы в одной цели',
  },
  {
    id: 'finisher',
    emoji: '🏁',
    title: 'Финишёр',
    description: 'Закрыть цель на 100%',
  },
  {
    id: 'triple',
    emoji: '🏆',
    title: 'Хет-трик',
    description: 'Завершить три цели за год',
  },
  {
    id: 'streak_4',
    emoji: '🔥',
    title: 'Стабильность',
    description: 'Отчитываться 4 недели подряд',
  },
  {
    id: 'supporter',
    emoji: '🤝',
    title: 'Душа команды',
    description: 'Поддержать коллег 5 раз',
  },
  {
    id: 'inspiration',
    emoji: '🌟',
    title: 'Вдохновитель',
    description: 'Собрать 10 поддержек к своим отчётам',
  },
];

export const BADGE_MAP: Record<BadgeId, BadgeInfo> = Object.fromEntries(
  BADGES.map((item) => [item.id, item]),
) as Record<BadgeId, BadgeInfo>;
