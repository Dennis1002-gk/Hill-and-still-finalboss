module.exports = async function databaseHealth(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ connected: false });
  }

  const url = process.env.HS_PILOT_SUPABASE_URL;
  const publishableKey = process.env.HS_SUPABASE_PUBLISHABLE_KEY;
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url || '') ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey || '')) {
    return res.status(503).json({ connected: false });
  }

  try {
    const response = await fetch(url + '/rest/v1/rpc/hs_database_ready', {
      headers: { apikey: publishableKey },
      redirect: 'error',
      signal: AbortSignal.timeout(4000)
    });
    if (response.ok && await response.json() === true) {
      return res.status(200).json({ connected: true });
    }
  } catch {
    // Report availability without exposing database or network errors.
  }
  return res.status(503).json({ connected: false });
};
