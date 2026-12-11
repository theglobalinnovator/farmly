// src/app/sell/page.tsx: the seller's dashboard (Farmly LTD, the one seller)
"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  ChartBar, Plant, Receipt, ChatCircleText, UploadSimple, PencilSimple, Trash, X, Star, Info, MapPin,
} from "@phosphor-icons/react";
import toast from "react-hot-toast";
import { useApp, type Product } from "@/app/context/AppContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useTabParam } from "@/hooks/useTabParam";
import DashboardTabs, { type DashTab } from "@/components/dashboard/DashboardTabs";
import {
  btnPrimary, btnQuiet, card, field, EmptyState, ProductThumb, StatusPill, formatDate,
} from "@/components/dashboard/bits";
import type { MonthPoint } from "@/components/dashboard/SalesChart";
import { escrowOf, escrowTotals } from "@/lib/escrow";
import { ORIGIN } from "@/lib/locations";
import { scrollToId } from "@/lib/scroll";
import { cn, formatNaira } from "@/lib/utils";

// Recharts only loads when the Overview tab is opened, so the rest of the page stays light
const SalesChart = dynamic(() => import("@/components/dashboard/SalesChart"), {
  ssr: false,
  loading: () => <div className="h-64 animate-pulse rounded-2xl bg-surface-2" />,
});

const TABS = ["overview", "produce", "orders", "reviews"] as const;
type Tab = (typeof TABS)[number];

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const emptyForm = {
  name: "",
  price: "",
  stockUnit: "Crate",
  description: "",
  imageUrl: "",
  isCluster: false,
  isClearance: false,
};

const ESCROW_NOTE =
  "When a buyer pays, the money is held in escrow. After Farmly confirms the order arrived in good condition, it moves to your income.";

