import { neon } from "@neondatabase/serverless"

import { seedStore } from "@/lib/seed"
import type { StoreData } from "@/lib/types"

let client: ReturnType<typeof neon> | null = null
let ready = false

function sql() {
  const url = process.env.POSTGRES_URL
  if (!url) throw new Error("POSTGRES_URL is not set")
  if (!client) client = neon(url)
  return client
}

async function ensureSchema() {
  if (ready) return
  await query(`create table if not exists afya_store (
    id text primary key,
    payload jsonb not null,
    updated_at timestamptz not null default now()
  )`)
  await query(`create table if not exists afya_uploads (
    name text primary key,
    content text not null
  )`)
  ready = true
}

function asStore(payload: unknown): StoreData {
  if (typeof payload === "string") return JSON.parse(payload) as StoreData
  return payload as StoreData
}

async function query(text: string, params: unknown[] = []) {
  const result = await sql().query(text, params)
  return result as Array<Record<string, unknown>>
}

export async function readHousehold(): Promise<StoreData> {
  await ensureSchema()
  const rows = await query("select payload from afya_store where id = $1", ["household"])
  const payload = rows[0]?.payload
  if (payload == null) {
    const seeded = seedStore()
    await writeHousehold(seeded)
    return seeded
  }
  return asStore(payload)
}

export async function writeHousehold(data: StoreData) {
  await ensureSchema()
  await query(
    `insert into afya_store (id, payload, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (id) do update set payload = excluded.payload, updated_at = now()`,
    ["household", JSON.stringify(data)]
  )
}

export async function saveUpload(name: string, bytes: Buffer) {
  await ensureSchema()
  await query(
    `insert into afya_uploads (name, content)
     values ($1, $2)
     on conflict (name) do update set content = excluded.content`,
    [name, bytes.toString("base64")]
  )
}

export async function readUpload(name: string) {
  await ensureSchema()
  const rows = await query("select content from afya_uploads where name = $1", [name])
  const content = rows[0]?.content
  if (typeof content !== "string" || content.length === 0) return null
  return Buffer.from(content, "base64")
}

export async function clearUploads() {
  await ensureSchema()
  await query("delete from afya_uploads")
}
