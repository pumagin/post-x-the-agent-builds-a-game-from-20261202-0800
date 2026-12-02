// Sky Stack entry for "The agent builds a game from one prompt" (Node 22, stdlib only).
// The entry is the X post itself: the video shows the one prompt, the agent
// working, and the finished game running, ending on make.fun's referral end
// card. This program only hands the post's address to the gate: it reads
// POST.json from the repository root, validates that it names one public
// post by @pumagin, and copies it byte-for-byte to /output/POST.json.
// Nothing this program writes about the post is scored.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The post must be one of @pumagin's, addressed the way X shows it.
const POST_URL = /^https:\/\/(x\.com|twitter\.com|www\.twitter\.com|mobile\.twitter\.com)\/pumagin\/status\/(\d+)$/;

const src = join(BOT_DIR, 'POST.json');

let raw;
try {
  raw = readFileSync(src, 'utf8');
} catch (err) {
  console.error(`POST.json could not be read from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

// The gate reads POST.json as a JSON object of at most 16384 bytes; refuse
// anything over that cap here instead of shipping a file the gate rejects.
if (Buffer.byteLength(raw, 'utf8') > 16384) {
  console.error(`POST.json is ${Buffer.byteLength(raw, 'utf8')} bytes, over the gate's 16384-byte cap`);
  process.exit(1);
}

let post;
try {
  post = JSON.parse(raw);
} catch (err) {
  console.error(`POST.json is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}

if (!post || typeof post !== 'object' || Array.isArray(post) || typeof post.url !== 'string') {
  console.error('POST.json must be an object of the form {"url": "https://x.com/pumagin/status/<id>"}');
  process.exit(1);
}

const match = POST_URL.exec(post.url);
if (!match) {
  console.error(`POST.json url is not one of @pumagin's posts: ${post.url}`);
  process.exit(1);
}
if (match[2].length < 10) {
  console.error(`POST.json url has a suspiciously short status id: ${post.url}`);
  process.exit(1);
}

// Never rmSync the output directory itself: the grader mounts /output as a
// volume, and removing a mount point fails. Create it, then copy the file.
mkdirSync(OUTPUT_DIR, { recursive: true });
const dst = join(OUTPUT_DIR, 'POST.json');
try {
  copyFileSync(src, dst);
} catch (err) {
  console.error(`POST.json could not be copied to ${OUTPUT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}

// Confirm the copy is byte-for-byte identical before reporting success.
const srcBytes = statSync(src).size;
const dstBytes = statSync(dst).size;
if (srcBytes !== dstBytes || readFileSync(dst, 'utf8') !== raw) {
  console.error('POST.json copy differs from the source; refusing to report success');
  process.exit(1);
}
console.log(`POST.json copied to ${dst} (${dstBytes} bytes): ${post.url}`);
