/* Creates (or promotes) an admin. Usage: ADMIN_EMAIL=you@x.com ADMIN_PASSWORD='Strong#Pass1' npm run create-admin */
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

(async () => {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || 'Store Admin';
  if (!email || !password) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD environment variables first.');
  await connectDB();
  let user = await User.findOne({ email: email.toLowerCase() });
  if (user) {
    user.role = 'admin';
    user.password = password;
    await user.save();
    console.log(`Existing user ${email} promoted to admin and password updated.`);
  } else {
    user = await User.create({ name, email, password, role: 'admin' });
    console.log(`Admin ${email} created.`);
  }
})()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
