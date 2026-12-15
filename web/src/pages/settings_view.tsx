import { Code, Globe } from 'lucide-react';
import { SettingsGroup } from '../widgets/settings_group';
import { SettingsTile } from '../widgets/settings_tile';
import { Segmented } from '../widgets/segmented';
import { AppBar } from '../widgets/app_bar';
import { BottomTabs } from '../widgets/bottom_tabs';
import { UpdateRow } from '../widgets/update_row';
import {
  themeModeLabel,
  themeModes,
  textSizeLabel,
  textSizes,
  type ThemeMode,
  type TextSize,
} from '../model/setting';
import { settingsNotifier, useSettings } from '../provider/settings_notifier';
import { updateNotifier, useUpdate } from '../provider/update_provider';
import type { TabProps } from './bible_view';

const REPO_URL = 'https://github.com/dev-hann/everyday_bible';

/** The settings tab: the screen as the reader wants it, and the version of the app. */
export function SettingsView(tabs: TabProps) {
  const setting = useSettings();
  const settings = settingsNotifier();
  const update = useUpdate();
  const updater = updateNotifier();

  return (
    <div className="flex min-h-dvh flex-col">
      <AppBar title="Settings" />
      <main className="mx-auto w-full max-w-2xl flex-1 pb-[calc(80px+env(safe-area-inset-bottom))]">
        <SettingsGroup title="화면">
          <SettingsTile
            title="테마"
            trailing={
              <Segmented<ThemeMode>
                label="테마"
                options={themeModes.map((mode) => ({ value: mode, label: themeModeLabel(mode) }))}
                value={setting.themeMode}
                onChange={(themeMode) => settings.setThemeMode(themeMode)}
              />
            }
          />
          <SettingsTile
            title="글자 크기"
            trailing={
              <Segmented<TextSize>
                label="글자 크기"
                options={textSizes.map((size) => ({ value: size, label: textSizeLabel(size) }))}
                value={setting.textSize}
                onChange={(textSize) => settings.setTextSize(textSize)}
              />
            }
          />
        </SettingsGroup>

        <SettingsGroup title="정보">
          <UpdateRow
            state={update}
            onDownload={() => updater.download()}
            onCancel={() => updater.cancel()}
            onRetry={() => updater.retry()}
            onInstall={() => void updater.install()}
            onOpenInstallSettings={() => void updater.openInstallSettings()}
          />
          <SettingsTile
            title="웹 버전"
            subtitle={`v${__WEB_VERSION__}`}
            leading={<Globe className="size-5" />}
          />
          <SettingsTile
            title="소스 코드"
            subtitle="GitHub"
            href={REPO_URL}
            leading={<Code className="size-5" />}
          />
        </SettingsGroup>
      </main>
      <BottomTabs current="settings" {...tabs} />
    </div>
  );
}
