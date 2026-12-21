'use strict';

const express = require('express');
const { getDownloadsMeta, sendPlatformDownload } = require('../../lib/appDownloads');

const router = express.Router();

router.get('/downloads', (req, res) => {
  res.json({ ok: true, ...getDownloadsMeta() });
});

router.get('/downloads/:platform', (req, res) => {
  sendPlatformDownload(req, res, req.params.platform);
});

module.exports = router;
