import { NextRequest, NextResponse } from "next/server";
import { listRecords, createRecord, getRecord, updateRecord } from "@/lib/airtable";
import { Order, InventoryItem } from "@/lib/types";

// GET: Fetch orders for a specific client
export async function GET(req: NextRequest) {
  try {
    const clientName = req.nextUrl.searchParams.get("clientName");

    if (!clientName) {
      return NextResponse.json(
        { error: "clientName is required" },
        { status: 400 }
      );
    }

    // Airtable linked record fields resolve to the primary field value in formulas,
    // so we filter by client name (the primary field of the Clients table).
    const records = await listRecords<Order>("Orders", {
      filterByFormula: `FIND("${clientName}", ARRAYJOIN({Client}))`,
      "sort[0][field]": "Order Date",
      "sort[0][direction]": "desc",
    });

    // Resolve item names for each order
    const orders = await Promise.all(
      records.map(async (r) => {
        let itemName = "Unknown Item";
        if (r.fields.Item && r.fields.Item.length > 0) {
          try {
            const itemRecord = await getRecord<InventoryItem>(
              "Inventory",
              r.fields.Item[0]
            );
            itemName = itemRecord.fields["Item Name"];
          } catch {
            // Item may have been deleted
          }
        }

        return {
          id: r.id,
          orderReference: r.fields["Order Reference"],
          orderDate: r.fields["Order Date"],
          itemName,
          itemId: r.fields.Item?.[0] || null,
          quantity: r.fields["Quantity Ordered"] || 0,
          status: r.fields["Order Status"] || "Pending",
          notes: r.fields.Notes || "",
        };
      })
    );

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Orders fetch error:", error);
    return NextResponse.json(
      { error: "Failed to load orders" },
      { status: 500 }
    );
  }
}

// POST: Create new orders (supports multiple items in one submission)
export async function POST(req: NextRequest) {
  try {
    const { clientId, items } = await req.json();

    if (!clientId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "clientId and items array are required" },
        { status: 400 }
      );
    }

    const today = new Date().toISOString().split("T")[0];
    const orderPrefix = `ORD-${Date.now().toString(36).toUpperCase()}`;

    // Pre-fetch all inventory items to validate stock
    const inventoryChecks = await Promise.all(
      items.map(async (item: { itemId: string; quantity: number; notes?: string }) => {
        const record = await getRecord<InventoryItem>("Inventory", item.itemId);
        const currentStock = record.fields["Stock Quantity"] || 0;
        return {
          ...item,
          currentStock,
          itemName: record.fields["Item Name"],
        };
      })
    );

    // Check for insufficient stock
    const insufficientStock = inventoryChecks.filter(
      (item) => item.quantity > item.currentStock
    );
    if (insufficientStock.length > 0) {
      const details = insufficientStock
        .map((item) => `${item.itemName}: requested ${item.quantity}, available ${item.currentStock}`)
        .join("; ");
      return NextResponse.json(
        { error: `Insufficient stock: ${details}` },
        { status: 400 }
      );
    }

    // Create orders and decrement stock
    const createdOrders = await Promise.all(
      inventoryChecks.map(async (item, index: number) => {
        const orderRef = items.length === 1
          ? orderPrefix
          : `${orderPrefix}-${(index + 1).toString().padStart(2, "0")}`;

        // Create the order record
        const order = await createRecord("Orders", {
          "Order Reference": orderRef,
          "Order Date": today,
          Client: [clientId],
          Item: [item.itemId],
          "Quantity Ordered": item.quantity,
          "Order Status": "Pending",
          Notes: item.notes || "",
        });

        // Decrement inventory stock
        const newStock = item.currentStock - item.quantity;
        await updateRecord("Inventory", item.itemId, {
          "Stock Quantity": newStock,
        });

        return order;
      })
    );

    return NextResponse.json({
      success: true,
      orderCount: createdOrders.length,
      orderReferences: createdOrders.map(
        (o) => o.fields["Order Reference"] || "Created"
      ),
    });
  } catch (error) {
    console.error("Order creation error:", error);
    return NextResponse.json(
      { error: "Failed to create orders" },
      { status: 500 }
    );
  }
}

// PATCH: Update order quantity (only allowed for Pending orders)
export async function PATCH(req: NextRequest) {
  try {
    const { orderId, newQuantity } = await req.json();

    if (!orderId || !newQuantity || newQuantity < 1) {
      return NextResponse.json(
        { error: "orderId and a valid newQuantity are required" },
        { status: 400 }
      );
    }

    // Fetch the existing order
    const order = await getRecord<Order>("Orders", orderId);
    const status = order.fields["Order Status"] || "Pending";

    if (status !== "Pending") {
      return NextResponse.json(
        { error: `Cannot edit an order with status "${status}". Only Pending orders can be modified.` },
        { status: 400 }
      );
    }

    const oldQuantity = order.fields["Quantity Ordered"] || 0;
    const quantityDiff = newQuantity - oldQuantity;

    // Get the inventory item to check/adjust stock
    const itemId = order.fields.Item?.[0];
    if (!itemId) {
      return NextResponse.json(
        { error: "Order has no linked inventory item" },
        { status: 400 }
      );
    }

    const inventoryRecord = await getRecord<InventoryItem>("Inventory", itemId);
    const currentStock = inventoryRecord.fields["Stock Quantity"] || 0;

    // If increasing quantity, check stock availability
    if (quantityDiff > 0 && quantityDiff > currentStock) {
      return NextResponse.json(
        {
          error: `Insufficient stock. Only ${currentStock} additional units available.`,
        },
        { status: 400 }
      );
    }

    // Update the order quantity
    await updateRecord("Orders", orderId, {
      "Quantity Ordered": newQuantity,
    });

    // Adjust inventory: subtract diff (positive = reduce stock, negative = restore stock)
    const newStock = currentStock - quantityDiff;
    await updateRecord("Inventory", itemId, {
      "Stock Quantity": newStock,
    });

    return NextResponse.json({
      success: true,
      oldQuantity,
      newQuantity,
      stockAdjusted: quantityDiff,
    });
  } catch (error) {
    console.error("Order update error:", error);
    return NextResponse.json(
      { error: "Failed to update order" },
      { status: 500 }
    );
  }
}
