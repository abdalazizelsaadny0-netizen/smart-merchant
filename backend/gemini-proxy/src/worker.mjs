import { handleProxyRequest } from './handler.mjs';

export default {
  async fetch(request, env) {
    return handleProxyRequest(request, env);
  },
};
