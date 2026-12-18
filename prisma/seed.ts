import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Status } from "@prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

type SeedProduct = {
  sku: string;
  name: string;
  description: string;
  imageUrl: string;
  images: string[];
  price: number;
  status: Status;
  initialStock: number;
};

const productImages = (slug: string, count = 1): string[] =>
  Array.from({ length: count }, (_, idx) =>
    idx === 0 ? `/products/${slug}.jpg` : `/products/${slug}-${idx + 1}.jpg`,
  );

const SEED_PRODUCTS: SeedProduct[] = [
  {
    sku: "AURA-001",
    name: "Mechanical Keyboard",
    description:
      "75% CNC-milled anodized aluminum mechanical keyboard with hot-swappable tactile switches, warm backlit legends, coiled braided cable, and a knurled brass rotary knob.",
    imageUrl: "/products/mech-keyboard.jpg",
    images: productImages("mech-keyboard", 2),
    price: 189,
    status: Status.PUBLISHED,
    initialStock: 24,
  },
  {
    sku: "AURA-002",
    name: "Ergonomic Wireless Mouse",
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
    name: "Studio Reference Headphones",
    description:
      "Closed-back over-ear headphones engineered with 45mm planar drivers, memory-foam lambskin earcups, active noise cancellation, and balanced analog/USB-C audio.",
    imageUrl: "/products/studio-headphones.jpg",
    images: productImages("studio-headphones", 2),
    price: 249,
    status: Status.PUBLISHED,
    initialStock: 18,
  },
  {
    sku: "AURA-004",
    name: "Thunderbolt 4 Dock",
    description:
      "12-in-1 aluminum desktop hub delivering 96W host charging, dual 4K@60Hz display output, 2.5Gb Ethernet, UHS-II SD card reader, and three 40Gbps Thunderbolt ports.",
    imageUrl: "/products/thunderbolt-dock.jpg",
    images: productImages("thunderbolt-dock", 2),
    price: 219,
    status: Status.PUBLISHED,
    initialStock: 15,
  },
  {
    sku: "AURA-005",
    name: "Architectural Desk Lamp",
    description:
      "Counterbalanced articulated LED task lamp with CRI 97+ glare-free optics, stepless dimming from 2700K to 5000K, and a weighted matte-black aluminum base.",
    imageUrl: "/products/desk-lamp.jpg",
    images: productImages("desk-lamp", 2),
    price: 119,
    status: Status.PUBLISHED,
    initialStock: 22,
  },
  {
    sku: "AURA-006",
    name: "Merino Wool Desk Mat",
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
    name: "Aluminum Laptop Stand",
    description:
      "Precision-machined solid aluminum riser elevating laptops to ergonomic eye level. Features open-air thermal ventilation, silicone grip pads, and cable pass-through.",
    imageUrl: "/products/laptop-stand.jpg",
    images: productImages("laptop-stand", 1),
    price: 79,
    status: Status.PUBLISHED,
    initialStock: 30,
  },
  {
    sku: "AURA-008",
    name: "4K Studio Webcam",
    description:
      "Compact 4K UHD camera with a large Sony STARVIS sensor, f/1.8 multi-element glass lens, dual beamforming mics, and an integrated magnetic privacy shutter.",
    imageUrl: "/products/webcam-4k.jpg",
    images: productImages("webcam-4k", 1),
    price: 149,
    status: Status.PUBLISHED,
    initialStock: 20,
  },
  {
    sku: "AURA-009",
    name: "USB-C Condenser Microphone",
    description:
      "Broadcast-grade cardioid condenser mic with 24-bit/96kHz conversion, tactile brass gain dial, zero-latency headphone monitoring, and a weighted shock-mounted base.",
    imageUrl: "/products/usb-mic.jpg",
    images: productImages("usb-mic", 1),
    price: 159,
    status: Status.PUBLISHED,
    initialStock: 16,
  },
  {
    sku: "AURA-010",
    name: "Wireless Charging Pad",
    description:
      "Ultra-slim Qi2-certified dual wireless charger wrapped in full-grain matte leather and anodized aluminum. Delivers up to 15W fast charging for phone and earbuds.",
    imageUrl: "/products/charging-pad.jpg",
    images: productImages("charging-pad", 2),
    price: 68,
    status: Status.PUBLISHED,
    initialStock: 40,
  },
  {
    sku: "AURA-011",
    name: "NVMe Portable SSD 2TB",
    description:
      "Pocket-sized USB 3.2 Gen 2x2 solid-state drive reaching read speeds up to 2,000 MB/s. Housed in a ribbed thermal-dissipating aluminum enclosure with IP65 rating.",
    imageUrl: "/products/portable-ssd.jpg",
    images: productImages("portable-ssd", 2),
    price: 179,
    status: Status.PUBLISHED,
    initialStock: 28,
  },
  {
    sku: "AURA-012",
    name: "Monitor Light Bar",
    description:
      "Asymmetric optical LED bar that illuminates your desk with zero screen glare. Includes a wireless knurled brass rotary dial for effortless brightness and warmth control.",
    imageUrl: "/products/monitor-bar.jpg",
    images: productImages("monitor-bar", 1),
    price: 89,
    status: Status.PUBLISHED,
    initialStock: 25,
  },
];

async function main() {
  console.log(`Seeding ${SEED_PRODUCTS.length} Aura Shop products...`);

  for (const item of SEED_PRODUCTS) {
    const product = await prisma.product.upsert({
      where: { sku: item.sku },
      update: {
        name: item.name,
        description: item.description,
        imageUrl: item.imageUrl,
        images: item.images,
        price: item.price,
        status: item.status,
      },
      create: {
        sku: item.sku,
        name: item.name,
        description: item.description,
        imageUrl: item.imageUrl,
        images: item.images,
        price: item.price,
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
