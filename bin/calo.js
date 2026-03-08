#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';

const DEFAULTS = {
  apiUrl: 'https://napi.calo.app',
  authUrl: 'https://auth.calo.app',
  graphqlUrl: '',
  authToken: '',
  apiKey: '',
  userAgent: 'calo-cli/0.1 (+unofficial)'
};

const KNOWN_ENDPOINTS = [
  'https://napi.calo.app',
  'https://api.calo.app',
  'https://auth.calo.app',
  'wss://ws.api.calo.app',
  'wss://im7pbrf69j.execute-api.us-east-1.amazonaws.com/prod',
  'wss://calo-3bfqm79d.livekit.cloud',
  'https://lr139tohna.execute-api.us-east-1.amazonaws.com/prod',
  'https://cdn.calo.app',
  'https://go.calo.app',
  'https://calo.go.link'
];

const CONFIG_PATH = join(homedir(), '.config', 'calo-cli', 'config.json');

function usage() {
  console.log(`calo-cli (unofficial)

Usage:
  calo help
  calo endpoints
  calo config show
  calo config set [--api-url URL] [--graphql-url URL] [--auth-token TOKEN] [--api-key KEY]
  calo config set-token TOKEN
  calo request METHOD PATH [--json '{...}'] [--header 'Name: value'] [--token TOKEN]
  calo graphql --query 'query { ... }' [--variables '{...}'] [--token TOKEN] [--endpoint URL]
  calo probe [--token TOKEN]

Examples:
  calo config set --api-url https://napi.calo.app --auth-token eyJ...
  calo request GET /
  calo request POST /v1/something --json '{"x":1}'
  calo graphql --query 'query Viewer { viewer { id } }'
`);
}

function loadConfig() {
  try {
    const raw = readFileSync(CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...DEFAULTS, ...parsed };
  } catch {
    return { ...DEFAULTS };
  }
}

function saveConfig(next) {
  mkdirSync(dirname(CONFIG_PATH), { recursive: true });
  writeFileSync(CONFIG_PATH, JSON.stringify(next, null, 2) + '\n', 'utf8');
}

function takeFlag(args, name) {
  const idx = args.indexOf(name);
  if (idx === -1) return '';
  const value = args[idx + 1] ?? '';
  args.splice(idx, 2);
  return value;
}

function takeRepeatFlag(args, name) {
  const out = [];
  while (true) {
    const idx = args.indexOf(name);
    if (idx === -1) break;
    const value = args[idx + 1] ?? '';
    args.splice(idx, 2);
    out.push(value);
  }
  return out;
}

