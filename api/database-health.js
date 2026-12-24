module.exports = async function databaseHealth(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ connected: false });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url || '') ||
      !/^sb_secret_[A-Za-z0-9_-]+$/.test(key || '')) {
    return res.status(503).json({ connected: false });
  }
  try {
    const responses = await Promise.all(['research_results', 'recommendation_feedback'].map(table =>
      fetch(url + '/rest/v1/' + table + '?select=id&limit=0', {
        headers: { apikey: key },
        redirect: 'error',
        signal: AbortSignal.timeout(4000)
      })
    ));
    if (responses.every(response => response.ok)) {
      return res.status(200).json({ connected: true });
    }
  } catch {
    // Never expose credentials, rows or upstream errors.
  }
  return res.status(503).json({ connected: false });
};
