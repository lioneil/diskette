import { json } from '@/api/client.js';

export const listSprints = () => json('/api/v1/sprints');
