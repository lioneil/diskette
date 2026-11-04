const platform =
  typeof navigator === 'undefined'
    ? ''
    : /** @type {Navigator & { userAgentData?: { platform?: string } }} */ (navigator).userAgentData?.platform ||
      navigator.platform ||
      '';
const isMac = /Mac|iPhone|iPad/.test(platform);

/**
 * Provides whether the page runs on an Apple platform, a Mac, an iPhone or an iPad.
 *
 * @returns {{
 *   isMac: boolean,
 * }} Whether the platform is Apple's.
 */
export const usePlatform = () => {
  return { isMac };
};
