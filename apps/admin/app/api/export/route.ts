import { NextResponse } from "next/server";
import { queryRows } from "@oxongames/db";
import * as XLSX from "xlsx";
import { requireSession } from "../../lib/auth";
import { jsonError } from "../../lib/http";

type ExportRow = {
  game_name: string;
  cpi: number | null;
  firebase_d1: number | null;
  ltv: number | null;
};

export async function GET(request: Request) {
  try {
    await requireSession();
    const { searchParams } = new URL(request.url);
    const rows = await queryRows<ExportRow>(
      `SELECT g.name AS game_name, mm.cpi, mm.firebase_d1, mm.ltv
       FROM games g
       LEFT JOIN marketing_metrics mm ON mm.game_id = g.id
       ORDER BY g.name`
    );

    if (searchParams.get("format") === "xlsx") {
      const sheet = XLSX.utils.json_to_sheet(rows.map((row) => ({
        "Game Name": row.game_name,
        CPI: row.cpi ?? "",
        D1: row.firebase_d1 ?? "",
        LTV: row.ltv ?? ""
      })));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Metrics");
      const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }) as Buffer;
      return new NextResponse(new Uint8Array(buffer), {
        headers: {
          "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "content-disposition": "attachment; filename=oxongames-metrics.xlsx"
        }
      });
    }

    const csv = [
      ["Game Name", "CPI", "D1", "LTV"],
      ...rows.map((row) => [row.game_name, row.cpi ?? "", row.firebase_d1 ?? "", row.ltv ?? ""])
    ]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");

    return new NextResponse(csv, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": "attachment; filename=oxongames-metrics.csv"
      }
    });
  } catch (error) {
    return jsonError(error);
  }
}
