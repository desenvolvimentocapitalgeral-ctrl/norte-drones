import { NextRequest, NextResponse } from "next/server";
import { getFinanceEntries, saveFinanceEntries } from "@/lib/finance-store";

export const dynamic = "force-dynamic";

// Autenticação garantida pelo middleware (matcher /api/admin/:path*).
export async function GET() {
  return NextResponse.json({ entries: await getFinanceEntries() });
}

export async function PUT(request: NextRequest) {
  let body: { entries?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  if (!body || !Array.isArray(body.entries)) {
    return NextResponse.json({ error: "Formato inválido." }, { status: 400 });
  }
  try {
    return NextResponse.json({ ok: true, entries: await saveFinanceEntries(body.entries) });
  } catch (err) {
    return NextResponse.json({ error: "Não foi possível salvar. " + (err as Error).message }, { status: 500 });
  }
}
