import ExcelJS from "exceljs";

import { addSheet } from "~/server/lib/class-record-xlsx";
import { api } from "~/trpc/server";
import { withoutPlaceholders } from "~/server/lib/class-record";

/** Class record as an Excel file: ?section=<id>. Non-TLE classes get a sheet per term. */
export async function GET(request: Request) {
  const sectionId = new URL(request.url).searchParams.get("section");
  if (!sectionId) return new Response("Missing section.", { status: 400 });
  try {
    const first = withoutPlaceholders(
      await api.grading.classRecord({ sectionId, term: 1 }),
    );
    const book = new ExcelJS.Workbook();
    book.creator = "Momo Smart";
    addSheet(book, first);
    if (!first.singleTerm) {
      for (const term of [2, 3])
        addSheet(
          book,
          withoutPlaceholders(
            await api.grading.classRecord({ sectionId, term }),
          ),
        );
    }
    const buffer = await book.xlsx.writeBuffer();
    const name = `Class-record-${first.section}-${first.course}`
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return new Response(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${name}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new Response("You can't download this class record.", {
      status: 403,
    });
  }
}
