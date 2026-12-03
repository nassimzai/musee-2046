import { defineConfig, loadEnv } from "vite";

/**
 * En développement, Vite ne sert pas le dossier api/ (c'est Vercel qui le fait en production).
 * Ce petit plugin branche la même logique serveur (server/fortuna.js) sur /api/fortuna,
 * pour que `npm run dev` se comporte comme le site déployé.
 */
function fortunaDevApi() {
  return {
    name: "fortuna-dev-api",
    configureServer(server) {
      server.middlewares.use("/api/fortuna", async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end();
          return;
        }
        let raw = "";
        for await (const chunk of req) raw += chunk;
        let body = {};
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          // Corps invalide : handleFortuna renverra une erreur 400.
        }
        const { handleFortuna } = await server.ssrLoadModule("/server/fortuna.js");
        const { status, payload } = await handleFortuna(body);
        res.statusCode = status;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.end(JSON.stringify(payload));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Rend les variables de .env (sans préfixe VITE_) visibles du code serveur uniquement.
  // Elles ne sont jamais injectées dans le bundle client.
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of ["ANTHROPIC_API_KEY", "FORTUNA_MODEL"]) {
    if (env[key] && !process.env[key]) process.env[key] = env[key];
  }
  return {
    plugins: [fortunaDevApi()],
    build: { chunkSizeWarningLimit: 2000 },
  };
});
