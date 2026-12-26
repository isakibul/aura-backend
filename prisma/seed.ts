import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { CouponType, PrismaClient, Status } from "@prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

type SeedCategory = {
  name: string;
  slug: string;
  description: string;
};

type SeedProduct = {
  sku: string;
  slug: string;
  name: string;
  brand: string;
  categorySlug: string;
  description: string;
  imageUrl: string;
  images: string[];
  price: number;
  compareAtPrice?: number;
  status: Status;
  initialStock: number;
};

type SeedCoupon = {
  code: string;
  description: string;
  discountType: CouponType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount?: number;
  usageLimit?: number;
};

const ASSET_BASE_URL = (
  process.env.PUBLIC_URL || `http://localhost:${process.env.PORT || 8081}`
).replace(/\/$/, "");

const productAsset = (filename: string) =>
  `${ASSET_BASE_URL}/products/${filename}`;

const productImages = (slug: string, count = 1): string[] =>
  Array.from({ length: count }, (_, idx) =>
    productAsset(idx === 0 ? `${slug}.jpg` : `${slug}-${idx + 1}.jpg`),
  );

const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: "Input & Control",
    slug: "input-control",
    description: "Tactile mechanical keyboards and precision wireless pointing devices.",
  },
  {
    name: "Audio & Video",
    slug: "audio-video",
    description: "Studio-grade headphones, broadcast microphones, and 4K optics.",
  },
  {
    name: "Power & Connectivity",
    slug: "power-connectivity",
    description: "Thunderbolt docks, high-speed NVMe storage, and wireless charging.",
  },
  {
    name: "Desk Architecture",
    slug: "desk-architecture",
    description: "Task lighting, ergonomic aluminum risers, and acoustic desk surfaces.",
  },
];

