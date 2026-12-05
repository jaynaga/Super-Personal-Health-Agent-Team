/** @type {import('next').NextConfig} */
const careBackend = (process.env.CARE_API_URL || '').trim().replace(/\/+$/, '');
// Forward only the workspace contract, never the loopback-only /v1/events ingestion API.
const carePaths = [
  '/health', '/v1/identities', '/v1/household',
  ...['chat', 'messages', 'sources', 'sources/:source', 'memory', 'insights', 'tasks',
    'timeline', 'agent/review', 'agent/runs',
    ...['coordinate', 'request', 'approve', 'dismiss', 'visit-summary', 'voice', 'voice/approve', 'voice/decline'].map(action => `tasks/:task/${action}`),
  ].map(path => `/v1/profiles/:profile/${path}`),
  ...['state', 'reset', 'advance', 'sync', 'confirm'].map(action => `/v1/demo/${action}`),
];
const config = {
  devIndicators: false,
  env: { NEXT_PUBLIC_CARE_API_URL: process.env.NEXT_PUBLIC_CARE_API_URL || (careBackend ? '/care-api' : '') },
  async rewrites() {
    return careBackend ? carePaths.map(path => ({ source: `/care-api${path}`, destination: `${careBackend}${path}` })) : [];
  },
};
export default config;
