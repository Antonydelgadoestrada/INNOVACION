import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import Papa from "papaparse";
import ExcelJS from "exceljs";

export interface AdminReportData {
  generatedAt: string;
  totalInstitutions: number;
  approvedInstitutions: number;
  pendingInstitutions: number;
  suspendedInstitutions: number;
  totalCredentials: number;
  totalVerifications: number;
  validVerifications: number;
  alteredVerifications: number;
  revokedVerifications: number;
  unrecognizedVerifications: number;
  institutions: Array<{
    name: string;
    ruc: string;
    email: string;
    status: string;
    credentialsCount: number;
    createdAt: string;
  }>;
  auditLogs: Array<{
    user: string;
    role: string;
    action: string;
    detail: string;
    timestamp: string;
  }>;
}

export interface InstitutionReportData {
  institutionName: string;
  institutionRuc: string;
  institutionEmail: string;
  institutionStatus: string;
  generatedAt: string;
  totalIssued: number;
  activeCount: number;
  revokedCount: number;
  totalVerifications: number;
  credentials: Array<{
    id: string;
    recipientName: string;
    recipientIdMasked: string;
    recipientEmail: string;
    programName: string;
    credentialType: string;
    issueDate: string;
    status: string;
    revokeReason?: string | null;
    dataHash: string;
    txHash?: string | null;
  }>;
}

// Colores institucionales
const primaryTeal = rgb(0.05, 0.58, 0.53);   // #0d9488
const darkNavy = rgb(0.06, 0.09, 0.16);     // #0f172a
const slateMuted = rgb(0.39, 0.45, 0.55);   // #64748b
const lightBg = rgb(0.95, 0.96, 0.98);      // #f1f5f9
const borderGray = rgb(0.85, 0.88, 0.92);   // #e2e8f0
const emeraldText = rgb(0.06, 0.55, 0.35);  // #0f766e
const amberText = rgb(0.75, 0.45, 0.05);    // #b45309
const roseText = rgb(0.75, 0.15, 0.25);     // #be123c

/**
 * Genera el documento PDF formal del Reporte Ejecutivo del Administrador
 */
