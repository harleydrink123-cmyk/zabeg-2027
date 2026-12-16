import type {
  CategoryId,
  Goal,
  GoalKind,
  GoalStep,
  MoodId,
  PublicEmployee,
  ReactionKind,
  Settings,
} from '../types';
import { withComputedGoal } from '../lib/logic';

export interface DemoEmployee extends PublicEmployee {
  isActive: boolean;
  sortOrder: number;
}

export interface DemoGoal extends Goal {
  isHidden: boolean;
}

export interface DemoUpdate {
  id: string;
  goalId: string;
  employeeId: string;
  progress: number;
  note: string;
  mood: MoodId;
  isHidden: boolean;
  createdAt: string;
}

export interface DemoReaction {
  updateId: string;
  employeeId: string;
  kind: ReactionKind;
  createdAt: string;
}

export interface DemoDb {
  employees: DemoEmployee[];
  goals: DemoGoal[];
  updates: DemoUpdate[];
  reactions: DemoReaction[];
  settings: Settings;
}

interface SeedGoal {
  employeeId: string;
  title: string;
  description: string;
  category: CategoryId;
  kind: GoalKind;
  targetValue?: number;
  currentValue?: number;
  unit?: string;
  steps?: string[];
  doneSteps?: number;
  dueDate?: string | null;
  streak?: boolean;
}

const NOW = () => new Date();

function isoDaysAgo(days: number, hour = 10): string {
  const date = NOW();
  date.setDate(date.getDate() - days);
  date.setHours(hour, (days * 7) % 60, 0, 0);
  return date.toISOString();
}

function makeSteps(goalId: string, texts: string[], doneCount: number): GoalStep[] {
  return texts.map((text, index) => ({
    id: `${goalId}-step-${index + 1}`,
    text,
    done: index < doneCount,
  }));
}

const EMPLOYEES: Array<Omit<DemoEmployee, 'id'>> = [
  {
    fullName: 'Анна Морозова',
    position: 'HR-директор',
    about: 'Собираю людей и хорошее настроение',
    photoUrl: null,
    isActive: true,
    sortOrder: 0,
  },
  {
    fullName: 'Дмитрий Соколов',
    position: 'Ведущий разработчик',
    about: 'Пишу код и иногда шучу в комментариях',
    photoUrl: null,
    isActive: true,
    sortOrder: 1,
  },
  {
    fullName: 'Марина Волкова',
    position: 'Аналитик',
    about: 'Люблю цифры, которые складываются в смысл',
    photoUrl: null,
    isActive: true,
    sortOrder: 2,
  },
  {
    fullName: 'Илья Петров',
    position: 'Руководитель проектов',
    about: 'Главное — довести до результата',
    photoUrl: null,
    isActive: true,
    sortOrder: 3,
  },
  {
    fullName: 'Ольга Смирнова',
    position: 'Дизайнер',
    about: 'Замечаю красивое в деталях',
    photoUrl: null,
    isActive: true,
    sortOrder: 4,
  },
  {
    fullName: 'Артём Кузнецов',
    position: 'Финансовый аналитик',
    about: 'Планирую вдолгую и считаю каждый шаг',
    photoUrl: null,
    isActive: true,
    sortOrder: 5,
  },
  {
    fullName: 'Екатерина Новикова',
    position: 'Маркетолог',
    about: 'Рассказываю о том, что делаем, так чтобы это читали',
    photoUrl: null,
    isActive: true,
    sortOrder: 6,
  },
  {
    fullName: 'Павел Орлов',
    position: 'Тимлид',
    about: 'Помогаю команде расти',
    photoUrl: null,
    isActive: true,
    sortOrder: 7,
  },
  {
    fullName: 'Наталья Зайцева',
    position: 'Бухгалтер',
    about: 'Порядок в цифрах и документах',
    photoUrl: null,
    isActive: true,
    sortOrder: 8,
  },
  {
    fullName: 'Сергей Лебедев',
    position: 'Специалист поддержки',
    about: 'Спокойно решаю сложные вопросы',
    photoUrl: null,
    isActive: true,
    sortOrder: 9,
  },
  {
    fullName: 'Виктория Козлова',
    position: 'Юрист',
    about: 'Ищу решения, а не препятствия',
    photoUrl: null,
    isActive: true,
    sortOrder: 10,
  },
  {
    fullName: 'Роман Соловьёв',
    position: 'Архитектор',
    about: 'Вижу систему целиком',
    photoUrl: null,
    isActive: true,
    sortOrder: 11,
  },
];

