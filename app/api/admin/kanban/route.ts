import { NextRequest, NextResponse } from "next/server";
import { getKanbanTasks, saveKanbanTasks } from "@/lib/kanban-store";

export const dynamic = "force-dynamic";

// Autenticação garantida pelo middleware (matcher /api/admin/:path*).

export async function GET() {
  return NextResponse.json({ tasks: await getKanbanTasks() });
}

export async function PUT(request: NextRequest) {
  let body: { tasks?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }
  if (!body || !Array.isArray(body.tasks)) {
    return NextResponse.json({ error: "Formato inválido." }, { status: 400 });
  }
  try {
    const tasks = await saveKanbanTasks(body.tasks as never);
    return NextResponse.json({ ok: true, tasks });
  } catch (err) {
    return NextResponse.json(
      { error: "Não foi possível salvar. " + (err as Error).message },
      { status: 500 }
    );
  }
}
