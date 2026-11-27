import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import { v2 as cloudinary } from "cloudinary";

// API to create a new room for a hotel
// POST /api/rooms
export const createRoom = async (req, res) => {
  try {
    const { roomType, pricePerNight, amenities } = req.body;

    const hotel = await Hotel.findOne({ owner: req.auth.userId });

    if (!hotel) return res.json({ success: false, message: "No Hotel found" });

    // upload images to cloudinary
    const uploadImages = req.files.map(async (file) => {
      const response = await cloudinary.uploader.upload(file.path);
      return response.secure_url;
    });

    // Wait for all uploads to complete
    const images = await Promise.all(uploadImages);

    await Room.create({
      hotel: hotel._id,
      roomType,
      pricePerNight: +pricePerNight,
      amenities: JSON.parse(amenities),
      images,
    });

    res.json({ success: true, message: "Room created successfully" });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// API to get all rooms
// GET /api/rooms

const cityAliases = {
  Bengaluru: ["Bengaluru", "Bangalore"],
  Mumbai: ["Mumbai", "Bombay"],
  Delhi: ["Delhi", "New Delhi"],
  Chennai: ["Chennai", "Madras"],
  Kolkata: ["Kolkata", "Calcutta"],
  Mysuru: ["Mysuru", "Mysore"],
  Mangalore: ["Mangalore", "Mangaluru"],
  Visakhapatnam: ["Visakhapatnam", "Vizag"],
};

export const getRooms = async (req, res) => {
  try {
    const { destination } = req.query;

    let hotelIds;

    // If destination is provided, find matching hotels
    if (destination) {
      // Find alternative names for the selected city
      const cityNames = Object.values(cityAliases).find((aliases) =>
        aliases.some(
          (name) => name.toLowerCase() === destination.trim().toLowerCase(),
        ),
      ) || [destination.trim()];

      // Find hotels matching any city name
      const hotels = await Hotel.find({
        city: {
          $in: cityNames.map((name) => new RegExp(name, "i")),
        },
      });

      // Extract hotel IDs
      hotelIds = hotels.map((hotel) => hotel._id.toString());
    }

    // Find available rooms
    const rooms = await Room.find({
      isAvailable: true,
      ...(destination && { hotel: { $in: hotelIds } }),
    })
      .populate({
        path: "hotel",
        populate: {
          path: "owner",
          select: "image",
        },
      })
      .sort({ createdAt: -1 });

    res.json({ success: true, rooms });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// API to get all rooms for a specific hotel
// GET /api/rooms/owner
export const getOwnerRooms = async (req, res) => {
  try {
    const hotelData = await Hotel.findOne({ owner: req.auth.userId });
    const rooms = await Room.find({ hotel: hotelData._id.toString() }).populate(
      "hotel",
    );
    res.json({ success: true, rooms });
  } catch (error) {
    console.log(error);

    res.json({ success: false, message: error.message });
  }
};

// API to toggle availability of a room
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