const SEED_PRODUCTS: SeedProduct[] = [
  {
    sku: "AURA-001",
    slug: "mechanical-keyboard",
    name: "Mechanical Keyboard",
    brand: "Velocity Studio",
    categorySlug: "input-control",
    description:
      "75% CNC-milled anodized aluminum mechanical keyboard with hot-swappable tactile switches, warm backlit legends, coiled braided cable, and a knurled brass rotary knob.",
    imageUrl: "/products/mech-keyboard.jpg",
    images: productImages("mech-keyboard", 3),
    price: 189,
    compareAtPrice: 229,
    status: Status.PUBLISHED,
    initialStock: 24,
  },
  {
    sku: "AURA-002",
    slug: "ergonomic-wireless-mouse",
    name: "Ergonomic Wireless Mouse",
    brand: "Velocity Studio",
    categorySlug: "input-control",
    description:
      "Sculpted low-latency wireless mouse with a 26,000 DPI optical sensor, magnetic scroll wheel, matte soft-touch shell, and 70-hour USB-C rechargeable battery.",
    imageUrl: "/products/ergo-mouse.jpg",
    images: productImages("ergo-mouse", 3),
    price: 94,
    status: Status.PUBLISHED,
    initialStock: 38,
  },
  {
    sku: "AURA-003",
    slug: "studio-reference-headphones",
    name: "Studio Reference Headphones",
    brand: "Velocity Acoustics",
    categorySlug: "audio-video",
    description:
      "Closed-back over-ear headphones engineered with 45mm planar drivers, memory-foam lambskin earcups, active noise cancellation, and balanced analog/USB-C audio.",
    imageUrl: "/products/studio-headphones.jpg",
    images: productImages("studio-headphones", 3),
    price: 249,
    compareAtPrice: 299,
    status: Status.PUBLISHED,
    initialStock: 18,
  },
  {
    sku: "AURA-004",
    slug: "thunderbolt-4-dock",
    name: "Thunderbolt 4 Dock",
    brand: "Velocity Hardware",
    categorySlug: "power-connectivity",
    description:
      "12-in-1 aluminum desktop hub delivering 96W host charging, dual 4K@60Hz display output, 2.5Gb Ethernet, UHS-II SD card reader, and three 40Gbps Thunderbolt ports.",
    imageUrl: "/products/thunderbolt-dock.jpg",
    images: productImages("thunderbolt-dock", 3),
    price: 219,
    status: Status.PUBLISHED,
    initialStock: 15,
  },
  {
    sku: "AURA-005",
    slug: "architectural-desk-lamp",
    name: "Architectural Desk Lamp",
    brand: "Velocity Atelier",
    categorySlug: "desk-architecture",
    description:
      "Counterbalanced articulated LED task lamp with CRI 97+ glare-free optics, stepless dimming from 2700K to 5000K, and a weighted matte-black aluminum base.",
    imageUrl: "/products/desk-lamp.jpg",
    images: productImages("desk-lamp", 3),
    price: 119,
    compareAtPrice: 145,
    status: Status.PUBLISHED,
    initialStock: 22,
  },
  {
    sku: "AURA-006",
    slug: "merino-wool-desk-mat",
    name: "Merino Wool Desk Mat",
    brand: "Velocity Atelier",
    categorySlug: "desk-architecture",
    description:
      "Full-desk acoustic felt mat crafted from 100% Australian merino wool with stitched edges and a natural cork anti-slip backing. Measures 900 × 400 mm.",
    imageUrl: "/products/desk-mat.jpg",
    images: productImages("desk-mat", 3),
    price: 58,
    status: Status.PUBLISHED,
    initialStock: 45,
  },
  {
    sku: "AURA-007",
    slug: "aluminum-laptop-stand",
    name: "Aluminum Laptop Stand",
    brand: "Velocity Atelier",
    categorySlug: "desk-architecture",
    description:
      "Precision-machined solid aluminum riser elevating laptops to ergonomic eye level. Features open-air thermal ventilation, silicone grip pads, and cable pass-through.",
    imageUrl: "/products/laptop-stand.jpg",
    images: productImages("laptop-stand", 3),
    price: 79,
    status: Status.PUBLISHED,
    initialStock: 30,
  },
  {
    sku: "AURA-008",
    slug: "4k-studio-webcam",
    name: "4K Studio Webcam",
    brand: "Velocity Optics",
    categorySlug: "audio-video",
    description:
      "Compact 4K UHD camera with a large Sony STARVIS sensor, f/1.8 multi-element glass lens, dual beamforming mics, and an integrated magnetic privacy shutter.",
    imageUrl: "/products/webcam-4k.jpg",
    images: productImages("webcam-4k", 3),
    price: 149,
    status: Status.PUBLISHED,
    initialStock: 20,
  },
  {
    sku: "AURA-009",
    slug: "usb-c-condenser-microphone",
    name: "USB-C Condenser Microphone",
    brand: "Velocity Acoustics",
    categorySlug: "audio-video",
    description:
      "Broadcast-grade cardioid condenser mic with 24-bit/96kHz conversion, tactile brass gain dial, zero-latency headphone monitoring, and a weighted shock-mounted base.",
    imageUrl: "/products/usb-mic.jpg",
    images: productImages("usb-mic", 3),
    price: 159,
    status: Status.PUBLISHED,
    initialStock: 16,
  },
  {
    sku: "AURA-010",
    slug: "wireless-charging-pad",
    name: "Wireless Charging Pad",
    brand: "Velocity Hardware",
    categorySlug: "power-connectivity",
    description:
      "Ultra-slim Qi2-certified dual wireless charger wrapped in full-grain matte leather and anodized aluminum. Delivers up to 15W fast charging for phone and earbuds.",
    imageUrl: "/products/charging-pad.jpg",
    images: productImages("charging-pad", 3),
    price: 68,
    status: Status.PUBLISHED,
    initialStock: 40,
  },
  {
    sku: "AURA-011",
    slug: "nvme-portable-ssd-2tb",
    name: "NVMe Portable SSD 2TB",
    brand: "Velocity Hardware",
    categorySlug: "power-connectivity",
    description:
      "Pocket-sized USB 3.2 Gen 2x2 solid-state drive reaching read speeds up to 2,000 MB/s. Housed in a ribbed thermal-dissipating aluminum enclosure with IP65 rating.",
    imageUrl: "/products/portable-ssd.jpg",
    images: productImages("portable-ssd", 3),
    price: 179,
    compareAtPrice: 209,
    status: Status.PUBLISHED,
    initialStock: 28,
  },
  {
    sku: "AURA-012",
    slug: "monitor-light-bar",
    name: "Monitor Light Bar",
    brand: "Velocity Atelier",
    categorySlug: "desk-architecture",
    description:
      "Asymmetric optical LED bar that illuminates your desk with zero screen glare. Includes a wireless knurled brass rotary dial for effortless brightness and warmth control.",
    imageUrl: "/products/monitor-bar.jpg",
    images: productImages("monitor-bar", 3),
    price: 89,
    status: Status.PUBLISHED,
    initialStock: 25,
  },
];

