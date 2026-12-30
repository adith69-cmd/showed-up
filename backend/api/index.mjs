export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/api/health') {
      return Response.json(
        {
          status: 'ok',
          service: 'showed-up-backend',
          stage: 8,
          storage: 'localStorage:showedup_state_v1b',
          timestamp: new Date().toISOString(),
        },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    }

    if (request.method === 'GET' && url.pathname === '/') {
      return Response.json({
        service: 'showed-up-backend',
        message: 'Showed Up API stub. Try GET /api/health.',
      });
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  },
};
