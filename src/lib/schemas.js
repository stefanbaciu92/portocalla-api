import { z } from 'zod';

const flag = z
  .union([z.boolean(), z.literal(0), z.literal(1)])
  .transform((value) => (value ? 1 : 0));
const unsignedInt = z.number().int().min(0).max(4294967295);
const id = z.coerce.number().int().min(1).max(4294967295);
const nullableText = (max) => z.string().trim().min(1).max(max).nullable();
const email = z.string().trim().toLowerCase().pipe(z.email().max(255));

// bcrypt ignores everything after 72 bytes, so longer passwords are refused
const newPassword = z
  .string()
  .min(8)
  .refine((value) => Buffer.byteLength(value) <= 72, 'Password must be at most 72 bytes');

// For updates: every field optional, but at least one present
const partial = (schema) =>
  schema
    .partial()
    .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change');

export const idParams = z.object({ id });

export const login = z.strictObject({ email, password: z.string().min(1).max(200) });

const user = z.strictObject({
  first_name: nullableText(20).optional(),
  last_name: nullableText(20).optional(),
  email,
  password: newPassword,
  phone_number: nullableText(20).optional(),
  is_Admin: flag.optional(),
  is_Active: flag.optional(),
});
// What customers may send when they sign up. Anything else, such as is_Admin, is refused.
export const register = user.omit({ is_Admin: true, is_Active: true });
export const userCreate = user;
export const userUpdate = partial(user);

const category = z.strictObject({
  name: z.string().trim().min(1).max(255),
  is_Active: flag.optional(),
});
export const categoryCreate = category;
export const categoryUpdate = partial(category);

const product = z.strictObject({
  name: z.string().trim().min(1).max(255),
  price: z.number().min(0).max(99999999.99).multipleOf(0.01),
  category_id: unsignedInt.min(1),
  order_number: unsignedInt.nullable().optional(),
  order_number_by_category: unsignedInt.nullable().optional(),
  is_Active: flag.optional(),
});
export const productCreate = product;
export const productUpdate = partial(product);

const image = z.strictObject({
  order_number: unsignedInt.nullable().optional(),
  is_Active: flag.optional(),
});
export const imageUpdate = partial(image);
// Image details arrive in the query string, because the body is the file itself
export const imageCreateQuery = z.strictObject({
  order_number: z.coerce.number().pipe(unsignedInt).optional(),
  is_Active: z.enum(['0', '1']).transform(Number).optional(),
});

export const orderCreate = z.strictObject({
  first_name: z.string().trim().min(1).max(20),
  last_name: z.string().trim().min(1).max(20),
  address: z.string().trim().min(1).max(500),
  items: z
    .array(
      z.strictObject({
        product_id: unsignedInt.min(1),
        quantity: z.number().int().min(1).max(1000).default(1),
      }),
    )
    .min(1)
    .max(100)
    .refine(
      (items) => new Set(items.map((item) => item.product_id)).size === items.length,
      'List each product once and use quantity',
    ),
});
export const orderUpdate = partial(
  z.strictObject({
    first_name: nullableText(20),
    last_name: nullableText(20),
    address: nullableText(500),
    awb: nullableText(50),
    status: nullableText(50),
    courier: nullableText(100),
    is_Active: flag,
  }),
);

const page = {
  // Lets admins list only active (1) or only deleted (0) records
  is_Active: z.enum(['0', '1']).transform(Number).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
};
export const listQuery = z.object(page);
export const productListQuery = z.object({ ...page, category_id: id.optional() });
