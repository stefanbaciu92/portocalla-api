// Every request has a user. Without a login token it is this guest, who has no
// row in the Users table and can browse the shop and place orders.
export const GUEST = Object.freeze({ id: null, role: 'guest', is_Admin: 0 });

export const roleOf = (user) => (user.is_Admin ? 'admin' : 'customer');
export const isGuest = (user) => user.role === 'guest';
export const isAdmin = (user) => user.role === 'admin';
