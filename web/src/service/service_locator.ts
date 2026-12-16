import { ApkInstaller } from '@gyo-community/app-launcher';
import { AudioPlayer } from '@gyo-community/audio';
import { PackageInfo } from '@gyo-community/device-info';
import { Downloader, Http } from '@gyo-community/http';
import { SystemBars } from '@gyo-community/system-bars';
import { AudioImpl } from '../repository/audio/audio_impl';
import { BibleImpl } from '../repository/bible/bible_impl';
import { BiblePlaceImpl } from '../repository/bible_place/bible_place_impl';
import { LastTabImpl } from '../repository/last_tab/last_tab_impl';
import { QuietTimeImpl } from '../repository/quiet_time/quiet_time_impl';
import { ReadingRecordImpl } from '../repository/reading_record/reading_record_impl';
import { SettingImpl } from '../repository/setting/setting_impl';
import { SystemBarsImpl } from '../repository/system_bars/system_bars_impl';
import { UpdateImpl } from '../repository/update/update_impl';
import { AudioUseCase } from '../use_case/audio_use_case';
import { BibleUseCase } from '../use_case/bible_use_case';
import { BiblePlaceUseCase } from '../use_case/bible_place_use_case';
import { LastTabUseCase } from '../use_case/last_tab_use_case';
import { QuietTimeUseCase } from '../use_case/quiet_time_use_case';
import { ReadingRecordUseCase } from '../use_case/reading_record_use_case';
import { SettingUseCase } from '../use_case/setting_use_case';
import { SystemBarsUseCase } from '../use_case/system_bars_use_case';
import { UpdateUseCase } from '../use_case/update_use_case';
import { BrowserLocalStorageService } from './browser_local_storage_service';
import { GitHubRemoteService } from './github_remote_service';
import { RelayClient, type RelayClientOptions } from './relay_client';

/**
 * The Quiet Time of the Korean Scripture Union. The API is on a port of its
 * own, and answers JSON in UTF-8; the Flutter app sent this content type.
 */
export const quietTimeClientOptions: RelayClientOptions = {
  baseUrl: 'https://sum.su.or.kr:8888/Ajax/Bible',
  headers: { 'Content-Type': 'application/json; charset=UTF-8' },
  encoding: 'utf-8',
};

/**
 * The releases of the app on GitHub, asked without an account: sixty times an
 * hour from one address. The API wants a `User-Agent`, and answers JSON in UTF-8.
 */
export const gitHubClientOptions: RelayClientOptions = {
  baseUrl: 'https://api.github.com',
  headers: {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'dev-hann/everyday_bible',
    'X-GitHub-Api-Version': '2022-11-28',
  },
  encoding: 'utf-8',
};

let relay: Http | undefined;

/** The one relay of the app, made the first time something outside is asked for. */
function http(): Http {
  relay ??= new Http();
  return relay;
}

/** Reads the Quiet Time API through the relay. */
function quietTimeRepo(): QuietTimeImpl {
  return new QuietTimeImpl(new RelayClient(http(), quietTimeClientOptions));
}

let bible: BibleUseCase | undefined;

/** The one Bible use case of the app, made the first time the reader is shown. */
export function bibleUseCase(): BibleUseCase {
  bible ??= new BibleUseCase(new BibleImpl());
  return bible;
}

let biblePlace: BiblePlaceUseCase | undefined;

/** The one place of the Bible reader, made with the Bible use case. */
export function biblePlaceUseCase(): BiblePlaceUseCase {
  biblePlace ??= new BiblePlaceUseCase(new BiblePlaceImpl(new BrowserLocalStorageService()));
  return biblePlace;
}

let lastTab: LastTabUseCase | undefined;

/** The one tab the app opens on, made before the app's first frame. */
export function lastTabUseCase(): LastTabUseCase {
  lastTab ??= new LastTabUseCase(new LastTabImpl(new BrowserLocalStorageService()));
  return lastTab;
}

let settings: SettingUseCase | undefined;

/** The one settings use case of the app, made the first time a screen asks for it. */
export function settingUseCase(): SettingUseCase {
  settings ??= new SettingUseCase(new SettingImpl(new BrowserLocalStorageService()));
  return settings;
}

let readingRecord: ReadingRecordUseCase | undefined;

/** The one record of the days read, made the first time a day is read or the Quiet Time tab is shown. */
export function readingRecordUseCase(): ReadingRecordUseCase {
  readingRecord ??= new ReadingRecordUseCase(
    new ReadingRecordImpl(new BrowserLocalStorageService())
  );
  return readingRecord;
}

let systemBars: SystemBarsUseCase | undefined;

/** The one system bars use case of the app, made the first time a screen is shown. */
export function systemBarsUseCase(): SystemBarsUseCase {
  systemBars ??= new SystemBarsUseCase(new SystemBarsImpl(new SystemBars()));
  return systemBars;
}

let quietTime: QuietTimeUseCase | undefined;

/** The one Quiet Time use case of the app, made the first time a day is asked for. */
export function quietTimeUseCase(): QuietTimeUseCase {
  quietTime ??= new QuietTimeUseCase(quietTimeRepo());
  return quietTime;
}

let audio: AudioUseCase | undefined;

/** The one audio use case of the app, made the first time a meditation is opened. */
export function audioUseCase(): AudioUseCase {
  audio ??= new AudioUseCase(new AudioImpl(new AudioPlayer()));
  return audio;
}

let update: UpdateUseCase | undefined;

/** The one update use case of the app. `buildVersion` is what a shell that cannot tell its own is taken for. */
export function updateUseCase(buildVersion: string): UpdateUseCase {
  update ??= new UpdateUseCase(
    new UpdateImpl(
      http(),
      new GitHubRemoteService(new RelayClient(http(), gitHubClientOptions)),
      new PackageInfo(),
      new Downloader(),
      new ApkInstaller()
    ),
    buildVersion
  );
  return update;
}
