import { AlignLeft, CaseSensitive, Code, Globe, ListOrdered, Moon, Type } from 'lucide-react';
import { SettingsGroup } from '../widgets/settings_group';
import { SettingsTile } from '../widgets/settings_tile';
import { ReadingPreview } from '../widgets/reading_preview';
import { Segmented } from '../widgets/segmented';
import { AppBar } from '../widgets/app_bar';
import { BottomTabs } from '../widgets/bottom_tabs';
import { UpdateRow } from '../widgets/update_row';
import {
  fontLabel,
  leadingLabel,
  readingFonts,
  readingLeadings,
  themeModeLabel,
  themeModes,
  textSizeLabel,
  textSizes,
  verseFlowLabel,
  verseFlows,
  type ReadingFont,
  type ReadingLeading,
  type ThemeMode,
  type TextSize,
  type VerseFlow,
} from '../model/setting';
import { settingsNotifier, useSettings } from '../provider/settings_notifier';
import { updateNotifier, useUpdate } from '../provider/update_provider';
import type { TabProps } from './bible_view';

const REPO_URL = 'https://github.com/dev-hann/everyday_bible';

/** The settings tab: how the Bible reads and how the screen looks, and the version of the app. */
export function SettingsView(tabs: TabProps) {
  const setting = useSettings();
  const settings = settingsNotifier();
  const update = useUpdate();
  const updater = updateNotifier();

  return (
    <>
      <AppBar title="Settings" />
      <main className="mx-auto w-full max-w-2xl flex-1 pb-[calc(88px+env(safe-area-inset-bottom))]">
        <SettingsGroup title="읽기">
          <ReadingPreview />
          <SettingsTile
            title="글꼴"
            leading={<CaseSensitive className="size-5" />}
            trailing={
              <Segmented<ReadingFont>
                label="글꼴"
                options={readingFonts.map((font) => ({ value: font, label: fontLabel(font) }))}
                value={setting.font}
                onChange={(font) => settings.setFont(font)}
              />
            }
          />
          <SettingsTile
            title="줄 간격"
            leading={<AlignLeft className="size-5" />}
            trailing={
              <Segmented<ReadingLeading>
                label="줄 간격"
                options={readingLeadings.map((leading) => ({
                  value: leading,
                  label: leadingLabel(leading),
                }))}
                value={setting.leading}
                onChange={(leading) => settings.setLeading(leading)}
              />
            }
          />
          <SettingsTile
            title="절 표시"
            leading={<ListOrdered className="size-5" />}
            trailing={
              <Segmented<VerseFlow>
                label="절 표시"
                options={verseFlows.map((flow) => ({ value: flow, label: verseFlowLabel(flow) }))}
                value={setting.verses}
                onChange={(verses) => settings.setVerses(verses)}
              />
            }
          />
        </SettingsGroup>

        <SettingsGroup title="화면">
          <SettingsTile
            title="테마"
            leading={<Moon className="size-5" />}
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
            leading={<Type className="size-5" />}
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
    </>
  );
}
