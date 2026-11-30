import { Course, GlobalSemesterInfo, SavedConceptMap } from '../types';

const DEMO_SEED_VERSION_KEY = 'ek_demo_seeded_v1';

const getCurrentSemesterName = (): string => {
  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  return month <= 4 ? `Spring ${year}` : month <= 7 ? `Summer ${year}` : `Fall ${year}`;
};

const addDaysISO = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
};

const addDaysDateStr = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

export const getDefaultDemoCourses = (currentSemester: string): Course[] => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const prevYear = currentYear - 1;
  const twoYearsAgo = currentYear - 2;

  return [
    {
      id: 'demo-c-1',
      semester: `Fall ${twoYearsAgo}`,
      name: 'Calculus I',
      credits: 4,
      gradePercent: 91,
    },
    {
      id: 'demo-c-2',
      semester: `Fall ${twoYearsAgo}`,
      name: 'Intro to Computer Science',
      credits: 4,
      gradePercent: 94,
    },
    {
      id: 'demo-c-3',
      semester: `Spring ${prevYear}`,
      name: 'Calculus II',
      credits: 4,
      gradePercent: 89,
    },
    {
      id: 'demo-c-4',
      semester: `Spring ${prevYear}`,
      name: 'Discrete Mathematics',
      credits: 3,
      gradePercent: 93,
    },
    {
      id: 'demo-c-5',
      semester: `Fall ${prevYear}`,
      name: 'Principles of Microeconomics',
      credits: 3,
      gradePercent: 90,
    },
    {
      id: 'demo-c-6',
      semester: currentSemester,
      name: 'Data Structures & Algorithms',
      credits: 4,
      gradePercent: 95,
      components: [
        { id: 'comp-1', name: 'Programming Labs', weight: 30, score: 97 },
        { id: 'comp-2', name: 'Problem Sets', weight: 20, score: 94 },
        { id: 'comp-3', name: 'Midterm Exam', weight: 20, score: 92 },
        { id: 'comp-4', name: 'Final Exam', weight: 30, score: 96 },
      ],
    },
    {
      id: 'demo-c-7',
      semester: currentSemester,
      name: 'Linear Algebra',
      credits: 4,
      gradePercent: 92,
      components: [
        { id: 'comp-5', name: 'Weekly Problem Sets', weight: 25, score: 95 },
        { id: 'comp-6', name: 'Midterm I & II', weight: 40, score: 90 },
        { id: 'comp-7', name: 'Final Exam', weight: 35, score: 92 },
      ],
    },
    {
      id: 'demo-c-8',
      semester: currentSemester,
      name: 'Intermediate Macroeconomics',
      credits: 3,
      gradePercent: 91,
    },
  ];
};

export const getDefaultDemoTasks = () => [
  {
    id: 'demo-task-1',
    title: 'Linear Algebra Problem Set 6 (Eigenvalues)',
    courseLabel: 'MATH 240',
    dueDate: addDaysISO(1),
    subtasks: [
      { id: 'dt-1-1', text: 'Derive characteristic polynomials for Q1–Q3', completed: true },
      { id: 'dt-1-2', text: 'Complete Gram-Schmidt orthogonalization proof', completed: false },
      { id: 'dt-1-3', text: 'Verify diagonalization matrices in Python/NumPy', completed: false },
    ],
  },
  {
    id: 'demo-task-2',
    title: 'Macroeconomics Monetary Policy Paper',
    courseLabel: 'ECON 201',
    dueDate: addDaysISO(2),
    subtasks: [
      { id: 'dt-2-1', text: 'Collect FRED CPI & Federal Funds Rate series', completed: true },
      { id: 'dt-2-2', text: 'Draft IS-LM and Phillips Curve analysis', completed: true },
      { id: 'dt-2-3', text: 'Write policy trade-off evaluation section', completed: false },
      { id: 'dt-2-4', text: 'Format APA citations and proofread', completed: false },
    ],
  },
  {
    id: 'demo-task-3',
    title: 'Red-Black Tree Balancing Lab',
    courseLabel: 'CS 201',
    dueDate: addDaysISO(5),
    subtasks: [
      { id: 'dt-3-1', text: 'Implement left/right rotation helpers', completed: true },
      { id: 'dt-3-2', text: 'Handle red-uncle recoloring vs. triangle/line rotations', completed: false },
      { id: 'dt-3-3', text: 'Run randomized stress tests on 10,000 insertions', completed: false },
      { id: 'dt-3-4', text: 'Document O(log n) height invariant proof', completed: false },
    ],
  },
];

