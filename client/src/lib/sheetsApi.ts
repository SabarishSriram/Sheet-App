
// Utility functions for Google Sheets API
export async function getRows() {
  // Use the server port 8787 (server .env updated to PORT=8787)
  const res = await fetch("http://localhost:8787/rows");
  if (!res.ok) throw new Error("Failed to fetch rows");
  return await res.json();
}

export async function addRow(value: Record<string,string>) {
  const res = await fetch("http://localhost:8787/rows", {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body && body.error ? body.error : `Add row failed (${res.status})`;
    const err: any = new Error(msg);
    err.response = { status: res.status, data: body };
    throw err;
  }
  return await res.json();
}

export async function updateRow(rowNumber: number, value: Record<string,string>) {
  // PATCH endpoint to update a row by its row number
  const res = await fetch(`http://localhost:8787/rows/${rowNumber}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = body && body.error ? body.error : `Update row failed (${res.status})`;
    const err: any = new Error(msg);
    err.response = { status: res.status, data: body };
    throw err;
  }
  return await res.json();
}
