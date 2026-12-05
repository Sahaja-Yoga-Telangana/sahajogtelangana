import { hasFeatureAccess } from "@/lib/roles";

export type AppTabId = "home" | "seekers" | "centers" | "events" | "meditate" | "profile";

export type BottomTabItem = {
  id: AppTabId;
  label: string;
  href: string;
};

export type SidebarNavItem = {
  key: string;
  label: string;
  href: string;
  iconName:
    | "home"
    | "user"
    | "users"
    | "plus"
    | "phone"
    | "file"
    | "calendar"
    | "receipt"
    | "sun"
    | "mapPin"
    | "sparkles"
    | "search"
    | "heart"
    | "message"
    | "shield";
  requiresFeatureAccess?: boolean;
  requiresAuth?: boolean;
  requiresAdmin?: boolean;
};

export type SidebarNavGroup = {
  title: string;
  items: SidebarNavItem[];
};

const TAB_PREFIX_MAP: Array<{ prefix: string; tab: AppTabId }> = [
  { prefix: "/seekers", tab: "seekers" },
  { prefix: "/add-seeker", tab: "seekers" },
  { prefix: "/dashboard/seeker-followups", tab: "seekers" },
  { prefix: "/centers", tab: "centers" },
  { prefix: "/events", tab: "events" },
  { prefix: "/register-event", tab: "events" },
  { prefix: "/meditate", tab: "meditate" },
  { prefix: "/start-your-journey", tab: "meditate" },
  { prefix: "/meditation-hyderabad", tab: "meditate" },
  { prefix: "/profile", tab: "profile" },
  { prefix: "/yuva-shakti", tab: "profile" },
  { prefix: "/tour-management", tab: "profile" },
  { prefix: "/dashboard/events", tab: "profile" },
  { prefix: "/dashboard/event-registrations", tab: "profile" },
  { prefix: "/dashboard/request-event", tab: "profile" },
  { prefix: "/dashboard/request-feature", tab: "profile" },
  { prefix: "/dashboard", tab: "profile" },
  { prefix: "/volunteer", tab: "profile" },
  { prefix: "/share-your-experience", tab: "profile" },
];

export function getActiveBottomTab(pathname: string): AppTabId {
  if (!pathname || pathname === "/") return "home";
  const match = TAB_PREFIX_MAP.find(
    ({ prefix }) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  return match ? match.tab : "home";
}

export function getBottomTabs(role?: string | null, isAuthenticated = false): BottomTabItem[] {
  const canManageSeekers = hasFeatureAccess(role);
  return [
    { id: "home", label: "Home", href: "/" },
    canManageSeekers
      ? { id: "seekers", label: "Seekers", href: "/seekers" }
      : { id: "centers", label: "Centers", href: "/centers" },
    { id: "events", label: "Events", href: "/events" },
    { id: "meditate", label: "Meditate", href: "/meditate" },
    { id: "profile", label: isAuthenticated ? "Profile" : "Sign in", href: "/profile" },
  ];
}

export const SIDEBAR_NAV_GROUPS: SidebarNavGroup[] = [
  {
    title: "Sadhak",
    items: [
      { key: "home", label: "Home", href: "/", iconName: "home" },
      { key: "profile", label: "Profile hub", href: "/profile", iconName: "user" },
    ],
  },
  {
    title: "Seeker management",
    items: [
      { key: "seekers", label: "Seekers hub", href: "/seekers", iconName: "users", requiresFeatureAccess: true },
      { key: "seeker-followups", label: "Seeker follow-up", href: "/dashboard/seeker-followups", iconName: "phone", requiresFeatureAccess: true },
      { key: "tour-sessions", label: "Tour sessions", href: "/tour-management", iconName: "mapPin", requiresFeatureAccess: true },
      { key: "manage-events", label: "Manage events", href: "/dashboard/events", iconName: "calendar", requiresFeatureAccess: true },
    ],
  },
  {
    title: "Practice & events",
    items: [
      { key: "events", label: "Events", href: "/events", iconName: "calendar" },
      { key: "event-registrations", label: "My registrations", href: "/dashboard/event-registrations", iconName: "receipt", requiresAuth: true },
      { key: "meditate", label: "Meditate", href: "/meditate", iconName: "sun" },
      { key: "centers", label: "Centers", href: "/centers", iconName: "mapPin" },
    ],
  },
  {
    title: "Yuva Shakti",
    items: [
      { key: "yuva-profile", label: "Yuva Shakti Profile", href: "/profile/yuva-shakti", iconName: "sparkles", requiresAuth: true },
      { key: "yuva-directory", label: "Find Yuva Shakti", href: "/yuva-shakti", iconName: "search", requiresAuth: true },
    ],
  },
  {
    title: "Volunteering",
    items: [
      { key: "volunteer", label: "Volunteer", href: "/volunteer", iconName: "heart", requiresAuth: true },
      // Anyone signed in can add seekers they met; viewing and following them up is under "Seeker management".
      { key: "add-seeker", label: "Add a seeker", href: "/add-seeker", iconName: "plus", requiresAuth: true },
      { key: "upload-scan", label: "Upload / scan seekers", href: "/add-seeker/upload", iconName: "file", requiresAuth: true },
      { key: "share-your-experience", label: "Share your experience", href: "/share-your-experience", iconName: "message", requiresAuth: true },
    ],
  },
  {
    title: "Admin",
    items: [
      { key: "admin-dashboard", label: "Admin dashboard", href: "/admin/dashboard", iconName: "shield", requiresAdmin: true },
    ],
  },
];

export function getVisibleSidebarGroups(
  role?: string | null,
  isAuthenticated = false
): SidebarNavGroup[] {
  const canManageSeekers = hasFeatureAccess(role);
  const isAdmin = String(role || "").trim().toLowerCase() === "admin";

  return SIDEBAR_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (item.requiresAdmin && !isAdmin) return false;
      if (item.requiresFeatureAccess && !canManageSeekers) return false;
      if (item.requiresAuth && !isAuthenticated) return false;
      return true;
    }),
  })).filter((group) => group.items.length > 0);
}