function SellDashboard() {
  const { vendorName, products, addProduct, updateProduct, deleteProduct, orders, reviews, logout } = useApp();
  const { ready } = useRequireAuth("vendor");
  const router = useRouter();
  const [tab, setTab] = useTabParam(TABS, "overview");

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const { held, released, heldCount } = escrowTotals(orders);

  // Income for each of the last 6 months: only money the admin has already released to the seller
  const months = useMemo<MonthPoint[]>(() => {
    const now = new Date();
    const list = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, month: d.toLocaleString("en-GB", { month: "short" }), amount: 0, orders: 0 };
    });
    for (const o of orders) {
      if (escrowOf(o) !== "released") continue;
      const d = new Date(o.releasedAt ?? o.date);
      if (Number.isNaN(d.getTime())) continue;
      const bucket = list.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (bucket) {
        bucket.amount += Number(o.amount) || 0;
        bucket.orders += 1;
      }
    }
    return list.map(({ month, amount, orders: count }) => ({ month, amount, orders: count }));
  }, [orders]);
  const hasIncome = months.some((m) => m.orders > 0);

  if (!ready) {
    return <p className="grid min-h-[60dvh] place-items-center text-muted">Loading your shop...</p>;
  }

  const tabs: DashTab<Tab>[] = [
    { id: "overview", label: "Overview", icon: ChartBar },
    { id: "produce", label: "My produce", icon: Plant, count: products.length },
    { id: "orders", label: "Orders", icon: Receipt, count: orders.length },
    { id: "reviews", label: "Reviews", icon: ChatCircleText, count: reviews.length },
  ];

  const set = <K extends keyof typeof emptyForm>(key: K, value: (typeof emptyForm)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const startNew = () => {
    resetForm();
    setTab("produce");
  };

  const startEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      price: String(p.price),
      stockUnit: p.stockUnit || "Crate",
      description: p.description || "",
      imageUrl: p.image || "",
      isCluster: !!p.isCluster,
      isClearance: p.tag === "distress",
    });
    setTimeout(() => scrollToId("product-form"), 50);
  };

  const handleLogout = async () => {
    router.push("/");
    await logout();
    toast.success("You're logged out");
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same file be picked again after an error
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return void toast.error("Use a JPG, PNG or WebP photo.");
    if (file.size > MAX_PHOTO_BYTES) return void toast.error("That photo is too big. Use one under 5 MB.");

    setUploading(true);
    const t = toast.loading("Uploading photo...");
    try {
      const data = new FormData();
      data.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: data });
      const result = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(result?.error || "We couldn't upload that photo. Try again.");
      set("imageUrl", result.imageUrl);
      toast.success("Photo added", { id: t });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed", { id: t });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || uploading) return;
    const price = Number(form.price);
    if (!form.name.trim()) return void toast.error("Enter the product name.");
    if (!(price > 0)) return void toast.error("Enter a price above ₦0.");

    setSaving(true);
    try {
      const payload = {
        id: editingId ?? undefined,
        name: form.name.trim(),
        price,
        stockUnit: form.stockUnit.trim() || "Crate",
        location: ORIGIN.name, // all produce ships from one place for now
        description: form.description.trim(),
        image: form.imageUrl,
        isCluster: form.isCluster,
        tag: form.isClearance ? "distress" : form.isCluster ? "cluster" : "standard",
      };
      const res = await fetch("/api/products", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.product) throw new Error(data?.error || "We couldn't save this product. Try again.");

      if (editingId) {
        updateProduct(data.product);
        toast.success("Changes saved");
      } else {
        addProduct(data.product);
        toast.success("Product listed. Buyers can see it now.");
      }
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    // First tap asks, second tap deletes
    if (confirmDeleteId !== p.id) {
      setConfirmDeleteId(p.id);
      return;
    }
    setConfirmDeleteId(null);
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(p.id)}`, { method: "DELETE" });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "We couldn't delete this product.");
      deleteProduct(p.id);
      if (editingId === p.id) resetForm();
      toast.success(`${p.name} deleted`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't delete this product.");
    }
  };

  const stats = [
    { label: "Income received", value: formatNaira(released) },
    { label: "Waiting in escrow", value: formatNaira(held), hint: heldCount ? `${heldCount} order${heldCount === 1 ? "" : "s"}` : undefined },
    { label: "Orders", value: String(orders.length) },
    { label: "Products listed", value: String(products.length) },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-10 pt-4 md:pt-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">{vendorName || "Farmly LTD"}</h1>
          <p className="mt-1 text-muted">Manage your produce, orders and income.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/" className={btnQuiet}>View the store</Link>
          <button type="button" onClick={startNew} className={btnPrimary}>Add a product</button>
          <button type="button" onClick={handleLogout} className={btnQuiet}>Log out</button>
        </div>
      </header>

      <div className="mt-6">
        <DashboardTabs tabs={tabs} active={tab} onChange={setTab} layoutId="sell-tab" />
      </div>

      <section className="mt-6" role="tabpanel">
        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className={cn(card, "p-5")}>
                  <dt className="text-sm font-semibold text-muted">{s.label}</dt>
                  <dd className="mt-2 font-display text-2xl font-extrabold tabular-nums md:text-3xl">{s.value}</dd>
                  {s.hint && <p className="mt-1 text-xs text-muted">{s.hint}</p>}
                </div>
              ))}
            </dl>

            <p className="flex items-start gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">
              <Info size={18} weight="duotone" className="mt-0.5 shrink-0 text-leaf" /> {ESCROW_NOTE}
            </p>

            <div className={cn(card, "p-5 md:p-6")}>
              <h2 className="font-display text-xl font-bold">Income by month</h2>
              <p className="mt-1 text-sm text-muted">The last 6 months. Only money that has already been released to you.</p>
              <div className="mt-5">
                {hasIncome ? (
                  <SalesChart data={months} />
                ) : (
                  <p className="grid h-40 place-items-center rounded-2xl bg-surface-2 px-4 text-center text-sm text-muted">
                    No income released yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MY PRODUCE */}
        {tab === "produce" && (
          <div className="grid items-start gap-6 lg:grid-cols-5">
            <form id="product-form" onSubmit={handleSubmit} noValidate className={cn(card, "space-y-4 p-5 md:p-6 lg:col-span-2")}>
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">{editingId ? "Edit product" : "List a new product"}</h2>
                {editingId && (
                  <button type="button" onClick={resetForm} className="text-sm font-semibold text-muted hover:text-ink">
                    Cancel
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="p-name" className="mb-1.5 block text-sm font-semibold">Product name</label>
                <input id="p-name" className={field} placeholder="Red tomatoes" value={form.name} onChange={(e) => set("name", e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-price" className="mb-1.5 block text-sm font-semibold">Price (₦)</label>
                  <input id="p-price" className={field} type="number" inputMode="numeric" min={1} placeholder="15000" value={form.price} onChange={(e) => set("price", e.target.value)} />
                </div>
                <div>
                  <label htmlFor="p-unit" className="mb-1.5 block text-sm font-semibold">Sold per</label>
                  <input id="p-unit" className={field} placeholder="Crate" value={form.stockUnit} onChange={(e) => set("stockUnit", e.target.value)} />
                </div>
              </div>

              <p className="flex items-center gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">
                <MapPin size={18} weight="duotone" className="shrink-0 text-leaf" />
                All produce ships from {ORIGIN.name} for now.
              </p>

              <div>
                <label htmlFor="p-desc" className="mb-1.5 block text-sm font-semibold">
                  Description <span className="font-normal text-muted">(optional)</span>
                </label>
                <textarea id="p-desc" rows={3} className={cn(field, "resize-none")} placeholder="Size, ripeness, how it's packed..." value={form.description} onChange={(e) => set("description", e.target.value)} />
              </div>

              <div>
                <p className="mb-1.5 text-sm font-semibold">Photo</p>
                {form.imageUrl ? (
                  <div className="relative h-40 overflow-hidden rounded-2xl border border-line">
                    <ProductThumb src={form.imageUrl} alt="Product photo" className="h-full w-full" />
                    <button
                      type="button"
                      onClick={() => set("imageUrl", "")}
                      aria-label="Remove photo"
                      className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-field/80 text-sprout hover:bg-chili"
                    >
                      <X size={16} weight="bold" />
                    </button>
                  </div>
                ) : (
                  <label className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-line bg-surface-2 px-4 py-6 text-sm font-semibold text-muted hover:text-ink",
                    uploading && "cursor-wait opacity-60"
                  )}>
                    <UploadSimple size={20} weight="bold" />
                    {uploading ? "Uploading..." : "Choose a photo (JPG, PNG or WebP, up to 5 MB)"}
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={handleUpload} className="sr-only" />
                  </label>
                )}
              </div>

              <fieldset className="space-y-3 rounded-2xl bg-surface-2 p-4">
                <legend className="sr-only">Options</legend>
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={form.isCluster} onChange={(e) => set("isCluster", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--harvest)]" />
                  <span>
                    <span className="block text-sm font-semibold">Let buyers share a crate</span>
                    <span className="block text-sm text-muted">Up to 4 buyers each pay for part of one crate.</span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" checked={form.isClearance} onChange={(e) => set("isClearance", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--harvest)]" />
                  <span>
                    <span className="block text-sm font-semibold">Clearance sale</span>
                    <span className="block text-sm text-muted">Mark produce that needs to sell quickly.</span>
                  </span>
                </label>
              </fieldset>

              <button type="submit" disabled={saving || uploading} className={cn(btnPrimary, "w-full py-4 text-base")}>
                {uploading ? "Waiting for the photo..." : saving ? "Saving..." : editingId ? "Save changes" : "List product"}
              </button>
            </form>

            <div className="lg:col-span-3">
              {products.length === 0 ? (
                <EmptyState icon={Plant} title="No products yet" text="Fill in the form to list your first product. Buyers see it as soon as you save." />
              ) : (
                <ul className="space-y-3">
                  {products.map((p) => (
                    <li
                      key={p.id}
                      className={cn(card, "flex items-center gap-4 p-3 pr-4", editingId === p.id && "border-harvest")}
                    >
                      <ProductThumb src={p.image} alt={p.name} className="h-16 w-16 shrink-0 rounded-2xl" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{p.name}</p>
                        <p className="truncate text-sm text-muted">
                          {formatNaira(p.price)} per {(p.stockUnit || "crate").toLowerCase()}, from {p.location}
                        </p>
                        <div className="mt-1 flex gap-1.5">
                          {p.isCluster && <span className="rounded-full bg-leaf/15 px-2 py-0.5 text-xs font-bold text-leaf">Shareable</span>}
                          {p.tag === "distress" && <span className="rounded-full bg-harvest/15 px-2 py-0.5 text-xs font-bold text-harvest-deep">Clearance</span>}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          aria-label={`Edit ${p.name}`}
                          className="grid h-10 w-10 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-ink"
                        >
                          <PencilSimple size={18} weight="duotone" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          onBlur={() => confirmDeleteId === p.id && setConfirmDeleteId(null)}
                          aria-label={confirmDeleteId === p.id ? `Tap again to delete ${p.name}` : `Delete ${p.name}`}
                          className={cn(
                            "flex h-10 items-center justify-center gap-1 rounded-full text-sm font-bold transition-colors",
                            confirmDeleteId === p.id ? "bg-chili px-3 text-white" : "w-10 text-muted hover:bg-chili/10 hover:text-chili"
                          )}
                        >
                          <Trash size={18} weight="duotone" />
                          {confirmDeleteId === p.id && "Delete?"}
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <div className="space-y-3">
            <p className="flex items-start gap-2 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">
              <Info size={18} weight="duotone" className="mt-0.5 shrink-0 text-leaf" /> {ESCROW_NOTE}
            </p>
            {orders.length === 0 ? (
              <EmptyState icon={Receipt} title="No orders yet" text="When buyers check out, their orders show up here." />
            ) : (
              <ul className="space-y-3">
                {[...orders]
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map((o) => {
                    const isReleased = escrowOf(o) === "released";
                    return (
                      <li key={o.id} className={cn(card, "flex flex-wrap items-start justify-between gap-3 p-5")}>
                        <div className="min-w-0">
                          <p className="text-sm text-muted">Order {o.id}, {formatDate(o.date)}</p>
                          <p className="mt-1 font-semibold">{o.items}</p>
                          <p className="mt-0.5 text-sm text-muted">
                            Bought by {o.buyer}{o.dropoffName ? `, collecting at ${o.dropoffName}` : ""}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-xl font-extrabold tabular-nums">{formatNaira(Number(o.amount))}</p>
                          <div className="mt-1 flex flex-wrap justify-end gap-1.5">
                            <StatusPill status={o.status} />
                            <span className={cn(
                              "inline-block rounded-full px-3 py-1 text-xs font-bold",
                              isReleased ? "bg-leaf/15 text-leaf" : "bg-surface-2 text-muted"
                            )}>
                              {isReleased ? "Paid to you" : "In escrow"}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        )}

        {/* REVIEWS */}
        {tab === "reviews" &&
          (reviews.length === 0 ? (
            <EmptyState icon={ChatCircleText} title="No reviews yet" text="Reviews from buyers will appear here as soon as they post them." />
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {reviews.map((r, i) => (
                <li key={r.id ?? i} className={cn(card, "p-5")}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">{r.name}</p>
                    <span className="flex text-harvest" aria-label={`${r.stars} out of 5 stars`}>
                      {Array.from({ length: 5 }, (_, s) => (
                        <Star key={s} size={16} weight={s < r.stars ? "fill" : "regular"} />
                      ))}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-ink/90">{r.comment}</p>
                  <p className="mt-3 text-xs text-muted">{formatDate(r.date)}</p>
                </li>
              ))}
            </ul>
          ))}
      </section>
    </main>
  );
}

// useSearchParams (inside useTabParam) needs a Suspense boundary
export default function SellPage() {
  return (
    <Suspense fallback={null}>
      <SellDashboard />
    </Suspense>
  );
}