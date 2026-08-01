// npm run seed
// wipes the restaurants collection and drops in a handful of sample
// restaurants so there's something to query while testing

require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");
const Restaurant = require("../models/Restaurant");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const sampleRestaurants = [
  {
    name: "Karachi Broast",
    cuisine: "Fast Food",
    city: "Karachi",
    address: "Tariq Road, Karachi",
    priceRange: "$",
    rating: 4.2,
    location: { type: "Point", coordinates: [67.0011, 24.8607] },
  },
  {
    name: "Lahore Tikka House",
    cuisine: "Desi",
    city: "Lahore",
    address: "MM Alam Road, Lahore",
    priceRange: "$$",
    rating: 4.6,
    location: { type: "Point", coordinates: [74.3436, 31.5204] },
  },
  {
    name: "Jhelum Pizza Point",
    cuisine: "Italian",
    city: "Jhelum",
    address: "GT Road, Jhelum",
    priceRange: "$$",
    rating: 4.0,
    location: { type: "Point", coordinates: [73.7275, 32.9425] },
  },
  {
    name: "Islamabad Chinese Wok",
    cuisine: "Chinese",
    city: "Islamabad",
    address: "F-7 Markaz, Islamabad",
    priceRange: "$$$",
    rating: 4.4,
    location: { type: "Point", coordinates: [73.0479, 33.6844] },
  },
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("connected, seeding restaurants...");

    await Restaurant.deleteMany({});
    const inserted = await Restaurant.insertMany(sampleRestaurants);

    console.log(`inserted ${inserted.length} restaurants`);
    process.exit(0);
  } catch (err) {
    console.error("seeding failed:", err.message);
    process.exit(1);
  }
})();
