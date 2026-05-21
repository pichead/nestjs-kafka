import http from 'k6/http';
import { check, sleep } from 'k6';
import { uuidv4 } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

// k6 Load Profile Configuration
export const options = {
  vus: 50,          // 50 Virtual Users concurrently
  iterations: 5000, // Total 5,000 requests to be made across all VUs
};

export default function () {
  const url = 'http://localhost:3000/notifications';

  // Generate a 100% unique UUID v4 for the notification
  const userId = uuidv4();

  const payload = JSON.stringify({
    userId: userId,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  const res = http.post(url, payload, params);

  // Validate the response is 201 Created (standard for successful POST in NestJS)
  check(res, {
    'status is 201': (r) => r.status === 201,
  });

  // Small sleep to spread load slightly if needed, but not strictly necessary for maximum performance testing
  sleep(0.01);
}