const SEED_COUPONS: SeedCoupon[] = [
  {
    code: "WELCOME10",
    description: "10% off your order (up to $50)",
    discountType: CouponType.PERCENTAGE,
    discountValue: 10,
    minOrderAmount: 0,
    maxDiscount: 50,
  },
  {
    code: "VELO25",
    description: "$25 off orders of $150 or more",
    discountType: CouponType.FIXED,
    discountValue: 25,
    minOrderAmount: 150,
  },
  {
    code: "SAVE15",
    description: "15% off workspace bundles over $200",
    discountType: CouponType.PERCENTAGE,
    discountValue: 15,
    minOrderAmount: 200,
    maxDiscount: 75,
  },
];

async function main() {
  console.log(`Seeding ${SEED_CATEGORIES.length} categories...`);
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description },
      create: cat,
    });
    categoryMap.set(cat.slug, saved.id);
    console.log(`  ✓ Category: ${saved.name}`);
  }

  console.log(`Seeding ${SEED_PRODUCTS.length} Velocity products...`);
  for (const item of SEED_PRODUCTS) {
    const categoryId = categoryMap.get(item.categorySlug) ?? null;
    const product = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        slug: item.slug,
        name: item.name,
        brand: item.brand,
        categoryId,
        description: item.description,
        imageUrl: item.images[0] ?? item.imageUrl,
        images: item.images,
        price: item.price,
        compareAtPrice: item.compareAtPrice ?? null,
        status: item.status,
      },
      create: {
        sku: item.sku,
        slug: item.slug,
        name: item.name,
        brand: item.brand,
        categoryId,
        description: item.description,
        imageUrl: item.images[0] ?? item.imageUrl,
        images: item.images,
        price: item.price,
        compareAtPrice: item.compareAtPrice ?? null,
        status: item.status,
      },
    });

    const existingInventory = await prisma.inventory.findUnique({
      where: { sku: item.sku },
    });

    const inventory =
      existingInventory ??
      (await prisma.inventory.create({
        data: {
          productId: product.id,
          sku: item.sku,
          quantity: item.initialStock,
          histories: {
            create: {
              actionType: "In",
              quantityChanged: item.initialStock,
              lastQuantity: 0,
              newQuantity: item.initialStock,
            },
          },
        },
      }));

    if (product.inventoryId !== inventory.id) {
      await prisma.product.update({
        where: { id: product.id },
        data: { inventoryId: inventory.id },
      });
    }

    console.log(
      `  ✓ ${product.sku} — ${product.name} ($${item.price.toFixed(2)}, stock: ${inventory.quantity})`,
    );
  }

  console.log(`Seeding ${SEED_COUPONS.length} coupons...`);
  for (const coupon of SEED_COUPONS) {
    await prisma.coupon.upsert({
      where: { code: coupon.code },
      update: {
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount ?? null,
      },
      create: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        minOrderAmount: coupon.minOrderAmount,
        maxDiscount: coupon.maxDiscount ?? null,
      },
    });
    console.log(`  ✓ Coupon: ${coupon.code}`);
  }

  console.log("Seed complete!");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
