import { Hono } from "hono"
import { cors } from "hono/cors"
import { csvRoutes } from "./routes/csv.route"

const app = new Hono()

app.use("/*", cors({
  origin: (origin) => {
    const allowed = process.env.CORS_ORIGIN
    if (!allowed || allowed === "*") return "*"
    if (origin === allowed) return origin
    return ""
  },
  allowMethods: ["GET", "POST", "OPTIONS"],
  allowHeaders: ["Content-Type"],
}))

app.get("/", (c) => c.json({ message: "Hello World" }))
app.get("/health", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }))

app.route("/api/csv", csvRoutes)

export default app
