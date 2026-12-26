"use client";

import Image from "next/image";
import { Allura } from "next/font/google";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  ShoppingBag,
  Instagram,
  Facebook,
  Music2,
  MessageCircle,
  X,
  Plus,
  Minus,
  ArrowRight,
  Package,
  Gift,
  Trash2,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  price: number;
  category: "parcel" | "hampers";
  image_url: string;
  description?: string | null;
};

type CartLine = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string;
};

type BoardItem = {
  instanceId: string;
  product: Product;
  x: number;
  y: number;
};

const allura = Allura({ subsets: ["latin"], weight: "400" });

const WHATSAPP_NUMBER = "6285924810138";

const SOCIAL_LINKS = {
  instagram:
    "https://www.instagram.com/kanyadanaa?knvt=N2JwZHMxeGVmODl5&utm_source=qr",
  facebook: "https://www.facebook.com/share/1Etr7f5Nja/?mibextid=wwXIfr",
  tiktok: "https://www.tiktok.com/@kanyadanaa?_r=1&_t=ZS-9CQsehgSSgP",
};

const fadeUp = {
  hidden: { opacity: 0, y: 35 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.75,
      ease: "easeOut" as const,
    },
  },
};

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.13,
      delayChildren: 0.1,
    },
  },
};

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [boardItems, setBoardItems] = useState<BoardItem[]>([]);
  const [quantityDrafts, setQuantityDrafts] = useState<Record<string, string>>(
    {},
  );
  const [drawer, setDrawer] = useState(false);
  const [invoice, setInvoice] = useState(false);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState("semua");

  const boardRef = useRef<HTMLDivElement>(null);
  const productScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadProducts() {
      setLoading(true);

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Gagal mengambil produk:", error.message);
      } else if (data) {
        setProducts(data as Product[]);
      }

      setLoading(false);
    }

    loadProducts();
  }, []);

  const visible = useMemo(() => {
    if (active === "semua") return products;

    return products.filter((product) => product.category === active);
  }, [products, active]);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const quantity = cart.reduce((sum, item) => sum + item.quantity, 0);

  function scrollProducts(direction: "left" | "right") {
    if (!productScrollRef.current) return;

    const scrollAmount = productScrollRef.current.clientWidth * 0.8;

    productScrollRef.current.scrollBy({
      left: direction === "right" ? scrollAmount : -scrollAmount,
      behavior: "smooth",
    });
  }

  function add(product: Product) {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }

      return [
        ...current,
        {
          id: product.id,
          name: product.name,
          price: Number(product.price),
          quantity: 1,
          image_url: product.image_url,
        },
      ];
    });

    setBoardItems((current) => {
      // Tempatkan produk pada slot grid agar tidak bertumpuk.
      // Grid 4 kolom x 4 baris berada di area dalam papan.
      const slots = [
        { x: 17, y: 25 },
        { x: 39, y: 25 },
        { x: 61, y: 25 },
        { x: 83, y: 25 },
        { x: 17, y: 42 },
        { x: 39, y: 42 },
        { x: 61, y: 42 },
        { x: 83, y: 42 },
        { x: 17, y: 58 },
        { x: 39, y: 58 },
        { x: 61, y: 58 },
        { x: 83, y: 58 },
        { x: 17, y: 75 },
        { x: 39, y: 75 },
        { x: 61, y: 75 },
        { x: 83, y: 75 },
      ];

      const freeSlot = slots.find(
        (slot) =>
          !current.some(
            (item) =>
              Math.abs(item.x - slot.x) < 9 && Math.abs(item.y - slot.y) < 8,
          ),
      );

      // Jika seluruh slot terisi, tempatkan pada slot berikutnya;
      // pesanan tetap masuk ke keranjang seperti biasa.
      const position = freeSlot ?? slots[current.length % slots.length];

      return [
        ...current,
        {
          instanceId: `${product.id}-${Date.now()}-${current.length}`,
          product,
          ...position,
        },
      ];
    });
  }

  function update(id: string, amount: number) {
    const item = cart.find((entry) => entry.id === id);
    if (!item) return;

    const nextQuantity = item.quantity + amount;

    if (nextQuantity <= 0) {
      removeCartItem(id);
      return;
    }

    setCart((current) =>
      current.map((entry) =>
        entry.id === id ? { ...entry, quantity: nextQuantity } : entry,
      ),
    );

    setQuantityDrafts((current) => ({
      ...current,
      [id]: String(nextQuantity),
    }));
  }

  function changeQuantity(id: string, value: string) {
    setQuantityDrafts((current) => ({
      ...current,
      [id]: value,
    }));
  }

  function saveQuantity(id: string) {
    const draft = quantityDrafts[id];

    if (draft === undefined) return;

    const parsed = Number.parseInt(draft, 10);

    if (!Number.isFinite(parsed) || parsed < 1) {
      const existing = cart.find((item) => item.id === id);

      if (existing) {
        setQuantityDrafts((current) => ({
          ...current,
          [id]: String(existing.quantity),
        }));
      }

      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.id === id ? { ...item, quantity: parsed } : item,
      ),
    );

    setQuantityDrafts((current) => ({
      ...current,
      [id]: String(parsed),
    }));
  }

  function removeCartItem(id: string) {
    setCart((current) => current.filter((item) => item.id !== id));

    setBoardItems((current) =>
      current.filter((item) => item.product.id !== id),
    );

    setQuantityDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  function removeFromBoard(instanceId: string) {
    const removedItem = boardItems.find(
      (item) => item.instanceId === instanceId,
    );
    if (!removedItem) return;

    setBoardItems((current) =>
      current.filter((item) => item.instanceId !== instanceId),
    );

    setCart((current) =>
      current
        .map((item) =>
          item.id === removedItem.product.id
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );

    setQuantityDrafts((current) => {
      const next = { ...current };
      const cartItem = cart.find((item) => item.id === removedItem.product.id);
      if (cartItem && cartItem.quantity > 1) {
        next[removedItem.product.id] = String(cartItem.quantity - 1);
      } else {
        delete next[removedItem.product.id];
      }
      return next;
    });
  }

  function moveBoardItem(
    instanceId: string,
    event: React.PointerEvent<HTMLDivElement>,
  ) {
    const board = boardRef.current;
    if (!board) return;

    const rect = board.getBoundingClientRect();

    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;

    // Batasi titik tengah produk ke area kayu di dalam bingkai papan.
    // Nilai batas memberi ruang untuk gambar dan tombol hapus.
    const isMobile = window.matchMedia("(max-width: 639px)").matches;
    // Setengah ukuran item agar seluruh gambar tetap berada di dalam papan.
    const halfItemWidth = ((isMobile ? 30 : 36) / rect.width) * 100;
    const halfItemHeight = ((isMobile ? 30 : 36) / rect.height) * 100;

    const minX = Math.max(10, 8 + halfItemWidth);
    const maxX = Math.min(90, 92 - halfItemWidth);
    const minY = Math.max(20, 8 + halfItemHeight);
    const maxY = Math.min(80, 92 - halfItemHeight);

    setBoardItems((current) =>
      current.map((item) =>
        item.instanceId === instanceId
          ? {
              ...item,
              x: Math.max(minX, Math.min(maxX, x)),
              y: Math.max(minY, Math.min(maxY, y)),
            }
          : item,
      ),
    );
  }

  // FUNGSI WHATSAPP - DIPERBAIKI
  function sendWA() {
    if (cart.length === 0) return;

    const lines = cart
      .map(
        (item, index) =>
          `${index + 1}. ${item.name}\n   ${item.quantity} x ${money(
            item.price,
          )} = ${money(item.price * item.quantity)}`,
      )
      .join("\n\n");

    const message =
      `Halo KANYADANA, saya ingin melakukan pemesanan.\n\n` +
      `*RINCIAN PESANAN*\n${lines}\n\n` +
      `*Total: ${money(total)}*\n\n` +
      `Mohon informasi ketersediaan produk dan proses selanjutnya. Terima kasih.`;

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
      message,
    )}`;

    // Kosongkan keranjang terlebih dahulu agar perubahan langsung diterapkan,
    // termasuk ketika WhatsApp dibuka melalui aplikasi di HP.
    flushSync(() => {
      setCart([]);
      setBoardItems([]);
      setQuantityDrafts({});
      setDrawer(false);
      setInvoice(false);
    });

    // Buka WhatsApp setelah keranjang dikosongkan.
    // Pelanggan tetap perlu mengirim pesan secara manual.
    window.open(whatsappUrl, "_blank");
  }

  return (
    <main className="min-h-screen overflow-hidden bg-cream text-chocolate">
      {/* NAVBAR */}
      <motion.header
        initial={{ opacity: 0, y: -25 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="fixed top-0 z-40 w-full border-b border-chocolate/10 bg-ivory/90 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2 sm:px-5 sm:py-2.5 md:px-10 md:py-2.5">
          <motion.a
            href="#home"
            whileHover={{ scale: 1.04 }}
            className="whitespace-nowrap font-serif text-2xl sm:text-3xl"
          >
            Kanyadana
          </motion.a>

          <nav className="hidden items-center gap-9 text-sm md:flex">
            {[
              { label: "Beranda", href: "#home" },
              { label: "Katalog", href: "#catalog" },
              { label: "Kontak", href: "#contact" },
            ].map((item, index) => (
              <motion.a
                key={item.href}
                href={item.href}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.2 + index * 0.1,
                  duration: 0.5,
                }}
                whileHover={{ y: -2 }}
                className="transition-colors hover:text-gold"
              >
                {item.label}
              </motion.a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <motion.button
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                setDrawer(true);
                setInvoice(false);
              }}
              className="relative rounded-full border border-chocolate/20 p-2 transition hover:bg-beige sm:p-2.5"
              aria-label="Buka keranjang"
            >
              <ShoppingBag size={18} />

              <AnimatePresence>
                {quantity > 0 && (
                  <motion.span
                    key={quantity}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 500,
                      damping: 20,
                    }}
                    className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs text-white"
                  >
                    {quantity}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>

            <motion.div
              whileHover={{ rotate: 5, scale: 1.08 }}
              transition={{ duration: 0.3 }}
            >
              <Image
                src="/images/logo-kanyadana.webp"
                alt="Logo KANYADANA"
                width={36}
                height={36}
                className="h-8 w-8 object-contain sm:h-9 sm:w-9"
              />
            </motion.div>
          </div>
        </div>
      </motion.header>

      {/* HERO */}
      <section
        id="home"
        className="relative isolate flex min-h-[100svh] items-center overflow-hidden px-5 pb-20 pt-24 sm:px-6 sm:pb-24 md:px-12 md:pb-28 md:pt-24"
      >
        {/* Full-height hero background image, blended softly into the page */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 z-0 md:inset-y-0 md:left-[32%] md:right-0"
        >
          <Image
            src="/images/kanyadana.png"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[58%_center] brightness-[0.62] contrast-[1.12] saturate-[0.9] opacity-[0.42] [mask-image:linear-gradient(to_bottom,transparent_0%,black_10%,black_76%,transparent_100%)] md:object-center md:opacity-100 md:[mask-image:linear-gradient(to_right,transparent_0%,rgba(0,0,0,0.12)_8%,black_38%,black_100%)]"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-cream/75 via-cream/35 to-cream/95 md:bg-gradient-to-r md:from-cream md:via-cream/45 md:to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-b from-transparent via-cream/65 to-cream md:h-44" />
        </motion.div>

        {/* Decorative brand flourishes */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -left-5 top-[17%] z-0 h-24 w-24 opacity-[0.16] sm:left-[2%] sm:h-32 sm:w-32"
          animate={{ rotate: [0, 18, 0], y: [0, -12, 0] }}
          transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/spiral.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute right-[2%] top-[12%] z-0 h-16 w-16 opacity-[0.13] sm:right-[8%] sm:h-24 sm:w-24"
          animate={{ rotate: [0, -14, 0], y: [0, 14, 0] }}
          transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8%] right-[5%] z-0 h-20 w-20 opacity-[0.12] sm:bottom-[12%] sm:right-[18%] sm:h-28 sm:w-28"
          animate={{ rotate: [0, 12, 0], x: [0, 8, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/spiral.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[18%] left-[38%] z-0 h-12 w-12 opacity-[0.12] sm:left-[45%] sm:h-16 sm:w-16"
          animate={{ rotate: [0, -20, 0], y: [0, -9, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-[8%] bottom-[12%] z-[1] h-10 w-10 opacity-[0.13] sm:h-14 sm:w-14 md:left-[43%] md:bottom-[14%]"
          animate={{ rotate: [0, 25, 0], scale: [1, 1.08, 1] }}
          transition={{ duration: 17, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute right-[7%] top-[42%] z-[1] h-14 w-14 opacity-[0.12] sm:h-20 sm:w-20 md:right-[4%] md:top-[28%]"
          animate={{ rotate: [0, -22, 0], y: [0, 12, 0] }}
          transition={{ duration: 19, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/spiral.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute right-[22%] bottom-[7%] z-[1] h-9 w-9 opacity-[0.11] sm:h-12 sm:w-12"
          animate={{ rotate: [0, 18, 0], x: [0, -7, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -15, 0], rotate: [0, 5, 0] }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="pointer-events-none absolute right-[8%] top-[15%] h-20 w-20 rounded-full border border-gold/20 sm:h-28 sm:w-28"
        />

        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 12, 0], x: [0, 8, 0] }}
          transition={{
            duration: 9,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="pointer-events-none absolute bottom-[10%] left-[5%] h-16 w-16 rounded-full bg-beige/50 blur-2xl"
        />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-9 md:grid-cols-[1.05fr_0.95fr] md:gap-8 lg:gap-12">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="visible"
            className="relative z-10 text-center md:text-left"
          >
            <motion.p
              variants={fadeUp}
              className="mb-4 text-[9px] tracking-[0.28em] text-gold sm:text-[10px] md:text-xs"
            >
              A LITTLE GIFT, A LOT OF LOVE
            </motion.p>

            <motion.h1
              variants={fadeUp}
              className="mx-auto max-w-2xl font-serif text-[2.35rem] font-semibold leading-[1.12] tracking-tight text-[#38251b] [text-shadow:0_1px_10px_rgba(255,250,242,0.55)] sm:text-5xl md:mx-0 md:text-[3.5rem] lg:text-[4.25rem]"
            >
              Temukan Bingkisan Penuh Arti bersama
              <motion.span
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.7 }}
                className={`${allura.className} mt-2 block text-6xl font-normal text-[#a66b27] [text-shadow:0_2px_12px_rgba(255,248,235,0.8)] sm:text-7xl lg:text-[5.5rem]`}
              >
                Kanyadana.
              </motion.span>
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="mx-auto mt-6 max-w-xl text-[13px] font-medium leading-8 text-[#493326] [text-shadow:0_1px_8px_rgba(255,250,242,0.7)] sm:text-base md:mx-0 md:text-[15px] lg:text-base"
            >
              Temukan pilihan Salin Sok dan hampers istimewa untuk menghadirkan
              kebahagiaan dalam setiap momen. Dirangkai dengan penuh perhatian
              untuk orang-orang yang berarti.
            </motion.p>

            <motion.div
              variants={fadeUp}
              className="mt-8 flex flex-wrap justify-center gap-3 md:justify-start"
            >
              <motion.a
                href="#catalog"
                whileHover={{ scale: 1.04, y: -3 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex items-center gap-3 bg-chocolate px-5 py-3 text-[10px] tracking-[0.16em] text-white transition hover:bg-gold sm:px-6"
              >
                LIHAT KATALOG
                <ArrowRight size={14} />
              </motion.a>

              <motion.a
                href="#contact"
                whileHover={{ scale: 1.04, y: -3 }}
                whileTap={{ scale: 0.96 }}
                className="border border-chocolate/30 px-5 py-3 text-[10px] tracking-[0.16em] transition hover:bg-beige sm:px-6"
              >
                HUBUNGI KAMI
              </motion.a>
            </motion.div>
          </motion.div>

          {/* Small caption over the full-height background image */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="relative z-10 hidden self-end pb-5 text-right md:block"
          >
            <p className="font-serif text-xs italic tracking-[0.18em] text-chocolate/70 lg:text-sm">
              Thoughtfully Made, Lovingly Given.
            </p>
          </motion.div>
        </div>
      </section>

      {/* CATALOG */}
      <section
        id="catalog"
        className="relative z-[2] isolate scroll-mt-20 overflow-hidden px-4 py-16 sm:px-5 sm:py-20 md:px-12"
      >
        {/* Decorative flourishes continue through the catalog section */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -left-5 top-[14%] z-0 h-24 w-24 opacity-[0.19] sm:h-32 sm:w-32"
          animate={{ rotate: [0, 22, 0], y: [0, -12, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/spiral.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute right-[3%] top-[30%] z-0 h-20 w-20 opacity-[0.2] sm:h-28 sm:w-28"
          animate={{ rotate: [0, -18, 0], x: [0, 8, 0] }}
          transition={{ duration: 13, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[12%] left-[5%] z-0 h-16 w-16 opacity-[0.16] sm:h-24 sm:w-24"
          animate={{ rotate: [0, -15, 0], y: [0, 10, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8%] right-[12%] z-0 h-20 w-20 opacity-[0.17] sm:h-28 sm:w-28"
          animate={{ rotate: [0, 20, 0], y: [0, -9, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/spiral.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          className="relative z-10 mx-auto max-w-6xl"
        >
          <motion.div variants={fadeUp} className="mb-8 text-center sm:mb-10">
            <p className="mb-3 text-[10px] tracking-[0.3em] text-gold sm:text-xs sm:tracking-[0.35em]">
              OUR COLLECTION
            </p>

            <h2 className="font-serif text-3xl sm:text-4xl md:text-5xl">
              Pilihan Istimewa
            </h2>
          </motion.div>

          {/* FILTER */}
          <motion.div
            variants={fadeUp}
            className="mb-7 flex flex-wrap justify-center gap-2 sm:mb-8 sm:gap-3"
          >
            {[
              { id: "semua", label: "Semua Produk" },
              { id: "parcel", label: "Salin Sok" },
              { id: "hampers", label: "Hampers" },
            ].map((item) => (
              <motion.button
                key={item.id}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setActive(item.id)}
                className={`border px-4 py-2.5 text-[10px] tracking-widest transition sm:px-6 sm:text-[11px] ${
                  active === item.id
                    ? "border-chocolate bg-chocolate text-white"
                    : "border-chocolate/20 hover:bg-beige"
                }`}
              >
                {item.label}
              </motion.button>
            ))}
          </motion.div>

          {/* PRODUCT LIST - ARROW CAROUSEL */}
          {loading ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-20 text-center text-sm text-brown/60"
            >
              Memuat produk...
            </motion.div>
          ) : visible.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="py-20 text-center text-sm text-brown/60"
            >
              Belum ada produk yang tersedia.
            </motion.div>
          ) : (
            <div className="relative">
              {/* LEFT ARROW */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => scrollProducts("left")}
                aria-label="Produk sebelumnya"
                className="absolute left-0 top-[34%] z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-chocolate/15 bg-ivory/95 text-chocolate shadow-md backdrop-blur-sm transition hover:bg-chocolate hover:text-white sm:-left-1 sm:h-9 sm:w-9 md:-left-3 md:h-11 md:w-11"
              >
                <ChevronLeft size={20} />
              </motion.button>

              {/* RIGHT ARROW */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => scrollProducts("right")}
                aria-label="Produk berikutnya"
                className="absolute right-0 top-[34%] z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-chocolate/15 bg-ivory/95 text-chocolate shadow-md backdrop-blur-sm transition hover:bg-chocolate hover:text-white sm:-right-1 sm:h-9 sm:w-9 md:-right-3 md:h-11 md:w-11"
              >
                <ChevronRight size={20} />
              </motion.button>

              {/* SCROLL CONTAINER */}
              <div
                ref={productScrollRef}
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto overflow-y-hidden px-10 pb-5 sm:gap-5 sm:px-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{
                  scrollBehavior: "smooth",
                  msOverflowStyle: "none",
                }}
              >
                <AnimatePresence mode="popLayout">
                  {visible.map((product, index) => (
                    <motion.article
                      layout
                      key={product.id}
                      initial={{
                        opacity: 0,
                        x: 25,
                        scale: 0.96,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                        scale: 1,
                      }}
                      exit={{
                        opacity: 0,
                        x: 15,
                        scale: 0.94,
                      }}
                      transition={{
                        duration: 0.4,
                        delay: index * 0.05,
                        ease: "easeOut",
                      }}
                      whileHover={{
                        y: -5,
                        transition: { duration: 0.25 },
                      }}
                      className="group w-[155px] shrink-0 snap-start overflow-hidden border border-chocolate/10 bg-transparent shadow-sm transition-shadow duration-500 hover:shadow-lg sm:w-[200px] md:w-[220px]"
                    >
                      {/* PRODUCT IMAGE */}
                      <div className="relative aspect-[4/3] overflow-hidden bg-transparent">
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="270px"
                          className="object-contain p-2 transition-transform duration-700 group-hover:scale-105"
                        />

                        <motion.span
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.2 }}
                          className="absolute left-2 top-2 bg-ivory/90 px-2 py-1.5 text-[8px] uppercase tracking-widest backdrop-blur-sm sm:left-3 sm:top-3 sm:px-2.5 sm:text-[9px]"
                        >
                          {product.category === "parcel"
                            ? "Salin Sok"
                            : "Hampers"}
                        </motion.span>
                      </div>

                      {/* PRODUCT DETAILS */}
                      <div className="px-3 pb-3 pt-2 sm:px-4 sm:pb-4">
                        <h3 className="line-clamp-1 font-serif text-base sm:text-lg">
                          {product.name}
                        </h3>

                        <p className="mt-1.5 text-xs text-gold sm:text-sm">
                          {money(Number(product.price))}
                        </p>

                        {product.description?.trim() && (
                          <p className="mt-2 line-clamp-3 min-h-[60px] text-[11px] leading-5 text-brown/65 sm:text-xs">
                            {product.description}
                          </p>
                        )}

                        <motion.button
                          whileHover={{ scale: 1.025 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => add(product)}
                          className="mt-2 flex w-full items-center justify-center gap-1.5 border border-chocolate/20 px-1 py-2.5 text-[9px] tracking-wider transition hover:bg-chocolate hover:text-white sm:gap-2 sm:text-[10px] sm:tracking-widest"
                        >
                          <Plus size={12} />
                          TAMBAH KE PAPAN
                        </motion.button>
                      </div>
                    </motion.article>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* ARRANGEMENT BOARD */}
          <div className="mt-10 flex justify-center sm:mt-12">
            <div
              ref={boardRef}
              className="relative w-full max-w-[520px] touch-none"
              style={{ aspectRatio: "16 / 7" }}
            >
              <Image
                src="/images/papan.png"
                alt="Papan susun Salin Sok dan hampers"
                fill
                unoptimized
                priority
                className="pointer-events-none object-contain"
              />

              <AnimatePresence>
                {boardItems.map((item) => (
                  <motion.div
                    key={item.instanceId}
                    initial={{
                      opacity: 0,
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                    }}
                    animate={{
                      opacity: 1,
                      left: `${item.x}%`,
                      top: `${item.y}%`,
                    }}
                    exit={{ opacity: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 280,
                      damping: 20,
                    }}
                    onPointerDown={(event) => {
                      event.preventDefault();
                      event.currentTarget.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={(event) => {
                      if (event.buttons === 1) {
                        moveBoardItem(item.instanceId, event);
                      }
                    }}
                    className="absolute z-10 flex h-[60px] w-[60px] cursor-grab items-center justify-center active:cursor-grabbing sm:h-[72px] sm:w-[72px]"
                    style={{
                      transform: "translate(-50%, -50%)",
                    }}
                  >
                    <Image
                      src={item.product.image_url}
                      alt={item.product.name}
                      fill
                      unoptimized
                      draggable={false}
                      className="pointer-events-none object-contain drop-shadow-md"
                    />

                    <button
                      type="button"
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={() => removeFromBoard(item.instanceId)}
                      aria-label={`Hapus ${item.product.name} dari papan`}
                      className="absolute -right-1 -top-1 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-[#493526] text-white shadow-md transition hover:bg-red-700"
                    >
                      <X size={11} />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>

          {boardItems.length > 0 && (
            <p className="mt-3 text-center text-[10px] text-brown/50">
              Geser produk untuk mengatur posisinya. Klik × untuk menghapus.
            </p>
          )}
        </motion.div>
      </section>

      {/* CONTACT */}
      <section
        id="contact"
        className="relative z-[2] isolate scroll-mt-20 overflow-hidden px-5 py-20 text-center sm:px-6 sm:py-24 md:px-12"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute left-[4%] top-[18%] h-16 w-16 opacity-[0.12] sm:h-24 sm:w-24"
          animate={{ rotate: [0, 16, 0], y: [0, 10, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/spiral.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[12%] right-[4%] h-14 w-14 opacity-[0.12] sm:h-20 sm:w-20"
          animate={{ rotate: [0, -18, 0], y: [0, -8, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        >
          <Image
            src="/images/blink.png"
            alt=""
            fill
            className="object-contain"
          />
        </motion.div>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
          className="mx-auto max-w-2xl"
        >
          <motion.div variants={fadeUp}>
            <Gift
              size={32}
              className="mx-auto mb-5 text-gold sm:mb-6 sm:h-[34px] sm:w-[34px]"
            />
          </motion.div>

          <motion.p
            variants={fadeUp}
            className="mb-4 text-[10px] tracking-[0.3em] text-gold sm:text-xs sm:tracking-[0.35em]"
          >
            STAY CONNECTED
          </motion.p>

          <motion.h2
            variants={fadeUp}
            className="font-serif text-3xl leading-tight sm:text-4xl md:text-5xl"
          >
            Let&apos;s Make Moments Special.
          </motion.h2>

          <motion.div
            variants={fadeUp}
            className="mx-auto mt-5 flex max-w-lg flex-col gap-3 text-xs leading-7 text-brown/75 sm:text-sm sm:leading-8"
          >
            <p>Br. Penglumbaran Kangin Tiga, Susut, Bangli</p>
            <p>Pesaban, Kecamatan Rendang, Kabupaten Karangasem</p>
          </motion.div>

          {/* SOCIAL MEDIA BUTTONS */}
          <motion.div
            variants={fadeUp}
            className="mx-auto mt-8 grid w-full max-w-md grid-cols-2 gap-3 sm:mt-9 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-4"
          >
            {/* WHATSAPP */}
            <motion.a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noreferrer"
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.96 }}
              className="flex min-h-[48px] items-center justify-center gap-2 bg-chocolate px-3 py-3 text-[10px] tracking-wider text-white transition hover:bg-gold sm:px-6 sm:py-4 sm:text-xs sm:tracking-widest"
            >
              <MessageCircle size={17} />
              WHATSAPP
            </motion.a>

            {/* INSTAGRAM */}
            <motion.a
              href={SOCIAL_LINKS.instagram}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.96 }}
              className="flex min-h-[48px] items-center justify-center gap-2 border border-chocolate/30 px-3 py-3 text-[10px] tracking-wider transition hover:bg-beige sm:px-6 sm:py-4 sm:text-xs sm:tracking-widest"
            >
              <Instagram size={17} />
              INSTAGRAM
            </motion.a>

            {/* FACEBOOK */}
            <motion.a
              href={SOCIAL_LINKS.facebook}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.96 }}
              className="flex min-h-[48px] items-center justify-center gap-2 border border-chocolate/30 px-3 py-3 text-[10px] tracking-wider transition hover:bg-beige sm:px-6 sm:py-4 sm:text-xs sm:tracking-widest"
            >
              <Facebook size={17} />
              FACEBOOK
            </motion.a>

            {/* TIKTOK */}
            <motion.a
              href={SOCIAL_LINKS.tiktok}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05, y: -3 }}
              whileTap={{ scale: 0.96 }}
              className="flex min-h-[48px] items-center justify-center gap-2 border border-chocolate/30 px-3 py-3 text-[10px] tracking-wider transition hover:bg-beige sm:px-6 sm:py-4 sm:text-xs sm:tracking-widest"
            >
              <Music2 size={17} />
              TIKTOK
            </motion.a>
          </motion.div>
        </motion.div>
      </section>

      {/* FOOTER */}
      <motion.footer
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="border-t border-chocolate/10 bg-ivory px-5 py-8 text-center"
      >
        <p className="font-serif text-3xl">Kanyadana</p>

        <p className="mt-3 text-xs text-brown/60">
          Thoughtfully Made, Lovingly Given.
        </p>

        <p className="mt-5 text-[10px] tracking-widest text-brown/50">
          © {new Date().getFullYear()} KANYADANA. ALL RIGHTS RESERVED.
        </p>
      </motion.footer>

      {/* CART DRAWER */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.button
              aria-label="Tutup keranjang"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={() => setDrawer(false)}
              className="fixed inset-0 z-50 cursor-default bg-black/40 backdrop-blur-[2px]"
            />

            <motion.aside
              initial={{ x: "100%", opacity: 0.7 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: "100%", opacity: 0.7 }}
              transition={{
                type: "spring",
                damping: 28,
                stiffness: 250,
              }}
              className="fixed right-0 top-0 z-[60] flex h-full w-full max-w-md flex-col bg-ivory shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-chocolate/10 px-5 py-5 sm:px-6">
                <div>
                  <p className="font-serif text-2xl">Keranjang</p>
                  <p className="mt-1 text-xs text-brown/60">
                    {quantity} item pesanan
                  </p>
                </div>

                <motion.button
                  whileHover={{ rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setDrawer(false)}
                  className="rounded-full p-2 transition hover:bg-beige"
                  aria-label="Tutup"
                >
                  <X size={21} />
                </motion.button>
              </div>

              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
                {cart.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <ShoppingBag size={40} className="mb-4 text-gold" />
                    <p className="font-serif text-xl">Keranjang masih kosong</p>
                    <p className="mt-2 text-sm text-brown/60">
                      Silakan pilih produk terlebih dahulu.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <AnimatePresence>
                      {cart.map((item) => (
                        <motion.div
                          key={item.id}
                          layout
                          initial={{ opacity: 0, x: 25 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -25, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="flex gap-3 border-b border-chocolate/10 pb-5 sm:gap-4"
                        >
                          {item.image_url ? (
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden bg-transparent sm:h-20 sm:w-20">
                              <Image
                                src={item.image_url}
                                alt={item.name}
                                fill
                                unoptimized
                                className="object-contain"
                              />
                            </div>
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center bg-beige sm:h-20 sm:w-20">
                              <Package className="text-gold" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="font-serif text-sm sm:text-base">
                              {item.name}
                            </p>

                            <p className="mt-1 text-xs text-gold sm:text-sm">
                              {money(item.price)}
                            </p>

                            <div className="mt-3 flex items-center gap-2">
                              <motion.button
                                whileTap={{ scale: 0.85 }}
                                onClick={() => update(item.id, -1)}
                                className="border border-chocolate/20 p-1.5"
                                aria-label="Kurangi jumlah"
                              >
                                <Minus size={13} />
                              </motion.button>

                              {/* INPUT JUMLAH */}
                              <input
                                type="number"
                                min="1"
                                step="1"
                                inputMode="numeric"
                                value={
                                  quantityDrafts[item.id] ??
                                  String(item.quantity)
                                }
                                onChange={(event) =>
                                  changeQuantity(item.id, event.target.value)
                                }
                                onBlur={() => saveQuantity(item.id)}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.currentTarget.blur();
                                  }
                                }}
                                aria-label={`Jumlah ${item.name}`}
                                className="h-8 w-16 rounded-none border border-chocolate/20 bg-transparent px-1 text-center text-sm text-chocolate outline-none focus:border-gold"
                              />

                              <motion.button
                                whileTap={{ scale: 0.85 }}
                                onClick={() => update(item.id, 1)}
                                className="border border-chocolate/20 p-1.5"
                                aria-label="Tambah jumlah"
                              >
                                <Plus size={13} />
                              </motion.button>

                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() => removeCartItem(item.id)}
                                className="ml-auto text-brown/50 hover:text-red-700"
                                aria-label="Hapus item"
                              >
                                <Trash2 size={16} />
                              </motion.button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              <div className="border-t border-chocolate/10 px-5 py-5 sm:px-6 sm:py-6">
                <div className="mb-5 flex justify-between gap-3">
                  <span className="text-sm text-brown/70">Total Pesanan</span>

                  <motion.span
                    key={total}
                    initial={{ opacity: 0.5, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="font-serif text-lg sm:text-xl"
                  >
                    {money(total)}
                  </motion.span>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  disabled={cart.length === 0}
                  onClick={() => setInvoice(true)}
                  className="mb-3 w-full bg-chocolate py-4 text-[10px] tracking-widest text-white transition hover:bg-gold disabled:cursor-not-allowed disabled:opacity-40 sm:text-xs"
                >
                  LIHAT RINCIAN PESANAN
                </motion.button>

                <motion.button
                  whileHover={{ backgroundColor: "rgba(0,0,0,0.03)" }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setDrawer(false)}
                  className="w-full border border-chocolate/20 py-3 text-[10px] tracking-widest sm:text-xs"
                >
                  LANJUT BELANJA
                </motion.button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* INVOICE */}
      <AnimatePresence>
        {invoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-3 backdrop-blur-[3px] sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 35, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.97 }}
              transition={{
                type: "spring",
                damping: 25,
                stiffness: 250,
              }}
              className="max-h-[90vh] w-full max-w-lg overflow-y-auto bg-ivory p-5 sm:p-7 md:p-9"
            >
              <div className="mb-6 flex items-start justify-between">
                <div>
                  <p className="font-serif text-3xl sm:text-4xl">Kanyadana</p>
                  <p className="mt-2 text-[10px] tracking-widest text-gold sm:text-xs">
                    RINCIAN PESANAN
                  </p>
                </div>

                <motion.button
                  whileHover={{ rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setInvoice(false)}
                  aria-label="Tutup invoice"
                >
                  <X size={21} />
                </motion.button>
              </div>

              <div className="border-y border-dashed border-chocolate/20 py-5">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="mb-4 flex justify-between gap-4 text-xs sm:text-sm"
                  >
                    <div className="min-w-0">
                      <p>{item.name}</p>
                      <p className="mt-1 text-[10px] text-brown/60 sm:text-xs">
                        {item.quantity} x {money(item.price)}
                      </p>
                    </div>

                    <p className="shrink-0">
                      {money(item.price * item.quantity)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex justify-between gap-3">
                <span className="text-sm">Total</span>

                <motion.span
                  key={total}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-serif text-xl text-gold sm:text-2xl"
                >
                  {money(total)}
                </motion.span>
              </div>

              <p className="mt-5 text-[11px] leading-6 text-brown/60 sm:text-xs">
                Harga dan ketersediaan produk akan dikonfirmasi kembali oleh
                admin melalui WhatsApp.
              </p>

              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={sendWA}
                className="mt-7 flex w-full items-center justify-center gap-3 bg-chocolate py-4 text-[10px] tracking-widest text-white transition hover:bg-gold sm:text-xs"
              >
                <MessageCircle size={17} />
                ORDER NOW
              </motion.button>

              <motion.button
                whileHover={{ backgroundColor: "rgba(0,0,0,0.03)" }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setInvoice(false)}
                className="mt-3 w-full border border-chocolate/20 py-3 text-[10px] tracking-widest sm:text-xs"
              >
                KEMBALI
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
