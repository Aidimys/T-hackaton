import "server-only";
import PDFDocument from "pdfkit";
import path from "node:path";
import type { AnimalReport } from "@/lib/types";

const fontPath = path.join(
  process.cwd(),
  "node_modules",
  "pdfmake",
  "build",
  "fonts",
  "Roboto",
  "Roboto-Regular.ttf",
);

function money(amount: number) {
  return `${amount.toFixed(2)} BYN`;
}

export async function createAnimalReportPdf(report: AnimalReport) {
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  doc.font(fontPath);

  const chunks: Buffer[] = [];
  const output = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  doc.fontSize(22).text("Дай лапу", { continued: false });
  doc.moveDown(0.5);
  doc.fontSize(17).text(`Отчёт по питомцу: ${report.animal.name}`);
  doc.moveDown(0.3);
  doc.fontSize(10).text(`Сформирован: ${new Date().toLocaleDateString("ru-BY")}`);
  doc.moveDown();
  doc.fontSize(12).text(`Собрано: ${money(report.collected)}`);
  doc.text(`Потрачено на корм: ${money(report.spentOnFeed)}`);
  doc.text(`Потрачено на лечение: ${money(report.spentOnTreatment)}`);
  doc.text(
    `Остаток после учтённых расходов: ${money(
      report.collected - report.spentOnFeed - report.spentOnTreatment,
    )}`,
  );
  doc.moveDown();
  doc.fontSize(15).text("Расходы", { underline: true });
  doc.moveDown(0.4);

  if (report.spendings.length === 0) {
    doc.fontSize(11).text("Расходы пока не добавлены.");
  } else {
    for (const spending of report.spendings) {
      const category = spending.category === "feed" ? "Корм" : "Лечение";
      const date = new Date(spending.spentAt).toLocaleDateString("ru-BY");
      doc
        .fontSize(11)
        .text(`${date} · ${category} · ${money(spending.amount)}`);
      if (spending.description) {
        doc.fontSize(10).fillColor("#585958").text(spending.description);
        doc.fillColor("#000000");
      }
      doc.moveDown(0.35);
    }
  }

  doc.end();
  return output;
}
