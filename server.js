const express = require('express');
const bodyParser = require('body-parser');
const QRCode = require('qrcode');
const crypto = require('crypto');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(bodyParser.json());
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'very_secret_key_change_me';

// --- DATA STORE (In-Memory) ---
const sessions = {};       
const attendance = [];     

// --- HELPERS ---
function signPayload(obj) {
  const payload = Buffer.from(JSON.stringify(obj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  try {
    const [payloadB64, sig] = token.split('.');
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payloadB64).digest('base64url');
    if (sig !== expected) return { ok: false, reason: 'bad_signature' };
    
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    
    // Check if token expired (Now checks against full class duration)
    if (payload.exp < Math.floor(Date.now() / 1000)) {
        return { ok: false, reason: 'expired_token' };
    }
    return { ok: true, payload };
  } catch (e) {
    return { ok: false, reason: 'malformed' };
  }
}

function generate6DigitCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// --- ROUTES ---

// 1. CREATE SESSION (Static QR valid for full duration)
app.post('/api/sessions', async (req, res) => {
  const sessionId = req.body.sessionId || `sess-${Date.now()}`;
  const classDuration = req.body.ttlSeconds || 600; // Default 10 mins
  
  const sessionExpiresAt = Date.now() + (classDuration * 1000);

  // FIX: Token is now valid for the entire class duration.
  // No more 30s limit.
  const tokenTtl = classDuration; 
  
  const payload = { 
    sid: sessionId, 
    exp: Math.floor(Date.now() / 1000) + tokenTtl, 
    n: crypto.randomBytes(6).toString('hex') 
  };
  const token = signPayload(payload);
  const code = generate6DigitCode();

  sessions[sessionId] = { 
    sessionId, 
    code, 
    sessionExpiresAt, 
    token 
  };

  const qrData = await QRCode.toDataURL(token);
  
  res.json({ 
    sessionId, 
    code, 
    token, 
    qrData, 
    expiresAt: sessionExpiresAt 
  });
});

// NOTE: The /rotate endpoint has been completely removed.

// 2. BATCH ATTENDANCE
app.post('/api/attendance/batch', (req, res) => {
  const records = req.body.records || [];
  const results = [];

  for (const r of records) {
    let sessionId = null;

    // CASE A: QR Scan
    if (r.token) {
      const v = verifyToken(r.token);
      if (!v.ok) {
        results.push({ id: r.id, status: 'rejected', reason: v.reason });
        continue;
      }
      sessionId = v.payload.sid;
      
      const s = sessions[sessionId];
      if (!s) {
        results.push({ id: r.id, status: 'rejected', reason: 'session_not_found' });
        continue;
      }
      if (Date.now() > s.sessionExpiresAt) {
        results.push({ id: r.id, status: 'rejected', reason: 'class_ended' });
        continue;
      }

    // CASE B: Manual Code
    } else if (r.code) {
      const s = Object.values(sessions).find(s => s.code === r.code);
      if (!s) {
        results.push({ id: r.id, status: 'rejected', reason: 'invalid_code' });
        continue;
      }
      if (Date.now() > s.sessionExpiresAt) {
        results.push({ id: r.id, status: 'rejected', reason: 'class_ended' });
        continue;
      }
      sessionId = s.sessionId;
    } else {
      results.push({ id: r.id, status: 'rejected', reason: 'no_token_or_code' });
      continue;
    }

    // Duplicate Check
    const dup = attendance.find(a => a.sessionId === sessionId && a.studentId === r.studentId);
    if (dup) {
      results.push({ id: r.id, status: 'accepted', serverId: dup.serverId, note: 'duplicate' });
      continue;
    }

    // Success
    const serverId = `att-${attendance.length + 1}`;
    const serverRec = {
      serverId,
      id: r.id,
      studentId: r.studentId,
      sessionId,
      scannedAtUtc: r.scannedAtUtc || new Date().toISOString(),
      serverReceivedAt: new Date().toISOString()
    };
    
    attendance.push(serverRec);
    results.push({ id: r.id, status: 'accepted', serverId, serverReceivedAt: serverRec.serverReceivedAt });
  }
  res.json({ results });
});

// 3. ADMIN LIST
app.get('/api/admin/attendance', (req, res) => {
  res.json({ attendance });
});

app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));