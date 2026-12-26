import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as {
  githubOwner?: string;
  githubRepo?: string;
};

export const APP_VERSION: string = Constants.expoConfig?.version ?? '1.0.2';
export const ANDROID_PACKAGE: string =
  Constants.expoConfig?.android?.package ?? 'com.ibrahimkhalil.salah';
export const GITHUB_OWNER: string = extra.githubOwner ?? 'tech-ibrahimkhalil';
export const GITHUB_REPO: string = extra.githubRepo ?? 'Salah';

export const GITHUB_LATEST_MANIFEST_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest/download/latest.json`;
export const GITHUB_LATEST_RELEASE_WEB_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const GITHUB_LATEST_RELEASE_API = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
export const GITHUB_RELEASES_PAGE = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`;
