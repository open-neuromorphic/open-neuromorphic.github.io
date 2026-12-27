"use strict";

const fs = require('fs/promises');
const path = require('path');
const toml = require('@iarna/toml');

const ROOT = process.cwd();
const PARAMS_PATH = path.join(ROOT, 'config', '_default', 'params.toml');
const OUTPUT_PATH = path.join(ROOT, 'data', 'discord_stats.json');
const INVITE_CODE_RE = /(?:discord\.gg|discord\.com\/invite)\/([A-Za-z0-9-]+)/i;

async function extractInviteCode() {
  const raw = await fs.readFile(PARAMS_PATH, 'utf8');
  const parsed = toml.parse(raw);
  const url = (parsed.links && parsed.links.discord_invite)
    || (parsed.navigation_button && parsed.navigation_button.link)
    || '';
  const match = String(url).match(INVITE_CODE_RE);
  return match ? match[1] : '';
}

async function fetchDiscordStats() {
  let code = '';
  try {
    code = await extractInviteCode();
  } catch (err) {
    console.warn(`Warning: failed reading ${PARAMS_PATH}: ${err.message}`);
    return;
  }

  if (!code) {
    console.warn('Warning: no Discord invite code found in config/_default/params.toml; skipping fetch.');
    return;
  }

  try {
    const res = await fetch(`https://discord.com/api/v10/invites/${code}?with_counts=true`, {
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'open-neuromorphic-site-build',
        Accept: 'application/json',
      },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} ${res.statusText}`);
    }
    const data = await res.json();
    const memberCount = data && data.approximate_member_count;
    if (!Number.isInteger(memberCount) || memberCount <= 0) {
      throw new Error(`Invalid approximate_member_count: ${JSON.stringify(memberCount)}`);
    }

    const onlineCount = Number.isInteger(data.approximate_presence_count)
      ? data.approximate_presence_count
      : null;
    const formatted = memberCount.toLocaleString('en-US');
    const payload = {
      invite_code: code,
      guild_name: (data.guild && data.guild.name) || 'Open Neuromorphic',
      member_count: memberCount,
      member_count_formatted: formatted,
      online_count: onlineCount,
      label_sub: `${formatted} joined`,
      updated_at: new Date().toISOString(),
    };

    await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
    await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`);
    console.log(`Saved Discord stats (${payload.label_sub}) to ${OUTPUT_PATH}`);
  } catch (err) {
    console.warn(`Warning: failed fetching Discord stats for invite ${code} (${err.message}); keeping existing cache or params.toml fallback.`);
  }
}

fetchDiscordStats().catch((err) => {
  console.warn(`Warning: unexpected Discord stats error (${err.message}); continuing build.`);
});
