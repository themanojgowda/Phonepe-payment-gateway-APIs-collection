import React, { useState } from 'react';
import { api } from '../api.js';
import ResponseViewer from './ResponseViewer.jsx';

const defaultPayload = {
  merchantId: '',
  fullName: 'Sub Merchant Pvt Ltd',
  displayName: 'Sub Merchant',
  mcc: '5411',
  websiteUrl: 'https://www.example.com',
  externalMerchantType: 'ONLINE',
  externalOnboardingType: 'AGGREGATORS',
  phoneNumber: '9999999999',
  email: 'submerchant@example.com',
  address: {
    building: '1',
    street: 'MG Road',
    area: 'Central',
    locality: 'Bangalore',
    city: 'Bangalore',
    state: 'Karnataka',
    country: 'India',
    pinCode: '560001',
    landmark: 'Near Metro',
  },
  aggregatorSubMerchantId: 'AGG_SUB_001',
};

export default function Aggregators({ env }) {
  const [payloadText, setPayloadText] = useState(JSON.stringify(defaultPayload, null, 2));
  const [merchantId, setMerchantId] = useState('');
  const [subMerchantId, setSubMerchantId] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState('');

  async function create() {
    setBusy('create');
    setResult(null);
    let payload;
    try {
      payload = JSON.parse(payloadText);
    } catch (e) {
      setBusy('');
      setResult({ ok: false, error: `Invalid JSON: ${e.message}` });
      return;
    }
    const res = await api.aggregatorCreate(env, payload);
    setBusy('');
    setResult(res);
    if (res?.data?.data?.subMerchantId) setSubMerchantId(res.data.data.subMerchantId);
    if (payload.merchantId) setMerchantId(payload.merchantId);
  }

  async function read() {
    setBusy('read');
    setResult(null);
    const res = await api.aggregatorRead(env, merchantId, subMerchantId);
    setBusy('');
    setResult(res);
  }

  return (
    <div className="runner">
      <div className="banner warn">
        Uses X-VERIFY checksum auth (not O-Bearer). Set the aggregator salt key/index in{' '}
        <code>server/.env</code>. Confirm the aggregator host with your PhonePe POC.
      </div>

      <h3>Create Sub-merchant — payload</h3>
      <textarea
        className="code-area"
        rows={16}
        value={payloadText}
        onChange={(e) => setPayloadText(e.target.value)}
      />
      <div className="request-row">
        <code className="req-path">POST /v1/submerchant</code>
        <button className="btn" onClick={create} disabled={busy === 'create'}>
          {busy === 'create' ? 'Sending…' : 'Create Sub-merchant'}
        </button>
      </div>

      <h3>Read Sub-merchant</h3>
      <div className="field-grid">
        <label className="field">
          <span>merchantId</span>
          <input value={merchantId} onChange={(e) => setMerchantId(e.target.value)} />
        </label>
        <label className="field">
          <span>subMerchantId</span>
          <input value={subMerchantId} onChange={(e) => setSubMerchantId(e.target.value)} />
        </label>
      </div>
      <div className="request-row">
        <code className="req-path">GET /v1/submerchant/{'{merchantId}'}/{'{subMerchantId}'}</code>
        <button className="btn" onClick={read} disabled={busy === 'read'}>
          {busy === 'read' ? 'Sending…' : 'Read Sub-merchant'}
        </button>
      </div>

      <ResponseViewer result={result} />
    </div>
  );
}
