'use client';

import Logo from '@/components/ui/Logo';
import { UserButton } from '@clerk/nextjs';
import { Menu, type LucideIcon, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import PhotoSync from './PhotoSync';
import { getNavigation } from './navigation';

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
    className="flex h-16 items-center gap-2.5 px-6 text-base font-semibold tracking-tight"
  >
    <Logo size={28} />
    GradeSync
  </Link>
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
  const pathname = usePathname();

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
      <aside className="fixed inset-y-0 left-0 hidden w-60 overflow-y-auto border-r border-line [scrollbar-width:thin] lg:block">
        <Brand role={role} />
        <Navigation role={role} />
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade-in bg-brand-deep/40 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-in overflow-y-auto bg-page">
            <div className="flex items-center justify-between pr-3">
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
            <Navigation role={role} />
          </aside>
        </div>
      )}

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-page/75 px-4 backdrop-blur-lg sm:px-6 lg:justify-end">
        <button
          type="button"
          className="icon-btn -ml-2 lg:hidden"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
        >
          <Menu size={21} />
        </button>
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="text-[13px] font-medium">{name}</p>
            <p className="text-xs capitalize text-muted">{role}</p>
          </div>
          <UserButton />
          <PhotoSync />
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-2 sm:px-6">
        {children}
      </main>
    </div>
  );
};

export default AppShell;
