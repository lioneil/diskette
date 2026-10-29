import { json } from '@/api/client.js';

export const getMeta = () => json('/api/meta');
