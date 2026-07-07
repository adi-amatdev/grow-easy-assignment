import { Hono } from "hono"
import { handleCsvProcess } from "../controller/csv.controller"

const csvRoutes = new Hono()

csvRoutes.post("/process", handleCsvProcess)

export { csvRoutes }
