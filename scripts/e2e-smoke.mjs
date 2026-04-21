const base = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:4000';

async function check(path) {
  const res = await fetch(`${base}${path}`);
  if (!res.ok) {
    throw new Error(`Smoke check failed for ${path}: ${res.status}`);
  }
  return res.json();
}

try {
  const health = await check('/healthz');
  const ready = await fetch(`${base}/readyz`);
  console.log('healthz:', health);
  console.log('readyz status:', ready.status);
  console.log('smoke checks passed');
} catch (err) {
  console.error(err);
  process.exit(1);
}

