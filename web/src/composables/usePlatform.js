const platform = typeof navigator === 'undefined' ? '' : navigator.userAgentData?.platform || navigator.platform || '';
const isMac = /Mac|iPhone|iPad/.test(platform);

export const usePlatform = () => {
  return { isMac };
};
