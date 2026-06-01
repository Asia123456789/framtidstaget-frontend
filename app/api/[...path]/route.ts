import type { NextRequest } from "next/server";

const BACKEND = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const SKIP_REQ  = new Set(["host", "connection", "transfer-encoding"]);
const SKIP_RES  = new Set(["transfer-encoding", "connection"]);

async function proxy(
  req: NextRequest,
  params: Promise<{ path: string[] }>
): Promise<Response> {
  const { path } = await params;
  const url = `${BACKEND}/api/${path.join("/")}${req.nextUrl.search}`;

  // Forward all request headers except hop-by-hop ones
  const reqHeaders = new Headers();
  for (const [key, val] of req.headers.entries()) {
    if (!SKIP_REQ.has(key.toLowerCase())) reqHeaders.set(key, val);
  }

  const body =
    req.method !== "GET" && req.method !== "HEAD"
      ? await req.arrayBuffer()
      : undefined;

  const backendRes = await fetch(url, {
    method: req.method,
    headers: reqHeaders,
    body: body && body.byteLength > 0 ? body : undefined,
  });

  // Forward all response headers (including every Set-Cookie)
  const outHeaders = new Headers();
  for (const [key, val] of backendRes.headers.entries()) {
    if (!SKIP_RES.has(key.toLowerCase())) outHeaders.append(key, val);
  }

  return new Response(backendRes.body, {
    status: backendRes.status,
    headers: outHeaders,
  });
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(req, params);
}
export async function POST(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(req, params);
}
export async function PUT(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(req, params);
}
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(req, params);
}
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  return proxy(req, params);
}
