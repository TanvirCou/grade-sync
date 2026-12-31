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

const groups: { title: string; items: NavItem[] }[] = [
  {
    title: 'Follow up',
    items: [
      {
        label: 'Ask',
        href: '/ask',
        icon: MessageCircleQuestion,
        roles: EVERYONE,
      },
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
    ],
  },
  {
    title: 'People',
    items: [
      {
        label: 'Teachers',
        href: '/list/teachers',
        icon: Presentation,
        roles: STAFF,
      },
      {
        label: 'Students',
        href: '/list/students',
        icon: GraduationCap,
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
    title: 'Records',
    items: [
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
      {
        label: 'Attendance',
        href: '/list/attendances',
        icon: ClipboardCheck,
        roles: EVERYONE,
      },
    ],
  },
  {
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

export const getNavigation = (role: string) => ({
  home: { label: 'Dashboard', href: `/${role}`, icon: House },
  groups: groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role)),
    }))
    .filter((group) => group.items.length > 0),
});
