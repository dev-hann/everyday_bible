import { useEffect, useLayoutEffect } from 'react';
import { Toaster } from './components/ui/sonner';
import { lastTabOf } from './model/last_tab';
import { lastTabUseCase } from './service/service_locator';
import { BibleView } from './pages/bible_view';
import { QuietTimeDashboardView } from './pages/quiet_time_dashboard_view';
import { QuietTimeView } from './pages/quiet_time_view';
import { SettingsView } from './pages/settings_view';
import {
  homePath,
  navigate,
  quietTimeDateOf,
  quietTimePath,
  quietTimeReadPath,
  replace,
  scrollPositionOf,
  settingsPath,
  usePathname,
} from './utils/router';

/** Back to the page before, or to the Bible when the app was opened on this page. */
function goBack(): void {
  if (window.history.length > 1) window.history.back();
  else replace(homePath);
}

/** The page at `pathname`. A path the app does not have shows the Bible. */
function Page({ pathname }: { pathname: string }) {
  // A tab takes the other's place: Back from any of them leaves the app, or returns from the reader of a day.
  const tabs = {
    onOpenBible: () => replace(homePath),
    onOpenQuietTime: () => replace(quietTimePath),
    onOpenSettings: () => replace(settingsPath),
  };
  const quietTimeDate = quietTimeDateOf(pathname);
  if (quietTimeDate !== null) {
    // The Bible takes the place of the reader in the history: Back there returns to the passage.
    return (
      <QuietTimeView date={quietTimeDate} onBack={goBack} onOpenBible={() => navigate(homePath)} />
    );
  }
  if (pathname === quietTimePath) {
    return (
      <QuietTimeDashboardView {...tabs} onRead={(date) => navigate(quietTimeReadPath(date))} />
    );
  }
  if (pathname === settingsPath) return <SettingsView {...tabs} />;
  return <BibleView {...tabs} />;
}

export function App() {
  const pathname = usePathname();

  useLayoutEffect(() => {
    // A page starts where it was left; one never left starts at its top.
    window.scrollTo(0, scrollPositionOf(pathname) ?? 0);
  }, [pathname]);

  // The tab shown is the one the app opens on next time; a page under a tab, and the settings, say nothing.
  useEffect(() => {
    lastTabUseCase().note(lastTabOf(pathname));
  }, [pathname]);

  return (
    <>
      {/* Each page fades in as it comes. Nothing moves, so nothing of what is read does. */}
      <div
        key={pathname}
        className="flex min-h-dvh flex-col animate-in fade-in-0 duration-150 motion-reduce:animate-none"
      >
        <Page pathname={pathname} />
      </div>
      <Toaster position="top-center" duration={2500} />
    </>
  );
}
