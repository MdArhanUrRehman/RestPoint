
import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Headset,
  Hotel,
  Wallet,
  Heart,
  Star,
  ArrowRight,
} from "lucide-react";

const About = () => {
  const features = [
    {
      icon: <Hotel size={28} />,
      title: "Wide Selection",
      description:
        "Explore a variety of hotels and rooms that suit your travel needs and preferences.",
    },
    {
      icon: <ShieldCheck size={28} />,
      title: "Secure Booking",
      description:
        "Enjoy a safe and reliable booking experience with secure payment processing.",
    },
    {
      icon: <Wallet size={28} />,
      title: "Best Value",
      description:
        "Find comfortable accommodations at prices that fit your budget.",
    },
    {
      icon: <Headset size={28} />,
      title: "Customer Support",
      description:
        "Our team is here to help make your booking experience smooth and hassle-free.",
    },
  ];

  return (
    <div className="bg-white text-gray-800">

      {/* Hero Section */}
      <section className="relative bg-[#1f2937] text-white py-28 px-6 text-center">
        <div className="max-w-3xl mx-auto">
          <p className="text-sm uppercase tracking-[4px] text-gray-300 mb-5">
            Welcome to RestPoint
          </p>

          <h1 className="text-4xl md:text-6xl font-playfair mb-6">
            Your Comfort, Our Priority
          </h1>

          <p className="text-gray-300 leading-7 text-sm md:text-base">
            Discover comfortable stays, explore beautiful destinations,
            and enjoy a seamless hotel booking experience with RestPoint.
            We make finding your perfect stay easier than ever.
          </p>

          <Link
            to="/rooms"
            className="inline-flex items-center gap-2 mt-8 bg-white text-gray-900 px-7 py-3 rounded-md hover:bg-gray-200 transition"
          >
            Explore Hotels <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Why Choose RestPoint */}
      <section className="py-20 px-6 md:px-16 lg:px-24">
        <div className="max-w-6xl mx-auto">

          <div className="text-center mb-14">
            <p className="text-sm uppercase tracking-widest text-gray-500 mb-3">
              Why Choose Us
            </p>

            <h2 className="text-3xl md:text-4xl font-playfair">
              What Makes RestPoint Special?
            </h2>

            <p className="text-gray-500 mt-4 max-w-2xl mx-auto text-sm leading-7">
              We bring convenience, comfort, and reliability together
              to make your hotel booking experience effortless.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {features.map((feature, index) => (
              <div
                key={index}
                className="border border-gray-200 rounded-xl p-7 hover:shadow-lg transition duration-300"
              >
                <div className="text-gray-700 mb-5">
                  {feature.icon}
                </div>

                <h3 className="text-lg font-medium mb-3">
                  {feature.title}
                </h3>

                <p className="text-sm text-gray-500 leading-6">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer Experience */}
      <section className="bg-[#f8f8fa] py-20 px-6 md:px-16 lg:px-24">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-12 items-center">

          <div>
            <p className="text-sm uppercase tracking-widest text-gray-500 mb-4">
              Your Journey Matters
            </p>

            <h2 className="text-3xl md:text-4xl font-playfair leading-tight mb-6">
              More Than Just a Place to Stay
            </h2>

            <p className="text-gray-600 leading-7 text-sm mb-5">
              We believe every journey deserves a comfortable place
              to rest. Whether you are travelling for business,
              enjoying a family vacation, or exploring somewhere new,
              RestPoint helps you find a stay that feels right.
            </p>

            <p className="text-gray-600 leading-7 text-sm">
              From browsing hotels to completing your reservation,
              we aim to provide a simple, convenient, and enjoyable
              experience at every step.
            </p>

            <div className="flex items-center gap-3 mt-8">
              <Heart className="text-gray-700" size={24} />
              <span className="text-sm font-medium">
                Comfort in every stay.
              </span>
            </div>
          </div>

          <div className="bg-[#e9e9ed] rounded-2xl min-h-[350px] flex flex-col items-center justify-center p-10 text-center">
            <Star size={45} className="text-gray-700 mb-5" />

            <h3 className="text-2xl font-playfair mb-3">
              Stay Comfortable
            </h3>

            <p className="text-gray-600 text-sm leading-6 max-w-sm">
              Find the right place, make beautiful memories,
              and enjoy every moment of your journey.
            </p>
          </div>
        </div>
      </section>

      {/* Call To Action */}
      <section className="bg-[#1f2937] py-20 px-6 text-center text-white">
        <h2 className="text-3xl md:text-4xl font-playfair mb-5">
          Ready for Your Next Stay?
        </h2>

        <p className="text-gray-300 text-sm max-w-xl mx-auto leading-7">
          Discover your next destination and find the perfect
          accommodation for your journey with RestPoint.
        </p>

        <Link
          to="/rooms"
          className="inline-flex items-center gap-2 mt-8 bg-white text-gray-900 px-8 py-3 rounded-md hover:bg-gray-200 transition"
        >
          Book Your Stay <ArrowRight size={18} />
        </Link>
      </section>

    </div>
  );
};

export default About;
