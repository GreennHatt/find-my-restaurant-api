const express = require("express");
const jwt = require("jsonwebtoken");
const router = express.Router();

const User = require("../models/User");
const Restaurant = require("../models/Restaurant");
const { protect } = require("../middleware/auth");

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const user = await User.create({ name, email, password });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // password has select:false on the schema, so it has to be pulled in explicitly
    const user = await User.findOne({ email }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/auth/me - current user's profile
router.get("/me", protect, async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "favoriteRestaurants",
    "name city cuisine rating"
  );
  res.json(user);
});

// PUT /api/auth/me - update your own name (email/password left alone on purpose,
// changing those should really go through their own flow with re-verification)
router.put("/me", protect, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    req.user.name = name;
    await req.user.save();

    res.json({ _id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/auth/favorites/:restaurantId - toggles a restaurant in/out of your favorites
router.put("/favorites/:restaurantId", protect, async (req, res) => {
  try {
    const { restaurantId } = req.params;

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const user = req.user;
    const alreadyFavorited = user.favoriteRestaurants.some(
      (id) => id.toString() === restaurantId
    );

    if (alreadyFavorited) {
      user.favoriteRestaurants = user.favoriteRestaurants.filter(
        (id) => id.toString() !== restaurantId
      );
    } else {
      user.favoriteRestaurants.push(restaurantId);
    }

    await user.save();
    res.json({
      message: alreadyFavorited ? "Removed from favorites" : "Added to favorites",
      favoriteRestaurants: user.favoriteRestaurants,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
