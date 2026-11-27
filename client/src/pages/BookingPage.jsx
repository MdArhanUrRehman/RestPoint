import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAppContext } from "../context/AppContext";

const Booking = () => {
  const { navigate, currency, user, getToken, axios } = useAppContext();

  // Get booking details from sessionStorage
  const [bookingDetails] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("bookingDetails") || "{}");
    } catch {
      return {};
    }
  });

  const { checkInDate, checkOutDate, guests, room, hotel, price } =
    bookingDetails;

  const totalGuests = Math.max(1, Number(guests) || 1);

  // Guest details state
  const [guestForms, setGuestForms] = useState([
    {
      name: "",
      email: "",
      phone: "",
    },
  ]);

  // Prefill primary guest details from Clerk
  useEffect(() => {
    if (!user) return;

    setGuestForms((prev) =>
      prev.map((guest, index) =>
        index === 0
          ? {
              ...guest,
              name: guest.name || user.fullName || "",
              email:
                guest.email || user.primaryEmailAddress?.emailAddress || "",
              phone: guest.phone || user.primaryPhoneNumber?.phoneNumber || "",
            }
          : guest,
      ),
    );
  }, [user]);

  // Available add-ons
  const availableAddOns = [
    { name: "Airport Pickup", price: 800 },
    { name: "Breakfast", price: 400 },
    { name: "Extra Bed", price: 600 },
    { name: "Early Check-in", price: 500 },
    { name: "Late Checkout", price: 500 },
    { name: "Room Decoration", price: 1000 },
  ];

  // Selected add-ons state
  const [selectedAddOns, setSelectedAddOns] = useState([]);

  // Add a guest
  const addGuest = () => {
    if (guestForms.length >= totalGuests) return;

    setGuestForms((prev) => [
      ...prev,
      {
        name: "",
        email: "",
        phone: "",
      },
    ]);
  };

  // Remove a guest
  const removeGuest = (index) => {
    if (index === 0) return;

    setGuestForms((prev) => prev.filter((_, i) => i !== index));
  };

  // Update guest details
  const handleGuestChange = (index, field, value) => {
    setGuestForms((prev) =>
      prev.map((guest, i) =>
        i === index ? { ...guest, [field]: value } : guest,
      ),
    );
  };

  // Add or remove add-ons
  const toggleAddOn = (addon) => {
    setSelectedAddOns((prev) =>
      prev.some((item) => item.name === addon.name)
        ? prev.filter((item) => item.name !== addon.name)
        : [...prev, addon],
    );
  };

  // Calculate selected add-ons total
  const addOnTotal = selectedAddOns.reduce(
    (sum, addon) => sum + Number(addon.price),
    0,
  );

  // Calculate number of nights
  const checkIn = new Date(checkInDate);
  const checkOut = new Date(checkOutDate);

  const dateDifference = checkOut.getTime() - checkIn.getTime();

  const numberOfDays =
    Number.isFinite(dateDifference) && dateDifference > 0
      ? Math.ceil(dateDifference / (1000 * 60 * 60 * 24))
      : 0;

  // Get room price per night
  const roomPrice = Number(price ?? room?.pricePerNight ?? 0);

  // Calculate room total
  const roomTotal = roomPrice * numberOfDays;

  // Calculate GST (18% on room total)
  const tax = (roomTotal * 8) / 100;

  // Calculate final amount including add-ons
  const total = roomTotal + tax + addOnTotal;

  // Continue booking

  const handleContinue = async (e) => {
    e.preventDefault();

    // Check guest count
    if (guestForms.length !== totalGuests) {
      toast.error(`Please add details for all ${totalGuests} guests.`);
      return;
    }

    // Validate guest details
    const invalidGuest = guestForms.some(
      (guest) =>
        !guest.name.trim() || !guest.email.trim() || !guest.phone.trim(),
    );

    if (invalidGuest) {
      toast.error("Please fill in all guest details.");
      return;
    }

    // Validate booking dates and room price
    if (numberOfDays <= 0 || roomPrice <= 0) {
      toast.error("Invalid room price or booking dates.");
      return;
    }

    try {
      // Save guest information
      sessionStorage.setItem("guestDetails", JSON.stringify(guestForms));

      // Save selected add-ons
      sessionStorage.setItem("selectedAddOns", JSON.stringify(selectedAddOns));

      // Save price breakdown
      sessionStorage.setItem(
        "bookingPrice",
        JSON.stringify({
          numberOfDays,
          roomTotal,
          addOnTotal,
          tax,
          total,
        }),
      );

      // Create booking in backend
      const { data } = await axios.post(
        "/api/bookings/book",
        {
          room: room._id,
          checkInDate,
          checkOutDate,
          guests: totalGuests,
          guestDetails: guestForms,
          addOns: selectedAddOns,
          paymentMethod: "Pay At Hotel",
        },
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        },
      );

      if (data.success) {
        toast.success(data.message);

        navigate("/my-bookings");
        window.scrollTo(0, 0);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  // Check booking details
  if (!room || !checkInDate || !checkOutDate) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <h2 className="text-xl font-semibold text-gray-800">
          Booking details not found
        </h2>

        <button
          onClick={() => navigate("/rooms")}
          className="bg-black text-white px-6 py-3 rounded-lg"
        >
          Browse Rooms
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-semibold text-gray-800 mb-2">
          Complete Your Booking
        </h1>

        <p className="text-gray-500 mb-8">
          Enter your guest information and customize your stay.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT SECTION */}
          <div className="lg:col-span-2 space-y-6">
            {/* BOOKING DETAILS */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-semibold mb-5">
                Your Booking Details
              </h2>

              <div className="grid grid-cols-2 gap-5 text-sm">
                <div>
                  <p className="text-gray-500 mb-1">Check-in</p>
                  <p className="font-medium">
                    {new Date(checkInDate).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 mb-1">Check-out</p>
                  <p className="font-medium">
                    {new Date(checkOutDate).toLocaleDateString()}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 mb-1">Number of nights</p>
                  <p className="font-medium">{numberOfDays}</p>
                </div>

                <div>
                  <p className="text-gray-500 mb-1">Guests</p>
                  <p className="font-medium">{totalGuests}</p>
                </div>

                <div>
                  <p className="text-gray-500 mb-1">Room Type</p>
                  <p className="font-medium">
                    {room?.roomType || "Selected Room"}
                  </p>
                </div>
              </div>

              <div className="border-t mt-5 pt-5">
                <p className="text-gray-500 text-sm mb-1">Hotel</p>

                <p className="font-medium">
                  {hotel?.name || room?.hotel?.name || "Selected Hotel"}
                </p>
              </div>
            </div>

            {/* GUEST INFORMATION */}
            <form
              onSubmit={handleContinue}
              className="bg-white rounded-xl p-6 shadow-sm"
            >
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-xl font-semibold">Guest Information</h2>

                <span className="text-sm text-gray-500">
                  {guestForms.length} / {totalGuests} Guests
                </span>
              </div>

              {/* DYNAMIC GUEST FORMS */}
              <div className="space-y-5">
                {guestForms.map((guest, index) => (
                  <div
                    key={index}
                    className="border border-gray-200 rounded-lg p-5"
                  >
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-medium text-gray-800">
                        Guest {index + 1}
                        {index === 0 && " (Primary Guest)"}
                      </h3>

                      {index !== 0 && (
                        <button
                          type="button"
                          onClick={() => removeGuest(index)}
                          className="text-red-500 text-sm hover:text-red-700"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="space-y-4">
                      {/* NAME */}
                      <input
                        type="text"
                        required
                        placeholder="Full Name"
                        value={guest.name}
                        onChange={(e) =>
                          handleGuestChange(index, "name", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                      />

                      {/* EMAIL */}
                      <input
                        type="email"
                        required
                        placeholder="Email Address"
                        value={guest.email}
                        onChange={(e) =>
                          handleGuestChange(index, "email", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                      />

                      {/* PHONE */}
                      <input
                        type="tel"
                        required
                        placeholder="Phone Number"
                        value={guest.phone}
                        onChange={(e) =>
                          handleGuestChange(index, "phone", e.target.value)
                        }
                        className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* ADD MORE GUEST */}
              {guestForms.length < totalGuests && (
                <button
                  type="button"
                  onClick={addGuest}
                  className="mt-5 flex items-center gap-2 text-blue-600 font-medium hover:text-blue-800"
                >
                  <span className="text-xl">+</span>
                  Add more guest
                </button>
              )}

              {/* ADD-ONS */}
              <div className="border-t mt-8 pt-6">
                <h2 className="text-xl font-semibold mb-2">
                  Enhance Your Stay
                </h2>

                <p className="text-sm text-gray-500 mb-5">
                  Choose additional services for your stay.
                </p>

                <div className="space-y-4">
                  {availableAddOns.map((addon) => {
                    const isSelected = selectedAddOns.some(
                      (item) => item.name === addon.name,
                    );

                    return (
                      <label
                        key={addon.name}
                        className="flex items-center justify-between border border-gray-200 rounded-lg p-4 cursor-pointer hover:border-blue-400"
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleAddOn(addon)}
                            className="w-4 h-4 accent-black"
                          />

                          <span className="font-medium text-gray-700">
                            {addon.name}
                          </span>
                        </div>

                        <span className="font-medium">
                          {currency}
                          {addon.price}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-black text-white rounded-lg py-3 mt-8 hover:bg-gray-800 transition"
              >
                Continue
              </button>
            </form>
          </div>

          {/* RIGHT SECTION - PRICE SUMMARY */}
          <div>
            <div className="bg-white rounded-xl p-6 shadow-sm sticky top-6">
              <h2 className="text-xl font-semibold mb-5">Price Summary</h2>

              <div className="flex justify-between text-sm mb-4">
                <span className="text-gray-500">
                  Room Price ({numberOfDays} nights)
                </span>

                <span className="font-medium">
                  {currency}
                  {roomTotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-sm mb-4">
                <span className="text-gray-500">Selected Add-ons</span>

                <span className="font-medium">
                  {currency}
                  {addOnTotal.toFixed(2)}
                </span>
              </div>

              <div className="flex justify-between text-sm mb-4">
                <span className="text-gray-500">Tax (GST) +8%</span>

                <span className="font-medium">
                  {currency}
                  {tax.toFixed(2)}
                </span>
              </div>

              <div className="border-t pt-4 flex justify-between font-semibold">
                <span>Grand Total</span>

                <span>
                  {currency}
                  {total.toFixed(2)}
                </span>
              </div>

              <p className="text-xs text-gray-400 mt-4">
                Final booking amount will be calculated and verified by the
                server.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Booking;
