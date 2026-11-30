// Realistic sample catalogue. Prices are in INR (tax-exclusive). Product images are generated
// SVG illustrations (see generateImages.js) so the project works offline with no broken links.
const categories = [
  { name: 'Electronics', description: 'Audio, accessories and everyday tech.', palette: ['#3A4BD0', '#1B257A', '#E3E7FF'] },
  { name: 'Wearables', description: 'Smartwatches and fitness trackers.', palette: ['#0E8F86', '#085A55', '#D9F5F2'] },
  { name: 'Fashion', description: 'Clothing and footwear for every day.', palette: ['#D6456B', '#8C2342', '#FFE0E8'] },
  { name: 'Home & Kitchen', description: 'Useful pieces for the home.', palette: ['#D98A1E', '#8F5608', '#FFEFD3'] },
  { name: 'Sports & Fitness', description: 'Gear for training at home or outdoors.', palette: ['#2E9E5B', '#17613A', '#DDF6E7'] },
  { name: 'Beauty & Care', description: 'Skincare and grooming essentials.', palette: ['#8E5BD1', '#55309A', '#EEE3FF'] },
  { name: 'Stationery', description: 'Notebooks, pens and desk supplies.', palette: ['#2F75A6', '#184A70', '#DCEEFA'] },
  { name: 'Bags & Travel', description: 'Backpacks and carry-alls.', palette: ['#A0603E', '#613520', '#F6E4D8'] },
];

