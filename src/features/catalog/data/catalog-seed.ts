import { productSchema, type Product } from "@/features/catalog/domain/product";

const seedProducts = [
  {
    id: "velocity-trail-01",
    slug: "velocity-trail-01",
    name: { es: "Velocity Trail 01", en: "Velocity Trail 01" },
    description: {
      es: "Zapatilla ligera de respuesta rápida para asfalto, sendero y trayectos híbridos.",
      en: "Lightweight, fast-response footwear for road, trail, and hybrid routes.",
    },
    category: "running",
    priceMinor: 699_900,
    memberPriceMinor: 629_910,
    currency: "COP",
    premiumOnly: false,
    media: [
      { src: "/products/velocity-trail.webp", alt: "Velocity Trail 01 shoe" },
    ],
    variants: [
      { id: "vt01-40-citron", size: "40", color: "citron", stock: 7 },
      { id: "vt01-41-citron", size: "41", color: "citron", stock: 11 },
      { id: "vt01-42-citron", size: "42", color: "citron", stock: 4 },
      { id: "vt01-43-citron", size: "43", color: "citron", stock: 0 },
    ],
  },
  {
    id: "apex-training-shell",
    slug: "apex-training-shell",
    name: { es: "Apex Training Shell", en: "Apex Training Shell" },
    description: {
      es: "Capa técnica impermeable con ventilación estratégica y volumen sin peso.",
      en: "Technical waterproof shell with strategic ventilation and weightless volume.",
    },
    category: "training",
    priceMinor: 489_900,
    memberPriceMinor: 440_910,
    currency: "COP",
    premiumOnly: false,
    media: [
      { src: "/products/apex-shell.webp", alt: "Apex Training Shell jacket" },
    ],
    variants: [
      { id: "ats-s-ink", size: "S", color: "ink", stock: 5 },
      { id: "ats-m-ink", size: "M", color: "ink", stock: 9 },
      { id: "ats-l-ink", size: "L", color: "ink", stock: 6 },
    ],
  },
  {
    id: "peloton-pro-jersey",
    slug: "peloton-pro-jersey",
    name: { es: "Peloton Pro Jersey", en: "Peloton Pro Jersey" },
    description: {
      es: "Jersey de ciclismo de ajuste profesional con tejido de secado acelerado.",
      en: "Race-fit cycling jersey with rapid-dry fabric and structured pockets.",
    },
    category: "cycling",
    priceMinor: 329_900,
    memberPriceMinor: 296_910,
    currency: "COP",
    premiumOnly: false,
    media: [
      {
        src: "/products/peloton-jersey.webp",
        alt: "Peloton Pro cycling jersey",
      },
    ],
    variants: [
      { id: "ppj-s-blue", size: "S", color: "blue", stock: 3 },
      { id: "ppj-m-blue", size: "M", color: "blue", stock: 8 },
      { id: "ppj-l-blue", size: "L", color: "blue", stock: 7 },
    ],
  },
  {
    id: "field-control-boot",
    slug: "field-control-boot",
    name: { es: "Field Control FG", en: "Field Control FG" },
    description: {
      es: "Guayo de precisión para superficies firmes, con control texturizado.",
      en: "Firm-ground football boot with textured precision control.",
    },
    category: "football",
    priceMinor: 579_900,
    memberPriceMinor: 521_910,
    currency: "COP",
    premiumOnly: false,
    media: [
      {
        src: "/products/field-control.webp",
        alt: "Field Control football boot",
      },
    ],
    variants: [
      { id: "fc-40-coral", size: "40", color: "coral", stock: 5 },
      { id: "fc-41-coral", size: "41", color: "coral", stock: 6 },
      { id: "fc-42-coral", size: "42", color: "coral", stock: 2 },
    ],
  },
  {
    id: "summit-carbon-poles",
    slug: "summit-carbon-poles",
    name: { es: "Summit Carbon Poles", en: "Summit Carbon Poles" },
    description: {
      es: "Bastones ultraligeros de carbono para ascenso técnico y recorridos largos.",
      en: "Ultralight carbon poles for technical ascents and long-distance routes.",
    },
    category: "outdoor",
    priceMinor: 749_900,
    memberPriceMinor: 674_910,
    currency: "COP",
    premiumOnly: true,
    media: [{ src: "/products/summit-poles.webp", alt: "Summit carbon poles" }],
    variants: [
      { id: "scp-115-ice", size: "115 cm", color: "ice", stock: 4 },
      { id: "scp-125-ice", size: "125 cm", color: "ice", stock: 4 },
    ],
  },
  {
    id: "reset-compression-kit",
    slug: "reset-compression-kit",
    name: { es: "Reset Compression Kit", en: "Reset Compression Kit" },
    description: {
      es: "Kit de recuperación con compresión graduada y capa térmica intercambiable.",
      en: "Recovery kit with graduated compression and interchangeable thermal layers.",
    },
    category: "recovery",
    priceMinor: 289_900,
    memberPriceMinor: 260_910,
    currency: "COP",
    premiumOnly: true,
    media: [
      {
        src: "/products/reset-kit.webp",
        alt: "Reset compression recovery kit",
      },
    ],
    variants: [
      { id: "rck-m-black", size: "M", color: "black", stock: 12 },
      { id: "rck-l-black", size: "L", color: "black", stock: 8 },
    ],
  },
  {
    id: "altura-jersey",
    slug: "altura-jersey",
    name: { es: "Altura Jersey", en: "Altura Jersey" },
    description: {
      es: "Camiseta de ciclismo con paneles de malla, puños de alta visibilidad y estampado topográfico.",
      en: "Cycling jersey with mesh panels, high-visibility cuffs and a contour print.",
    },
    category: "cycling",
    priceMinor: 399_900,
    memberPriceMinor: 359_910,
    currency: "COP",
    premiumOnly: true,
    media: [{ src: "/products/altura.webp", alt: "Altura Jersey · Vitrina+" }],
    variants: [
      { id: "alt-s", size: "S", color: "graphite", stock: 4 },
      { id: "alt-m", size: "M", color: "graphite", stock: 6 },
      { id: "alt-l", size: "L", color: "graphite", stock: 5 },
    ],
  },
] satisfies Product[];

export const catalogSeed = productSchema.array().min(1).parse(seedProducts);
