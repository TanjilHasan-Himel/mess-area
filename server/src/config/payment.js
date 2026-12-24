const getBaseUrl = () =>
  process.env.SSLC_IS_LIVE === "true"
    ? "https://securepay.sslcommerz.com"
    : "https://sandbox.sslcommerz.com";

export const initSSLCommerz = async (payload) => {
  const params = new URLSearchParams({
    store_id: process.env.SSLC_STORE_ID,
    store_passwd: process.env.SSLC_STORE_PASSWORD,
    ...payload,
  });

  const response = await fetch(`${getBaseUrl()}/gwprocess/v4/api.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: params.toString(),
  });

  if (!response.ok) {
    throw new Error(`SSLCommerz init failed with status ${response.status}`);
  }
  return response.json();
};

export const validateSSLCommerz = async (valId) => {
  const query = new URLSearchParams({
    val_id: valId,
    store_id: process.env.SSLC_STORE_ID,
    store_passwd: process.env.SSLC_STORE_PASSWORD,
    v: "1",
    format: "json",
  });

  const response = await fetch(
    `${getBaseUrl()}/validator/api/validationserverAPI.php?${query.toString()}`
  );

  if (!response.ok) {
    throw new Error(`SSLCommerz validation failed with status ${response.status}`);
  }
  return response.json();
};
