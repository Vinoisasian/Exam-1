export default async function handler(req, res) {
  const googleScriptUrl = process.env.GOOGLE_SCRIPT_URL || process.env.VITE_GOOGLE_SCRIPT_URL;

  if (!googleScriptUrl) {
    res.status(500).json({
      success: false,
      error: "GOOGLE_SCRIPT_URL is not set.",
    });
    return;
  }

  if (req.method !== "POST" && req.method !== "GET") {
    res.setHeader("Allow", "GET, POST");
    res.status(405).json({
      success: false,
      error: "Method not allowed.",
    });
    return;
  }

  try {
    const body = req.method === "POST"
      ? typeof req.body === "string"
        ? req.body
        : JSON.stringify(req.body || {})
      : undefined;

    const upstream = await fetch(googleScriptUrl, {
      method: req.method,
      body,
      redirect: "follow",
    });

    const text = await upstream.text();
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(upstream.status).send(text);
  } catch (error) {
    res.status(502).json({
      success: false,
      error: error instanceof Error ? error.message : "Proxy request failed.",
    });
  }
}
