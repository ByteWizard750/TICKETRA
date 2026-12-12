import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function loadEnv() {
  const envPath = path.join(ROOT_DIR, '.env');
  const values = {};
  if (!fs.existsSync(envPath)) return values;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    values[key] = val;
  }
  return values;
}

const fileEnv = loadEnv();
const API_BASE = process.env.VITE_API_URL || fileEnv.VITE_API_URL || 'http://localhost:3000/api';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || fileEnv.ADMIN_EMAIL || 'admin@ticketra.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || fileEnv.ADMIN_PASSWORD || 'ChangeMeAdmin123!';

async function api(pathUrl, options = {}) {
  const res = await fetch(`${API_BASE}${pathUrl}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { ok: res.ok, status: res.status, data };
}

const DEMO_EVENTS = [
  {
    code: 'PRG-RAGA-01',
    name: 'Midnight Ragas',
    venue: 'Riverside Hall',
    category: 'CONCERT',
    dateTime: '2027-02-19T14:00:00.000Z',
    ticketPrice: 1200,
    seatsAvailable: 128,
  },
  {
    code: 'PRG-JAZZ-02',
    name: 'Harbour Jazz Trio',
    venue: 'Old Town Theatre',
    category: 'CONCERT',
    dateTime: '2027-02-20T15:00:00.000Z',
    ticketPrice: 800,
    seatsAvailable: 14,
  },
  {
    code: 'PRG-LANT-03',
    name: 'The Lantern Play',
    venue: 'Old Town Theatre',
    category: 'THEATRE',
    dateTime: '2027-02-22T13:30:00.000Z',
    ticketPrice: 650,
    seatsAvailable: 180,
  },
  {
    code: 'PRG-SUMM-04',
    name: "Builders' Summit 2027",
    venue: 'Convention Centre',
    category: 'CONFERENCE',
    dateTime: '2027-02-25T04:30:00.000Z',
    ticketPrice: 2500,
    seatsAvailable: 320,
  },
  {
    code: 'PRG-DERB-05',
    name: 'City Floodlit Derby',
    venue: 'North Stadium',
    category: 'SPORTS',
    dateTime: '2027-02-27T10:30:00.000Z',
    ticketPrice: 450,
    seatsAvailable: 0,
  },
  {
    code: 'PRG-OPEN-06',
    name: 'Corner Stage Open Mic',
    venue: 'Corner Stage',
    category: 'OTHER',
    dateTime: '2027-03-02T12:30:00.000Z',
    ticketPrice: 300,
    seatsAvailable: 45,
  },
  {
    code: 'PRG-CHAM-07',
    name: 'Monsoon Chamber Quartet',
    venue: 'Academy Recital Room',
    category: 'CONCERT',
    dateTime: '2027-03-06T14:00:00.000Z',
    ticketPrice: 950,
    seatsAvailable: 9,
  },
  {
    code: 'PRG-TYPE-08',
    name: 'Print & Press Symposium',
    venue: 'Archive Reading Hall',
    category: 'CONFERENCE',
    dateTime: '2027-03-10T05:00:00.000Z',
    ticketPrice: 1500,
    seatsAvailable: 90,
  },
];

async function main() {
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
  });
  if (!adminLogin.ok) {
    throw new Error(`Admin login failed (${adminLogin.status}): ${JSON.stringify(adminLogin.data)}`);
  }
  const adminToken = adminLogin.data.accessToken;

  let leadEventId = null;
  for (const ev of DEMO_EVENTS) {
    const res = await api('/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify(ev),
    });
    if (res.ok) {
      console.log(`Created event: ${ev.code} — ${ev.name}`);
      if (ev.code === 'PRG-RAGA-01') leadEventId = res.data.id;
    } else if (res.status === 409) {
      console.log(`Skipped existing event: ${ev.code}`);
    } else {
      throw new Error(`Failed creating ${ev.code}: ${JSON.stringify(res.data)}`);
    }
  }

  // Ensure demo user exists and has at least one sample booking
  const demoUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'Password123!' };
  let userAuth = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify(demoUser),
  });
  if (!userAuth.ok && userAuth.status === 409) {
    userAuth = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: demoUser.email, password: demoUser.password }),
    });
  }
  if (!userAuth.ok) {
    throw new Error(`Demo user auth failed: ${JSON.stringify(userAuth.data)}`);
  }

  const userToken = userAuth.data.accessToken;
  const myBookings = await api('/bookings/me', {
    headers: { Authorization: `Bearer ${userToken}` },
  });

  if (Array.isArray(myBookings.data) && myBookings.data.length === 0) {
    if (!leadEventId) {
      const search = await api('/events/search?name=Midnight%20Ragas', {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      leadEventId = search.data?.items?.[0]?.id ?? null;
    }
    if (leadEventId) {
      await api(`/events/${leadEventId}/book`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${userToken}`,
          'Idempotency-Key': `seed-demo-${Date.now()}`,
        },
        body: JSON.stringify({ tickets: 2 }),
      });
      console.log('Seeded sample booking for asha@example.com');
    }
  }

  console.log('Demo seed complete!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
