import { requestIsAdmin, sameOriginWrite } from "./auth";

export async function requireAdmin(request: Request, write = false): Promise<Response | null> {
  if (write && !sameOriginWrite(request)) {
    return Response.json({ error: "Ação recusada." }, { status: 403 });
  }
  if (!(await requestIsAdmin(request))) {
    return Response.json({ error: "Entre no painel para continuar." }, { status: 401 });
  }
  return null;
}
