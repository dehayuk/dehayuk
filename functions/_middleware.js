// This worker is routed ONLY to withdrawn games by _routes.json.
// Normal games and assets remain static Pages requests; no online game backend is introduced.
const withdrawn=/^\/(?:((?:nusa-properti|ular-tangga|warung-rasa))(?:\/|$)|main\/(?:nusa-properti|ular-tangga|warung-rasa)(?:\/|$)|info\/(?:nusa-properti|ular-tangga|warung-rasa)\.json$|kartu\/(?:nusa-properti|ular-tangga|warung-rasa)[.-]|studio\/v2\/assets\/tycoon-)/;
const page='<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Game tidak tersedia · Dehayuk</title><body style="font:18px/1.6 system-ui;background:#0d0f1c;color:#f5f7ff;max-width:640px;margin:12vh auto;padding:24px"><h1>Game ini sudah tidak tersedia</h1><p>Game ini telah diturunkan atas permintaan pemilik Dehayuk.</p><a href="/" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#ffd156;color:#302208;text-decoration:none;font-weight:bold">Kembali ke Dehayuk</a></body></html>';
export function onRequest(context){
  if(!withdrawn.test(new URL(context.request.url).pathname))return context.next();
  return new Response(context.request.method==='HEAD'?null:page,{status:410,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
