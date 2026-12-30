import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { APP_VERSION } from '@/src/config/appConfig';
import {
  checkForGitHubUpdate,
  downloadAndInstallUpdate,
  notifyUpdateAvailable,
  skipReleaseTag,
  type GitHubReleaseInfo,
} from '@/src/services/updateService';

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'up_to_date'
  | 'available'
  | 'no_releases'
  | 'error';

interface UpdateContextValue {
  updateInfo: GitHubReleaseInfo | null;
  checkStatus: UpdateCheckStatus;
  statusMessage: string | null;
  modalVisible: boolean;
  downloading: boolean;
  downloadProgress: number;
  checkNow: (silent?: boolean) => Promise<void>;
  openUpdateModal: (release?: GitHubReleaseInfo) => void;
  dismissModal: () => void;
  skipVersion: (tagName: string) => Promise<void>;
  startUpdate: () => Promise<void>;
}

const UpdateContext = createContext<UpdateContextValue | null>(null);

export function UpdateProvider({ children }: { children: React.ReactNode }) {
  const [updateInfo, setUpdateInfo] = useState<GitHubReleaseInfo | null>(null);
  const [checkStatus, setCheckStatus] = useState<UpdateCheckStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const checkingRef = useRef(false);

  const checkNow = useCallback(async (silent = false) => {
    if (checkingRef.current) return;
    checkingRef.current = true;
    try {
      if (!silent) {
        setCheckStatus('checking');
        setStatusMessage(null);
      }

      const outcome = await checkForGitHubUpdate({ force: !silent });

      if (outcome.status === 'throttled') {
        return;
      }

      if (outcome.status === 'available') {
        setUpdateInfo(outcome.release);
        setCheckStatus('available');
        setStatusMessage(`New version ${outcome.release.tagName} is available to download!`);
        await notifyUpdateAvailable(outcome.release);
        if (!silent) {
          setModalVisible(true);
        }
        return;
      }

      if (outcome.status === 'up_to_date') {
        setUpdateInfo(null);
        setCheckStatus('up_to_date');
        setStatusMessage(`You're up to date! Salah v${APP_VERSION} is already the latest version.`);
        return;
      }

      if (outcome.status === 'no_releases') {
        setUpdateInfo(null);
        setCheckStatus('no_releases');
        setStatusMessage(`No new update available. You're on Salah v${APP_VERSION}.`);
        return;
      }

      if (!silent) {
        setCheckStatus('error');
        setStatusMessage(outcome.message);
      }
    } finally {
      checkingRef.current = false;
    }
  }, []);

  // Quiet background check on launch (throttled to every 6 hours)
  useEffect(() => {
    const t = setTimeout(() => {
      checkNow(true).catch(() => {});
    }, 3500);
    return () => clearTimeout(t);
  }, [checkNow]);

  const openUpdateModal = useCallback((release?: GitHubReleaseInfo) => {
    if (release) {
      setUpdateInfo(release);
    }
    setModalVisible(true);
  }, []);

  const dismissModal = useCallback(() => {
    if (downloading) return;
    setModalVisible(false);
  }, [downloading]);

  const skipVersion = useCallback(async (tagName: string) => {
    await skipReleaseTag(tagName);
    setUpdateInfo(null);
    setCheckStatus('idle');
    setStatusMessage(null);
    setModalVisible(false);
  }, []);

  const startUpdate = useCallback(async () => {
    if (!updateInfo || downloading) return;
    setDownloading(true);
    setDownloadProgress(0);
    try {
      await downloadAndInstallUpdate(updateInfo, (p) => setDownloadProgress(p));
    } finally {
      setDownloading(false);
    }
  }, [updateInfo, downloading]);

  const value = useMemo<UpdateContextValue>(
    () => ({
      updateInfo,
      checkStatus,
      statusMessage,
      modalVisible,
      downloading,
      downloadProgress,
      checkNow,
      openUpdateModal,
      dismissModal,
      skipVersion,
      startUpdate,
    }),
    [
      updateInfo,
      checkStatus,
      statusMessage,
      modalVisible,
      downloading,
      downloadProgress,
      checkNow,
      openUpdateModal,
      dismissModal,
      skipVersion,
      startUpdate,
    ]
  );

  return <UpdateContext.Provider value={value}>{children}</UpdateContext.Provider>;
}

export function useUpdate(): UpdateContextValue {
  const ctx = useContext(UpdateContext);
  if (!ctx) {
    throw new Error('useUpdate must be used within UpdateProvider');
  }
  return ctx;
}
