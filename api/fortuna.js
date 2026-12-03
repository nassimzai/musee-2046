import { handleFortuna } from "../server/fortuna.js";

/** Fonction serverless Vercel : POST /api/fortuna. */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Utilisez POST." });
    return;
  }
  const { status, payload } = await handleFortuna(req.body ?? {});
  res.status(status).json(payload);
}
