import { Hono } from "hono"
import { cors } from "hono/cors"
import { csvRoutes } from "./routes/csv.route"

const app = new Hono()

app.use("/*", cors())

app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }))

app.route("/api/csv", csvRoutes)

export default app
