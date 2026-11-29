// Edge Function: o dono cria, lista e exclui logins de funcionários.
// Usa a chave service_role que o Supabase injeta sozinho na função (ela nunca vai para o site nem para o Git).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const caller = createClient(url, anon, { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } });
  const { data: { user } } = await caller.auth.getUser();
  if (!user) return json({ error: "Não autenticado." }, 401);

  const admin = createClient(url, svc);
  const { data: me } = await admin.from("profiles").select("role").eq("user_id", user.id).maybeSingle();
  if (!me || me.role !== "owner") return json({ error: "Apenas o dono pode fazer isso." }, 403);

  let body: any = {};
  try { body = await req.json(); } catch (_) { /* vazio */ }

  if (body.action === "list") {
    const { data, error } = await admin.from("profiles").select("user_id,username,name,role").order("username");
    if (error) return json({ error: error.message }, 400);
    return json({ staff: data });
  }

  if (body.action === "create") {
    const username = String(body.username ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!/^[a-z0-9._-]{3,20}$/.test(username)) return json({ error: "Usuário: 3 a 20 letras minúsculas, números, ponto, hífen ou _." }, 400);
    const role = body.role === "kitchen" ? "kitchen" : "waiter";
    if (password.length < 6) return json({ error: "A senha precisa ter pelo menos 6 caracteres." }, 400);
    const { data, error } = await admin.auth.admin.createUser({
      email: `${username}@clay-lanches.app`, password, email_confirm: true,
    });
    if (error) return json({ error: error.message.includes("already") ? "Esse usuário já existe." : error.message }, 400);
    const { error: e2 } = await admin.from("profiles").insert({
      user_id: data.user.id, username, name: String(body.name ?? "").trim() || username, role,
    });
    if (e2) { await admin.auth.admin.deleteUser(data.user.id); return json({ error: e2.message }, 400); }
    return json({ ok: true });
  }

  if (body.action === "remove") {
    const id = String(body.user_id ?? "");
    if (id === user.id) return json({ error: "Você não pode excluir o próprio login." }, 400);
    const { data: t } = await admin.from("profiles").select("role").eq("user_id", id).maybeSingle();
    if (!t) return json({ error: "Usuário não encontrado." }, 404);
    if (t.role === "owner") return json({ error: "Não é possível excluir o dono." }, 400);
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) return json({ error: error.message }, 400);
    return json({ ok: true });
  }

  return json({ error: "Ação inválida." }, 400);
});