export const getDefaultDemoMistakes = () => {
  const now = new Date();
  const currentYear = String(now.getFullYear());
  const currentSeason = now.getMonth() <= 4 ? 'Spring' : now.getMonth() <= 7 ? 'Summer' : 'Fall';

  return [
    {
      id: 'demo-mistake-1',
      year: currentYear,
      semester: currentSeason,
      subject: 'MATH 240',
      questionSnippet:
        'Forgot to normalize eigenvectors before constructing the orthogonal matrix Q in spectral decomposition (A = QΛQᵀ) for a symmetric 3×3 matrix.',
      tags: ['Eigenvalues', 'Spectral Theorem', 'Midterm'],
      lastReviewed: '2 days ago',
      nextReview: 'Today',
      status: 'Reviewing' as const,
    },
    {
      id: 'demo-mistake-2',
      year: currentYear,
      semester: currentSeason,
      subject: 'CS 201',
      questionSnippet:
        'Missed the red-uncle recoloring case during Red-Black Tree insertion, allowing a double-red violation to propagate up without re-checking the grandparent.',
      tags: ['Red-Black Trees', 'Balancing', 'Lab 4'],
      lastReviewed: '4 days ago',
      nextReview: 'Tomorrow',
      status: 'New' as const,
    },
    {
      id: 'demo-mistake-3',
      year: currentYear,
      semester: currentSeason,
      subject: 'ECON 201',
      questionSnippet:
        'Confused a movement along the IS curve with an outward shift of the IS curve when analyzing expansionary fiscal policy near the zero lower bound.',
      tags: ['IS-LM Model', 'Fiscal Policy', 'Quiz 2'],
      lastReviewed: '1 week ago',
      nextReview: addDaysDateStr(3),
      status: 'Reviewing' as const,
    },
  ];
};

export const getDefaultDemoConceptMaps = (): SavedConceptMap[] => [
  {
    id: 'demo-map-1',
    title: 'Graph Traversal & Shortest Paths',
    courseLabel: 'CS 201',
    updatedAt: new Date().toISOString(),
    root: {
      id: 'n-cs-root',
      label: 'Graph Algorithms',
      children: [
        {
          id: 'n-cs-1',
          label: 'Unweighted Search',
          children: [
            { id: 'n-cs-1a', label: 'BFS (Queue, Shortest Path)' },
            { id: 'n-cs-1b', label: 'DFS (Stack, Cycles & Topo Sort)' },
          ],
        },
        {
          id: 'n-cs-2',
          label: 'Shortest Paths',
          children: [
            { id: 'n-cs-2a', label: 'Dijkstra (Non-negative, Min-Heap)' },
            { id: 'n-cs-2b', label: 'Bellman-Ford (Negative Edges)' },
          ],
        },
        {
          id: 'n-cs-3',
          label: 'Minimum Spanning Tree',
          children: [
            { id: 'n-cs-3a', label: 'Kruskal (Union-Find)' },
            { id: 'n-cs-3b', label: 'Prim (Priority Queue)' },
          ],
        },
      ],
    },
  },
  {
    id: 'demo-map-2',
    title: 'Macroeconomic Policy & Equilibrium',
    courseLabel: 'ECON 201',
    updatedAt: new Date().toISOString(),
    root: {
      id: 'n-ec-root',
      label: 'IS-LM Framework',
      children: [
        {
          id: 'n-ec-1',
          label: 'Goods Market (IS)',
          children: [
            { id: 'n-ec-1a', label: 'Government Spending (G)' },
            { id: 'n-ec-1b', label: 'Taxation & Consumption (C)' },
          ],
        },
        {
          id: 'n-ec-2',
          label: 'Money Market (LM)',
          children: [
            { id: 'n-ec-2a', label: 'Open Market Operations' },
            { id: 'n-ec-2b', label: 'Interest Rate & Liquidity' },
          ],
        },
        {
          id: 'n-ec-3',
          label: 'Policy Trade-offs',
          children: [
            { id: 'n-ec-3a', label: 'Crowding Out Effect' },
            { id: 'n-ec-3b', label: 'Zero Lower Bound' },
          ],
        },
      ],
    },
  },
  {
    id: 'demo-map-3',
    title: 'Eigenvalues & Diagonalization',
    courseLabel: 'MATH 240',
    updatedAt: new Date().toISOString(),
    root: {
      id: 'n-ma-root',
      label: 'Spectral Decomposition',
      children: [
        {
          id: 'n-ma-1',
          label: 'Eigenpairs',
          children: [
            { id: 'n-ma-1a', label: 'det(A − λI) = 0' },
            { id: 'n-ma-1b', label: 'Nullspace of (A − λI)' },
          ],
        },
        {
          id: 'n-ma-2',
          label: 'Symmetric Matrices',
          children: [
            { id: 'n-ma-2a', label: 'Real Eigenvalues Only' },
            { id: 'n-ma-2b', label: 'Orthogonal Eigenvectors (QᵀQ = I)' },
          ],
        },
      ],
    },
  },
];

