// vercel.json rewrites /assets/* here only when no file matches. This Cache-Control overrides the
// immutable header that vercel.json sets for that path, so browsers do not remember the 404.
export default {
  fetch: () => new Response('Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } }),
}
