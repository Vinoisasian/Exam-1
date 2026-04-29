import { defineConfig, loadEnv } from "vite";
import type { ViteDevServer } from "vite";
import react from "@vitejs/plugin-react";

type MiddlewareRequest = {
  method?: string;
  on(event: "data", callback: (chunk: { toString(): string }) => void): void;
  on(event: "end", callback: () => void): void;
  on(event: "error", callback: (error: unknown) => void): void;
};

type MiddlewareResponse = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body: string): void;
};

type FetchLike = (
  input: string,
  init?: { method?: string; body?: string; redirect?: "follow" }
) => Promise<{ status: number; text: () => Promise<string> }>;

function readRequestBody(req: MiddlewareRequest): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const googleScriptUrl = env.GOOGLE_SCRIPT_URL || env.VITE_GOOGLE_SCRIPT_URL;

  return {
    plugins: [
      react(),
      {
        name: "local-gas-proxy",
        configureServer(server: ViteDevServer) {
          server.middlewares.use("/api/gas", async (req, res) => {
            const request = req as unknown as MiddlewareRequest;
            const response = res as unknown as MiddlewareResponse;

            if (!googleScriptUrl) {
              response.statusCode = 500;
              response.setHeader("Content-Type", "application/json");
              response.end(JSON.stringify({ success: false, error: "GOOGLE_SCRIPT_URL is not set." }));
              return;
            }

            try {
              const method = request.method || "GET";
              const body = method === "POST" ? await readRequestBody(request) : undefined;
              const fetchFromGlobal = (globalThis as unknown as { fetch: FetchLike }).fetch;
              const upstream = await fetchFromGlobal(googleScriptUrl, {
                method,
                body,
                redirect: "follow",
              });
              const text = await upstream.text();

              response.statusCode = upstream.status;
              response.setHeader("Content-Type", "application/json");
              response.end(text);
            } catch (error) {
              response.statusCode = 502;
              response.setHeader("Content-Type", "application/json");
              response.end(JSON.stringify({
                success: false,
                error: error instanceof Error ? error.message : "Proxy request failed.",
              }));
            }
          });
        },
      },
    ],
  };
});