const GOALS: SeedGoal[] = [
  {
    employeeId: 'demo-person-01',
    title: 'Провести 12 встреч один на один',
    description: 'Уделить время каждому коллеге и обсудить планы на год',
    category: 'career',
    kind: 'numeric',
    targetValue: 12,
    currentValue: 7,
    unit: 'встреч',
    dueDate: '2027-12-20',
    streak: true,
  },
  {
    employeeId: 'demo-person-01',
    title: 'Прочитать 6 книг по психологии',
    description: 'По одной книге в два месяца',
    category: 'learning',
    kind: 'numeric',
    targetValue: 6,
    currentValue: 5,
    unit: 'книг',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-01',
    title: 'Йога два раза в неделю',
    description: 'Спина скажет спасибо',
    category: 'health',
    kind: 'checklist',
    steps: [
      'Составить расписание занятий',
      'Продержаться первый месяц',
      'Освоить 10 базовых асан',
      'Позаниматься 3 месяца без пропусков',
    ],
    doneSteps: 2,
    dueDate: '2027-11-30',
  },
  {
    employeeId: 'demo-person-02',
    title: 'Выпустить 4 внутренних сервиса',
    description: 'Автоматизация, которая экономит часы команде',
    category: 'career',
    kind: 'numeric',
    targetValue: 4,
    currentValue: 4,
    unit: 'сервиса',
    dueDate: '2027-12-15',
    streak: true,
  },
  {
    employeeId: 'demo-person-02',
    title: 'Сдать сертификат по облачной архитектуре',
    description: 'Подготовка по выходным',
    category: 'learning',
    kind: 'checklist',
    steps: [
      'Пройти базовый курс',
      'Собрать лабораторный стенд',
      'Решить 3 пробных экзамена',
      'Сдать экзамен',
      'Оформить сертификат в профиль',
    ],
    doneSteps: 3,
    dueDate: '2027-09-30',
  },
  {
    employeeId: 'demo-person-02',
    title: 'Пробежать 10 км без остановки',
    description: 'Начать с коротких пробежек',
    category: 'health',
    kind: 'numeric',
    targetValue: 10,
    currentValue: 6,
    unit: 'км',
    dueDate: '2027-08-31',
  },
  {
    employeeId: 'demo-person-03',
    title: 'Завершить курс по продуктовой аналитике',
    description: 'Три модуля и финальный проект',
    category: 'learning',
    kind: 'checklist',
    steps: [
      'Модуль 1: метрики',
      'Модуль 2: SQL и визуализация',
      'Модуль 3: продуктовые гипотезы',
      'Финальный проект',
      'Защита проекта',
    ],
    doneSteps: 4,
    dueDate: '2027-06-30',
  },
  {
    employeeId: 'demo-person-03',
    title: 'Накопить 300 000 ₽ на финансовую подушку',
    description: 'Откладывать часть дохода каждый месяц',
    category: 'finance',
    kind: 'numeric',
    targetValue: 300000,
    currentValue: 180000,
    unit: '₽',
    dueDate: '2027-12-31',
    streak: true,
  },
  {
    employeeId: 'demo-person-04',
    title: 'Запустить 3 проекта под ключ',
    description: 'От идеи до результата',
    category: 'career',
    kind: 'numeric',
    targetValue: 3,
    currentValue: 3,
    unit: 'проекта',
    dueDate: '2027-11-30',
  },
  {
    employeeId: 'demo-person-04',
    title: 'Научиться играть 10 песен на гитаре',
    description: 'По вечерам после работы',
    category: 'hobby',
    kind: 'numeric',
    targetValue: 10,
    currentValue: 4,
    unit: 'песен',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-05',
    title: 'Собрать портфолио из 12 работ',
    description: 'Личные и рабочие проекты в одном месте',
    category: 'hobby',
    kind: 'numeric',
    targetValue: 12,
    currentValue: 9,
    unit: 'работ',
    dueDate: '2027-10-31',
    streak: true,
  },
  {
    employeeId: 'demo-person-05',
    title: 'Плавать 40 раз за год',
    description: 'Хотя бы раз в неделю',
    category: 'health',
    kind: 'numeric',
    targetValue: 40,
    currentValue: 18,
    unit: 'заплывов',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-06',
    title: 'Подготовиться к аттестации CFA',
    description: 'Строгий план на год',
    category: 'learning',
    kind: 'checklist',
    steps: [
      'Пройти основы',
      'Закрыть блок количественных методов',
      'Разобрать финансовую отчётность',
      'Решить 2 пробных теста',
      'Записаться на экзамен',
    ],
    doneSteps: 2,
    dueDate: '2027-11-15',
  },
  {
    employeeId: 'demo-person-06',
    title: 'Инвестировать 200 000 ₽',
    description: 'Регулярные взносы по плану',
    category: 'finance',
    kind: 'numeric',
    targetValue: 200000,
    currentValue: 120000,
    unit: '₽',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-07',
    title: 'Вырастить сообщество до 5000 подписчиков',
    description: 'Полезные материалы и живые разборы',
    category: 'career',
    kind: 'numeric',
    targetValue: 5000,
    currentValue: 3200,
    unit: 'подписчиков',
    dueDate: '2027-12-01',
    streak: true,
  },
  {
    employeeId: 'demo-person-07',
    title: 'Выучить испанский до уровня A2',
    description: '15 минут каждый день',
    category: 'learning',
    kind: 'checklist',
    steps: [
      'Алфавит и чтение',
      'Базовая грамматика',
      '300 первых слов',
      'Разговорная практика',
      'Пробный тест A2',
    ],
    doneSteps: 3,
    dueDate: '2027-10-01',
  },
  {
    employeeId: 'demo-person-07',
    title: 'Побывать в 3 новых городах',
    description: 'Больше путешествий внутри страны',
    category: 'personal',
    kind: 'numeric',
    targetValue: 3,
    currentValue: 2,
    unit: 'города',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-08',
    title: 'Провести 20 код-ревью',
    description: 'Внимательно и с полезными комментариями',
    category: 'career',
    kind: 'numeric',
    targetValue: 20,
    currentValue: 20,
    unit: 'ревью',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-08',
    title: 'Отжаться 50 раз',
    description: 'Тренировки через день',
    category: 'health',
    kind: 'numeric',
    targetValue: 50,
    currentValue: 35,
    unit: 'раз',
    dueDate: '2027-07-01',
  },
  {
    employeeId: 'demo-person-08',
    title: 'Построить баню на даче',
    description: 'Проект выходного дня',
    category: 'hobby',
    kind: 'checklist',
    steps: [
      'Выбрать проект и материалы',
      'Залить фундамент',
      'Собрать каркас',
      'Утеплить и обшить',
      'Установить печь',
      'Пригласить друзей на первый пар',
    ],
    doneSteps: 2,
    dueDate: '2027-09-01',
  },
  {
    employeeId: 'demo-person-09',
    title: 'Автоматизировать 5 отчётов',
    description: 'Меньше рутины, больше времени на анализ',
    category: 'career',
    kind: 'numeric',
    targetValue: 5,
    currentValue: 3,
    unit: 'отчётов',
    dueDate: '2027-11-01',
  },
  {
    employeeId: 'demo-person-09',
    title: 'Накопить на отпуск 150 000 ₽',
    description: 'Мечтаю о море',
    category: 'finance',
    kind: 'numeric',
    targetValue: 150000,
    currentValue: 90000,
    unit: '₽',
    dueDate: '2027-06-01',
  },
  {
    employeeId: 'demo-person-10',
    title: 'Обработать 100 обращений без просрочки',
    description: 'Каждый запрос — вовремя',
    category: 'career',
    kind: 'numeric',
    targetValue: 100,
    currentValue: 67,
    unit: 'обращений',
    dueDate: '2027-12-31',
    streak: true,
  },
  {
    employeeId: 'demo-person-10',
    title: 'Пробежать первый полумарафон',
    description: 'Подготовка с нуля',
    category: 'health',
    kind: 'checklist',
    steps: [
      'Пройти медицинский осмотр',
      'Начать бегать 3 раза в неделю',
      'Пробежать 10 км',
      'Пробежать 15 км',
      'Финишировать на полумарафоне',
    ],
    doneSteps: 2,
    dueDate: '2027-09-15',
  },
  {
    employeeId: 'demo-person-10',
    title: 'Прочитать 12 книг',
    description: 'Художественная литература и нон-фикшн',
    category: 'learning',
    kind: 'numeric',
    targetValue: 12,
    currentValue: 4,
    unit: 'книг',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-11',
    title: 'Выступить на 3 конференциях',
    description: 'Поделиться практикой',
    category: 'career',
    kind: 'numeric',
    targetValue: 3,
    currentValue: 1,
    unit: 'выступлений',
    dueDate: '2027-11-30',
  },
  {
    employeeId: 'demo-person-11',
    title: 'Разобрать 4 профессиональных курса',
    description: 'По одному в квартал',
    category: 'learning',
    kind: 'numeric',
    targetValue: 4,
    currentValue: 4,
    unit: 'курса',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-11',
    title: 'Научиться печь хлеб',
    description: 'Домашний хлеб по выходным',
    category: 'hobby',
    kind: 'checklist',
    steps: [
      'Купить ингредиенты и формы',
      'Испечь первый батон',
      'Освоить закваску',
      'Испечь хлеб для гостей',
    ],
    doneSteps: 1,
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-12',
    title: 'Спроектировать 2 новых решения',
    description: 'Которые упростят работу команды',
    category: 'career',
    kind: 'numeric',
    targetValue: 2,
    currentValue: 1,
    unit: 'решения',
    dueDate: '2027-12-31',
  },
  {
    employeeId: 'demo-person-12',
    title: 'Пройти 500 км пешком',
    description: 'Считаю шагомером',
    category: 'health',
    kind: 'numeric',
    targetValue: 500,
    currentValue: 320,
    unit: 'км',
    dueDate: '2027-12-31',
    streak: true,
  },
  {
    employeeId: 'demo-person-12',
    title: 'Собрать семейный фотоархив',
    description: 'Оцифровать старые снимки',
    category: 'personal',
    kind: 'checklist',
    steps: [
      'Собрать все альбомы',
      'Отсканировать плёнку',
      'Подписать даты и имена',
      'Сделать печатную книгу',
      'Подарить книгу родным',
    ],
    doneSteps: 3,
    dueDate: '2027-05-09',
  },
];

