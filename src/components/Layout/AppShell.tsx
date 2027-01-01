'use client';

import Logo from '@/components/ui/Logo';
import { SignOutButton, UserButton } from '@clerk/nextjs';
import {
  Bell,
  LogOut,
  Menu,
  MessageCircleQuestion,
  Settings,
  type LucideIcon,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import PhotoSync from './PhotoSync';
import { getNavigation, getPageBreadcrumb } from './navigation';

const NavLink = ({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: LucideIcon;
}) => {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? 'page' : undefined}
      className={`flex h-9 items-center gap-3 rounded-lg px-3 text-[13px] transition-colors ${
        active
          ? 'bg-brand-tint font-semibold text-brand-deep'
          : 'text-muted hover:bg-white hover:text-ink'
      }`}
    >
      <Icon size={17} strokeWidth={active ? 2.2 : 1.8} aria-hidden />
      {label}
    </Link>
  );
};

const Navigation = ({ role }: { role: string }) => {
  const { home, groups } = getNavigation(role);

  return (
    <nav aria-label="Main" className="flex flex-col gap-5 px-3 pb-8">
      <NavLink {...home} />
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-1 px-3 text-xs text-muted">{group.title}</p>
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
              />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
};

const Brand = ({ role }: { role: string }) => (
  <Link
    href={`/${role}`}
    className="flex h-16 shrink-0 items-center gap-2.5 px-6 text-base font-semibold tracking-tight"
  >
    <Logo size={28} />
    GradeSync
  </Link>
);

const SidebarFooter = ({
  role,
  name,
  mounted,
}: {
  role: string;
  name: string;
  mounted: boolean;
}) => (
  <div className="shrink-0 border-t border-line p-3">
    <div className="flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        {mounted ? (
          <UserButton />
        ) : (
          <span
            className="inline-block h-7 w-7 shrink-0 rounded-full bg-page"
            aria-hidden
          />
        )}
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-medium text-ink">{name}</p>
          <p className="text-xs capitalize text-muted">{role}</p>
        </div>
      </div>
      {mounted && (
        <SignOutButton redirectUrl="/sign-in">
          <button
            type="button"
            className="icon-btn h-8 w-8 shrink-0 text-muted hover:text-ink"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={16} />
          </button>
        </SignOutButton>
      )}
    </div>
    <PhotoSync />
  </div>
);

const AppShell = ({
  role,
  name,
  children,
}: {
  role: string;
  name: string;
  children: React.ReactNode;
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  const breadcrumb = getPageBreadcrumb(role, pathname);

  useEffect(() => setMounted(true), []);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-line lg:flex">
        <Brand role={role} />
        <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
          <Navigation role={role} />
        </div>
        <SidebarFooter role={role} name={name} mounted={mounted} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-brand-deep/40 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-fade-in flex-col bg-page">
            <div className="flex shrink-0 items-center justify-between pr-3">
              <Brand role={role} />
              <button
                type="button"
                className="icon-btn"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
              <Navigation role={role} />
            </div>
            <SidebarFooter role={role} name={name} mounted={mounted} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white/90 px-4 backdrop-blur-lg sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            className="icon-btn -ml-2 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
          >
            <Menu size={21} />
          </button>
          <div className="flex min-w-0 items-center gap-2 text-sm">
            {breadcrumb.group && (
              <>
                <span className="hidden text-muted sm:inline">
                  {breadcrumb.group}
                </span>
                <span className="hidden text-muted/60 sm:inline">/</span>
              </>
            )}
            <span className="truncate font-semibold text-ink">
              {breadcrumb.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/ask"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-page px-2.5 text-xs font-medium text-ink transition-colors hover:bg-brand-tint hover:text-brand-deep"
          >
            <MessageCircleQuestion size={14} aria-hidden />
            Ask AI
          </Link>
          {role === 'admin' && (
            <div className="flex items-center gap-1">
              <Link
                href="/notifications"
                className="icon-btn h-8 w-8"
                aria-label="Parent emails"
                title="Parent emails"
              >
                <Bell size={17} />
              </Link>
              <Link
                href="/settings"
                className="icon-btn h-8 w-8"
                aria-label="Settings"
                title="Settings"
              >
                <Settings size={17} />
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-5 sm:px-6">
        {children}
      </main>
    </div>
  );
};

export default AppShell;
