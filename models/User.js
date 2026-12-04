const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");

const userSchema = new mongoose.Schema({
  name:            { type: String, required: true, trim: true },
  email:           { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:        { type: String, required: true },
  role:            { type: String, enum: ["admin", "user"], default: "user" },
  active:          { type: Boolean, default: true },
  gmailAppPassword:{ type: String, default: "" },
  signature: {
    title: { type: String, default: "Sales Manager" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
  },
}, { timestamps: true });

// Hash password before saving — only when modified
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Never return password in JSON responses
userSchema.methods.toSafeObject = function () {
  return {
    email:  this.email,
    name:   this.name,
    role:   this.role,
    active: this.active,
  };
};

module.exports = mongoose.model("User", userSchema);