const NOTES = [
  'Составил план и начал двигаться',
  'Есть первый ощутимый прогресс',
  'Держу темп, стало заметно легче',
  'Стало заметно ближе к цели',
  'Ещё один уверенный шаг вперёд',
];

const MOODS: MoodId[] = ['fire', 'muscle', 'rocket', 'star', 'smile'];
const REACTION_KINDS: ReactionKind[] = ['clap', 'fire', 'muscle', 'heart'];

export function createDemoDb(): DemoDb {
  const employees: DemoEmployee[] = EMPLOYEES.map((item, index) => ({
    ...item,
    id: `demo-person-${String(index + 1).padStart(2, '0')}`,
  }));

  const goals: DemoGoal[] = [];
  const updates: DemoUpdate[] = [];
  const reactions: DemoReaction[] = [];

  let updateCounter = 0;

  GOALS.forEach((seed, goalIndex) => {
    const id = `demo-goal-${String(goalIndex + 1).padStart(2, '0')}`;
    const kind = seed.kind;
    const steps =
      kind === 'checklist'
        ? makeSteps(id, seed.steps ?? [], seed.doneSteps ?? 0)
        : [];
    const targetValue =
      kind === 'numeric' ? seed.targetValue ?? 1 : steps.length;
    const currentValue =
      kind === 'numeric'
        ? Math.min(seed.currentValue ?? 0, targetValue)
        : steps.filter((step) => step.done).length;

    const base: Goal = {
      id,
      employeeId: seed.employeeId,
      title: seed.title,
      description: seed.description,
      category: seed.category,
      kind,
      targetValue,
      currentValue,
      unit: seed.unit ?? '',
      steps,
      dueDate: seed.dueDate ?? null,
      progress: 0,
      isCompleted: false,
      createdAt: isoDaysAgo(45 - (goalIndex % 20), 12),
      updatedAt: isoDaysAgo(20, 12),
    };
    const goal = withComputedGoal({
      ...base,
      createdAt: base.createdAt,
      updatedAt: base.updatedAt,
    });
    const ratio = goal.progress;

    if (ratio > 0) {
      const count = ratio >= 1 ? 4 : ratio >= 0.6 ? 3 : ratio >= 0.3 ? 2 : 1;
      const days = seed.streak ? [23, 16, 9, 2] : [22, 14, 7, 1];
      const selectedDays = days.slice(days.length - count);
      const snapshotValues =
        kind === 'numeric'
          ? selectedDays.map((_, index) =>
              Math.round(
                currentValue * ((index + 1) / count) * 100,
              ) / 100,
            )
          : selectedDays.map((_, index) =>
              Math.round(ratio * ((index + 1) / count) * 10000) / 10000,
            );
      selectedDays.forEach((daysAgo, index) => {
        const isLast = index === count - 1;
        const createdAt = isoDaysAgo(daysAgo, 9 + ((goalIndex + index) % 9));
        const progressSnapshot = isLast
          ? ratio
          : (snapshotValues[index] ?? ratio * ((index + 1) / count));
        const note =
          isLast && ratio >= 1
            ? 'Финиш! Цель закрыта 🏁'
            : NOTES[(goalIndex + index) % NOTES.length];
        updateCounter += 1;
        updates.push({
          id: `demo-update-${String(updateCounter).padStart(3, '0')}`,
          goalId: id,
          employeeId: seed.employeeId,
          progress: Math.round(progressSnapshot * 10000) / 10000,
          note,
          mood: MOODS[(goalIndex + index) % MOODS.length],
          isHidden: false,
          createdAt,
        });
      });
      goal.updatedAt = isoDaysAgo(selectedDays[selectedDays.length - 1], 9);
    }
    goals.push({ ...goal, isHidden: false });
  });

  // Реакции: распределяем детерминированно, без реакций на свои отчёты.
  updates.forEach((update, index) => {
    const employeeIndex = Number(update.employeeId.slice(-2)) - 1;
    const supportersCount = 2 + (index % 3);
    for (let step = 0; step < supportersCount; step += 1) {
      const candidate = (employeeIndex + 1 + step * 2 + index) % employees.length;
      if (candidate === employeeIndex) continue;
      const kind = REACTION_KINDS[(index + step) % REACTION_KINDS.length];
      if (
        !reactions.some(
          (item) =>
            item.updateId === update.id &&
            item.employeeId === employees[candidate].id &&
            item.kind === kind,
        )
      ) {
        reactions.push({
          updateId: update.id,
          employeeId: employees[candidate].id,
          kind,
          createdAt: new Date(new Date(update.createdAt).getTime() + 3600_000).toISOString(),
        });
      }
    }
  });

  // Анна — «Душа команды»: поддерживает коллег.
  const anna = employees[0];
  updates
    .filter((item) => item.employeeId !== anna.id)
    .slice(0, 6)
    .forEach((update, index) => {
      const kind = REACTION_KINDS[index % REACTION_KINDS.length];
      if (
        !reactions.some(
          (item) =>
            item.updateId === update.id &&
            item.employeeId === anna.id &&
            item.kind === kind,
        )
      ) {
        reactions.push({
          updateId: update.id,
          employeeId: anna.id,
          kind,
          createdAt: new Date(new Date(update.createdAt).getTime() + 7200_000).toISOString(),
        });
      }
    });

  // Дмитрий — «Вдохновитель»: его финиш поддержали 10 коллег.
  const dmitryUpdate =
    updates.find(
      (item) =>
        item.employeeId === 'demo-person-02' && item.note.includes('Финиш'),
    ) ??
    updates.filter((item) => item.employeeId === 'demo-person-02').slice(-1)[0];
  if (dmitryUpdate) {
    employees
      .filter((employee) => employee.id !== 'demo-person-02')
      .slice(0, 10)
      .forEach((employee, index) => {
        const kind = index % 2 === 0 ? 'fire' : 'clap';
        if (
          !reactions.some(
            (item) =>
              item.updateId === dmitryUpdate.id &&
              item.employeeId === employee.id &&
              item.kind === kind,
          )
        ) {
          reactions.push({
            updateId: dmitryUpdate.id,
            employeeId: employee.id,
            kind,
            createdAt: new Date(Date.parse(dmitryUpdate.createdAt) + 3600_000 * 3).toISOString(),
          });
        }
      });
  }

  const settings: Settings = {
    eventTitle: 'Забег 2027',
    eventTagline: 'Год личных рекордов',
    seasonYear: 2027,
    finaleAt: '2027-12-25T15:00:00+00:00',
    maxGoalsPerUser: 8,
    teamGoal: 30,
    finaleMode: false,
  };

  return {
    employees,
    goals: goals.map((goal) => ({
      ...goal,
      progress: Math.round(goal.progress * 10000) / 10000,
    })),
    updates,
    reactions,
    settings,
  };
}
