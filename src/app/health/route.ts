/** Load balancer health check. Deliberately does not touch the database. */
export function GET() {
  return new Response('ok', { headers: { 'cache-control': 'no-store' } })
}
