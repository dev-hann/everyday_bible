import { BookOpen, Bookmark, Settings, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';

export type Tab = 'bible' | 'quiet-time' | 'settings';

/** The tabs of the app, as the Flutter app had them: the Bible, the Quiet Time, and the settings. */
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

/** The bar at the bottom of every tab: where the other two are opened. */
export function BottomTabs({ current, ...opens }: BottomTabsProps) {
  return (
    <nav
      aria-label="탭"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-2xl">
        {TABS.map(({ id, label, icon: Icon, open }) => {
          const here = current === id;
          return (
            <li key={id} className="flex-1">
              <button
                type="button"
                aria-current={here ? 'page' : undefined}
                className={cn(
                  // The label follows the text size of the reader, and stays at 11px: smaller than that does not read.
                  'flex min-h-14 w-full flex-col items-center justify-center gap-1 text-[length:max(0.75rem,11px)] leading-4 font-medium',
                  here ? 'text-primary' : 'text-muted-foreground'
                )}
                onClick={opens[open]}
              >
                <Icon aria-hidden="true" className="size-5" />
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
