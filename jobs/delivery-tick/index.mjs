export async function handler() {
  const endpoint = process.env.VITRINA_JOB_ENDPOINT;
  const secret = process.env.VITRINA_JOB_SECRET;
  if (!endpoint || !secret) throw new Error("Scheduler configuration is incomplete");

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "x-vitrina-job-secret": secret,
      "content-type": "application/json",
    },
    body: "{}",
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Delivery tick failed with HTTP ${response.status}`);
  return { statusCode: 200, body: JSON.stringify(body) };
}
