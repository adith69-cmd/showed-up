import { Dumbbell, Home, Newspaper, Users, type LucideIcon } from 'lucide-react';

export type NavItem = {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
};

/** Stage 7 bottom/sidebar navigation: Home · Train · Crew · Feed. Profile sits in Home header. */
export const navItems: NavItem[] = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/train', label: 'Train', icon: Dumbbell },
  { to: '/crew', label: 'Crew', icon: Users },
  { to: '/feed', label: 'Feed', icon: Newspaper },
];
