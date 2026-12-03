/**
 * Export the Postman v3 YAML collection and environments to classic v2.1 JSON
 * files that can be imported with Postman's File → Import.
 *
 *   npm run postman:export
 *
 * Source of truth stays in postman/collections + postman/environments (YAML).
 * Output goes to postman/export/ (git-ignored, regenerate any time).
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parse } from 'yaml';

const ROOT = process.cwd();
const COLLECTION_DIR = join(ROOT, 'postman', 'collections', 'BankSim API Collection');
const ENV_DIR = join(ROOT, 'postman', 'environments');
const OUT_DIR = join(ROOT, 'postman', 'export');
const V21_SCHEMA = 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json';

const readYaml = (path) => parse(readFileSync(path, 'utf8'));
const toLines = (code) => String(code ?? '').split('\n');

function toKeyValues(entries) {
  if (!entries) return [];
  if (Array.isArray(entries)) return entries;
  return Object.entries(entries).map(([key, value]) => ({ key, value: String(value) }));
}

function convertAuth(auth) {
  if (!auth) return undefined;
  if (auth.type === 'noauth' || auth.type === 'inherit')
    return auth.type === 'noauth' ? { type: 'noauth' } : undefined;
  return {
    type: auth.type,
    [auth.type]: toKeyValues(auth.credentials).map(({ key, value }) => ({
      key,
      value,
      type: 'string',
    })),
  };
}

function convertScripts(scripts) {
  if (!scripts?.length) return undefined;
  const listenFor = (type) =>
    /beforeRequest$/i.test(type) ? 'prerequest' : /afterResponse$/i.test(type) ? 'test' : undefined;
  const events = scripts
    .map((s) => ({
      listen: listenFor(s.type),
      script: { type: 'text/javascript', exec: toLines(s.code) },
    }))
    .filter((e) => e.listen);
  return events.length ? events : undefined;
}

function convertUrl(raw, queryParams, pathVariables) {
  const [beforeQuery] = raw.split('?');
  const match = /^(\{\{[^}]+\}\}|https?:\/\/[^/]+)(.*)$/.exec(beforeQuery);
  const host = match ? match[1] : beforeQuery;
  const path = match ? match[2].split('/').filter(Boolean) : [];
  const url = { raw, host: [host], path };
  const query = toKeyValues(queryParams);
  if (query.length) url.query = query.map(({ key, value, disabled }) => ({ key, value, disabled }));
  const variable = toKeyValues(pathVariables);
  if (variable.length) url.variable = variable.map(({ key, value }) => ({ key, value }));
  return url;
}

function convertHeaders(headers) {
  return toKeyValues(headers).map(({ key, value, disabled }) => ({
    key,
    value,
    type: 'text',
    disabled,
  }));
}

function convertBody(body) {
  if (!body || body.type === 'none') return undefined;
  if (body.type === 'json')
    return { mode: 'raw', raw: body.content, options: { raw: { language: 'json' } } };
  if (['text', 'xml', 'html', 'javascript'].includes(body.type)) {
    return { mode: 'raw', raw: body.content, options: { raw: { language: body.type } } };
  }
  if (body.type === 'urlencoded')
    return { mode: 'urlencoded', urlencoded: toKeyValues(body.content) };
  throw new Error(`Unsupported body type for export: ${body.type}`);
}

function convertRequestShape(r) {
  const request = {
    method: r.method,
    header: convertHeaders(r.headers),
    url: convertUrl(r.url, r.queryParams, r.pathVariables),
  };
  const body = convertBody(r.body);
  if (body) request.body = body;
  const auth = convertAuth(r.auth);
  if (auth) request.auth = auth;
  return request;
}

function convertExamples(dir, fileStem, originalRequest) {
  const examplesDir = join(dir, '.resources', `${fileStem}.resources`, 'examples');
  if (!existsSync(examplesDir)) return [];
  return readdirSync(examplesDir)
    .filter((f) => f.endsWith('.example.yaml'))
    .map((f) => readYaml(join(examplesDir, f)))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((ex) => ({
      name: ex.name,
      originalRequest: ex.request ? convertRequestShape({ ...ex.request }) : originalRequest,
      status: ex.response.statusText,
      code: ex.response.statusCode,
      _postman_previewlanguage: ex.response.body?.type === 'json' ? 'json' : 'text',
      header: convertHeaders(ex.response.headers),
      body: ex.response.body?.content ?? '',
    }));
}

function convertRequestFile(dir, file) {
  const r = readYaml(join(dir, file));
  if (r.$kind !== 'http-request') throw new Error(`Unsupported entity in ${file}: ${r.$kind}`);
  const stem = file.replace(/\.request\.yaml$/, '');
  const request = convertRequestShape(r);
  const item = { name: r.name ?? stem, request, response: convertExamples(dir, stem, request) };
  const event = convertScripts(r.scripts);
  if (event) item.event = event;
  return { order: r.order ?? 0, item };
}

/** Convert a collection or folder directory into v2.1 item list + its own metadata. */
function convertDirectory(dir) {
  const definitionPath = join(dir, '.resources', 'definition.yaml');
  const definition = existsSync(definitionPath) ? readYaml(definitionPath) : {};
  const children = [];

  for (const entry of readdirSync(dir)) {
    if (entry === '.resources') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      const folder = convertDirectory(full);
      const node = { name: folder.name, item: folder.items };
      if (folder.description) node.description = folder.description;
      if (folder.auth) node.auth = folder.auth;
      if (folder.event) node.event = folder.event;
      children.push({ order: folder.order, item: node });
    } else if (entry.endsWith('.request.yaml')) {
      children.push(convertRequestFile(dir, entry));
    }
  }

  children.sort((a, b) => a.order - b.order);
  return {
    name: definition.name ?? basename(dir),
    description: definition.description,
    order: definition.order ?? 0,
    auth: convertAuth(definition.auth),
    event: convertScripts(definition.scripts),
    variable: toKeyValues(definition.variables).map(({ key, value }) => ({
      key,
      value,
      type: 'string',
    })),
    items: children.map((c) => c.item),
  };
}

function exportCollection() {
  const root = convertDirectory(COLLECTION_DIR);
  const collection = {
    info: {
      _postman_id: randomUUID(),
      name: root.name,
      description: root.description,
      schema: V21_SCHEMA,
    },
    item: root.items,
    ...(root.auth ? { auth: root.auth } : {}),
    ...(root.event ? { event: root.event } : {}),
    ...(root.variable.length ? { variable: root.variable } : {}),
  };
  const out = join(OUT_DIR, `${root.name}.postman_collection.json`);
  writeFileSync(out, JSON.stringify(collection, null, 2) + '\n');
  return out;
}

function exportEnvironments() {
  return readdirSync(ENV_DIR)
    .filter((f) => f.endsWith('.environment.yaml'))
    .map((f) => {
      const env = readYaml(join(ENV_DIR, f));
      const json = {
        id: randomUUID(),
        name: env.name,
        values: (env.values ?? []).map((v) => ({
          key: v.key,
          value: v.value ?? '',
          type: v.type === 'secret' || v.secret ? 'secret' : 'default',
          enabled: v.enabled !== false,
        })),
        _postman_variable_scope: 'environment',
      };
      const out = join(OUT_DIR, `${env.name}.postman_environment.json`);
      writeFileSync(out, JSON.stringify(json, null, 2) + '\n');
      return out;
    });
}

mkdirSync(OUT_DIR, { recursive: true });
const files = [exportCollection(), ...exportEnvironments()];
for (const file of files) process.stdout.write(`exported ${file.replace(ROOT, '.')}\n`);
