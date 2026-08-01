const express = require("express");
const router = express.Router();

const Restaurant = require("../models/Restaurant");
const { protect, adminOnly } = require("../middleware/auth");

// GET /api/restaurants
// supports ?search= ?cuisine= ?city= ?minRating= ?priceRange= ?page= ?limit=
router.get("/", async (req, res) => {
  try {
    const { search, cuisine, city, minRating, priceRange } = req.query;
    const filter = {};

    if (search) filter.$text = { $search: search };
    if (cuisine) filter.cuisine = new RegExp(cuisine, "i");
    if (city) filter.city = new RegExp(city, "i");
    if (priceRange) filter.priceRange = priceRange;
    if (minRating) filter.rating = { $gte: Number(minRating) };

    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit) || 10, 1);

    const [restaurants, total] = await Promise.all([
      Restaurant.find(filter)
        .sort({ rating: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Restaurant.countDocuments(filter),
    ]);

    res.json({
      count: restaurants.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: restaurants,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/restaurants/near?lng=&lat=&maxDistance=
// this has to come before /:id or express will try to treat "near" as an id
router.get("/near", async (req, res) => {
  try {
    const { lng, lat, maxDistance = 5000 } = req.query;

    if (!lng || !lat) {
      return res.status(400).json({ message: "lng and lat query params are required" });
    }

    const restaurants = await Restaurant.find({
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [Number(lng), Number(lat)] },
          $maxDistance: Number(maxDistance),
        },
      },
    });

    res.json({ count: restaurants.length, data: restaurants });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/restaurants/:id
router.get("/:id", async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }
    res.json(restaurant);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/restaurants - admin only
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const restaurant = await Restaurant.create(req.body);
    res.status(201).json(restaurant);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/restaurants/:id - admin only
router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const updated = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      return res.status(404).json({ message: "Restaurant not found" });
    }
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/restaurants/:id - admin only
router.delete("/:id", protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Restaurant.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Restaurant not found" });
    }
    res.json({ message: "Restaurant deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
