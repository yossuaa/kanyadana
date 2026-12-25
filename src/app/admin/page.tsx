"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import {
  Plus,
  Pencil,
  Trash2,
  LogOut,
  Package,
  Gift,
  X,
  ImagePlus,
  Loader2,
  RefreshCw,
  LayoutDashboard,
  Search,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  name: string;
  price: number;
  description: string;
  category: "parcel" | "hampers";
  image_url: string;
  created_at?: string;
};

const money = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [search, setSearch] = useState("");

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<"parcel" | "hampers">("parcel");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  function showNotice(type: "success" | "error", message: string) {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(null), 3500);
  }

  async function checkAdmin() {
    setChecking(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      setIsAdmin(false);
      setChecking(false);
      return;
    }

    const { data, error } = await supabase.rpc("is_admin");

    if (error || !data) {
      setIsAdmin(false);
    } else {
      setIsAdmin(true);
      await loadProducts();
    }

    setChecking(false);
  }

  async function loadProducts() {
    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      showNotice("error", `Gagal memuat produk: ${error.message}`);
    } else {
      setProducts((data ?? []) as Product[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    checkAdmin();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setIsAdmin(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      showNotice("error", error.message);
      setLoginLoading(false);
      return;
    }

    const { data, error: adminError } = await supabase.rpc("is_admin");

    if (adminError || !data) {
      await supabase.auth.signOut();
      showNotice("error", "Akun ini tidak memiliki akses admin.");
      setLoginLoading(false);
      return;
    }

    setIsAdmin(true);
    await loadProducts();
    setLoginLoading(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setIsAdmin(false);
    setProducts([]);
  }

  function resetForm() {
    setEditing(null);
    setName("");
    setPrice("");
    setDescription("");
    setCategory("parcel");
    setImageFile(null);
    setPreview("");
  }

  function openAddModal() {
    resetForm();
    setModalOpen(true);
  }

  function openEditModal(product: Product) {
    setEditing(product);
    setName(product.name);
    setPrice(String(product.price));
    setDescription(product.description || "");
    setCategory(product.category);
    setImageFile(null);
    setPreview(product.image_url || "");
    setModalOpen(true);
  }

  function handleImageChange(file: File | null) {
    setImageFile(file);

    if (file) {
      setPreview(URL.createObjectURL(file));
    } else {
      setPreview(editing?.image_url || "");
    }
  }

  async function uploadImage(file: File) {
    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";

    const fileName = `${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 9)}.${extension}`;

    const path = `products/${fileName}`;

    const { error } = await supabase.storage
      .from("product")
      .upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (error) {
      throw new Error(`Gagal mengunggah gambar: ${error.message}`);
    }

    const { data } = supabase.storage.from("product").getPublicUrl(path);

    if (!data.publicUrl) {
      throw new Error("URL gambar tidak berhasil dibuat.");
    }

    return data.publicUrl;
  }

  async function saveProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim() || !price || Number(price) < 0) {
      showNotice("error", "Nama dan harga produk harus diisi dengan benar.");
      return;
    }

    setSaving(true);

    try {
      let imageUrl = editing?.image_url || "";

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      if (!imageUrl) {
        throw new Error("Silakan pilih gambar produk terlebih dahulu.");
      }

      const payload = {
        name: name.trim(),
        price: Number(price),
        description: description.trim(),
        category,
        image_url: imageUrl,
      };

      if (editing) {
        const { error } = await supabase
          .from("products")
          .update(payload)
          .eq("id", editing.id);

        if (error) throw error;

        showNotice("success", "Produk berhasil diperbarui.");
      } else {
        const { error } = await supabase.from("products").insert(payload);

        if (error) throw error;

        showNotice("success", "Produk berhasil ditambahkan.");
      }

      setModalOpen(false);
      resetForm();
      await loadProducts();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan.";

      showNotice("error", message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(product: Product) {
    const confirmed = window.confirm(
      `Hapus produk "${product.name}"? Tindakan ini tidak dapat dibatalkan.`,
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (error) {
      showNotice("error", `Gagal menghapus produk: ${error.message}`);
      return;
    }

    setProducts((current) => current.filter((item) => item.id !== product.id));

    showNotice("success", "Produk berhasil dihapus.");
  }

  const parcelCount = products.filter(
    (item) => item.category === "parcel",
  ).length;

  const hampersCount = products.filter(
    (item) => item.category === "hampers",
  ).length;

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase()),
  );

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f4ee]">
        <div className="flex items-center gap-3 text-sm text-[#765b43]">
          <Loader2 className="animate-spin" size={18} />
          Memeriksa akses admin...
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f4ee] px-4 py-8 text-[#38291f]">
        <div className="w-full max-w-[370px] border border-[#e8dfd2] bg-[#fffdf9] p-5 shadow-sm sm:p-7">
          <div className="mb-6 text-center">
            <p className="font-serif text-[25px] tracking-[0.16em]">
              KANYADANA
            </p>
            <p className="mt-1 text-[10px] tracking-[0.25em] text-[#aa895c]">
              ADMINISTRATOR ACCESS
            </p>
          </div>

          <div className="mb-5 border-y border-[#eee6da] py-4 text-center">
            <LayoutDashboard
              className="mx-auto mb-2 text-[#a78a60]"
              size={23}
            />
            <h1 className="font-serif text-xl">Welcome Back</h1>
            <p className="mt-1 text-xs text-[#8b7968]">
              Masuk untuk mengelola produk KANYADANA.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wide">
                EMAIL
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="Masukkan email"
                className="w-full border border-[#e5ddd1] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#a78a60]"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-medium tracking-wide">
                PASSWORD
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Masukkan password"
                className="w-full border border-[#e5ddd1] bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#a78a60]"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 bg-[#493526] py-3 text-[11px] tracking-[0.18em] text-white transition hover:bg-[#a78a60] disabled:opacity-60"
            >
              {loginLoading && <Loader2 size={15} className="animate-spin" />}
              LOGIN ADMIN
            </button>
          </form>

          {notice && (
            <p className="mt-4 text-center text-xs text-red-600">
              {notice.message}
            </p>
          )}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f7f4ee] text-[#38291f]">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-[#e9e0d4] bg-[#fffdf9]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-xl tracking-[0.14em]">KANYADANA</p>
            <p className="mt-0.5 text-[9px] tracking-[0.2em] text-[#a78a60]">
              ADMIN DASHBOARD
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 border border-[#e6ddd0] px-3 py-2 text-[11px] transition hover:bg-[#f1ebe1]"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-7 lg:px-8">
        {/* PAGE TITLE */}
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1 text-[10px] tracking-[0.2em] text-[#a78a60]">
              OVERVIEW
            </p>
            <h1 className="font-serif text-2xl sm:text-[27px]">Dashboard</h1>
            <p className="mt-1 text-xs text-[#897766]">
              Kelola katalog produk KANYADANA.
            </p>
          </div>

          <button
            onClick={loadProducts}
            disabled={loading}
            className="flex items-center gap-2 border border-[#e5dbce] bg-[#fffdf9] px-3 py-2 text-[11px] transition hover:bg-[#f0e9de] disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* STATISTICS */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 border border-[#e9e0d4] bg-[#fffdf9] px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center bg-[#f1e9dc] text-[#97764e]">
              <Package size={18} />
            </div>
            <div>
              <p className="text-[10px] text-[#897766]">Total Produk</p>
              <p className="mt-0.5 text-xl font-semibold">{products.length}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 border border-[#e9e0d4] bg-[#fffdf9] px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center bg-[#f1e9dc] text-[#97764e]">
              <Package size={18} />
            </div>
            <div>
              <p className="text-[10px] text-[#897766]">Produk Salin Sok</p>
              <p className="mt-0.5 text-xl font-semibold">{parcelCount}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 border border-[#e9e0d4] bg-[#fffdf9] px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center bg-[#f1e9dc] text-[#97764e]">
              <Gift size={18} />
            </div>
            <div>
              <p className="text-[10px] text-[#897766]">Produk Hampers</p>
              <p className="mt-0.5 text-xl font-semibold">{hampersCount}</p>
            </div>
          </div>
        </div>

        {/* PRODUCT SECTION */}
        <section className="border border-[#e9e0d4] bg-[#fffdf9]">
          <div className="flex flex-col items-stretch justify-between gap-3 border-b border-[#eee6da] px-4 py-3.5 sm:flex-row sm:items-center sm:px-5">
            <div>
              <h2 className="font-serif text-lg">Daftar Produk</h2>
              <p className="mt-0.5 text-[10px] text-[#897766]">
                Kelola produk yang ditampilkan di katalog website.
              </p>
            </div>

            <button
              onClick={openAddModal}
              className="flex w-full items-center justify-center gap-2 bg-[#493526] px-3.5 py-3 text-[10px] tracking-wider text-white transition hover:bg-[#a78a60] sm:w-auto sm:py-2.5"
            >
              <Plus size={14} />
              TAMBAH PRODUK
            </button>
          </div>

          {/* SEARCH */}
          <div className="border-b border-[#eee6da] px-4 py-3 sm:px-5">
            <div className="relative w-full sm:max-w-sm">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9a8978]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk..."
                className="w-full border border-[#e8dfd3] bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-[#a78a60]"
              />
            </div>
          </div>

          {/* PRODUCT LIST */}
          <div className="p-3 sm:p-4">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-[#897766]">
                <Loader2 size={16} className="animate-spin" />
                Memuat produk...
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="py-12 text-center">
                <Package size={27} className="mx-auto mb-2 text-[#b8a58e]" />
                <p className="text-xs text-[#897766]">
                  {search
                    ? "Produk tidak ditemukan."
                    : "Belum ada produk. Tambahkan produk pertama."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="flex min-w-0 gap-3 border border-[#eee6da] bg-white p-3 transition hover:border-[#cdbb9f]"
                  >
                    <div className="relative h-[76px] w-[76px] shrink-0 overflow-hidden bg-[#f1ece4] sm:h-[86px] sm:w-[86px]">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="86px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[#a78a60]">
                          <ImagePlus size={22} />
                        </div>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div className="min-w-0">
                        <span className="inline-block bg-[#f3ede3] px-2 py-1 text-[8px] uppercase tracking-wider text-[#92734f]">
                          {product.category === "parcel"
                            ? "Salin Sok"
                            : "Hampers"}
                        </span>

                        <h3 className="mt-1.5 truncate font-serif text-sm">
                          {product.name}
                        </h3>

                        <p className="mt-1 text-xs font-medium text-[#a17e4e]">
                          {money(Number(product.price))}
                        </p>

                        {product.description && (
                          <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-[#897766]">
                            {product.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() => openEditModal(product)}
                          className="flex flex-1 items-center justify-center gap-1 border border-[#e8dfd3] px-2 py-2 text-[9px] transition hover:bg-[#f3ede3] sm:flex-none sm:py-1.5"
                        >
                          <Pencil size={11} />
                          Edit
                        </button>

                        <button
                          onClick={() => deleteProduct(product)}
                          className="flex flex-1 items-center justify-center gap-1 border border-[#eadada] px-2 py-2 text-[9px] text-[#a44f48] transition hover:bg-[#fbefed] sm:flex-none sm:py-1.5"
                        >
                          <Trash2 size={11} />
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-[#eee6da] px-4 py-2.5 sm:px-5">
            <p className="text-[10px] text-[#948372]">
              Menampilkan {filteredProducts.length} dari {products.length}{" "}
              produk
            </p>
          </div>
        </section>
      </div>

      {/* PRODUCT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 px-3 py-5 backdrop-blur-[2px]">
          <div className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-[460px] overflow-y-auto border border-[#e9e0d4] bg-[#fffdf9] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#eee6da] px-4 py-3.5 sm:px-5">
              <div>
                <h2 className="font-serif text-lg">
                  {editing ? "Edit Produk" : "Tambah Produk"}
                </h2>
                <p className="mt-0.5 text-[10px] text-[#897766]">
                  Lengkapi informasi produk di bawah.
                </p>
              </div>

              <button
                onClick={() => {
                  setModalOpen(false);
                  resetForm();
                }}
                className="p-1.5 text-[#806e5d] transition hover:bg-[#f1e9dc]"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={saveProduct} className="space-y-3.5 p-4 sm:p-5">
              {/* IMAGE */}
              <div>
                <label className="mb-1.5 block text-[10px] font-medium tracking-wider">
                  FOTO PRODUK
                </label>

                <label className="flex cursor-pointer items-center gap-3 border border-dashed border-[#d9cbb8] bg-[#faf7f1] p-3 transition hover:bg-[#f4eee4]">
                  <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden bg-[#eee7dc]">
                    {preview ? (
                      <Image
                        src={preview}
                        alt="Preview produk"
                        fill
                        unoptimized
                        sizes="76px"
                        className="object-cover"
                      />
                    ) : (
                      <ImagePlus size={23} className="text-[#a78a60]" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-medium">Pilih gambar produk</p>
                    <p className="mt-1 text-[10px] text-[#897766]">
                      JPG, PNG, atau WEBP.
                    </p>
                    <p className="mt-1 text-[10px] text-[#a78a60]">
                      Klik untuk memilih file
                    </p>
                  </div>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) =>
                      handleImageChange(e.target.files?.[0] ?? null)
                    }
                  />
                </label>
              </div>

              {/* NAME */}
              <div>
                <label className="mb-1.5 block text-[10px] font-medium tracking-wider">
                  NAMA PRODUK
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Contoh: Salin Sok Premium"
                  className="w-full border border-[#e5ddd1] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#a78a60]"
                />
              </div>

              {/* PRICE */}
              <div>
                <label className="mb-1.5 block text-[10px] font-medium tracking-wider">
                  HARGA PRODUK (RP)
                </label>
                <input
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  required
                  placeholder="Contoh: 150000"
                  className="w-full border border-[#e5ddd1] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#a78a60]"
                />
              </div>

              {/* DESCRIPTION */}
              <div>
                <label className="mb-1.5 block text-[10px] font-medium tracking-wider">
                  DESKRIPSI PRODUK
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  placeholder="Contoh: Salin Sok spesial berisi aneka makanan dan minuman pilihan, cocok untuk hadiah keluarga."
                  className="w-full resize-none border border-[#e5ddd1] bg-white px-3 py-2.5 text-xs leading-relaxed outline-none focus:border-[#a78a60]"
                />
                <p className="mt-1 text-[9px] text-[#897766]">
                  Deskripsi akan ditampilkan di bawah harga produk.
                </p>
              </div>

              {/* CATEGORY */}
              <div>
                <label className="mb-1.5 block text-[10px] font-medium tracking-wider">
                  KATEGORI PRODUK
                </label>
                <select
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as "parcel" | "hampers")
                  }
                  className="w-full border border-[#e5ddd1] bg-white px-3 py-2.5 text-xs outline-none focus:border-[#a78a60]"
                >
                  <option value="parcel">Salin Sok</option>
                  <option value="hampers">Hampers</option>
                </select>
              </div>

              {/* BUTTONS */}
              <div className="flex gap-2 border-t border-[#eee6da] pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    resetForm();
                  }}
                  disabled={saving}
                  className="flex-1 border border-[#e5ddd1] py-2.5 text-[10px] tracking-wider transition hover:bg-[#f1e9dc]"
                >
                  BATAL
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 bg-[#493526] py-2.5 text-[10px] tracking-wider text-white transition hover:bg-[#a78a60] disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      MENYIMPAN...
                    </>
                  ) : editing ? (
                    "SIMPAN PERUBAHAN"
                  ) : (
                    "TAMBAH PRODUK"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NOTIFICATION */}
      {notice && (
        <div className="fixed bottom-4 left-4 right-4 z-[70] mx-auto flex max-w-[420px] items-center gap-2 border border-[#e8dfd3] bg-[#fffdf9] px-3 py-3 text-xs text-[#493526] shadow-lg sm:left-auto sm:right-4 sm:mx-0 sm:px-4">
          {notice.type === "success" ? (
            <CheckCircle2 size={16} className="shrink-0 text-[#71845e]" />
          ) : (
            <AlertCircle size={16} className="shrink-0 text-red-600" />
          )}
          <span>{notice.message}</span>
          <button
            onClick={() => setNotice(null)}
            className="ml-2 shrink-0 text-[#897766]"
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </main>
  );
}
