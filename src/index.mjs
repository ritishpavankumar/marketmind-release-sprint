import { appendFileSync } from 'node:fs';

function getInput(name, fallback = '') {
  const envKey = `INPUT_${name.toUpperCase().replace(/[^A-Z0-9_]/g, '_')}`;
  const val = process.env[envKey];
  return typeof val === 'string' && val.trim() ? val.trim() : fallback;
}

function setOutput(name, value) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath || value === undefined || value === null) return;
  appendFileSync(outputPath, `${name}=${String(value).replace(/\r?\n/g, ' ')}\n`, 'utf8');
}

async function postJson(url, apiKey, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.error || data?.message || `HTTP ${res.status}`;
    throw new Error(`${url} failed: ${msg}`);
  }
  return data;
}

async function main() {
  const apiKey = getInput('marketmind_api_key');
  if (!apiKey) {
    throw new Error('Missing required input: marketmind_api_key (mm_live_...).');
  }

  const baseUrl = getInput('api_base_url', 'https://marketmindhq.pages.dev').replace(/\/+$/, '');
  const brandUrl = getInput('brand_url');
  const releaseTag = getInput('release_tag', process.env.GITHUB_REF_NAME || '');
  const releaseNotes = getInput('release_notes');
  const autoSchedule = getInput('auto_schedule', 'false').toLowerCase() === 'true';

  if (brandUrl) {
    console.log(`Extracting brand context from ${brandUrl}...`);
    await postJson(`${baseUrl}/api/v1/brands/extract`, apiKey, { url: brandUrl });
  }

  const deltaNote = [
    releaseTag ? `Release ${releaseTag}` : 'New GitHub release',
    releaseNotes ? releaseNotes.slice(0, 600) : '',
  ]
    .filter(Boolean)
    .join(' — ');

  console.log('Generating governed 7-day sprint in MarketMind AI...');
  const sprint = await postJson(`${baseUrl}/api/v1/sprints/generate`, apiKey, {
    deltaNote,
  });

  const campaignId = sprint.campaignId || sprint.campaign_id || '';
  const items = Array.isArray(sprint.items) ? sprint.items : [];
  const itemCount = sprint.itemCount ?? sprint.item_count ?? items.length;

  setOutput('campaign_id', campaignId);
  setOutput('item_count', itemCount);
  console.log(`Staged ${itemCount} deliverables in Approval Gate (campaign: ${campaignId || 'ok'}).`);

  if (autoSchedule) {
    const firstItemId = items[0]?.id || sprint.firstItemId || '';
    if (!firstItemId) {
      console.log('auto_schedule is true, but no item ID was returned to schedule.');
      return;
    }
    const scheduledAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await postJson(`${baseUrl}/api/v1/dispatch/schedule`, apiKey, {
      itemId: firstItemId,
      scheduledAt,
    });
    setOutput('scheduled_item_id', firstItemId);
    console.log(`Scheduled deliverable ${firstItemId} for ${scheduledAt}.`);
  }
}

main().catch((err) => {
  console.error(`::error::${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
