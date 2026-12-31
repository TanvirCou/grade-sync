import AppShell from '@/components/Layout/AppShell';
import { currentUser } from '@clerk/nextjs/server';

// Server actions of these pages may wait for an AI service.
export const maxDuration = 60;

const DashboardLayout = async ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => {
  const user = await currentUser();
  const role = (user?.publicMetadata.role as string | undefined) ?? '';
  const name =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.username ||
    '';

  return (
    <AppShell role={role} name={name}>
      {children}
    </AppShell>
  );
};

export default DashboardLayout;
