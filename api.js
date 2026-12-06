let configPromise;

async function loadConfig() {
  const response = await fetch('./config.json', { cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load config.json.');
  const config = await response.json();
  if (!config.supabaseUrl || !config.supabasePublishableKey) {
    throw new Error('Set the Supabase URL and publishable key in config.json.');
  }
  return config;
}

export async function request(table, { query = {}, method = 'GET', body } = {}) {
  const { supabaseUrl, supabasePublishableKey } = await (configPromise ??= loadConfig());
  const url = new URL('/rest/v1/' + table, supabaseUrl);
  url.search = new URLSearchParams(query);
  const headers = { apikey: supabasePublishableKey };
  if (method !== 'GET') headers.Prefer = 'return=representation';
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await fetch(url, { method, headers, body: JSON.stringify(body) });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || 'Supabase request failed (' + response.status + ').');
  }
  return response.status === 204 ? [] : response.json();
}

export async function listRows(table, select) {
  const rows = [];
  let lastId = '0';
  while (true) {
    const page = await request(table, { query: { select, id: 'gt.' + lastId, order: 'id.asc', limit: '500' } });
    if (!page.length) return rows;
    rows.push(...page);
    lastId = page.at(-1).id;
  }
}
