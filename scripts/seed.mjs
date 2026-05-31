/**
 * Seed Supabase auth users + owner_profiles from lib/owners.json.
 *
 * Usage:
 *   npm run seed          # uses --env-file=.env.local (see package.json)
 *   node --env-file=.env.local scripts/seed.mjs
 *
 * Idempotent: re-running updates existing profiles and skips existing users.
 * Users are created passwordless (email confirmed) — owners sign in via magic
 * link, or use "forgot password" to set one.
 */
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const owners = JSON.parse(readFileSync(join(__dirname, "..", "lib", "owners.json"), "utf8"));

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.\n" +
      "Fill them in .env.local, then run: npm run seed",
  );
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findUserByEmail(email) {
  const perPage = 200;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const found = data.users.find(
      (u) => (u.email ?? "").toLowerCase() === email.toLowerCase(),
    );
    if (found) return found;
    if (data.users.length < perPage) return null;
  }
}

async function ensureUser(email) {
  const { data, error } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
  });
  if (!error && data?.user) return { user: data.user, created: true };

  // Most likely the user already exists — look them up.
  const existing = await findUserByEmail(email);
  if (existing) return { user: existing, created: false };
  throw error ?? new Error(`Could not create or find user ${email}`);
}

async function main() {
  console.log(`Seeding ${owners.length} owners into ${url}\n`);
  let created = 0;
  let updated = 0;
  const failures = [];

  for (const o of owners) {
    try {
      const { user, created: isNew } = await ensureUser(o.email);
      const { error } = await admin.from("owner_profiles").upsert(
        {
          id: user.id,
          email: o.email,
          name: o.name,
          hostaway_listing_ids: o.listingIds ?? [],
          is_admin: Boolean(o.isAdmin),
        },
        { onConflict: "id" },
      );
      if (error) throw error;
      if (isNew) created++;
      else updated++;
      console.log(`  ${isNew ? "＋ created" : "↻ updated"}  ${o.name} <${o.email}>`);
    } catch (err) {
      failures.push({ email: o.email, message: err?.message ?? String(err) });
      console.error(`  ✗ failed   ${o.email}: ${err?.message ?? err}`);
    }
  }

  console.log(`\nDone. ${created} created, ${updated} updated, ${failures.length} failed.`);
  if (failures.length) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
