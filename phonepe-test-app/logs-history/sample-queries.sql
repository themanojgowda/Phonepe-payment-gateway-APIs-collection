-- Recent API requests
SELECT *
FROM api_requests
ORDER BY created_at DESC
LIMIT 20;

-- Recent callback events
SELECT *
FROM callback_events
ORDER BY created_at DESC
LIMIT 20;

-- Search by flow or order id in request payloads
SELECT id, created_at, flow, request_name, method, path, status, response_json
FROM api_requests
WHERE response_json LIKE '%merchantOrderId%'
ORDER BY created_at DESC;

-- Recent webhook + redirect activity
SELECT created_at, type, method, path, query_json, body_json
FROM callback_events
ORDER BY created_at DESC;
