const config = {
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001",
    endpoints: {
      upload: "/api/upload",
    },
    timeout: parseInt(process.env.NEXT_PUBLIC_API_TIMEOUT || "30000", 10),
  },
  app: {
    name: "GrowEasy",
    tagline: "AI-Powered Lead Generation",
    description:
      "Transform your CSV data into CRM-ready records with AI.",
    maxFileSize: parseInt(
      process.env.NEXT_PUBLIC_MAX_FILE_SIZE || "5242880",
      10,
    ),
  },
};

export default config;
