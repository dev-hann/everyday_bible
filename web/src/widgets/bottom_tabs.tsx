import { BookOpen, Bookmark, Settings, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';

export type Tab = 'bible' | 'quiet-time' | 'settings';

/** The tabs of the app: the Bible, the Quiet Time, and the settings. */
const TABS: readonly {
  id: Tab;
  label: string;
  icon: LucideIcon;
  open: 'onOpenBible' | 'onOpenQuietTime' | 'onOpenSettings';
}[] = [
  { id: 'bible', label: 'Bible', icon: BookOpen, open: 'onOpenBible' },
  { id: 'quiet-time', label: 'Quiet Time', icon: Bookmark, open: 'onOpenQuietTime' },
  { id: 'settings', label: 'Settings', icon: Settings, open: 'onOpenSettings' },
];

interface BottomTabsProps {
  current: Tab;
  onOpenBible: () => void;
  onOpenQuietTime: () => void;
  onOpenSettings: () => void;
}

/** The bar at the bottom of every tab: where the other two are opened. The tab shown has a pill behind its icon. */
export function BottomTabs({ current, ...opens }: BottomTabsProps) {
  return (
    <nav
      aria-label="탭"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex h-[72px] max-w-2xl">
        {TABS.map(({ id, label, icon: Icon, open }) => {
          const here = current === id;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                aria-current={here ? 'page' : undefined}
                className={cn(
                  // The label follows the text size of the reader, and stays at 11px: smaller than that does not read.
                  'group relative flex h-[72px] w-full flex-col items-center justify-center gap-1 text-[length:max(0.75rem,11px)] leading-4 font-medium transition-colors duration-150',
                  here ? 'text-primary' : 'text-muted-foreground active:text-foreground'
                )}
                onClick={opens[open]}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute top-2 left-1/2 h-8 w-16 -translate-x-1/2 rounded-full transition-colors duration-150',
                    here ? 'bg-accent' : 'group-active:bg-muted'
                  )}
                />
                <Icon aria-hidden="true" className="relative size-5" />
                <span className="relative">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
