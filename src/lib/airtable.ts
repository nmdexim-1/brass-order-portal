const PAT = process.env.AIRTABLE_PAT!;
const BASE_ID = process.env.AIRTABLE_BASE_ID!;
const BASE_URL = `https://api.airtable.com/v0/${BASE_ID}`;

const headers = {
  Authorization: `Bearer ${PAT}`,
  "Content-Type": "application/json",
};

export interface AirtableRecord<T = Record<string, unknown>> {
  id: string;
  fields: T;
  createdTime: string;
}

interface AirtableListResponse<T> {
  records: AirtableRecord<T>[];
  offset?: string;
}

export async function listRecords<T = Record<string, unknown>>(
  table: string,
  params?: Record<string, string>
): Promise<AirtableRecord<T>[]> {
  const url = new URL(`${BASE_URL}/${encodeURIComponent(table)}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  const allRecords: AirtableRecord<T>[] = [];
  let offset: string | undefined;

  do {
    if (offset) url.searchParams.set("offset", offset);
    const res = await fetch(url.toString(), { headers, cache: "no-store" });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Airtable error: ${res.status} - ${err}`);
    }
    const data: AirtableListResponse<T> = await res.json();
    allRecords.push(...data.records);
    offset = data.offset;
  } while (offset);

  return allRecords;
}

export async function getRecord<T = Record<string, unknown>>(
  table: string,
  recordId: string
): Promise<AirtableRecord<T>> {
  const res = await fetch(
    `${BASE_URL}/${encodeURIComponent(table)}/${recordId}`,
    { headers, cache: "no-store" }
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Airtable error: ${res.status} - ${err}`);
  }
  return res.json();
}

export async function createRecord<T = Record<string, unknown>>(
  table: string,
  fields: Record<string, unknown>
): Promise<AirtableRecord<T>> {
  const res = await fetch(`${BASE_URL}/${encodeURIComponent(table)}`, {
    method: "POST",
    headers,
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Airtable error: ${res.status} - ${err}`);
  }
  return res.json();
}

export async function updateRecord<T = Record<string, unknown>>(
  table: string,
  recordId: string,
  fields: Record<string, unknown>
): Promise<AirtableRecord<T>> {
  const res = await fetch(
    `${BASE_URL}/${encodeURIComponent(table)}/${recordId}`,
    {
      method: "PATCH",
      headers,
      body: JSON.stringify({ fields }),
    }
  );
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Airtable error: ${res.status} - ${err}`);
  }
  return res.json();
}

export async function findRecordByField<T = Record<string, unknown>>(
  table: string,
  fieldName: string,
  value: string
): Promise<AirtableRecord<T> | null> {
  const records = await listRecords<T>(table, {
    filterByFormula: `{${fieldName}} = "${value}"`,
    maxRecords: "1",
  });
  return records.length > 0 ? records[0] : null;
}
