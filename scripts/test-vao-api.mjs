import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { PGlite } from '@electric-sql/pglite';

// Requiere npm run build. Ejecuta Next con una base PostgreSQL local y un
// adaptador HTTP para las RPC: nunca utiliza claves ni datos de Supabase real.
const db = await PGlite.create();
let app;
let logs = '';
let fault = null;
let calls = 0;
const adapter = createServer(async (req, res) => {
  try {
    assert.equal(req.headers.apikey, 'vao-local-integration');
    const rpc = req.url.split('/').at(-1);
    let body = '';
    for await (const chunk of req) body += chunk;
    const args = JSON.parse(body);
    calls++;
    if (rpc === 'vao_waitlist_register_v2' && fault) {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify([fault]));
      return;
    }
    const parameters = {
      vao_waitlist_arrive: ['p_token_hash','p_environment','p_utm_source','p_utm_medium','p_utm_campaign','p_utm_content','p_utm_term'],
      vao_waitlist_unlock: ['p_token_hash'],
      vao_waitlist_register_v2: ['p_token_hash','p_environment','p_name','p_email','p_whatsapp_e164','p_why_now','p_privacy_accepted_at','p_privacy_version'],
    }[rpc];
    assert.ok(parameters, `RPC inesperado: ${rpc}`);
    const { rows } = await db.query(`select * from public.${rpc}(${parameters.map((_, i) => `$${i+1}`).join(',')})`, parameters.map((name) => args[name] ?? null));
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(rpc === 'vao_waitlist_unlock' ? rows[0].vao_waitlist_unlock : rows));
  } catch (error) {
    res.writeHead(400, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ code: error.code ?? 'TEST', message: error.message }));
  }
});
try {
  await db.exec('create role anon; create role authenticated; create role service_role bypassrls;');
  await db.exec(await readFile('docs/lista-de-espera-vao.sql', 'utf8'));
  const oldHash = createHash('sha256').update('existing-user').digest('hex');
  await db.query('select * from public.vao_waitlist_arrive($1,$2)', [oldHash,'production']);
  await db.query('select public.vao_waitlist_unlock($1)', [oldHash]);
  await db.query('select * from public.vao_waitlist_register($1,$2,$3,$4,$5)', [oldHash,'Existente','first@example.invalid','+34612345678','Prueba']);
  await db.exec(await readFile('docs/lista-de-espera-vao-registros-v2.sql', 'utf8'));
  await db.exec('set role service_role');
  adapter.listen(0,'127.0.0.1');
  await once(adapter, 'listening');
  const reservation = createServer();
  reservation.listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const port = reservation.address().port;
  await new Promise((r) => reservation.close(r));
  const origin = `http://127.0.0.1:${port}`;
  app = spawn(process.execPath, ['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)], {
    env: { ...process.env, NODE_ENV:'production', VERCEL_ENV:'production', VAO_SIMULAR_BASE:'0',
      SUPABASE_URL:`http://127.0.0.1:${adapter.address().port}`, SUPABASE_SERVICE_ROLE_KEY:'vao-local-integration', SUPABASE_ANON_KEY:'', NEXT_TELEMETRY_DISABLED:'1' },
    windowsHide:true, stdio:['ignore','pipe','pipe'],
  });
  app.stdout.on('data', (d) => { logs += d; });
  app.stderr.on('data', (d) => { logs += d; });
  for (let attempt = 0; attempt < 150; attempt++) {
    try { if ((await fetch(`${origin}/api/lista-de-espera-vao/llegada`)).status === 405) break; } catch {}
    if (app.exitCode !== null) throw new Error(logs);
    await new Promise((r) => setTimeout(r, 100));
    if (attempt === 149) throw new Error(`Next no inició: ${logs}`);
  }
  let cookie = '';
  let step = 0;
  const post = async (route, body, overrides = {}) => {
    const response = await fetch(`${origin}/api/lista-de-espera-vao/${route}`, {
      method:'POST', headers:{ 'content-type':'application/json', origin, cookie, 'x-forwarded-for':`127.10.0.${++step}`, ...overrides }, body:JSON.stringify(body),
    });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status:response.status, data:await response.json() };
  };
  const payload = (email) => ({ nombre:'Prueba API', email, whatsapp:'+34612345678', porQueAhora:'Quiero participar', web:'', codigo:'VAO · 9999', environment:'test' });
  const count = async () => Number((await db.query('select count(*) as n from public.vao_waitlist_registrations')).rows[0].n);
  assert.deepEqual(await post('llegada',{}), { status:200, data:{ ok:true, desbloqueado:false } });
  assert.match(cookie,/^vao_llegada_production=/);
  assert.deepEqual(await post('registro',payload('second@example.invalid')), { status:403, data:{ ok:false, motivo:'bloqueado' } });
  assert.deepEqual(await post('clave',{clave:'1303'}), { status:200, data:{ ok:true } });
  assert.deepEqual(await post('registro',payload('second@example.invalid')), { status:200, data:{ ok:true, codigo:'VAO · 0002' } });
  assert.deepEqual(await post('registro',payload('third@example.invalid')), { status:200, data:{ ok:true, codigo:'VAO · 0003' } });
  for (const email of ['  SECOND@EXAMPLE.INVALID  ','first@example.invalid']) {
    assert.deepEqual(await post('registro',payload(email)), { status:409, data:{ ok:false, motivo:'email' } });
  }
  assert.equal(await count(),3);
  assert.deepEqual(await post('llegada',{}), { status:200, data:{ ok:true, desbloqueado:true } });
  assert.equal(await count(),3);
  cookie = '';
  assert.deepEqual(await post('registro',payload('fourth@example.invalid')), { status:403, data:{ ok:false, motivo:'bloqueado' } });
  assert.deepEqual(await post('clave',{clave:'1303'}), { status:200, data:{ ok:true } });
  assert.deepEqual(await post('registro',payload('fourth@example.invalid')), { status:200, data:{ ok:true, codigo:'VAO · 0004' } });
  const result = (await db.query('select environment, registration_position, invitation_code from public.vao_waitlist_registrations order by registration_position')).rows;
  assert.equal(result.length,4);
  assert.ok(result.every((row) => row.environment === 'production'));
  assert.deepEqual(result.map((row) => Number(row.registration_position)),[1,2,3,4]);
  const noMoreCalls = calls;
  assert.equal((await post('registro',payload('evil@example.invalid'), {origin:'https://example.invalid'})).status,403);
  assert.equal((await post('registro',payload('sin-arroba'))).status,400);
  assert.equal(calls,noMoreCalls);
  for (const bad of [
    {status:'already_registered',invitation_code:'VAO · 0001',registration_position:1},
    {status:'created',invitation_code:'VAO · 0001',registration_position:999},
    {status:'created',invitation_code:null,registration_position:null},
  ]) {
    fault = bad;
    assert.deepEqual(await post('registro',payload('bad-response@example.invalid')), { status:500, data:{ ok:false,motivo:'servidor' } });
  }
  assert.equal(await count(),4);
  console.log(JSON.stringify({ok:true, peticionesAPI:step, llamadasSQL:calls, filasGuardadas:4, codigos:result.map((row) => row.invitation_code), duplicados:'409', respuestasIncoherentes:'500', base:'PostgreSQL aislado; sin acceso a Supabase real'},null,2));
} catch (error) {
  console.error(error);
  console.error(logs.slice(-6000));
  process.exitCode = 1;
} finally {
  if (app) {
    const stopped = once(app,'exit');
    app.kill();
    await stopped;
  }
  await new Promise((r) => adapter.close(r));
  await db.close();
}
