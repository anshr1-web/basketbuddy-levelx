// Prices and stock are sample values for the LevelX demo store.
export const categories = ["Vegetables", "Fruits", "Dairy", "Grains", "Spices", "Snacks"] as const;
export type Category = (typeof categories)[number];

export interface Product {
  id: string;
  name: string;
  category: Category;
  packSize: string;
  pricePaise: number;
  stock: number;
  image: string;
}

export const FALLBACK_IMAGE = "/products/fallback.webp";

function product(id: string, name: string, category: Category, packSize: string, pricePaise: number, stock: number): Product {
  return { id, name, category, packSize, pricePaise, stock, image: `/products/${id}.webp` };
}

export const products: Product[] = [
  product("tomatoes", "Farm Fresh Tomatoes", "Vegetables", "500 g", 2800, 18),
  product("paneer", "Fresh Malai Paneer", "Dairy", "200 g", 9500, 10),
  product("basmati-rice", "Basmati Rice", "Grains", "1 kg", 14500, 14),
  product("bananas", "Robusta Bananas", "Fruits", "6 pcs", 4800, 16),
  product("onions", "Red Onions", "Vegetables", "1 kg", 4400, 20),
  product("potatoes", "Potatoes", "Vegetables", "1 kg", 3600, 24),
  product("carrots", "Orange Carrots", "Vegetables", "500 g", 4200, 12),
  product("green-peas", "Shelled Green Peas", "Vegetables", "250 g", 3800, 9),
  product("cauliflower", "Cauliflower", "Vegetables", "1 pc", 4000, 8),
  product("spinach", "Spinach Bunch", "Vegetables", "250 g", 2500, 12),
  product("capsicum", "Green Capsicum", "Vegetables", "250 g", 3200, 15),
  product("ginger", "Fresh Ginger", "Vegetables", "100 g", 1800, 14),
  product("garlic", "Garlic Bulbs", "Vegetables", "100 g", 3000, 11),
  product("coriander-leaves", "Coriander Leaves", "Vegetables", "100 g", 1600, 15),
  product("apples", "Shimla Apples", "Fruits", "4 pcs", 12800, 10),
  product("mangoes", "Ripe Mangoes", "Fruits", "500 g", 8500, 9),
  product("lemons", "Fresh Lemons", "Fruits", "4 pcs", 2400, 13),
  product("oranges", "Nagpur Oranges", "Fruits", "500 g", 6400, 12),
  product("milk", "Toned Milk", "Dairy", "500 ml", 2900, 20),
  product("curd", "Set Curd", "Dairy", "400 g", 3900, 12),
  product("butter", "Salted Butter", "Dairy", "100 g", 5800, 10),
  product("fresh-cream", "Fresh Cream", "Dairy", "250 ml", 7600, 7),
  product("ghee", "Cow Ghee", "Dairy", "200 ml", 14500, 8),
  product("whole-wheat-atta", "Whole Wheat Atta", "Grains", "1 kg", 5200, 16),
  product("toor-dal", "Toor Dal", "Grains", "500 g", 8600, 12),
  product("chickpeas", "Kabuli Chana", "Grains", "500 g", 7200, 13),
  product("poha", "Thick Poha", "Grains", "500 g", 4500, 12),
  product("sooji", "Roasted Sooji", "Grains", "500 g", 4000, 11),
  product("cumin-seeds", "Cumin Seeds", "Spices", "100 g", 5400, 17),
  product("turmeric", "Turmeric Powder", "Spices", "100 g", 2800, 18),
  product("red-chilli-powder", "Red Chilli Powder", "Spices", "100 g", 4200, 14),
  product("garam-masala", "Garam Masala", "Spices", "50 g", 4800, 12),
  product("coriander-powder", "Coriander Powder", "Spices", "100 g", 3200, 15),
  product("salt", "Iodised Salt", "Spices", "1 kg", 2300, 20),
  product("black-pepper", "Whole Black Pepper", "Spices", "50 g", 5500, 10),
  product("cashews", "Whole Cashews", "Snacks", "200 g", 16400, 8),
  product("peanuts", "Raw Peanuts", "Snacks", "250 g", 5200, 13),
  product("makhana", "Phool Makhana", "Snacks", "100 g", 9600, 10),
  product("banana-chips", "Banana Chips", "Snacks", "150 g", 6000, 12),
  product("roasted-chana", "Roasted Chana", "Snacks", "200 g", 4600, 11),
];

export const productById = new Map(products.map((entry) => [entry.id, entry]));
