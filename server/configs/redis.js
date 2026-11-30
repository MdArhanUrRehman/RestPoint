import { Redis } from "@upstash/redis";
import dotenv from "dotenv";

dotenv.config();

export const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

export const clearRoomCache = async () => {
  const keys = await redis.keys("rooms:*");

  if (keys.length > 0) {
    await redis.del(...keys);
  }
};


export const clearUserBookingCache = async (userId) => {
    const keys = `bookings:user:${userId}`;

    await redis.del(keys);
}