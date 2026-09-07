export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  try {
    const { idToken } = req.body;
    const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';

    if (!idToken || !GOOGLE_CLIENT_ID) {
      res.status(400).json({ ok: false, error: 'Missing idToken or Google Client ID' });
      return;
    }

    // Verify token with Google's tokeninfo endpoint
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error('Token verification failed');
    }

    const payload = await response.json();

    // Verify the audience matches
    if (payload.aud !== GOOGLE_CLIENT_ID) {
      res.status(401).json({ ok: false, error: 'Token audience mismatch' });
      return;
    }

    res.status(200).json({
      ok: true,
      user: {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
      },
    });
  } catch (error) {
    console.error('Google Auth Error:', error);
    res.status(401).json({ ok: false, error: error.message || 'Authentication failed' });
  }
}
