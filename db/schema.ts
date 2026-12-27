import { sql } from 'drizzle-orm'
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import type { Diet, Dish } from '@/core/types'

const at = (n: string) => timestamp(n, { withTimezone: true })

// people, with the rules they eat by. Money is whole rupees
export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').unique(),
  passHash: text('pass_hash'),
  diet: text('diet').$type<Diet>().notNull(),
  allergens: text('allergens').array().notNull().default([]),
  budget: integer('budget'),
  city: text('city').notNull(),
  line: text('line').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  kind: text('kind').$type<'person' | 'eval' | 'demo'>().notNull().default('person'),
  // orders before this do not count for "your usual"
  memoryFrom: at('memory_from').notNull().defaultNow(),
  createdAt: at('created_at').notNull().defaultNow(),
})

// only the hash is kept, so a leaked table opens nothing
export const tokens = pgTable('tokens', {
  hash: text('hash').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<'web' | 'mcp'>().notNull(),
  expiresAt: at('expires_at').notNull(),
})

export const restaurants = pgTable('restaurants', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  cuisine: text('cuisine').notNull(),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  rating: real('rating').notNull(),
  hours: text('hours').notNull(),
  open: boolean('is_open').notNull(),
  band: integer('price_band').notNull(),
  about: text('about').notNull(),
  trap: boolean('trap').notNull(),
})

export const dishes = pgTable(
  'dishes',
  {
    id: text('id').primaryKey(),
    placeId: text('restaurant_id')
      .notNull()
      .references(() => restaurants.id),
    name: text('name').notNull(),
    veg: text('veg_type').$type<Dish['veg']>().notNull(),
    jain: boolean('jain_friendly').notNull(),
    spice: integer('spice_level').notNull(),
    allergens: text('allergens').array(),
    price: integer('price').notNull(),
    prep: integer('prep_minutes').notNull(),
    rating: real('rating').notNull(),
  },
  (t) => [index('dishes_place').on(t.placeId)],
)

// diet and avoid hold extra rules said in chat. They only make the profile stricter
export const carts = pgTable(
  'carts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    placeId: text('restaurant_id').references(() => restaurants.id),
    state: text('state').$type<'open' | 'ordered'>().notNull().default('open'),
    diet: text('diet').$type<Diet>(),
    avoid: text('avoid').array().notNull().default([]),
  },
  (t) => [
    uniqueIndex('one_open_cart')
      .on(t.userId)
      .where(sql`${t.state} = 'open'`),
  ],
)

export const cartItems = pgTable(
  'cart_items',
  {
    cartId: text('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id),
    // whose plate. Empty means the account's owner
    guestId: text('guest_id').notNull().default(''),
    qty: integer('qty').notNull(),
  },
  (t) => [primaryKey({ columns: [t.cartId, t.dishId, t.guestId] })],
)

// one row per preview. used_at makes it single use
export const confirmations = pgTable('confirmations', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  cartId: text('cart_id')
    .notNull()
    .references(() => carts.id, { onDelete: 'cascade' }),
  print: text('fingerprint').notNull(),
  total: integer('total').notNull(),
  step: integer('step').notNull(),
  expiresAt: at('expires_at').notNull(),
  usedAt: at('used_at'),
})

export type Address = { line: string; city: string; lat: number; lng: number }

export const orders = pgTable(
  'orders',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    placeId: text('restaurant_id')
      .notNull()
      .references(() => restaurants.id),
    // unique, so one id can never make two orders
    confirmationId: text('confirmation_id')
      .notNull()
      .unique()
      .references(() => confirmations.id),
    total: integer('total').notNull(),
    etaMin: integer('eta_min').notNull(),
    address: jsonb('address').$type<Address>().notNull(),
    placedAt: at('placed_at').notNull(),
    cancelledAt: at('cancelled_at'),
  },
  (t) => [index('orders_user').on(t.userId, t.placedAt)],
)

// name and price are copied, so an old order never changes
export const orderItems = pgTable(
  'order_items',
  {
    orderId: text('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    dishId: text('dish_id').notNull(),
    guestId: text('guest_id').notNull().default(''),
    name: text('name').notNull(),
    price: integer('price').notNull(),
    qty: integer('qty').notNull(),
  },
  (t) => [primaryKey({ columns: [t.orderId, t.dishId, t.guestId] })],
)

export type Pending = { id: string; total: number; step: 1 | 2; to?: string; checks?: string[] }
export type Offer = { dish_id: string; name: string; price: number; place: string }

// what Genie must know between messages. Kept here, so a browser cannot change it
export const chats = pgTable('chats', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  // the preview that a plain yes would place
  pending: jsonb('pending').$type<Pending>(),
  offered: jsonb('offered').$type<Offer[]>().notNull().default([]),
  // true when Genie's last reply was a question, so it may not ask again
  asked: boolean('asked').notNull().default(false),
  // rules said in this chat, on top of the profile
  diet: text('diet').$type<Diet>(),
  avoid: text('avoid').array().notNull().default([]),
})

export const messages = pgTable(
  'messages',
  {
    id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
    chatId: text('chat_id')
      .notNull()
      .references(() => chats.id, { onDelete: 'cascade' }),
    role: text('role').$type<'user' | 'assistant'>().notNull(),
    text: text('text').notNull(),
    // which model answered, and what it used
    model: text('model'),
    tools: integer('tools').notNull().default(0),
    tokIn: integer('tok_in').notNull().default(0),
    tokOut: integer('tok_out').notNull().default(0),
    ms: integer('ms').notNull().default(0),
    createdAt: at('created_at').notNull().defaultNow(),
  },
  (t) => [index('messages_chat').on(t.chatId, t.id)],
)

export const rateLimits = pgTable(
  'rate_limits',
  { who: text('who').notNull(), win: integer('win').notNull(), n: integer('n').notNull() },
  (t) => [primaryKey({ columns: [t.who, t.win] })],
)
