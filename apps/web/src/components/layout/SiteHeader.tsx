import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import {
  BriefcaseBusiness,
  Code2,
  Home,
  MessageSquare,
  MoreHorizontal,
  UserRound,
} from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { useCurrentUser, useLogout } from "@/features/auth/hooks";
import { useSiteContent } from "@/features/cms/hooks";
import { Button, Avatar } from "@/components/ui";
import { ThemeToggle } from "./ThemeToggle";
import { BrandMark } from "./BrandMark";
import { NotificationDropdown } from "./NotificationDropdown";
import { AnnouncementBanner } from "./AnnouncementBanner";
import { useUnreadMessagesCount } from "@/features/messages/hooks";
import { transitions } from "@/lib/motion";

function getNavigationLabel(link: { label: string; path: string; isExternal: boolean }): string {
  if (link.isExternal) return link.label;
  const path = link.path.replace(/\/+$/, "") || "/";
  if (path === "/jobs") return "Jobs";
  if (path === "/open-source-work") return "Work";
  return link.label;
}

export function SiteHeader() {
  const { data: user, isPending } = useCurrentUser();
  const { content } = useSiteContent();
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
  const canMessage = Boolean(
    user?.roles.some((role) => role === "seeker" || role === "recruiter" || role === "admin"),
  );
  const { data: unreadMessages = 0 } = useUnreadMessagesCount(canMessage);

  async function signOut() {
    await logout.mutateAsync().catch(() => undefined);
    navigate("/", { replace: true });
  }

  // Active navigation links sorted by order
  const activeNavLinks = (content.header.navLinks || [])
    .filter(
      (link) =>
        link.visible !== false &&
        (link.isExternal || link.path.replace(/\/+$/, "") !== "/open-source-work"),
    )
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <>
      <AnnouncementBanner settings={content.announcement} />

      <header className="sticky top-0 z-40 border-b border-border bg-surface/90 backdrop-blur supports-[backdrop-filter]:bg-surface/75 transition-shadow">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-md focus:outline-none"
            aria-label={`${content.general.siteName} home`}
          >
            <BrandMark siteName={content.general.siteName} logoUrl={content.general.logoUrl} />
          </Link>

          {/* Desktop Navigation with Animated Active Pill */}
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <NavLink
              to="/open-source-work"
              className={({ isActive }) =>
                cn(
                  "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "text-brand-text font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )
              }
            >
              Work
            </NavLink>
            {activeNavLinks.map((link) => {
              const isCurrent =
                !link.isExternal &&
                (location.pathname === link.path ||
                  (link.path !== "/" && location.pathname.startsWith(link.path)));

              return link.isExternal ? (
                <a
                  key={link.id || link.path}
                  href={link.path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-surface-muted hover:text-foreground transition-colors"
                >
                  {link.label}
                </a>
              ) : (
                <NavLink
                  key={link.id || link.path}
                  to={link.path}
                  className={cn(
                    "relative rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    isCurrent
                      ? "text-brand-text font-semibold"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isCurrent && (
                    <motion.div
                      layoutId="activeNavPill"
                      className="absolute inset-0 rounded-md bg-brand-soft"
                      transition={transitions.springSmooth}
                    />
                  )}
                  <span className="relative z-10">{getNavigationLabel(link)}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {canMessage && (
              <Link
                to="/messages"
                className="relative hidden rounded-md p-2 text-muted-foreground hover:bg-surface-muted hover:text-foreground focus:outline-none focus:ring-2 focus:ring-brand md:inline-flex"
                aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ""}`}
              >
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
                {unreadMessages > 0 && (
                  <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground shadow-sm">
                    {unreadMessages > 9 ? "9+" : unreadMessages}
                  </span>
                )}
              </Link>
            )}
            {user && <NotificationDropdown />}
            <ThemeToggle />
            {isPending ? null : user ? (
              <>
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full focus:outline-none focus:ring-2 focus:ring-brand md:hidden"
                      aria-label={`Account menu for ${user.fullName}`}
                    >
                      <Avatar name={user.fullName || "User"} src={user.avatarUrl} size="sm" />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="end"
                      sideOffset={8}
                      className="z-50 min-w-44 rounded-lg border border-border bg-surface-raised p-1.5 shadow-raised"
                    >
                      <DropdownMenu.Label className="px-3 py-1.5 text-xs font-semibold text-muted-foreground">
                        {user.fullName}
                      </DropdownMenu.Label>
                      <DropdownMenu.Item asChild>
                        <Link
                          to="/dashboard"
                          className="block rounded-md px-3 py-2 text-sm text-foreground outline-none hover:bg-surface-muted focus:bg-surface-muted"
                        >
                          Dashboard
                        </Link>
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator className="my-1 border-t border-border" />
                      <DropdownMenu.Item
                        disabled={logout.isPending}
                        onSelect={() => void signOut()}
                        className="cursor-pointer rounded-md px-3 py-2 text-sm text-foreground outline-none hover:bg-surface-muted focus:bg-surface-muted data-[disabled]:opacity-50"
                      >
                        Sign out
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
                <Link
                  to="/dashboard"
                  className="hidden rounded-md px-3 py-1.5 text-sm font-semibold text-foreground hover:bg-surface-muted md:inline-flex items-center gap-2 transition-colors"
                >
                  <Avatar name={user.fullName || "User"} src={user.avatarUrl} size="sm" />
                  <span>Dashboard</span>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={signOut}
                  disabled={logout.isPending}
                  className="hidden md:inline-flex"
                >
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  aria-label="Log in"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-muted hover:text-foreground md:hidden"
                >
                  <UserRound className="h-5 w-5" aria-hidden="true" />
                </Link>
                <Link
                  to="/login"
                  className="hidden rounded-md px-3 py-2 text-sm font-semibold text-foreground hover:bg-surface-muted md:inline-flex transition-colors"
                >
                  Log in
                </Link>
                {content.header.primaryCta.visible ? (
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Link
                      to={content.header.primaryCta.path}
                      className="hidden md:inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand-hover transition-colors"
                    >
                      {content.header.primaryCta.label}
                    </Link>
                  </motion.div>
                ) : (
                  <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                    <Link
                      to="/signup"
                      className="hidden md:inline-flex h-9 items-center rounded-md bg-brand px-4 text-sm font-semibold text-brand-foreground shadow-sm hover:bg-brand-hover transition-colors"
                    >
                      Sign up
                    </Link>
                  </motion.div>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-raised backdrop-blur md:hidden"
      >
        <div className="mx-auto grid h-16 max-w-2xl grid-cols-5 px-1">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                isActive ? "text-brand-text" : "text-muted-foreground",
              )
            }
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </NavLink>
          <NavLink
            to="/jobs"
            className={({ isActive }) =>
              cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                isActive ? "text-brand-text" : "text-muted-foreground",
              )
            }
          >
            <BriefcaseBusiness className="h-5 w-5" aria-hidden="true" />
            <span>Jobs</span>
          </NavLink>
          <NavLink
            to="/open-source-work"
            className={({ isActive }) =>
              cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                isActive ? "text-brand-text" : "text-muted-foreground",
              )
            }
          >
            <Code2 className="h-5 w-5" aria-hidden="true" />
            <span>Work</span>
          </NavLink>
          {canMessage ? (
            <NavLink
              to="/messages"
              className={({ isActive }) =>
                cn(
                  "relative flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                  isActive ? "text-brand-text" : "text-muted-foreground",
                )
              }
              aria-label={`Messages${unreadMessages > 0 ? `, ${unreadMessages} unread` : ""}`}
            >
              <span className="relative">
                <MessageSquare className="h-5 w-5" aria-hidden="true" />
                {unreadMessages > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-brand-foreground">
                    {unreadMessages > 9 ? "9+" : unreadMessages}
                  </span>
                )}
              </span>
              <span>Messages</span>
            </NavLink>
          ) : (
            <NavLink
              to="/login"
              className={({ isActive }) =>
                cn(
                  "flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                  isActive ? "text-brand-text" : "text-muted-foreground",
                )
              }
            >
              <UserRound className="h-5 w-5" aria-hidden="true" />
              <span>Log in</span>
            </NavLink>
          )}
          <DropdownMenu.Root>
            <DropdownMenu.Trigger
              className={cn(
                "flex min-w-0 flex-col items-center justify-center gap-1 text-[10px] font-medium",
                ["/pricing", "/companies", "/about", "/contact"].includes(location.pathname)
                  ? "text-brand-text"
                  : "text-muted-foreground",
              )}
              aria-label="More pages"
            >
              <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
              <span>More</span>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                side="top"
                sideOffset={10}
                className="z-50 min-w-40 rounded-lg border border-border bg-surface-raised p-1.5 shadow-raised"
              >
                {[
                  { label: "Pricing", path: "/pricing" },
                  { label: "Companies", path: "/companies" },
                  { label: "About", path: "/about" },
                  { label: "Contact", path: "/contact" },
                ].map((item) => (
                  <DropdownMenu.Item key={item.path} asChild>
                    <Link
                      to={item.path}
                      className="block cursor-pointer rounded-md px-3 py-2 text-sm text-foreground outline-none hover:bg-surface-muted focus:bg-surface-muted"
                    >
                      {item.label}
                    </Link>
                  </DropdownMenu.Item>
                ))}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </nav>
    </>
  );
}
