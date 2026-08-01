const mongoose = require("mongoose");
const dns = require("dns");

// my ISP's default DNS was choking on the mongodb+srv lookup (kept throwing
// querySrv ECONNREFUSED), so pointing it at Google's DNS instead of messing
// with Windows network settings every time
dns.setServers(["8.8.8.8", "8.8.4.4"]);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connected -> ${conn.connection.host}`);
  } catch (err) {
    console.error("Could not connect to MongoDB:", err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
