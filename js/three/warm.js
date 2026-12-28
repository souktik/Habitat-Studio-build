// Fetches what the first 3D picture needs, while the person is still on the landing page.
import { load } from './models.js';
import './stage.js';

const OUTSIDE = ['battery', 'comms', 'crop', 'fission', 'isru', 'lander', 'mast', 'radiator', 'rfc', 'rover', 'rtg'];

export const warm = () => load(['shell_rigid', 'shell_inflatable', 'shell_telescopic', 'airlock', ...OUTSIDE.map((kind) => 'out_' + kind)]);
