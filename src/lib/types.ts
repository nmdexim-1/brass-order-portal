export interface InventoryItem {
  "Item Name": string;
  Description?: string;
  Status?: string;
  Image?: Array<{
    id: string;
    url: string;
    filename: string;
    width: number;
    height: number;
    thumbnails?: {
      small?: { url: string; width: number; height: number };
      large?: { url: string; width: number; height: number };
      full?: { url: string; width: number; height: number };
    };
  }>;
  SKU?: string;
  Category?: string;
  "Unit Price"?: number;
  "Stock Quantity"?: number;
  Orders?: string[];
}

export interface Client {
  "Client Name": string;
  "Contact Person"?: string;
  Email?: string;
  Phone?: string;
  Address?: string;
  Orders?: string[];
}

export interface Order {
  "Order Reference": string;
  "Order Date"?: string;
  Client?: string[];
  Item?: string[];
  "Quantity Ordered"?: number;
  "Order Status"?: string;
  Notes?: string;
}

export interface CartItem {
  recordId: string;
  itemName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
  imageUrl?: string;
}
