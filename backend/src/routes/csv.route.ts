import { Hono } from "hono"
import { handleCsvProcess, handleBatchStatus } from "../controller/csv.controller"

const csvRoutes = new Hono()

csvRoutes.post("/process", handleCsvProcess)
csvRoutes.get("/batch/:batchId", handleBatchStatus)

export { csvRoutes }
