SAKSHAM GATEWAY — NETLIFY DEPLOY

1) Netlify dashboard → Add new site → Import an existing project, OR deploy this folder using Netlify Drop after building/deploying with the Netlify CLI. This project requires Netlify Functions and Netlify Blobs; a plain static drag-and-drop host will NOT run payment functions.
2) Set these Environment Variables in Site configuration → Environment variables:
   PAY_API_KEY = your NEW payment provider API key
   DASH_PASS = a new strong dashboard password
   SESSION_SECRET = a random secret of at least 32 characters
3) Trigger a fresh deploy after setting variables.
4) Open your site. Dashboard: /dashboard

IMPORTANT:
- The API key from the ZIP's config.php was exposed in the uploaded archive. Revoke/rotate it with the gateway provider and use only the replacement in PAY_API_KEY. Do not paste it into index.html.
- Netlify Blobs stores order records persistently. Do not add payments.json to the public site.
- The original ZIP only contained speculative status endpoint fallbacks (check.php/status.php/check_status.php/verify.php). The create endpoint is based on the ZIP's autoqr.php call. Confirm the provider's documented status endpoint/response format with the gateway provider before relying on automatic payment confirmation. Until verified, an order remains PENDING if no recognized status response is returned.
- Use this only with a payment provider account and transactions you are authorized to process. Test with a small amount first.
