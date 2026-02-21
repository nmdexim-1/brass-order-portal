import { NextResponse } from "next/server";
import { listRecords } from "@/lib/airtable";
import { InventoryItem } from "@/lib/types";

export async function GET() {
  try {
    const records = await listRecords<InventoryItem>("Inventory");

    const items = records.map((r) => ({
      id: r.id,
      name: r.fields["Item Name"],
      description: r.fields.Description || "",
      status: r.fields.Status || "",
      image: r.fields.Image?.[0]?.thumbnails?.large?.url || r.fields.Image?.[0]?.url || null,
      imageFull: r.fields.Image?.[0]?.url || null,
      sku: r.fields.SKU || "",
      category: r.fields.Category || "Uncategorized",
      unitPrice: r.fields["Unit Price"] || 0,
      stockQuantity: r.fields["Stock Quantity"] || 0,
    }));

    // Extract unique categories
    const categories = [...new Set(items.map((i) => i.category))].sort();

    return NextResponse.json({ items, categories });
  } catch (error) {
    console.error("Inventory error:", error);
    return NextResponse.json(
      { error: "Failed to load inventory" },
      { status: 500 }
    );
  }
}
