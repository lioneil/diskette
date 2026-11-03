import { request } from '@/api/client.js';

// A project file as text. The path is relative to the project folder.
export const getFile = async (path) => {
  const url = `/files/${path.split('/').map(encodeURIComponent).join('/')}`;
  return (await request(url)).text();
};