const products = [
  // Electronics
  { name: 'Aura ANC Wireless Headphones', category: 'Electronics', brand: 'Aurelia', price: 7999, discountPrice: 5999, stock: 42, sku: 'ELE-HP-001', glyph: 'headphones', featured: true, sold: 310, tags: ['audio', 'bluetooth', 'noise cancelling'],
    description: 'Over-ear Bluetooth 5.3 headphones with active noise cancellation, 40-hour battery life and soft memory-foam ear cushions. Multipoint pairing lets you switch between phone and laptop automatically. Includes a hard travel case and a USB-C charging cable.' },
  { name: 'Pebble Portable Bluetooth Speaker', category: 'Electronics', brand: 'Aurelia', price: 3499, discountPrice: 2799, stock: 65, sku: 'ELE-SP-002', glyph: 'speaker', featured: false, sold: 280, tags: ['audio', 'bluetooth', 'portable'],
    description: 'A pocket-friendly speaker with 360-degree sound, deep bass and an IPX6 splash-proof body. Plays for up to 14 hours and can pair with a second Pebble for stereo sound.' },
  { name: 'Keystone Mechanical Keyboard', category: 'Electronics', brand: 'Typewell', price: 5499, stock: 28, sku: 'ELE-KB-003', glyph: 'keyboard', featured: true, sold: 120, tags: ['keyboard', 'mechanical', 'desk'],
    description: 'Compact 75% mechanical keyboard with hot-swappable tactile switches, PBT keycaps and a sturdy aluminium frame. Connect over USB-C or Bluetooth and enjoy a satisfying typing feel all day.' },
  // Wearables
  { name: 'Orbit Smartwatch Series 5', category: 'Wearables', brand: 'Orbit', price: 8999, discountPrice: 6999, stock: 34, sku: 'WEA-SW-004', glyph: 'watch', featured: true, sold: 405, tags: ['smartwatch', 'fitness', 'gps'],
    description: 'AMOLED smartwatch with built-in GPS, heart-rate and SpO2 monitoring, sleep tracking and 100+ workout modes. Get calls and notifications on your wrist, with up to 7 days of battery life.' },
  { name: 'Pulse Fit Band 3', category: 'Wearables', brand: 'Orbit', price: 2499, discountPrice: 1799, stock: 90, sku: 'WEA-FB-005', glyph: 'band', featured: false, sold: 520, tags: ['fitness band', 'tracker', 'sleep'],
    description: 'A slim fitness band that tracks steps, heart rate, sleep and stress. Water resistant to 50 metres with a bright colour display and 14-day battery life.' },
  { name: 'Meridian Classic Analog Watch', category: 'Wearables', brand: 'Meridian', price: 4299, stock: 18, sku: 'WEA-AW-006', glyph: 'watch', featured: false, sold: 76, tags: ['watch', 'analog', 'leather'],
    description: 'A clean, minimal analog watch with a sapphire-coated glass face, stainless steel case and genuine leather strap. Japanese quartz movement for reliable timekeeping.' },
  // Fashion
  { name: 'Everyday Organic Cotton Tee', category: 'Fashion', brand: 'Thread & Co', price: 799, discountPrice: 599, stock: 150, sku: 'FAS-TS-007', glyph: 'tshirt', featured: false, sold: 640, tags: ['t-shirt', 'cotton', 'casual'],
    description: 'A soft 100% organic cotton crew-neck tee with a relaxed fit. Pre-shrunk, breathable and built to keep its shape wash after wash.' },
  { name: 'Harbor Denim Jacket', category: 'Fashion', brand: 'Thread & Co', price: 3299, discountPrice: 2599, stock: 22, sku: 'FAS-JK-008', glyph: 'jacket', featured: true, sold: 142, tags: ['jacket', 'denim', 'outerwear'],
    description: 'A classic mid-weight denim jacket with a slightly cropped cut, metal buttons and two chest pockets. Gets better with every wear.' },
  { name: 'Stride Canvas Sneakers', category: 'Fashion', brand: 'Stride', price: 2199, discountPrice: 1699, stock: 55, sku: 'FAS-SN-009', glyph: 'shoe', featured: false, sold: 388, tags: ['shoes', 'sneakers', 'canvas'],
    description: 'Lightweight canvas sneakers with a cushioned insole and durable rubber outsole. An easy everyday shoe that goes with almost everything.' },
  // Home & Kitchen
  { name: 'Terra Ceramic Mug Set (Set of 4)', category: 'Home & Kitchen', brand: 'Hearth', price: 1299, discountPrice: 999, stock: 70, sku: 'HOM-MG-010', glyph: 'mug', featured: false, sold: 215, tags: ['mug', 'ceramic', 'kitchen'],
    description: 'Four hand-glazed stoneware mugs in earthy tones. Each holds 320 ml and is microwave and dishwasher safe.' },
  { name: 'Glacier Insulated Steel Bottle 750ml', category: 'Home & Kitchen', brand: 'Hearth', price: 1199, stock: 120, sku: 'HOM-BT-011', glyph: 'bottle', featured: true, sold: 470, tags: ['bottle', 'insulated', 'steel'],
    description: 'Double-wall vacuum insulated bottle that keeps drinks cold for 24 hours or hot for 12. Leak-proof lid, BPA-free and fits most cup holders.' },
  { name: 'Halo LED Desk Lamp', category: 'Home & Kitchen', brand: 'Lumio', price: 2299, discountPrice: 1899, stock: 38, sku: 'HOM-LP-012', glyph: 'lamp', featured: false, sold: 160, tags: ['lamp', 'led', 'desk'],
    description: 'Flicker-free LED desk lamp with five brightness levels and three colour temperatures. Flexible arm, touch controls and a built-in USB charging port.' },
  // Sports & Fitness
  { name: 'Grip Pro Yoga Mat 6mm', category: 'Sports & Fitness', brand: 'FlexFit', price: 1499, discountPrice: 1099, stock: 80, sku: 'SPO-YM-013', glyph: 'mat', featured: false, sold: 330, tags: ['yoga', 'mat', 'fitness'],
    description: 'Non-slip 6 mm yoga mat with a dense, joint-friendly cushion and a textured surface that grips when you sweat. Comes with a carry strap.' },
  { name: 'Forge Adjustable Dumbbell (2-20kg)', category: 'Sports & Fitness', brand: 'FlexFit', price: 6499, discountPrice: 5499, stock: 14, sku: 'SPO-DB-014', glyph: 'dumbbell', featured: true, sold: 64, tags: ['dumbbell', 'strength', 'home gym'],
    description: 'One adjustable dumbbell that replaces a full rack. Change from 2 kg to 20 kg in seconds with a simple dial, and store it in the included tray.' },
  { name: 'Resistance Band Set (5 levels)', category: 'Sports & Fitness', brand: 'FlexFit', price: 899, stock: 0, sku: 'SPO-RB-015', glyph: 'band', featured: false, sold: 410, tags: ['bands', 'resistance', 'workout'],
    description: 'Five latex-free resistance bands from light to extra heavy, with door anchor, handles and a mesh carry bag. Currently restocking.' },
  // Beauty & Care
  { name: 'Glow Vitamin C Face Serum', category: 'Beauty & Care', brand: 'Dewdrop', price: 899, discountPrice: 699, stock: 95, sku: 'BEA-SR-016', glyph: 'serum', featured: true, sold: 560, tags: ['skincare', 'serum', 'vitamin c'],
    description: 'A lightweight 10% vitamin C serum with hyaluronic acid to brighten dull skin and even out tone. Fragrance-free and suitable for daily use. 30 ml.' },
  { name: 'Herbal Strength Shampoo 400ml', category: 'Beauty & Care', brand: 'Dewdrop', price: 449, stock: 140, sku: 'BEA-SH-017', glyph: 'bottle', featured: false, sold: 300, tags: ['hair', 'shampoo', 'herbal'],
    description: 'A gentle sulphate-free shampoo with amla, bhringraj and aloe vera that cleans without stripping. Leaves hair soft and manageable.' },
  { name: 'Barrier Repair Moisturiser 50g', category: 'Beauty & Care', brand: 'Dewdrop', price: 649, discountPrice: 549, stock: 75, sku: 'BEA-MO-018', glyph: 'tube', featured: false, sold: 245, tags: ['skincare', 'moisturiser', 'sensitive skin'],
    description: 'A rich but non-greasy moisturiser with ceramides and niacinamide that helps restore the skin barrier. Dermatologically tested.' },
  // Stationery
  { name: 'Linen Hardcover Notebook A5', category: 'Stationery', brand: 'Paperly', price: 499, discountPrice: 399, stock: 200, sku: 'STA-NB-019', glyph: 'notebook', featured: false, sold: 350, tags: ['notebook', 'journal', 'paper'],
    description: 'A5 hardcover notebook with 192 pages of 100 gsm dotted paper that resists ink bleed. Elastic closure, ribbon marker and an inner pocket.' },
  { name: 'Aster Fountain Pen', category: 'Stationery', brand: 'Paperly', price: 1799, discountPrice: 1399, stock: 30, sku: 'STA-FP-020', glyph: 'pen', featured: true, sold: 88, tags: ['pen', 'fountain pen', 'writing'],
    description: 'A balanced metal-barrel fountain pen with a stainless steel fine nib and smooth ink flow. Includes a converter and two ink cartridges.' },
  { name: 'Sketchbook Duo (Pack of 2)', category: 'Stationery', brand: 'Paperly', price: 699, stock: 60, sku: 'STA-SK-021', glyph: 'notebook', featured: false, sold: 130, tags: ['sketchbook', 'art', 'drawing'],
    description: 'Two spiral-bound sketchbooks with 120 gsm acid-free paper, ideal for pencil, ink and light watercolour. 80 sheets each.' },
  // Bags & Travel
  { name: 'Commuter Laptop Backpack 25L', category: 'Bags & Travel', brand: 'Roam', price: 2799, discountPrice: 2199, stock: 48, sku: 'BAG-BP-022', glyph: 'backpack', featured: true, sold: 295, tags: ['backpack', 'laptop', 'commute'],
    description: 'Water-resistant 25-litre backpack with a padded 15.6-inch laptop sleeve, hidden anti-theft pocket and breathable back panel. Includes a USB charging pass-through.' },
  { name: 'Voyager Weekend Duffel 40L', category: 'Bags & Travel', brand: 'Roam', price: 3199, stock: 20, sku: 'BAG-DF-023', glyph: 'duffel', featured: false, sold: 72, tags: ['duffel', 'travel', 'weekend'],
    description: 'A roomy 40-litre duffel with a separate shoe compartment, padded shoulder strap and reinforced base. Perfect for weekend trips and gym days.' },
  { name: 'Daypack Mini 12L', category: 'Bags & Travel', brand: 'Roam', price: 1399, discountPrice: 999, stock: 85, sku: 'BAG-DP-024', glyph: 'backpack', featured: false, sold: 190, tags: ['backpack', 'daypack', 'light'],
    description: 'A packable 12-litre daypack that folds into its own pocket. Light, tear-resistant and just right for short walks and errands.' },
];

const slugOf = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-');

const coupons = [
  { code: 'WELCOME10', description: '10% off your order (up to ₹500)', discountType: 'percent', discountValue: 10, minOrderAmount: 499, maxDiscountAmount: 500 },
  { code: 'FLAT200', description: '₹200 off orders above ₹1,999', discountType: 'fixed', discountValue: 200, minOrderAmount: 1999 },
  { code: 'FESTIVE15', description: '15% off orders above ₹3,000 (up to ₹1,200)', discountType: 'percent', discountValue: 15, minOrderAmount: 3000, maxDiscountAmount: 1200 },
];

const reviewTemplates = [
  [5, 'Worth every rupee', 'Really happy with this. Quality is better than I expected for the price and delivery was quick.'],
  [4, 'Very good', 'Solid build and works as described. Packaging could be a little better but the product itself is great.'],
  [5, 'Love it', 'Using it every day now. I would happily buy it again and have already recommended it to friends.'],
  [3, 'Decent', 'Does the job. A few small things could be improved, but overall fine for the price.'],
  [4, 'Good value', 'Good quality and looks exactly like the pictures. Would recommend.'],
];

module.exports = { categories, products, coupons, reviewTemplates, slugOf };
