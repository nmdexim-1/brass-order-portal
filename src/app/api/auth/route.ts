import { NextRequest, NextResponse } from "next/server";
import { findRecordByField } from "@/lib/airtable";
import { Client } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();

    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const client = await findRecordByField<Client>(
      "Clients",
      "Email",
      email.trim().toLowerCase()
    );

    if (!client) {
      return NextResponse.json(
        { error: "No account found with this email. Please contact the supplier." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      clientId: client.id,
      clientName: client.fields["Client Name"],
      contactPerson: client.fields["Contact Person"],
      email: client.fields.Email,
    });
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
