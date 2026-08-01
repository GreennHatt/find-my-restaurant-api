// node config/makeAdmin.js someone@example.com
// promotes an already-registered user to admin. register the account
// through the normal /api/auth/register endpoint first, then run this.

require("dotenv").config();
const mongoose = require("mongoose");
const dns = require("dns");
const User = require("../models/User");

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const email = process.argv[2];

if (!email) {
  console.log("usage: node config/makeAdmin.js <email>");
  process.exit(1);
}

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const user = await User.findOneAndUpdate(
      { email },
      { role: "admin" },
      { new: true }
    );

    if (!user) {
      console.log(`no user found with email ${email}`);
    } else {
      console.log(`${user.email} is now an admin`);
    }

    process.exit(0);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
})();
