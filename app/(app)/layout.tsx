import { AppShell } from "@/components/app-shell";
import { requireOnboardedUser } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/notifications";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireOnboardedUser();
  const unread = getUnreadNotificationCount(user.id);
  return (
    <AppShell
      user={{ name: user.name, email: user.email, isDemo: user.isDemo }}
      unread={unread}
    >
      {children}
    </AppShell>
  );
}
