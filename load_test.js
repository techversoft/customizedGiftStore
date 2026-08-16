import http from 'k6/http';
import { sleep, check } from 'k6';

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.05'], // target error rate less than 5%
  },
};

// VU-local variables are initialized once per VU thread
let token = null;

export default function () {
  const baseUrl = 'http://localhost:5000/api';

  // 1. Lazy-authenticate this VU once
  if (!token) {
    const email = `test-perf-user-${__VU}@evrly.com`;
    const loginPayload = JSON.stringify({
      name: `Perf VU ${__VU}`,
      email: email,
      googleId: `google-id-perf-${__VU}`,
    });

    const loginParams = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const loginRes = http.post(`${baseUrl}/auth/google-login`, loginPayload, loginParams);
    
    const success = check(loginRes, {
      'login successful': (res) => res.status === 200,
      'has token': (res) => res.json('token') !== undefined,
    });

    if (success) {
      token = loginRes.json('token');
    } else {
      console.error(`VU ${__VU} failed to login. Status: ${loginRes.status}, Body: ${loginRes.body}`);
      sleep(1);
      return;
    }
  }

  const authHeaders = {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  // 2. Perform concurrent user operations (public catalog and private dashboards)
  // A. Public settings fetch
  const settingsRes = http.get(`${baseUrl}/settings`);
  check(settingsRes, { 'settings 200': (res) => res.status === 200 });

  // B. Public categories fetch
  const categoriesRes = http.get(`${baseUrl}/categories`);
  check(categoriesRes, { 'categories 200': (res) => res.status === 200 });

  // C. Public products catalog query
  const productsRes = http.get(`${baseUrl}/products`);
  check(productsRes, { 'products 200': (res) => res.status === 200 });

  // D. Private customer addresses fetch
  const addressesRes = http.get(`${baseUrl}/auth/addresses`, { headers: authHeaders });
  check(addressesRes, { 'addresses 200': (res) => res.status === 200 });

  // E. Private customer cart fetch
  const cartRes = http.get(`${baseUrl}/cart`, { headers: authHeaders });
  check(cartRes, { 'cart 200': (res) => res.status === 200 });

  // F. Private customer order history fetch
  const ordersRes = http.get(`${baseUrl}/orders/my-orders`, { headers: authHeaders });
  check(ordersRes, { 'orders 200': (res) => res.status === 200 });

  // Pacing delay (1 second sleep) to maintain realistic request rates and prevent local rate limits
  sleep(1);
}
