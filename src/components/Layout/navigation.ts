import {
  Bell,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  GraduationCap,
  HeartHandshake,
  House,
  LibraryBig,
  type LucideIcon,
  Megaphone,
  MessageCircleQuestion,
  MessageSquareText,
  NotebookPen,
  Presentation,
  School,
  Settings,
  Trophy,
  UserRound,
  UsersRound,
} from 'lucide-react';

type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  roles: string[];
};

const EVERYONE = ['admin', 'teacher', 'student', 'parent'];
const STAFF = ['admin', 'teacher'];

type GroupId = 'people' | 'teaching' | 'records' | 'followup' | 'school';

const groups: { id: GroupId; title: string; items: NavItem[] }[] = [
  {
    id: 'people',
    title: 'People',
    items: [
      {
        label: 'Students',
        href: '/list/students',
        icon: GraduationCap,
        roles: STAFF,
      },
      {
        label: 'Teachers',
        href: '/list/teachers',
        icon: Presentation,
        roles: STAFF,
      },
      {
        label: 'Parents',
        href: '/list/parents',
        icon: UsersRound,
        roles: STAFF,
      },
    ],
  },
  {
    id: 'teaching',
    title: 'Teaching',
    items: [
      { label: 'Classes', href: '/list/classes', icon: School, roles: STAFF },
      {
        label: 'Subjects',
        href: '/list/subjects',
        icon: LibraryBig,
        roles: ['admin'],
      },
      { label: 'Lessons', href: '/list/lessons', icon: BookOpen, roles: STAFF },
    ],
  },
  {
    id: 'records',
    title: 'Records',
    items: [
      {
        label: 'Attendance',
        href: '/list/attendances',
        icon: ClipboardCheck,
        roles: EVERYONE,
      },
      {
        label: 'Exams',
        href: '/list/exams',
        icon: ClipboardList,
        roles: EVERYONE,
      },
      {
        label: 'Assignments',
        href: '/list/assignments',
        icon: NotebookPen,
        roles: EVERYONE,
      },
      {
        label: 'Results',
        href: '/list/results',
        icon: Trophy,
        roles: EVERYONE,
      },
    ],
  },
  {
    id: 'followup',
    title: 'Follow up',
    items: [
      {
        label: 'Needs attention',
        href: '/at-risk',
        icon: HeartHandshake,
        roles: STAFF,
      },
      {
        label: 'Report comments',
        href: '/report-comments',
        icon: MessageSquareText,
        roles: STAFF,
      },
      {
        label: 'Ask',
        href: '/ask',
        icon: MessageCircleQuestion,
        roles: STAFF,
      },
    ],
  },
  {
    id: 'school',
    title: 'School',
    items: [
      {
        label: 'Events',
        href: '/list/events',
        icon: CalendarDays,
        roles: EVERYONE,
      },
      {
        label: 'Announcements',
        href: '/list/announcements',
        icon: Megaphone,
        roles: EVERYONE,
      },
      {
        label: 'Ask',
        href: '/ask',
        icon: MessageCircleQuestion,
        roles: ['student', 'parent'],
      },
      {
        label: 'Parent emails',
        href: '/notifications',
        icon: Bell,
        roles: ['admin'],
      },
      {
        label: 'Settings',
        href: '/settings',
        icon: Settings,
        roles: ['admin'],
      },
      {
        label: 'My profile',
        href: '/profile',
        icon: UserRound,
        roles: EVERYONE,
      },
    ],
  },
];

// Put the highest-priority daily group at the top for each role.
const ROLE_GROUP_ORDER: Record<string, GroupId[]> = {
  admin: ['people', 'teaching', 'records', 'followup', 'school'],
  teacher: ['teaching', 'records', 'followup', 'people', 'school'],
  student: ['records', 'school'],
  parent: ['records', 'school'],
};

export const getNavigation = (role: string) => {
  const order = ROLE_GROUP_ORDER[role] ?? [
    'records',
    'teaching',
    'people',
    'followup',
    'school',
  ];
  const byId = new Map(groups.map((group) => [group.id, group]));

  return {
    home: { label: 'Dashboard', href: `/${role}`, icon: House },
    groups: order
      .map((id) => byId.get(id))
      .filter((group): group is NonNullable<typeof group> => Boolean(group))
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.roles.includes(role)),
      }))
      .filter((group) => group.items.length > 0),
  };
};

/** Return the section and page label matching the current pathname. */
export const getPageBreadcrumb = (
  role: string,
  pathname: string
): { group?: string; label: string } => {
  const { home, groups: visibleGroups } = getNavigation(role);
  if (pathname === home.href || pathname.startsWith(`${home.href}/`)) {
    return { label: home.label };
  }
  for (const group of visibleGroups) {
    for (const item of group.items) {
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return { group: group.title, label: item.label };
      }
    }
  }
  return { label: home.label };
};
