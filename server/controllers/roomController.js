import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import { v2 as cloudinary } from "cloudinary";
import { redis as redisDB, clearRoomCache } from "../configs/redis.js";

// API to create a new room for a hotel
// POST /api/rooms
export const createRoom = async (req, res) => {
  try {
    const { roomType, pricePerNight, amenities } = req.body;

    const hotel = await Hotel.findOne({ owner: req.auth().userId });

    if (!hotel) return res.json({ success: false, message: "No Hotel found" });

    // Upload room images to Cloudinary
    const uploadImages = req.files.map(async (file) => {
      const response = await cloudinary.uploader.upload(file.path);
      return response.secure_url;
    });

    // Wait for all image uploads to complete
    const images = await Promise.all(uploadImages);

    await Room.create({
      hotel: hotel._id,
      roomType,
      pricePerNight: +pricePerNight,
      amenities: JSON.parse(amenities),
      images,
    });

    // Invalidate all existing room caches
    try {
      await clearRoomCache();
    } catch (cacheError) {
      res.json({success: false, messaage: cacheError.message })
    }

    res.json({ success: true, message: "Room created successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to get all available rooms with pagination and Redis caching
// GET /api/rooms
export const getRooms = async (req, res) => {
  try {
    const { destination } = req.query;

    // 1. Parse and validate pagination parameters
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const parsedLimit = parseInt(req.query.limit, 10);
    const limit =
      Number.isInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 50)
        : 10;

    const skip = (page - 1) * limit;

    // 2. Generate Redis cache keys using destination and pagination details
    const normalizedDestination = destination?.trim().toLowerCase() || "all";

    const cacheKey = `rooms:${normalizedDestination}:page:${page}:limit:${limit}`;
    const specificCount = `rooms:${normalizedDestination}:pages`;

    // 3. Check Redis for cached paginated room data
    const cachedData = await redisDB.get(cacheKey);

    if (cachedData) {
      return res.json(cachedData);
    }

    // 4. Find hotels matching the requested destination
    let hotelIds;

    if (destination) {
      const cityNames = Object.values(cityAliases).find((aliases) =>
        aliases.some(
          (name) => name.toLowerCase() === destination.trim().toLowerCase(),
        ),
      ) || [destination.trim()];

      const hotels = await Hotel.find({
        city: {
          $in: cityNames.map((name) => new RegExp(name, "i")),
        },
      });

      hotelIds = hotels.map((hotel) => hotel._id);
    }

    // 5. Build the filter for available rooms
    const filter = {
      isAvailable: true,
      ...(destination && { hotel: { $in: hotelIds } }),
    };

    // 6. Check Redis for the cached total room count
    const cacheSpecificCount = await redisDB.get(specificCount);

    // 7. Get total available rooms and calculate pagination details
    let totalRooms;
    let totalPages;

    if (cacheSpecificCount !== null) {
      // Cache hit: Reuse the previously stored room count
      totalRooms = cacheSpecificCount;
      totalPages = Math.ceil(totalRooms / limit);
    } else {
      // Cache miss: Get the room count from MongoDB
      totalRooms = await Room.countDocuments(filter);
      totalPages = Math.ceil(totalRooms / limit);

      // Store the total room count in Redis for 500 seconds
      await redisDB.set(specificCount, totalRooms, {
        ex: 500,
      });
    }

    // 8. Fetch the requested page of rooms from MongoDB
    const rooms = await Room.find(filter)
      .populate({
        path: "hotel",
        populate: {
          path: "owner",
          select: "image",
        },
      })
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit);

    // 9. Prepare the paginated API response
    const responseData = {
      success: true,
      rooms,
      pagination: {
        totalRooms,
        totalPages,
        currentPage: page,
        limit,
      },
    };

    // 10. Store the paginated response in Redis for 300 seconds
    await redisDB.set(cacheKey, responseData, {
      ex: 500,
    });

    // 11. Return the response to the client
    res.json(responseData);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// API to get all rooms belonging to the authenticated hotel owner
// GET /api/rooms/owner
export const getOwnerRooms = async (req, res) => {
  try {
    const hotelData = await Hotel.findOne({ owner: req.auth().userId });
    const rooms = await Room.find({ hotel: hotelData._id.toString() }).populate(
      "hotel",
    );
    res.json({ success: true, rooms });
  } catch (error) {
    console.log(error);

    res.json({ success: false, message: error.message });
  }
};

// API to toggle the availability status of a room
// POST /api/rooms/toggle-availability
export const toggleRoomAvailability = async (req, res) => {
  try {
    const { roomId } = req.body;
    const roomData = await Room.findById(roomId);
    roomData.isAvailable = !roomData.isAvailable;
    await roomData.save();
    res.json({ success: true, message: "Room availability Updated" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};