function joinUrl(baseUrl, pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const left = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const right = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${left}${right}`;
}

function maskSecret(v) {
  if (!v) return '';
  if (v.length < 14) return '*'.repeat(v.length);
  return `${v.slice(0, 6)}...${v.slice(-4)}`;
}

function parseHeaders(rawHeaders) {
  const headers = {};
  for (const item of rawHeaders) {
    const idx = item.indexOf(':');
    if (idx < 1) throw new Error(`invalid header format: ${item}`);
    const key = item.slice(0, idx).trim();
    const value = item.slice(idx + 1).trim();
    headers[key] = value;
  }
  return headers;
}

async function httpRequest({ method, url, token, apiKey, userAgent, jsonBody, extraHeaders }) {
  const headers = {
    Accept: 'application/json, text/plain, */*',
    'User-Agent': userAgent,
    ...extraHeaders
  };

  if (token) headers.Authorization = `Bearer ${token}`;
  if (apiKey) headers['x-api-key'] = apiKey;
  if (jsonBody !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(url, {
    method,
    headers,
    body: jsonBody !== undefined ? JSON.stringify(jsonBody) : undefined
  });

  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  let body = text;

  if (contentType.includes('application/json')) {
    try {
      body = JSON.parse(text);
    } catch {
      body = text;
    }
  }

  return {
    status: res.status,
    ok: res.ok,
    headers: Object.fromEntries(res.headers.entries()),
    body
  };
}

async function cmdConfig(args) {
  const cfg = loadConfig();
  const action = args.shift();

  if (!action || action === 'show') {
    const out = {
      ...cfg,
      authToken: maskSecret(cfg.authToken),
      apiKey: maskSecret(cfg.apiKey),
      configPath: CONFIG_PATH
    };
    console.log(JSON.stringify(out, null, 2));
    return;
  }

  if (action === 'set-token') {
    const token = args.shift();
    if (!token) throw new Error('missing token');
    cfg.authToken = token;
    saveConfig(cfg);
    console.log('saved auth token');
    return;
  }

  if (action === 'set') {
    const apiUrl = takeFlag(args, '--api-url');
    const graphqlUrl = takeFlag(args, '--graphql-url');
    const authToken = takeFlag(args, '--auth-token');
    const apiKey = takeFlag(args, '--api-key');

    if (apiUrl) cfg.apiUrl = apiUrl;
    if (graphqlUrl) cfg.graphqlUrl = graphqlUrl;
    if (authToken) cfg.authToken = authToken;
    if (apiKey) cfg.apiKey = apiKey;

    saveConfig(cfg);
    console.log(`saved config to ${CONFIG_PATH}`);
    return;
  }

  throw new Error(`unknown config action: ${action}`);
}

async function cmdRequest(args) {
  const cfg = loadConfig();
  const method = (args.shift() || '').toUpperCase();
  const pathOrUrl = args.shift() || '';

  if (!method || !pathOrUrl) {
    throw new Error('usage: calo request METHOD PATH [--json ...]');
  }

  const jsonRaw = takeFlag(args, '--json');
  const tokenOverride = takeFlag(args, '--token');
  const apiUrlOverride = takeFlag(args, '--api-url');
  const headersRaw = takeRepeatFlag(args, '--header');

  const token = tokenOverride || cfg.authToken;
  const baseUrl = apiUrlOverride || cfg.apiUrl;
  const url = joinUrl(baseUrl, pathOrUrl);

  const parsedBody = jsonRaw ? JSON.parse(jsonRaw) : undefined;
  const parsedHeaders = parseHeaders(headersRaw);

  const result = await httpRequest({
    method,
    url,
    token,
    apiKey: cfg.apiKey,
    userAgent: cfg.userAgent,
    jsonBody: parsedBody,
    extraHeaders: parsedHeaders
  });

  console.log(JSON.stringify({
    request: { method, url },
    response: result
  }, null, 2));

  if (!result.ok) process.exitCode = 2;
}

async function cmdGraphql(args) {
  const cfg = loadConfig();
  const query = takeFlag(args, '--query');
  const varsRaw = takeFlag(args, '--variables');
  const tokenOverride = takeFlag(args, '--token');
  const endpointOverride = takeFlag(args, '--endpoint');

  if (!query) throw new Error('missing --query');

  const endpoint = endpointOverride || cfg.graphqlUrl || joinUrl(cfg.apiUrl, '/graphql');
  const token = tokenOverride || cfg.authToken;
  const variables = varsRaw ? JSON.parse(varsRaw) : {};

  const result = await httpRequest({
    method: 'POST',
    url: endpoint,
    token,
    apiKey: cfg.apiKey,
    userAgent: cfg.userAgent,
    jsonBody: { query, variables },
    extraHeaders: {}
  });

  console.log(JSON.stringify({
    request: { endpoint, query, variables },
    response: result
  }, null, 2));

  if (!result.ok) process.exitCode = 2;
}

async function cmdProbe(args) {
  const cfg = loadConfig();
  const tokenOverride = takeFlag(args, '--token');
  const token = tokenOverride || cfg.authToken;

  const candidates = [
    { method: 'GET', url: joinUrl(cfg.apiUrl, '/') },
    { method: 'GET', url: joinUrl(cfg.apiUrl, '/health') },
    { method: 'GET', url: 'https://api.calo.app/' },
    { method: 'GET', url: 'https://napi.calo.app/' },
    { method: 'GET', url: 'https://auth.calo.app/' }
  ];

  const rows = [];
  for (const c of candidates) {
    try {
      const r = await httpRequest({
        method: c.method,
        url: c.url,
        token,
        apiKey: cfg.apiKey,
        userAgent: cfg.userAgent,
        extraHeaders: {}
      });
      rows.push({ url: c.url, status: r.status, ok: r.ok });
    } catch (err) {
      rows.push({ url: c.url, error: String(err) });
    }
  }

  console.log(JSON.stringify({
    apiUrl: cfg.apiUrl,
    authTokenPresent: Boolean(token),
    probe: rows
  }, null, 2));
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = (args.shift() || 'help').toLowerCase();

  if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
    usage();
    return;
  }

  if (cmd === 'endpoints') {
    console.log(JSON.stringify({ knownEndpoints: KNOWN_ENDPOINTS }, null, 2));
    return;
  }

  if (cmd === 'config') {
    await cmdConfig(args);
    return;
  }

  if (cmd === 'request') {
    await cmdRequest(args);
    return;
  }

  if (cmd === 'graphql') {
    await cmdGraphql(args);
    return;
  }

  if (cmd === 'probe') {
    await cmdProbe(args);
    return;
  }

  throw new Error(`unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error(`error: ${err.message || err}`);
  process.exit(1);
});
