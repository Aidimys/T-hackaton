import { createAnimalReportPdf } from "@/lib/pdf";
import { getAnimalReport } from "@/lib/data";

export async function GET(
  _request: Request,
  context: RouteContext<"/api/animals/[id]/report.pdf">,
) {
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json({ error: "Питомец не найден." }, { status: 404 });
  }

  try {
    const report = await getAnimalReport(id);
    if (!report) return Response.json({ error: "Питомец не найден." }, { status: 404 });

    const pdf = await createAnimalReportPdf(report);
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="animal-${id}-report.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Unable to generate animal report PDF:", error);
    return Response.json(
      { error: "Не удалось сформировать отчёт. Проверьте SQL-миграцию и подключение." },
      { status: 500 },
    );
  }
}
