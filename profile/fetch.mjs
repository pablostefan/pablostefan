// Reads public GitHub data and saves it to profile/data/github.json.
// Runs in the "Profile cards" workflow with the built-in GITHUB_TOKEN.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(await readFile(path.join(dir, 'config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('GITHUB_TOKEN is not set: skipping fetch. Cards will use sample data.');
  process.exit(0);
}

const headers = { Authorization: `Bearer ${token}`, 'User-Agent': 'profile-cards', Accept: 'application/vnd.github+json' };

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers, body: JSON.stringify({ query, variables }) });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GraphQL: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json.data;
}
async function rest(url) {
  const res = await fetch(`https://api.github.com${url}`, { headers });
  if (!res.ok) throw new Error(`REST ${url}: ${res.status}`);
  return res.json();
}

const login = cfg.username;
const exclude = new Set(cfg.excludeRepos ?? []);

const { user } = await gql(
  `query($login: String!) {
    user(login: $login) {
      followers { totalCount }
      contributionsCollection {
        contributionCalendar { weeks { contributionDays { date contributionCount } } }
      }
    }
  }`,
  { login },
);

// Owned public repos (not forks): stars and language sizes.
const repos = [];
let cursor = null;
do {
  const d = await gql(
    `query($login: String!, $cursor: String) {
      user(login: $login) {
        repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) {
          pageInfo { hasNextPage endCursor }
          nodes { name stargazerCount languages(first: 20) { edges { size node { name } } } }
        }
      }
    }`,
    { login, cursor },
  );
  const page = d.user.repositories;
  repos.push(...page.nodes);
  cursor = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
} while (cursor);

const languages = {};
for (const r of repos) {
  if (exclude.has(r.name)) continue;
  for (const e of r.languages.edges) languages[e.node.name] = (languages[e.node.name] ?? 0) + e.size;
}

// All-time public counts, same numbers GitHub search shows.
const count = async (q) => (await rest(`/search/issues?q=${encodeURIComponent(q)}&per_page=1`)).total_count;
const commits = (await rest(`/search/commits?q=${encodeURIComponent(`author:${login}`)}&per_page=1`)).total_count;

const calendar = user.contributionsCollection.contributionCalendar.weeks
  .flatMap((w) => w.contributionDays)
  .map((d) => ({ date: d.date, count: d.contributionCount }));

const data = {
  fetchedAt: new Date().toISOString(),
  calendar,
  totals: {
    commits,
    pullRequests: await count(`author:${login} type:pr`),
    issues: await count(`author:${login} type:issue`),
    stars: repos.reduce((a, r) => a + r.stargazerCount, 0),
    repos: repos.length,
    followers: user.followers.totalCount,
  },
  languages,
};

await mkdir(path.join(dir, 'data'), { recursive: true });
await writeFile(path.join(dir, 'data', 'github.json'), JSON.stringify(data, null, 1));
console.log('Saved profile/data/github.json', data.totals);
