import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { connectMongo } from "./config/mongoose.js";
import { redis } from "./config/redis.js";
const start = async () => {
  await connectMongo();
  await redis.connect();
  createApp().listen(env.PORT, () =>
    console.info(`API listening on ${env.PORT}`),
  );
};
start().catch(() => {
  console.error("Failed to start application");
  process.exit(1);
});
