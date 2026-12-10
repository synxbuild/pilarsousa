import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

// PostgreSQL aislado en memoria: nunca usa credenciales ni datos de Supabase.
test("migración VAO: persistencia, numeración, duplicados y permisos", async (t) => {
  const db = await PGlite.create();
  t.after(() => db.close());
  const original = await readFile(new URL("../docs/lista-de-espera-vao.sql", import.meta.url), "utf8");
  const migration = await readFile(new URL("../docs/lista-de-espera-vao-registros-v2.sql", import.meta.url), "utf8");
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
  await db.exec(original);
  const hash = (id) => createHash("sha256").update(id).digest("hex");
  const first = async (sql, params = [], conn = db) => (await conn.query(sql, params)).rows[0];
  const arrive = async (id, environment = "production") => first(
    "select * from public.vao_waitlist_arrive($1, $2)", [hash(id), environment],
  );
  const unlock = async (id) => first("select public.vao_waitlist_unlock($1)", [hash(id)]);
  const legacy = async (id, email) => first(
    "select * from public.vao_waitlist_register($1, $2, $3, $4, $5)",
    [hash(id), "Persona de prueba", email, "+34612345678", "Quiero participar"],
  );
  const register = async (id, email, environment = "production", phone = "+34612345678", conn = db) => first(
    "select * from public.vao_waitlist_register_v2($1,$2,$3,$4,$5,$6,$7,$8)",
    [hash(id), environment, " Persona de prueba ", email, phone, " Quiero participar ",
      "2026-12-10T12:00:00Z", "prueba-v2"], conn,
  );
  const count = async (environment = "production") => Number((await first(
    "select count(*) as n from public.vao_waitlist_registrations where environment=$1", [environment],
  )).n);
  const counter = async (environment = "production") => Number((await first(
    "select last_position from public.vao_waitlist_registration_counters where environment=$1", [environment],
  )).last_position);
  const created = (row, position) => {
    assert.equal(row.status, "created");
    assert.equal(row.invitation_code, `VAO · ${String(position).padStart(4, "0")}`);
    assert.equal(Number(row.registration_position ?? row.arrival_position), position);
  };
  const rejected = (row, status) => {
    assert.equal(row.status, status);
    assert.equal(row.invitation_code, null);
    assert.equal(row.registration_position, null);
  };
  let existing;

  await t.test("reproduce el error anterior: otro email del mismo navegador no se guardaba", async () => {
    await db.exec("set role service_role");
    await arrive("browser-1");
    await unlock("browser-1");
    created(await legacy("browser-1", "primera@example.invalid"), 1);
    const second = await legacy("browser-1", "segunda@example.invalid");
    assert.equal(second.status, "already_registered");
    assert.equal(second.invitation_code, "VAO · 0001");
    assert.equal(await count(), 1);
    existing = await first("select * from public.vao_waitlist_registrations");
  });

  await t.test("aplica la migración sin borrar ni cambiar el registro existente", async () => {
    await db.exec("reset role");
    await db.exec(migration);
    await db.exec("set role service_role");
    const { registration_position, ...preserved } = await first("select * from public.vao_waitlist_registrations");
    assert.deepEqual(preserved, existing);
    assert.equal(Number(registration_position), 1);
    assert.equal(await counter(), 1);
    assert.equal(await counter("test"), 0);
  });

  await t.test("dos emails nuevos del mismo navegador se guardan como 0002 y 0003", async () => {
    created(await register("browser-1", "segunda@example.invalid"), 2);
    created(await register("browser-1", "tercera@example.invalid"), 3);
    assert.equal(await count(), 3);
    const row = await first("select * from public.vao_waitlist_registrations where email=$1", ["segunda@example.invalid"]);
    assert.equal(row.name, "Persona de prueba");
    assert.equal(row.why_now, "Quiero participar");
    assert.equal(row.privacy_version, "prueba-v2");
    assert.equal(new Date(row.privacy_accepted_at).toISOString(), "2026-12-10T12:00:00.000Z");
  });

  await t.test("email repetido, mayúsculas y espacios: sin alta ni número nuevo", async () => {
    rejected(await register("browser-1", "  SEGUNDA@EXAMPLE.INVALID  "), "email_taken");
    await arrive("browser-2");
    await unlock("browser-2");
    rejected(await register("browser-2", "primera@example.invalid"), "email_taken");
    assert.equal(await count(), 3);
    assert.equal(await counter(), 3);
  });

  await t.test("visitas sin registro no consumen números; cuenta el orden de inscripción", async () => {
    await arrive("browser-3");
    await arrive("browser-4");
    await unlock("browser-3");
    await unlock("browser-4");
    created(await register("browser-4", "cuarta@example.invalid"), 4);
    created(await register("browser-3", "quinta@example.invalid"), 5);
    const row = await first("select arrival_position, registration_position from public.vao_waitlist_registrations where email=$1", ["quinta@example.invalid"]);
    assert.notEqual(Number(row.arrival_position), Number(row.registration_position));
  });

  await t.test("visita bloqueada, inexistente o de otro entorno no puede registrarse", async () => {
    await arrive("browser-locked");
    rejected(await register("browser-locked", "locked@example.invalid"), "locked");
    rejected(await register("unknown", "unknown@example.invalid"), "visit_not_found");
    rejected(await register("browser-1", "cross@example.invalid", "test"), "visit_not_found");
    await assert.rejects(register("browser-1", "env@example.invalid", "otro"), (error) => error.code === "22023");
    assert.equal(await counter(), 5);
  });

  await t.test("un INSERT inválido o una transacción cancelada revierte el contador", async () => {
    await assert.rejects(register("browser-1", "invalid-phone@example.invalid", "production", "invalido"), (error) => error.code === "23514");
    assert.equal(await counter(), 5);
    assert.equal(await count(), 5);
    await assert.rejects(db.transaction(async (tx) => {
      created(await register("browser-1", "rollback@example.invalid", "production", "+34612345678", tx), 6);
      throw new Error("cancelar la transacción");
    }), /cancelar la transacción/);
    assert.equal(await counter(), 5);
    assert.equal(await count(), 5);
    created(await register("browser-1", "sexta@example.invalid"), 6);
  });

  await t.test("el RPC anterior también guarda nuevos emails y rechaza duplicados", async () => {
    created(await legacy("browser-1", "septima@example.invalid"), 7);
    const duplicate = await legacy("browser-1", "septima@example.invalid");
    assert.equal(duplicate.status, "email_taken");
    assert.equal(duplicate.invitation_code, null);
    assert.equal(await counter(), 7);
  });

  await t.test("el registro 100 recibe VAO · 0100 y todas las filas quedan guardadas", async () => {
    for (let n = 8; n <= 100; n++) {
      created(await register("browser-1", `persona-${n}@example.invalid`), n);
    }
    assert.equal(await count(), 100);
    assert.equal(await counter(), 100);
    const numbers = (await db.query("select registration_position from public.vao_waitlist_registrations where environment='production' order by registration_position")).rows;
    assert.deepEqual(numbers.map((row) => Number(row.registration_position)), Array.from({ length: 100 }, (_, i) => i + 1));
  });

  await t.test("test tiene contador independiente; cinco cifras no se recortan", async () => {
    await arrive("browser-test", "test");
    await unlock("browser-test");
    created(await register("browser-test", "primera@example.invalid", "test"), 1);
    assert.equal(await counter(), 100);
    // Solo en esta base aislada: salta hasta 9999 para probar el formato.
    await db.exec("update public.vao_waitlist_registration_counters set last_position=9999 where environment='test'");
    created(await register("browser-test", "cinco-cifras@example.invalid", "test"), 10000);
    assert.equal(await count("test"), 2);
    assert.equal(await counter(), 100);
  });

  await t.test("la migración se puede repetir sin reiniciar contadores ni códigos", async () => {
    const before = (await db.query("select id, invitation_code, registration_position from public.vao_waitlist_registrations order by id")).rows;
    await db.exec("reset role");
    await db.exec(migration);
    await db.exec("set role service_role");
    const after = (await db.query("select id, invitation_code, registration_position from public.vao_waitlist_registrations order by id")).rows;
    assert.deepEqual(after, before);
    assert.equal(await counter(), 100);
    assert.equal(await counter("test"), 10000);
  });

  await t.test("anon/authenticated sin acceso; service_role no puede editar o borrar altas", async () => {
    for (const role of ["anon", "authenticated"]) {
      await db.exec(`reset role; set role ${role}`);
      for (const table of ["vao_waitlist_visits", "vao_waitlist_registrations", "vao_waitlist_registration_counters"]) {
        await assert.rejects(db.query(`select * from public.${table}`), (error) => error.code === "42501");
      }
      await assert.rejects(register("browser-1", "denied@example.invalid"), (error) => error.code === "42501");
      await assert.rejects(legacy("browser-1", "denied@example.invalid"), (error) => error.code === "42501");
    }
    await db.exec("reset role; set role service_role");
    await assert.rejects(db.query("delete from public.vao_waitlist_registrations"), (error) => error.code === "42501");
    await assert.rejects(db.query("update public.vao_waitlist_registrations set invitation_code='VAO · 0000'"), (error) => error.code === "42501");
    assert.equal(await count(), 100);
  });
});
