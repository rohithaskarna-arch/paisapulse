"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  ChartNoAxesCombined,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  MoonStar,
  Plus,
  ReceiptText,
  Repeat2,
  Settings,
  Sparkles,
  WalletCards,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Logo } from "@/components/ui/logo";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

const primaryNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ReceiptText },
  { href: "/analytics", label: "Analytics", icon: ChartNoAxesCombined },
  { href: "/budgets", label: "Budgets", icon: WalletCards },
  { href: "/subscriptions", label: "Subscriptions", icon: Repeat2 },
];

const insightNav = [
  { href: "/assistant", label: "Ask PaisaPulse", icon: Sparkles },
  { href: "/reports", label: "Nightly reports", icon: MoonStar },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

const accountNav = [
  { href: "/settings", label: "Profile & settings", icon: Settings },
  { href: "/help", label: "Help & privacy", icon: CircleHelp },
];

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarLink({
  item,
  active,
  unread,
}: {
  item: NavItem;
  active: boolean;
  unread: number;
}) {
  const Icon = item.icon;
  const badge = item.href === "/notifications" ? unread : 0;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold transition-all",
        active
          ? "bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
          : "text-ink-300 hover:bg-white/[0.05] hover:text-white",
      )}
    >
      <Icon
        className={cn(
          "h-[17px] w-[17px] transition",
          active ? "text-emerald-400" : "text-ink-400 group-hover:text-ink-200",
        )}
        strokeWidth={1.9}
      />
      <span className="flex-1">{item.label}</span>
      {badge > 0 ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold text-white">
          {badge > 9 ? "9+" : badge}
        </span>
      ) : active ? (
        <ChevronRight className="h-3.5 w-3.5 text-ink-500" />
      ) : null}
    </Link>
  );
}

export function AppShell({
  children,
  user,
  unread,
}: {
  children: React.ReactNode;
  user: { name: string; email: string; isDemo: boolean };
  unread: number;
}) {
  const pathname = usePathname();
  const mobileNav = [
    { href: "/dashboard", label: "Home", icon: LayoutDashboard },
    { href: "/transactions", label: "Activity", icon: ReceiptText },
    { href: "/analytics", label: "Insights", icon: ChartNoAxesCombined },
    { href: "/assistant", label: "Ask", icon: Sparkles },
    { href: "/settings", label: "You", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-cream-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col overflow-hidden bg-ink-950 px-4 py-5 lg:flex">
        <div className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-violet-500/10 blur-3xl" />
        <div className="relative flex items-center justify-between px-1.5">
          <Logo href="/dashboard" light />
        </div>

        <Link
          href="/transactions?add=1"
          className="relative mt-7 flex h-11 items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-[13px] font-bold text-ink-950 shadow-[0_10px_28px_rgba(16,168,120,.2)] transition hover:bg-emerald-400"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
          Add expense
        </Link>

        <nav className="relative mt-7 flex-1 space-y-6 overflow-y-auto pb-4">
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500">
              Money
            </p>
            {primaryNav.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={isActive(pathname, item.href)}
                unread={unread}
              />
            ))}
          </div>
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500">
              Understand
            </p>
            {insightNav.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={isActive(pathname, item.href)}
                unread={unread}
              />
            ))}
          </div>
          <div className="space-y-1">
            <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-ink-500">
              Account
            </p>
            {accountNav.map((item) => (
              <SidebarLink
                key={item.href}
                item={item}
                active={isActive(pathname, item.href)}
                unread={unread}
              />
            ))}
          </div>
        </nav>

        <div className="relative rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3.5">
          <div className="flex items-center gap-2.5">
            <Avatar name={user.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-bold text-cream-50">
                {user.name}
              </p>
              <p className="truncate text-[10.5px] text-ink-400">{user.email}</p>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg p-1.5 text-ink-400 transition hover:bg-white/10 hover:text-white"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
          {user.isDemo ? (
            <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2 py-1.5 text-[10px] font-bold text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Demo account · sample data
            </div>
          ) : null}
        </div>
      </aside>

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink-950/[0.06] bg-cream-50/85 px-4 backdrop-blur-xl lg:hidden">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-1.5">
            <Link
              href="/notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-ink-600 transition hover:bg-ink-950/[0.05]"
              aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            >
              <Bell className="h-[18px] w-[18px]" />
              {unread > 0 ? (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-cream-50" />
              ) : null}
            </Link>
            <Link href="/settings" aria-label="Profile and settings">
              <Avatar name={user.name} size="sm" />
            </Link>
          </div>
        </header>

        <main className="mx-auto min-h-screen max-w-[1440px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-ink-950/[0.07] bg-cream-50/95 px-2 pt-2 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition",
                  active ? "text-ink-950" : "text-ink-400",
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-8 w-10 items-center justify-center rounded-xl transition",
                    active ? "bg-emerald-50 text-emerald-700" : "",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
