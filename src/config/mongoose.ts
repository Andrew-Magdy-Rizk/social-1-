import mongoose from "mongoose";
import { env } from "./env.js";
export const connectMongo = () => mongoose.connect(env.MONGODB_URI);
