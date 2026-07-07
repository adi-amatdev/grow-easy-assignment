const config = {
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787",
    endpoints: {
      process: "/api/csv/process",
    },
    timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || "120000", 10),
  },
  app: {
    name: "GrowEasy",
    tagline: "AI-Powered Lead Generation",
    description:
      "Transform your CSV data into CRM-ready records with AI.",
    maxFileSize: parseInt(
      process.env.NEXT_PUBLIC_MAX_FILE_SIZE || "10485760",
      10,
    ),
  },
}

export default config
