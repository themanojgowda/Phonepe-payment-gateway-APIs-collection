import crypto from 'crypto';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    if (req.method === 'POST') {
      return handleSave(req, res);
    } else if (req.method === 'GET') {
      return handleRetrieve(req, res);
    } else {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
    }
  } catch (error) {
    console.error('Google Drive Error:', error);
    res.status(500).json({ ok: false, error: error.message || 'Operation failed' });
  }
}

async function handleSave(req, res) {
  const { credentials, fileName, googleToken } = req.body;

  if (!googleToken) {
    res.status(400).json({ ok: false, error: 'Google token required' });
    return;
  }

  try {
    // Encrypt credentials before saving
    const algorithm = 'aes-256-cbc';
    const key = Buffer.from(googleToken.substring(0, 32).padEnd(32, '0'));
    const iv = crypto.randomBytes(16);
    
    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(JSON.stringify(credentials), 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const fileContent = JSON.stringify({
      encrypted: true,
      algorithm,
      iv: iv.toString('hex'),
      data: encrypted,
      timestamp: new Date().toISOString(),
    });

    // Call Google Drive API using REST
    const response = await fetch('https://www.googleapis.com/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${googleToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        resource: {
          name: fileName,
          mimeType: 'application/json',
          properties: {
            phonepe_credentials: 'true',
            encrypted: 'true',
            savedAt: new Date().toISOString(),
          },
        },
        media: {
          mimeType: 'application/json',
          body: fileContent,
        },
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Failed to save to Google Drive');
    }

    const data = await response.json();

    res.status(200).json({
      ok: true,
      message: 'Credentials saved to Google Drive',
      fileId: data.id,
      fileName: data.name,
    });
  } catch (error) {
    console.error('Save to Google Drive Error:', error);
    res.status(400).json({ ok: false, error: error.message || 'Failed to save to Google Drive' });
  }
}

async function handleRetrieve(req, res) {
  const { googleToken } = req.query;

  if (!googleToken) {
    res.status(400).json({ ok: false, error: 'Google token required' });
    return;
  }

  try {
    // List all PhonePe credentials files from Google Drive
    const response = await fetch(
      "https://www.googleapis.com/drive/v3/files?q=properties%20has%20%7Bkey%3D%27phonepe_credentials%27%20and%20value%3D%27true%27%7D&fields=files(id,name,createdTime,properties)",
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${googleToken}`,
        },
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Failed to retrieve from Google Drive');
    }

    const data = await response.json();

    res.status(200).json({
      ok: true,
      files: data.files || [],
    });
  } catch (error) {
    console.error('Retrieve from Google Drive Error:', error);
    res.status(400).json({ ok: false, error: error.message || 'Failed to retrieve from Google Drive' });
  }
}
