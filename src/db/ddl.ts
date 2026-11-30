// Creates every table on first start. Mirrors ./schema.ts column for column.
// Statements are idempotent, so running them again is safe.
export const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    phone TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'client',
    premium_until TIMESTAMP,
    referred_by_pro_id INTEGER,
    goal TEXT NOT NULL DEFAULT '',
    diet_type TEXT NOT NULL DEFAULT '',
    target_calories INTEGER NOT NULL DEFAULT 1800,
    target_protein INTEGER NOT NULL DEFAULT 70,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS otp_codes (
    id SERIAL PRIMARY KEY,
    phone TEXT NOT NULL,
    code TEXT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    used BOOLEAN NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS professionals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE,
    handle TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    title TEXT NOT NULL,
    bio TEXT NOT NULL DEFAULT '',
    specialties TEXT NOT NULL DEFAULT '',
    instagram TEXT NOT NULL DEFAULT '',
    followers INTEGER NOT NULL DEFAULT 0,
    license_no TEXT NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT false,
    consult_price INTEGER NOT NULL DEFAULT 500,
    referral_code TEXT NOT NULL UNIQUE,
    referred_by_pro_id INTEGER,
    plan TEXT NOT NULL DEFAULT 'free',
    plan_until TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS slots (
    id SERIAL PRIMARY KEY,
    pro_id INTEGER NOT NULL,
    starts_at TIMESTAMP NOT NULL,
    booked BOOLEAN NOT NULL DEFAULT false
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL,
    pro_id INTEGER NOT NULL,
    slot_id INTEGER NOT NULL,
    starts_at TIMESTAMP NOT NULL,
    mode TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_payment',
    price INTEGER NOT NULL,
    platform_fee INTEGER NOT NULL,
    intake TEXT NOT NULL DEFAULT '',
    pro_notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS brands (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL UNIQUE,
    name TEXT NOT NULL,
    fssai_license TEXT NOT NULL,
    verified BOOLEAN NOT NULL DEFAULT false,
    shelf_until TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    brand_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price INTEGER NOT NULL,
    supplier_cost INTEGER NOT NULL,
    servings INTEGER NOT NULL,
    serving_size TEXT NOT NULL DEFAULT '',
    protein_per_serving REAL,
    lab_tested BOOLEAN NOT NULL DEFAULT false,
    lab_report TEXT NOT NULL DEFAULT '',
    fssai_no TEXT NOT NULL DEFAULT '',
    fulfilment TEXT NOT NULL DEFAULT 'supplier',
    affiliate_url TEXT NOT NULL DEFAULT '',
    approved BOOLEAN NOT NULL DEFAULT false,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS prescriptions (
    id SERIAL PRIMARY KEY,
    booking_id INTEGER,
    pro_id INTEGER NOT NULL,
    client_id INTEGER NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS rx_items (
    id SERIAL PRIMARY KEY,
    rx_id INTEGER NOT NULL,
    label TEXT NOT NULL,
    dosage TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS rx_options (
    id SERIAL PRIMARY KEY,
    rx_item_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS cart_items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    pro_id INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_payment',
    address TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    qty INTEGER NOT NULL,
    price INTEGER NOT NULL,
    supplier_cost INTEGER NOT NULL,
    fulfilment TEXT NOT NULL,
    pro_id INTEGER
  )`,
  `CREATE TABLE IF NOT EXISTS meals (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    name TEXT NOT NULL,
    calories INTEGER NOT NULL,
    protein REAL NOT NULL DEFAULT 0,
    carbs REAL NOT NULL DEFAULT 0,
    fat REAL NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'manual',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS workouts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    type TEXT NOT NULL,
    minutes INTEGER NOT NULL,
    calories_burned INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS weights (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    kg REAL NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lab_results (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    day TEXT NOT NULL,
    test TEXT NOT NULL,
    value TEXT NOT NULL,
    unit TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    purpose TEXT NOT NULL,
    ref_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'created',
    provider TEXT NOT NULL DEFAULT 'demo',
    provider_order_id TEXT NOT NULL DEFAULT '',
    provider_payment_id TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS referral_rewards (
    id SERIAL PRIMARY KEY,
    referrer_pro_id INTEGER NOT NULL,
    referee_pro_id INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS tickets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL,
    kind TEXT NOT NULL DEFAULT 'general',
    ref_id INTEGER,
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    reply TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS picks (
    id SERIAL PRIMARY KEY,
    pro_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    note TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE INDEX IF NOT EXISTS meals_user_day ON meals (user_id, day)`,
  `CREATE INDEX IF NOT EXISTS messages_booking ON messages (booking_id)`,
  `CREATE INDEX IF NOT EXISTS slots_pro ON slots (pro_id, starts_at)`,
];
