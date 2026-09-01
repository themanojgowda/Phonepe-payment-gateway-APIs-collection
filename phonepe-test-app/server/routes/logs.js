'use strict';

const express = require('express');
const { getRecentLogs, querySql } = require('../db');

const router = express.Router();

router.get('/history', async (req, res) => {
  try {
    const limit = Number(req.query.limit || 50);
    const rows = await getRecentLogs(Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 200) : 50);
    res.json({ ok: true, rows });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message });
  }
});

router.get('/query', async (req, res) => {
  try {
    const sql = String(req.query.sql || '').trim();
    const rows = await querySql(sql);
    res.json({ ok: true, rows });
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message });
  }
});

module.exports = router;