export async function generateAdminPdfReport(data: AdminReportData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("VeriChain - Reporte Ejecutivo de Gobernanza y Auditoría");
  pdfDoc.setAuthor("VeriChain Administration System");
  pdfDoc.setSubject("Métricas globales, instituciones y seguridad criptográfica");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  let page = pdfDoc.addPage([595.28, 841.89]); // A4 Portrait
  const { width, height } = page.getSize();
  let currentY = height - 50;

  const drawHeader = (currentPage: any, pageNum: number) => {
    // Barra superior decorativa
    currentPage.drawRectangle({
      x: 40,
      y: height - 35,
      width: width - 80,
      height: 4,
      color: primaryTeal,
    });

    currentPage.drawText("VERICHAIN • PLATAFORMA DE CREDENCIALES BLOCKCHAIN", {
      x: 40,
      y: height - 50,
      size: 9,
      font: fontBold,
      color: primaryTeal,
    });

    currentPage.drawText(`Página ${pageNum}`, {
      x: width - 85,
      y: height - 50,
      size: 8,
      font: fontRegular,
      color: slateMuted,
    });
  };

  let pageIndex = 1;
  drawHeader(page, pageIndex);
  currentY -= 35;

  // Título del reporte
  page.drawText("REPORTE EJECUTIVO DE GOBERNANZA Y AUDITORÍA", {
    x: 40,
    y: currentY,
    size: 16,
    font: fontBold,
    color: darkNavy,
  });
  currentY -= 16;

  page.drawText(`Generado el: ${data.generatedAt} | Nivel de Acceso: ADMINISTRADOR GENERAL`, {
    x: 40,
    y: currentY,
    size: 9,
    font: fontRegular,
    color: slateMuted,
  });
  currentY -= 25;

  // Resumen de Métricas Globales (4 Cajas)
  const boxWidth = (width - 80 - 18) / 4;
  const metrics = [
    { label: "INSTITUCIONES", val: `${data.totalInstitutions}`, sub: `${data.approvedInstitutions} aprobadas` },
    { label: "CREDENCIALES", val: `${data.totalCredentials}`, sub: "En Blockchain" },
    { label: "VERIFICACIONES", val: `${data.totalVerifications}`, sub: "Consultas globales" },
    { label: "INTEGRIDAD", val: `${data.validVerifications}`, sub: `${data.alteredVerifications} alteradas / riesgo` },
  ];

  metrics.forEach((m, idx) => {
    const x = 40 + idx * (boxWidth + 6);
    page.drawRectangle({
      x,
      y: currentY - 50,
      width: boxWidth,
      height: 50,
      color: lightBg,
      borderColor: borderGray,
      borderWidth: 1,
    });

    page.drawText(m.label, {
      x: x + 8,
      y: currentY - 14,
      size: 7,
      font: fontBold,
      color: slateMuted,
    });

    page.drawText(m.val, {
      x: x + 8,
      y: currentY - 32,
      size: 14,
      font: fontBold,
      color: primaryTeal,
    });

    page.drawText(m.sub, {
      x: x + 8,
      y: currentY - 45,
      size: 6.5,
      font: fontRegular,
      color: slateMuted,
    });
  });

  currentY -= 70;

  // Desglose de Verificaciones
  page.drawText("1. ESTADO DE VERIFICACIONES PÚBLICAS Y SEGURIDAD", {
    x: 40,
    y: currentY,
    size: 11,
    font: fontBold,
    color: darkNavy,
  });
  currentY -= 18;

  const verifStats = [
    { name: "Válidas (Firma Ed25519 y Hash Verificados)", count: data.validVerifications, color: emeraldText },
    { name: "Alteradas (Adulteración detectada / Hash no coincide)", count: data.alteredVerifications, color: amberText },
    { name: "Revocadas (Anuladas en Blockchain por Institución)", count: data.revokedVerifications, color: roseText },
    { name: "No Reconocidas (Identificador no existente / Formato inválido)", count: data.unrecognizedVerifications, color: slateMuted },
  ];

  verifStats.forEach((v) => {
    page.drawText(`•  ${v.name}:`, {
      x: 50,
      y: currentY,
      size: 8.5,
      font: fontRegular,
      color: darkNavy,
    });
    page.drawText(`${v.count} consultas`, {
      x: 450,
      y: currentY,
      size: 8.5,
      font: fontBold,
      color: v.color,
    });
    currentY -= 14;
  });

  currentY -= 15;

  // 2. Tabla de Instituciones Registradas
  page.drawText("2. REGISTRO Y ESTADO DE INSTITUCIONES EDUCATIVAS", {
    x: 40,
    y: currentY,
    size: 11,
    font: fontBold,
    color: darkNavy,
  });
  currentY -= 18;

  // Cabecera tabla instituciones
  page.drawRectangle({
    x: 40,
    y: currentY - 16,
    width: width - 80,
    height: 18,
    color: darkNavy,
  });

  page.drawText("INSTITUCIÓN", { x: 48, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("RUC", { x: 230, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("ESTADO", { x: 310, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("EMITIDAS", { x: 380, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("FECHA REGISTRO", { x: 440, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  currentY -= 22;

  // Filas instituciones
  for (const inst of data.institutions) {
    if (currentY < 60) {
      page = pdfDoc.addPage([595.28, 841.89]);
      pageIndex++;
      drawHeader(page, pageIndex);
      currentY = height - 80;
    }

    const shortName = inst.name.length > 32 ? inst.name.slice(0, 30) + "..." : inst.name;
    page.drawText(shortName, { x: 48, y: currentY, size: 8, font: fontRegular, color: darkNavy });
    page.drawText(inst.ruc, { x: 230, y: currentY, size: 8, font: fontRegular, color: darkNavy });
    
    const statusColor = inst.status === "APPROVED" ? emeraldText : inst.status === "PENDING" ? amberText : roseText;
    page.drawText(inst.status, { x: 310, y: currentY, size: 7.5, font: fontBold, color: statusColor });
    page.drawText(`${inst.credentialsCount}`, { x: 395, y: currentY, size: 8, font: fontBold, color: primaryTeal });
    page.drawText(inst.createdAt.split("T")[0] || inst.createdAt, { x: 440, y: currentY, size: 7.5, font: fontRegular, color: slateMuted });

    // Línea divisoria
    page.drawLine({
      start: { x: 40, y: currentY - 4 },
      end: { x: width - 40, y: currentY - 4 },
      thickness: 0.5,
      color: borderGray,
    });

    currentY -= 16;
  }

  currentY -= 15;

  // 3. Tabla de Logs de Auditoría
  if (currentY < 120) {
    page = pdfDoc.addPage([595.28, 841.89]);
    pageIndex++;
    drawHeader(page, pageIndex);
    currentY = height - 80;
  }

  page.drawText("3. TRAZABILIDAD Y REGISTRO DE AUDITORÍA RECIENTE (RF-15)", {
    x: 40,
    y: currentY,
    size: 11,
    font: fontBold,
    color: darkNavy,
  });
  currentY -= 18;

  // Cabecera tabla auditoría
  page.drawRectangle({
    x: 40,
    y: currentY - 16,
    width: width - 80,
    height: 18,
    color: darkNavy,
  });

  page.drawText("FECHA / HORA", { x: 48, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("USUARIO", { x: 140, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("ACCIÓN", { x: 270, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("DETALLE DE OPERACIÓN", { x: 340, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  currentY -= 22;

  for (const log of data.auditLogs.slice(0, 15)) {
    if (currentY < 50) {
      page = pdfDoc.addPage([595.28, 841.89]);
      pageIndex++;
      drawHeader(page, pageIndex);
      currentY = height - 80;
    }

    const shortDate = log.timestamp.split("T")[0] + " " + (log.timestamp.split("T")[1]?.slice(0, 5) || "");
    const shortUser = log.user.length > 22 ? log.user.slice(0, 20) + "..." : log.user;
    const shortDetail = log.detail.length > 38 ? log.detail.slice(0, 36) + "..." : log.detail;

    page.drawText(shortDate, { x: 48, y: currentY, size: 7, font: fontRegular, color: slateMuted });
    page.drawText(shortUser, { x: 140, y: currentY, size: 7.5, font: fontRegular, color: darkNavy });
    page.drawText(log.action, { x: 270, y: currentY, size: 7.5, font: fontBold, color: primaryTeal });
    page.drawText(shortDetail, { x: 340, y: currentY, size: 7.5, font: fontRegular, color: darkNavy });

    page.drawLine({
      start: { x: 40, y: currentY - 4 },
      end: { x: width - 40, y: currentY - 4 },
      thickness: 0.5,
      color: borderGray,
    });

    currentY -= 15;
  }

  // Pie de página de cierre
  if (currentY < 40) {
    page = pdfDoc.addPage([595.28, 841.89]);
    pageIndex++;
    drawHeader(page, pageIndex);
    currentY = height - 80;
  }

  page.drawText("Documento oficial generado por la Plataforma VeriChain • Firma Digital Ed25519 y Evidencia en Blockchain", {
    x: 40,
    y: 30,
    size: 7,
    font: fontOblique,
    color: slateMuted,
  });

  return await pdfDoc.save();
}

/**
 * Genera el documento PDF formal del Reporte Institucional de Credenciales
 */
export async function generateInstitutionPdfReport(data: InstitutionReportData): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Reporte de Credenciales - ${data.institutionName}`);
  pdfDoc.setAuthor(data.institutionName);
  pdfDoc.setSubject("Reporte oficial de credenciales emitidas con respaldo en Blockchain");

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  let page = pdfDoc.addPage([595.28, 841.89]); // A4 Portrait
  const { width, height } = page.getSize();
  let currentY = height - 50;

  const drawHeader = (currentPage: any, pageNum: number) => {
    currentPage.drawRectangle({
      x: 40,
      y: height - 35,
      width: width - 80,
      height: 4,
      color: primaryTeal,
    });

    currentPage.drawText(`${data.institutionName.toUpperCase()} • SISTEMA VERICHAIN`, {
      x: 40,
      y: height - 50,
      size: 9,
      font: fontBold,
      color: primaryTeal,
    });

    currentPage.drawText(`Página ${pageNum}`, {
      x: width - 85,
      y: height - 50,
      size: 8,
      font: fontRegular,
      color: slateMuted,
    });
  };

  let pageIndex = 1;
  drawHeader(page, pageIndex);
  currentY -= 35;

  // Encabezado institucional
  page.drawText("REPORTE OFICIAL DE EMISIÓN DE CREDENCIALES DIGITALES", {
    x: 40,
    y: currentY,
    size: 15,
    font: fontBold,
    color: darkNavy,
  });
  currentY -= 18;

  page.drawText(`Institución: ${data.institutionName} | RUC: ${data.institutionRuc} | Contacto: ${data.institutionEmail}`, {
    x: 40,
    y: currentY,
    size: 8.5,
    font: fontRegular,
    color: darkNavy,
  });
  currentY -= 14;

  page.drawText(`Fecha del informe: ${data.generatedAt} | Estado Institucional: ${data.institutionStatus}`, {
    x: 40,
    y: currentY,
    size: 8,
    font: fontRegular,
    color: slateMuted,
  });
  currentY -= 25;

  // Cajas de Estadísticas (4 Cajas)
  const boxWidth = (width - 80 - 18) / 4;
  const metrics = [
    { label: "TOTAL EMITIDAS", val: `${data.totalIssued}`, sub: "Registradas" },
    { label: "ACTIVAS / VÁLIDAS", val: `${data.activeCount}`, sub: "En regla" },
    { label: "REVOCADAS", val: `${data.revokedCount}`, sub: "Anuladas" },
    { label: "VERIFICACIONES", val: `${data.totalVerifications}`, sub: "Consultas públicas" },
  ];

  metrics.forEach((m, idx) => {
    const x = 40 + idx * (boxWidth + 6);
    page.drawRectangle({
      x,
      y: currentY - 50,
      width: boxWidth,
      height: 50,
      color: lightBg,
      borderColor: borderGray,
      borderWidth: 1,
    });

    page.drawText(m.label, {
      x: x + 8,
      y: currentY - 14,
      size: 7,
      font: fontBold,
      color: slateMuted,
    });

    page.drawText(m.val, {
      x: x + 8,
      y: currentY - 32,
      size: 14,
      font: fontBold,
      color: primaryTeal,
    });

    page.drawText(m.sub, {
      x: x + 8,
      y: currentY - 45,
      size: 6.5,
      font: fontRegular,
      color: slateMuted,
    });
  });

  currentY -= 75;

  // Título de la tabla
  page.drawText("LISTADO DETALLADO DE CERTIFICADOS Y GRADOS EMITIDOS", {
    x: 40,
    y: currentY,
    size: 11,
    font: fontBold,
    color: darkNavy,
  });
  currentY -= 18;

  // Cabecera tabla credenciales
  page.drawRectangle({
    x: 40,
    y: currentY - 16,
    width: width - 80,
    height: 18,
    color: darkNavy,
  });

  page.drawText("TITULAR / DNI", { x: 48, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("PROGRAMA O TÍTULO", { x: 175, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("TIPO", { x: 330, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("FECHA EMISIÓN", { x: 395, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  page.drawText("ESTADO", { x: 470, y: currentY - 12, size: 7.5, font: fontBold, color: rgb(1, 1, 1) });
  currentY -= 22;

  if (data.credentials.length === 0) {
    page.drawText("No se encontraron credenciales emitidas con los filtros seleccionados.", {
      x: 48,
      y: currentY,
      size: 9,
      font: fontOblique,
      color: slateMuted,
    });
    currentY -= 20;
  }

  for (const cred of data.credentials) {
    if (currentY < 60) {
      page = pdfDoc.addPage([595.28, 841.89]);
      pageIndex++;
      drawHeader(page, pageIndex);
      currentY = height - 80;
    }

    const shortRecipient = cred.recipientName.length > 24 ? cred.recipientName.slice(0, 22) + ".." : cred.recipientName;
    const shortProgram = cred.programName.length > 28 ? cred.programName.slice(0, 26) + ".." : cred.programName;
    const statusColor = cred.status === "ACTIVE" ? emeraldText : roseText;
    const statusLabel = cred.status === "ACTIVE" ? "ACTIVA" : "REVOCADA";

    page.drawText(shortRecipient, { x: 48, y: currentY, size: 7.5, font: fontBold, color: darkNavy });
    page.drawText(cred.recipientIdMasked, { x: 48, y: currentY - 9, size: 6.5, font: fontRegular, color: slateMuted });

    page.drawText(shortProgram, { x: 175, y: currentY, size: 7.5, font: fontRegular, color: darkNavy });
    page.drawText(cred.credentialType, { x: 330, y: currentY, size: 7.5, font: fontRegular, color: slateMuted });
    page.drawText(cred.issueDate, { x: 395, y: currentY, size: 7.5, font: fontRegular, color: slateMuted });
    page.drawText(statusLabel, { x: 470, y: currentY, size: 7.5, font: fontBold, color: statusColor });

    // Línea divisoria
    page.drawLine({
      start: { x: 40, y: currentY - 13 },
      end: { x: width - 40, y: currentY - 13 },
      thickness: 0.5,
      color: borderGray,
    });

    currentY -= 24;
  }

  // Footer
  page.drawText("Certificado y verificado criptográficamente mediante Blockchain y firmas digitales Ed25519.", {
    x: 40,
    y: 30,
    size: 7,
    font: fontOblique,
    color: slateMuted,
  });

  return await pdfDoc.save();
}

/**
 * Formatea una fecha ISO a formato legible en Perú (DD/MM/YYYY HH:mm)
 */
function formatExcelDate(isoOrDate: string, includeTime = true): string {
  if (!isoOrDate) return "-";
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  });
}

function translateStatus(status: string): string {
  switch (status) {
    case "APPROVED":
      return "APROBADA";
    case "PENDING":
      return "PENDIENTE";
    case "SUSPENDED":
      return "SUSPENDIDA";
    case "ACTIVE":
      return "ACTIVA";
    case "REVOKED":
      return "REVOCADA";
    default:
      return status;
  }
}

function applyStatusStyle(cell: ExcelJS.Cell, status: string) {
  const upper = status.toUpperCase();
  cell.alignment = { horizontal: "center", vertical: "middle" };
  if (upper === "APPROVED" || upper === "APROBADA" || upper === "ACTIVE" || upper === "ACTIVA") {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF166534" } };
  } else if (upper === "PENDING" || upper === "PENDIENTE") {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF92400E" } };
  } else if (upper === "SUSPENDED" || upper === "SUSPENDIDA" || upper === "REVOKED" || upper === "REVOCADA") {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFE4E6" } };
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF9F1239" } };
  }
}

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFE2E8F0" } },
  left: { style: "thin", color: { argb: "FFE2E8F0" } },
  bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
  right: { style: "thin", color: { argb: "FFE2E8F0" } },
};

function styleSheetBanner(
  sheet: ExcelJS.Worksheet,
  colCount: number,
  title: string,
  subtitle: string
) {
  sheet.mergeCells(1, 1, 1, colCount);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(1).height = 30;

  sheet.mergeCells(2, 1, 2, colCount);
  const subCell = sheet.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FFFFFFFF" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0D9488" } };
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sheet.getRow(2).height = 20;

  sheet.getRow(3).height = 10;
}

function styleTableHeader(row: ExcelJS.Row) {
  row.height = 26;
  row.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E293B" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = {
      top: { style: "thin", color: { argb: "FF1E293B" } },
      left: { style: "thin", color: { argb: "FF334155" } },
      right: { style: "thin", color: { argb: "FF334155" } },
      bottom: { style: "medium", color: { argb: "FF0D9488" } },
    };
  });
}

function styleDataRow(row: ExcelJS.Row, index: number) {
  row.height = 22;
  const isAlt = index % 2 === 1;
  row.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: isAlt ? "FFF8FAFC" : "FFFFFFFF" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left", wrapText: true };
    cell.border = THIN_BORDER;
  });
}

/**
 * Genera el archivo Excel (.xlsx) profesional para el Administrador
 */
export async function generateAdminXlsxReport(
  data: AdminReportData,
  scope: "institutions" | "audits" | "general"
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "VeriChain Platform";
  workbook.created = new Date();

  const addInstitutionsSheet = () => {
    const sheet = workbook.addWorksheet("Instituciones", {
      views: [{ state: "frozen", ySplit: 4 }],
    });

    sheet.columns = [
      { key: "idx", width: 6 },
      { key: "ruc", width: 16 },
      { key: "name", width: 40 },
      { key: "email", width: 32 },
      { key: "status", width: 16 },
      { key: "credentialsCount", width: 22 },
      { key: "createdAt", width: 20 },
    ];

    styleSheetBanner(
      sheet,
      7,
      "VERICHAIN — LISTADO OFICIAL DE INSTITUCIONES EDUCATIVAS",
      `Generado el ${data.generatedAt}  |  Total: ${data.totalInstitutions} instituciones (${data.approvedInstitutions} aprobadas, ${data.pendingInstitutions} pendientes, ${data.suspendedInstitutions} suspendidas)`
    );

    const headerRow = sheet.getRow(4);
    headerRow.values = [
      "N°",
      "RUC",
      "Institución Educativa",
      "Correo Institucional",
      "Estado",
      "Credenciales Emitidas",
      "Fecha de Registro",
    ];
    styleTableHeader(headerRow);

    data.institutions.forEach((inst, i) => {
      const row = sheet.addRow([
        i + 1,
        inst.ruc,
        inst.name,
        inst.email,
        translateStatus(inst.status),
        inst.credentialsCount,
        formatExcelDate(inst.createdAt),
      ]);
      styleDataRow(row, i);
      row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0D9488" } };
      row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
      applyStatusStyle(row.getCell(5), inst.status);
    });

    // Fila de totales
    const totalRow = sheet.addRow([
      "",
      "",
      "TOTAL GENERAL",
      `${data.institutions.length} instituciones registradas`,
      "",
      data.institutions.reduce((sum, x) => sum + x.credentialsCount, 0),
      "",
    ]);
    totalRow.height = 24;
    totalRow.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: "middle", horizontal: "left" };
    });
    totalRow.getCell(6).alignment = { horizontal: "center", vertical: "middle" };

    sheet.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: 4 + data.institutions.length, column: 7 },
    };
  };

  const addAuditsSheet = () => {
    const sheet = workbook.addWorksheet("Auditoría", {
      views: [{ state: "frozen", ySplit: 4 }],
    });

    sheet.columns = [
      { key: "idx", width: 6 },
      { key: "timestamp", width: 20 },
      { key: "user", width: 30 },
      { key: "role", width: 16 },
      { key: "action", width: 22 },
      { key: "detail", width: 55 },
    ];

    styleSheetBanner(
      sheet,
      6,
      "VERICHAIN — TRAZABILIDAD Y REGISTRO DE AUDITORÍA (RF-15)",
      `Generado el ${data.generatedAt}  |  Últimos ${data.auditLogs.length} eventos registrados en el sistema`
    );

    const headerRow = sheet.getRow(4);
    headerRow.values = [
      "N°",
      "Fecha y Hora",
      "Usuario",
      "Rol",
      "Acción",
      "Detalle de la Operación",
    ];
    styleTableHeader(headerRow);

    data.auditLogs.forEach((log, i) => {
      const row = sheet.addRow([
        i + 1,
        formatExcelDate(log.timestamp),
        log.user,
        log.role,
        log.action,
        log.detail,
      ]);
      styleDataRow(row, i);
      row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(4).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(5).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(5).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0D9488" } };
    });

    sheet.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: 4 + data.auditLogs.length, column: 6 },
    };
  };

  if (scope === "institutions") {
    addInstitutionsSheet();
  } else if (scope === "audits") {
    addAuditsSheet();
  } else {
    const summarySheet = workbook.addWorksheet("Resumen Ejecutivo", {
      views: [{ state: "frozen", ySplit: 4 }],
    });
    summarySheet.columns = [
      { key: "metric", width: 42 },
      { key: "value", width: 22 },
    ];

    styleSheetBanner(
      summarySheet,
      2,
      "VERICHAIN — RESUMEN EJECUTIVO DE LA PLATAFORMA",
      `Generado el ${data.generatedAt}`
    );

    const headerRow = summarySheet.getRow(4);
    headerRow.values = ["Indicador / Métrica Global", "Valor"];
    styleTableHeader(headerRow);

    const rows = [
      ["Total de Instituciones Registradas", data.totalInstitutions],
      ["Instituciones Aprobadas", data.approvedInstitutions],
      ["Instituciones Pendientes", data.pendingInstitutions],
      ["Instituciones Suspendidas", data.suspendedInstitutions],
      ["Total de Credenciales Emitidas", data.totalCredentials],
      ["Total de Verificaciones Realizadas", data.totalVerifications],
      ["Verificaciones Válidas", data.validVerifications],
      ["Verificaciones Alteradas (Riesgo)", data.alteredVerifications],
      ["Verificaciones Revocadas", data.revokedVerifications],
      ["Verificaciones No Reconocidas", data.unrecognizedVerifications],
    ];

    rows.forEach((r, i) => {
      const row = summarySheet.addRow(r);
      styleDataRow(row, i);
      row.getCell(2).alignment = { horizontal: "center", vertical: "middle" };
      row.getCell(2).font = { name: "Calibri", size: 11, bold: true, color: { argb: "FF0D9488" } };
    });

    addInstitutionsSheet();
    addAuditsSheet();
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Genera el archivo Excel (.xlsx) profesional para la Institución Emisora
 */
export async function generateInstitutionXlsxReport(
  data: InstitutionReportData
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = data.institutionName;
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Credenciales Emitidas", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  sheet.columns = [
    { key: "idx", width: 6 },
    { key: "recipientName", width: 30 },
    { key: "recipientIdMasked", width: 16 },
    { key: "recipientEmail", width: 30 },
    { key: "programName", width: 36 },
    { key: "credentialType", width: 16 },
    { key: "issueDate", width: 16 },
    { key: "status", width: 14 },
    { key: "revokeReason", width: 26 },
    { key: "id", width: 38 },
    { key: "dataHash", width: 28 },
    { key: "txHash", width: 28 },
  ];

  styleSheetBanner(
    sheet,
    12,
    `${data.institutionName.toUpperCase()} — REPORTE DE CREDENCIALES EMITIDAS`,
    `RUC: ${data.institutionRuc}  |  Generado el ${data.generatedAt}  |  Total: ${data.totalIssued} (${data.activeCount} activas, ${data.revokedCount} revocadas)  |  Verificaciones: ${data.totalVerifications}`
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = [
    "N°",
    "Titular",
    "Documento (DNI)",
    "Correo del Titular",
    "Programa Académico",
    "Tipo",
    "Fecha Emisión",
    "Estado",
    "Motivo Revocación",
    "ID de Credencial (UUID)",
    "Hash SHA-256 (Datos)",
    "Transacción Blockchain",
  ];
  styleTableHeader(headerRow);

  data.credentials.forEach((c, i) => {
    const row = sheet.addRow([
      i + 1,
      c.recipientName,
      c.recipientIdMasked,
      c.recipientEmail,
      c.programName,
      c.credentialType,
      c.issueDate,
      translateStatus(c.status),
      c.revokeReason || "-",
      c.id,
      c.dataHash,
      c.txHash || "Verificado en Red Local",
    ]);
    styleDataRow(row, i);
    row.getCell(1).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(3).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(6).alignment = { horizontal: "center", vertical: "middle" };
    row.getCell(7).alignment = { horizontal: "center", vertical: "middle" };
    applyStatusStyle(row.getCell(8), c.status);
  });

  // Fila resumen al final
  const totalRow = sheet.addRow([
    "",
    "TOTAL EXPORTADO",
    "",
    `${data.credentials.length} credencial(es) en este reporte`,
    "",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ]);
  totalRow.height = 24;
  totalRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE2E8F0" } };
    cell.border = THIN_BORDER;
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });

  sheet.autoFilter = {
    from: { row: 4, column: 1 },
    to: { row: 4 + data.credentials.length, column: 12 },
  };

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Genera el CSV para el Administrador (con BOM UTF-8 y separador punto y coma)
 */
export function generateAdminCsvReport(data: AdminReportData, scope: "institutions" | "audits" | "general"): string {
  const opts = { delimiter: ";" };
  if (scope === "institutions") {
    return "\uFEFF" + Papa.unparse(
      data.institutions.map((i) => ({
        RUC: i.ruc,
        Nombre: i.name,
        Correo: i.email,
        Estado: translateStatus(i.status),
        Credenciales_Emitidas: i.credentialsCount,
        Fecha_Registro: formatExcelDate(i.createdAt),
      })),
      opts
    );
  }

  if (scope === "audits") {
    return "\uFEFF" + Papa.unparse(
      data.auditLogs.map((l) => ({
        Fecha: formatExcelDate(l.timestamp),
        Usuario: l.user,
        Rol: l.role,
        Accion: l.action,
        Detalle: l.detail,
      })),
      opts
    );
  }

  // General resumen
  return "\uFEFF" + Papa.unparse([
    { Metrica: "Total Instituciones", Valor: data.totalInstitutions },
    { Metrica: "Instituciones Aprobadas", Valor: data.approvedInstitutions },
    { Metrica: "Instituciones Pendientes", Valor: data.pendingInstitutions },
    { Metrica: "Total Credenciales Emitidas", Valor: data.totalCredentials },
    { Metrica: "Total Verificaciones Realizadas", Valor: data.totalVerifications },
    { Metrica: "Verificaciones Válidas", Valor: data.validVerifications },
    { Metrica: "Verificaciones Alteradas (Riesgo)", Valor: data.alteredVerifications },
    { Metrica: "Verificaciones Revocadas", Valor: data.revokedVerifications },
    { Metrica: "Verificaciones No Reconocidas", Valor: data.unrecognizedVerifications },
    { Metrica: "Fecha de Generación", Valor: data.generatedAt },
  ], opts);
}

/**
 * Genera el CSV para la Institución (con BOM UTF-8 y separador punto y coma)
 */
export function generateInstitutionCsvReport(data: InstitutionReportData): string {
  return "\uFEFF" + Papa.unparse(
    data.credentials.map((c) => ({
      ID_Credencial: c.id,
      Titular: c.recipientName,
      Documento_Identidad: c.recipientIdMasked,
      Correo_Titular: c.recipientEmail,
      Programa_Academico: c.programName,
      Tipo_Credencial: c.credentialType,
      Fecha_Emision: c.issueDate,
      Estado: translateStatus(c.status),
      Motivo_Revocacion: c.revokeReason || "",
      Hash_SHA256_Datos: c.dataHash,
      Hash_Transaccion_Blockchain: c.txHash || "Localhost-Verified",
    })),
    { delimiter: ";" }
  );
}
