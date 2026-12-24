import dotenv from "dotenv";

dotenv.config();

const requiredVars = [
  "DATABASE_URL",
  "JWT_SECRET",
  "CLIENT_URL",
  "SERVER_URL",
  "SSLC_STORE_ID",
  "SSLC_STORE_PASSWORD",
];

export const validateEnv = () => {
  const missing = requiredVars.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  serverUrl: process.env.SERVER_URL || "http://localhost:5000",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  sslcStoreId: process.env.SSLC_STORE_ID,
  sslcStorePassword: process.env.SSLC_STORE_PASSWORD,
  sslcIsLive: process.env.SSLC_IS_LIVE === "true",
};
