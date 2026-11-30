import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import Room from "../models/Room.js";
import {
  redis as redisDB,
  clearRoomCache,
  clearUserBookingCache,
} from "../configs/redis.js";

// Function to Check Availablity of Room
const checkAvailability = async ({ checkInDate, checkOutDate, room }) => {
  try {
    const bookings = await Booking.find({
      room,
      checkInDate: { $lte: checkOutDate },
      checkOutDate: { $gte: checkInDate },
    });

    const isAvailable = bookings.length === 0;
    return isAvailable;
  } catch (error) {
    console.error(error.message);
  }
};

// API to check availability of room
export const checkAvailabilityAPI = async (req, res) => {
  try {
    const { room, checkInDate, checkOutDate } = req.body;
    const isAvailable = await checkAvailability({
      checkInDate,
      checkOutDate,
      room,
    });
    res.json({ success: true, isAvailable });
  } catch (error) {
    res.json({ success: false, message: error.message });
  }
};

// POST /api/bookings/check-availability

export const createBooking = async (req, res) => {
  try {
    const {
      room,
      checkInDate,
      checkOutDate,
      guests,
      guestDetails,
      addOns = [],
      paymentMethod = "Pay At Hotel",
    } = req.body;

    const user = req.user._id;

    // 1. Validate booking dates
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);

    if (
      isNaN(checkIn.getTime()) ||
      isNaN(checkOut.getTime()) ||
      checkOut <= checkIn
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid check-in or check-out dates",
      });
    }

    // 2. Validate guest details
    const guestCount = Number(guests);

    if (
      !Number.isInteger(guestCount) ||
      guestCount < 1 ||
      !Array.isArray(guestDetails) ||
      guestDetails.length !== guestCount
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide details for all guests",
      });
    }

    const invalidGuest = guestDetails.some(
      (guest) =>
        !guest.name?.trim() || !guest.email?.trim() || !guest.phone?.trim(),
    );

    if (invalidGuest) {
      return res.status(400).json({
        success: false,
        message: "All guest details are required",
      });
    }

    // 3. Get room and hotel details
    const roomData = await Room.findById(room).populate("hotel");

    if (!roomData || !roomData.hotel) {
      return res.status(404).json({
        success: false,
        message: "Room or hotel not found",
      });
    }

    // 4. Check room availability
    const isAvailable = await checkAvailability({
      checkInDate,
      checkOutDate,
      room,
    });

    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: "Room is not available",
      });
    }

    // 5. Calculate number of nights
    const timeDiff = checkOut.getTime() - checkIn.getTime();
    const nights = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));

    // 6. Calculate room price
    const roomTotal = roomData.pricePerNight * nights;

    // 7. Add-on prices (controlled by backend)
    const availableAddOns = {
      "Airport Pickup": 800,
      Breakfast: 400,
      "Extra Bed": 600,
      "Early Check-in": 500,
      "Late Checkout": 500,
      "Room Decoration": 1000,
    };

    const selectedAddOns = addOns.map((addon) => {
      const price = availableAddOns[addon.name];

      if (price === undefined) {
        throw new Error(`Invalid add-on: ${addon.name}`);
      }

      return {
        name: addon.name,
        price,
      };
    });

    const addOnTotal = selectedAddOns.reduce(
      (sum, addon) => sum + addon.price,
      0,
    );

    // 8. Calculate tax (18% on room price)
    const tax = roomTotal * 0.18;

    // 9. Calculate final booking price
    const totalPrice = roomTotal + addOnTotal + tax;

    // 10. Create booking
    const booking = await Booking.create({
      user,
      room,
      hotel: roomData.hotel._id,
      guests: guestCount,
      guestDetails,
      addOns: selectedAddOns,
      checkInDate,
      checkOutDate,
      totalPrice,
      paymentMethod,
    });

    try {
      await clearRoomCache();
    } catch (error) {
      console.error("Room cache invalidation failed:", error.message);
    }

    try {
      await clearUserBookingCache(user);
    } catch (error) {
      console.error("Booking cache invalidation failed:", error.message);
    }

    return res.status(201).json({
      success: true,
      message: "Booking created successfully",
      booking,
    });
  } catch (error) {
    console.log("Create booking error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create booking",
    });
  }
};

// API to get all bookings for a user
// GET /api/bookings/user
// API to get all bookings for a user
// GET /api/bookings/user
export const getUserBookings = async (req, res) => {
  try {
    const user = req.user._id;

    // 1. Generate a unique cache key for the user
    const cacheKey = `bookings:user:${user}`;

    // 2. Check Redis cache
    const cachedBookings = await redisDB.get(cacheKey);

    if (cachedBookings !== null) {
      return res.json(cachedBookings);
    }

    // 3. Fetch bookings from MongoDB
    const bookings = await Booking.find({ user })
      .populate("room hotel")
      .sort({ createdAt: -1 });

    // 4. Prepare response
    const responseData = {
      success: true,
      bookings,
    };

    // 5. Store bookings in Redis for 5 minutes
    await redisDB.set(cacheKey, responseData, {
      ex: 3000,
    });

    // 6. Return response
    res.json(responseData);
  } catch (error) {
    res.json({
      success: false,
      message: "Failed to fetch bookings",
    });
  }
};

export const getHotelBookings = async (req, res) => {
  try {
    const hotel = await Hotel.findOne({ owner: req.auth().userId });
    if (!hotel) {
      return res.json({ success: false, message: "No Hotel found" });
    }
    const bookings = await Booking.find({ hotel: hotel._id })
      .populate("room hotel user")
      .sort({ createdAt: -1 });
    // Total Bookings
    const totalBookings = bookings.length;
    // Total Revenue
    const totalRevenue = bookings.reduce(
      (acc, booking) => acc + booking.totalPrice,
      0,
    );

    res.json({
      success: true,
      dashboardData: { totalBookings, totalRevenue, bookings },
    });
  } catch (error) {
    res.json({ success: false, message: "Failed to fetch bookings" });
  }
};

// API of Payment
export const payment = async (req, res) => {
  try {
    return res.json({ success: true, message: "Pay at hotel" });
  } catch (error) {
    res.json({ success: false, message: "Failed" });
  }
};
