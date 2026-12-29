import { getDocs } from '../../../lib/swagger';

export async function GET() {
  return Response.json(getDocs(), {
    headers: { 'Cache-Control': 'no-store' },
  });
}