export const seedDemoWorkspace = (): void => {
  try {
    const currentSemester = getCurrentSemesterName();

    if (!localStorage.getItem('ek_semester_info')) {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 8 * 7); // Week 9 of 16
      const defaultSemesterInfo: GlobalSemesterInfo = {
        name: currentSemester,
        currentWeek: 9,
        totalWeeks: 16,
        startDate: startDate.toISOString(),
      };
      localStorage.setItem('ek_semester_info', JSON.stringify(defaultSemesterInfo));
    }

    if (!localStorage.getItem('ek_settings_name')) {
      localStorage.setItem('ek_settings_name', 'Guest Student');
    }
    if (!localStorage.getItem('ek_settings_major')) {
      localStorage.setItem('ek_settings_major', 'Computer Science & Economics');
    }
    if (!localStorage.getItem('ek_settings_email')) {
      localStorage.setItem('ek_settings_email', 'guest@studigo.edu');
    }

    const alreadySeeded = localStorage.getItem(DEMO_SEED_VERSION_KEY);

    if (!alreadySeeded || !localStorage.getItem('ek_courses')) {
      if (!localStorage.getItem('ek_courses')) {
        localStorage.setItem('ek_courses', JSON.stringify(getDefaultDemoCourses(currentSemester)));
      }
      if (!localStorage.getItem('ek_max_gpa')) {
        localStorage.setItem('ek_max_gpa', '4');
      }
    }

    if (!alreadySeeded || !localStorage.getItem('ek_tasks')) {
      if (!localStorage.getItem('ek_tasks')) {
        const tasks = getDefaultDemoTasks();
        localStorage.setItem('ek_tasks', JSON.stringify(tasks));
        if (!localStorage.getItem('ek_task_labels')) {
          localStorage.setItem('ek_task_labels', JSON.stringify(['MATH 240', 'ECON 201', 'CS 201']));
        }
      }
    }

    if (!alreadySeeded || !localStorage.getItem('ek_mistakes')) {
      if (!localStorage.getItem('ek_mistakes')) {
        localStorage.setItem('ek_mistakes', JSON.stringify(getDefaultDemoMistakes()));
      }
    }

    if (!alreadySeeded || !localStorage.getItem('ek_concept_maps')) {
      if (!localStorage.getItem('ek_concept_maps')) {
        localStorage.setItem('ek_concept_maps', JSON.stringify(getDefaultDemoConceptMaps()));
      }
    }

    if (!alreadySeeded) {
      localStorage.setItem(DEMO_SEED_VERSION_KEY, 'true');
    }
  } catch (err) {
    console.error('Failed to seed demo workspace:', err);
  }
};
