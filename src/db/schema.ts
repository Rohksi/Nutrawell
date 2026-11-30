import { pgTable, serial, integer, text, boolean, timestamp, real } from "drizzle-orm/pg-core";

// Every table here has a matching CREATE TABLE in ./ddl.ts. Keep the two in step.

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull().unique(),
  name: text("name").notNull().default(""),
  role: text("role").notNull().default("client"), // client | pro | brand | admin
  premiumUntil: timestamp("premium_until", { mode: "date" }),
  referredByProId: integer("referred_by_pro_id"), // creator whose bio link brought this client
  goal: text("goal").notNull().default(""),
  dietType: text("diet_type").notNull().default(""),
  targetCalories: integer("target_calories").notNull().default(1800),
  targetProtein: integer("target_protein").notNull().default(70),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const otpCodes = pgTable("otp_codes", {
  id: serial("id").primaryKey(),
  phone: text("phone").notNull(),
  code: text("code").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  used: boolean("used").notNull().default(false),
});

export const professionals = pgTable("professionals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  handle: text("handle").notNull().unique(),
  displayName: text("display_name").notNull(),
  title: text("title").notNull(),
  bio: text("bio").notNull().default(""),
  specialties: text("specialties").notNull().default(""),
  instagram: text("instagram").notNull().default(""),
  followers: integer("followers").notNull().default(0),
  licenseNo: text("license_no").notNull(),
  verified: boolean("verified").notNull().default(false),
  consultPrice: integer("consult_price").notNull().default(500),
  referralCode: text("referral_code").notNull().unique(),
  referredByProId: integer("referred_by_pro_id"),
  plan: text("plan").notNull().default("free"), // free | pro
  planUntil: timestamp("plan_until", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const slots = pgTable("slots", {
  id: serial("id").primaryKey(),
  proId: integer("pro_id").notNull(),
  startsAt: timestamp("starts_at", { mode: "date" }).notNull(),
  booked: boolean("booked").notNull().default(false),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id").notNull(),
  proId: integer("pro_id").notNull(),
  slotId: integer("slot_id").notNull(),
  startsAt: timestamp("starts_at", { mode: "date" }).notNull(),
  mode: text("mode").notNull(), // chat | call
  // pending_payment | confirmed | completed | cancelled | refund_requested | refunded
  status: text("status").notNull().default("pending_payment"),
  price: integer("price").notNull(),
  platformFee: integer("platform_fee").notNull(),
  intake: text("intake").notNull().default(""),
  proNotes: text("pro_notes").notNull().default(""),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id").notNull(),
  senderId: integer("sender_id").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const brands = pgTable("brands", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().unique(),
  name: text("name").notNull(),
  fssaiLicense: text("fssai_license").notNull(),
  verified: boolean("verified").notNull().default(false),
  shelfUntil: timestamp("shelf_until", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  brandId: integer("brand_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  supplierCost: integer("supplier_cost").notNull(),
  servings: integer("servings").notNull(),
  servingSize: text("serving_size").notNull().default(""),
  proteinPerServing: real("protein_per_serving"),
  labTested: boolean("lab_tested").notNull().default(false),
  labReport: text("lab_report").notNull().default(""),
  fssaiNo: text("fssai_no").notNull().default(""),
  fulfilment: text("fulfilment").notNull().default("supplier"), // supplier | affiliate
  affiliateUrl: text("affiliate_url").notNull().default(""),
  approved: boolean("approved").notNull().default(false),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const prescriptions = pgTable("prescriptions", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id"),
  proId: integer("pro_id").notNull(),
  clientId: integer("client_id").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const rxItems = pgTable("rx_items", {
  id: serial("id").primaryKey(),
  rxId: integer("rx_id").notNull(),
  label: text("label").notNull(),
  dosage: text("dosage").notNull().default(""),
  category: text("category").notNull(),
});

export const rxOptions = pgTable("rx_options", {
  id: serial("id").primaryKey(),
  rxItemId: integer("rx_item_id").notNull(),
  productId: integer("product_id").notNull(),
});

export const cartItems = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  productId: integer("product_id").notNull(),
  qty: integer("qty").notNull().default(1),
  proId: integer("pro_id"), // set when added from a prescription, for creator commission
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  total: integer("total").notNull(),
  // pending_payment | paid | shipped | delivered | refund_requested | refunded
  status: text("status").notNull().default("pending_payment"),
  address: text("address").notNull().default(""),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id").notNull(),
  qty: integer("qty").notNull(),
  price: integer("price").notNull(),
  supplierCost: integer("supplier_cost").notNull(),
  fulfilment: text("fulfilment").notNull(),
  proId: integer("pro_id"),
});

export const meals = pgTable("meals", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  day: text("day").notNull(), // YYYY-MM-DD
  name: text("name").notNull(),
  calories: integer("calories").notNull(),
  protein: real("protein").notNull().default(0),
  carbs: real("carbs").notNull().default(0),
  fat: real("fat").notNull().default(0),
  source: text("source").notNull().default("manual"), // manual | ai
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const workouts = pgTable("workouts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  day: text("day").notNull(),
  type: text("type").notNull(),
  minutes: integer("minutes").notNull(),
  caloriesBurned: integer("calories_burned").notNull().default(0),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const weights = pgTable("weights", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  day: text("day").notNull(),
  kg: real("kg").notNull(),
});

export const labResults = pgTable("lab_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  day: text("day").notNull(),
  test: text("test").notNull(),
  value: text("value").notNull(),
  unit: text("unit").notNull().default(""),
  note: text("note").notNull().default(""),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  purpose: text("purpose").notNull(), // booking | order | premium | shelf | pro_plan
  refId: integer("ref_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("created"), // created | paid | failed | refunded
  provider: text("provider").notNull().default("demo"), // demo | razorpay
  providerOrderId: text("provider_order_id").notNull().default(""),
  providerPaymentId: text("provider_payment_id").notNull().default(""),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const referralRewards = pgTable("referral_rewards", {
  id: serial("id").primaryKey(),
  referrerProId: integer("referrer_pro_id").notNull(),
  refereeProId: integer("referee_pro_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status").notNull().default("pending"), // pending | earned
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const tickets = pgTable("tickets", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  kind: text("kind").notNull().default("general"), // general | booking | order
  refId: integer("ref_id"),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status").notNull().default("open"), // open | resolved
  reply: text("reply").notNull().default(""),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const picks = pgTable("picks", {
  id: serial("id").primaryKey(),
  proId: integer("pro_id").notNull(),
  productId: integer("product_id").notNull(),
  note: text("note").notNull().default(""),
});
